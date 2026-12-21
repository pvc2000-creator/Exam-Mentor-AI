/**
 * Quality check for the AI tutor: sends a few real wrong answers to the tutor model(s) with exactly
 * the app's instructions and settings, and writes the explanations side by side with the cost of each.
 *
 *   npm run tutor:sample -- [out.md] [--models claude-haiku-5-5,claude-opus-5-5]
 *
 * Needs Anthropic credentials (ANTHROPIC_API_KEY, or `ant auth login`). No database needed.
 * Questions: scripts/tutor-sample-questions.json (8 questions, EN + HI, each with a wrong pick and
 * the student's mistake reason).
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { TUTOR_SYSTEM, tutorPrompt, type TutorPromptQuestion } from "../src/lib/tutor-prompt";

type Sample = TutorPromptQuestion & { language: "EN" | "HI"; selected: string };

// US$ per million tokens (input, output), prompts under 100K tokens.
const PRICES: Record<string, [number, number]> = {
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-opus-5-5": [4, 20],
};
const INR_PER_USD = 92;

const args = process.argv.slice(2);
const mi = args.indexOf("--models");
const models = mi >= 0 ? args[mi + 1].split(",") : ["claude-haiku-5-5", "claude-opus-5-5"];
const out = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--models") ?? `tutor-sample-${new Date().toISOString().slice(0, 10)}.md`;

const samples: Sample[] = JSON.parse(readFileSync(path.join(process.cwd(), "scripts", "tutor-sample-questions.json"), "utf8"));
const client = new Anthropic({ timeout: 60_000, maxRetries: 2 });

async function main() {
  const lines: string[] = [`# AI tutor sample: ${models.join(" vs ")}`, "", `Made ${new Date().toISOString()}. Same instructions and settings as the app (effort low, max_tokens 4000).`, ""];
  const totals: Record<string, { usd: number; n: number }> = {};
  for (const [i, s] of samples.entries()) {
    lines.push(`## ${i + 1}. ${s.topicName} (${s.language === "HI" ? "Hindi" : "English"})`, "", `**Question:** ${s.stem}`, "");
    for (const o of s.options) lines.push(`- ${o.key}. ${o.text}${o.key === s.correctOption ? " ✅" : o.key === s.selected ? " ← student picked" : ""}`);
    lines.push("", `Student's reason: ${s.studentErrorType ?? "none"}`, "");
    for (const model of models) {
      const t0 = Date.now();
      let text: string;
      let cost = "";
      try {
        const res = await client.messages.create({
          model,
          max_tokens: 4000,
          output_config: { effort: "low" },
          system: TUTOR_SYSTEM,
          messages: [{ role: "user", content: tutorPrompt(s, s.selected, s.language) }],
        });
        text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim() || `(no text; stop_reason ${res.stop_reason})`;
        const [pin, pout] = PRICES[model] ?? [NaN, NaN];
        const usd = (res.usage.input_tokens * pin + res.usage.output_tokens * pout) / 1e6;
        totals[model] ??= { usd: 0, n: 0 };
        totals[model].usd += usd;
        totals[model].n += 1;
        cost = `${res.usage.input_tokens} in / ${res.usage.output_tokens} out tokens, ₹${(usd * INR_PER_USD).toFixed(3)}, ${((Date.now() - t0) / 1000).toFixed(1)} s`;
      } catch (e) {
        text = `(error: ${e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : (e as Error).message})`;
      }
      lines.push(`### ${model}`, "", ...(cost ? [`_${cost}_`, ""] : []), text, "");
      console.log(`${i + 1}/${samples.length} ${model}: ${cost || "error"}`);
    }
  }
  lines.push("## Cost", "");
  for (const [m, t] of Object.entries(totals)) lines.push(`- ${m}: average ₹${((t.usd / t.n) * INR_PER_USD).toFixed(3)} per explanation (${t.n} explanations)`);
  writeFileSync(out, lines.join("\n") + "\n");
  console.log(`Wrote ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
