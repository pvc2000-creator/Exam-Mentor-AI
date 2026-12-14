import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HI } from "@/lib/i18n/hi";
import { makeT } from "@/lib/i18n/core";
import { tableLines } from "@/lib/i18n/catalog";
import { buildRecommendations, type RecTopic } from "@/lib/engine/recommendations";

const SRC = join(__dirname, "../../src");
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return p.endsWith(join("lib", "i18n")) ? [] : files(p);
    return /\.(ts|tsx)$/.test(f) ? [p] : [];
  });

/** Every English line the code shows through t("..."), t.n(n, "...", "...") or tx("..."), including both sides of a `? :`. */
function linesInCode(): Map<string, string> {
  const out = new Map<string, string>();
  for (const file of files(SRC)) {
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/\b(?:t|tx|t\.n)\(/g)) {
      // The text arguments: string literals at the top level of the call (so both sides of `a ? "x" : "y"`),
      // up to the vars object or the closing bracket.
      let depth = 0;
      for (let i = m.index! + m[0].length; i < src.length; i++) {
        const c = src[i];
        if (c === '"') {
          let j = i + 1;
          while (src[j] !== '"' || src[j - 1] === "\\") j++;
          if (depth === 0) out.set(JSON.parse(src.slice(i, j + 1)), file.slice(SRC.length + 1));
          i = j;
        } else if (c === "(" || c === "[") depth++;
        else if (c === ")" || c === "]") { if (depth-- === 0) break; }
        else if (c === "{" && depth === 0) break;
      }
    }
  }
  return out;
}

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("English / Hindi switch", () => {
  const code = linesInCode();
  const table = tableLines();

  it("finds the app's text", () => {
    expect(code.size).toBeGreaterThan(400);
    expect(table.length).toBeGreaterThan(150);
    expect(code.has("Good evening") && code.has("{n}% down from the test before")).toBe(true);
  });

  it("has Hindi for every line shown in the app", () => {
    const missing = [...code.entries()].filter(([en]) => !(en in HI)).map(([en, f]) => `${f}: ${en}`);
    expect(missing).toEqual([]);
  });

  it("has Hindi for every line in the mistake, result and label tables", () => {
    expect(table.filter((en) => !(en in HI))).toEqual([]);
  });

  it("keeps the same {placeholders} and never leaves a line blank or in English", () => {
    const bad = Object.entries(HI).filter(([en, hi]) => !hi.trim() || vars(en) !== vars(hi) || !/[ऀ-ॿ]/.test(hi));
    expect(bad).toEqual([]);
  });

  it("switches text and fills values", () => {
    const en = makeT("EN");
    const hi = makeT("HI");
    expect(en("Start a test")).toBe("Start a test");
    expect(hi("Start a test")).toBe("टेस्ट शुरू करें");
    expect(hi("Question {n} of {total}", { n: 3, total: 50 })).toBe("प्रश्न 3 / 50");
    expect(hi.n(1, "{n} time", "{n} times")).toBe("1 बार");
    expect(en.n(2, "{n} time", "{n} times")).toBe("2 times");
    // A line with no Hindi yet falls back to English instead of showing nothing.
    expect(hi("A line nobody translated")).toBe("A line nobody translated");
  });

  it("builds the to-do list in Hindi with Hindi topic names, in the same order as English", () => {
    const topic: RecTopic = {
      topicId: "arith-percentage", name: "Percentage", nameHi: "प्रतिशत", state: "WEAK", masteryScore: 0.3, confidence: 0.5, attempts: 6,
      accuracy: 0.3, recentAccuracy: 0.33, slowShare: 0.5, repeatedMistakes: 0, trend: null, retentionDueAt: null,
      topErrors: [{ category: "CALCULATION", count: 3, status: "recurring" }],
    };
    const ctx = { totalAttempts: 30, now: new Date(), incorrectToRetry: 2, studentErrors: { CALCULATION: 3 }, taggedMistakesOpen: 1 };
    const en = buildRecommendations([topic], ctx);
    const hi = buildRecommendations([topic], ctx, makeT("HI"));
    expect(hi.map((r) => r.kind)).toEqual(en.map((r) => r.kind));
    expect(hi.find((r) => r.kind === "REVIEW_CONCEPT")?.title).toContain("प्रतिशत");
    for (const r of hi) expect(r.title + r.reason).toMatch(/[ऀ-ॿ]/);
    expect(en.find((r) => r.kind === "REVIEW_CONCEPT")?.title).toContain("Percentage");
  });
});
