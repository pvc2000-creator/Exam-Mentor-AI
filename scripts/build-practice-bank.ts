/**
 * Writes the large maths + reasoning practice bank (computed answers, short tricks) to a JSON file.
 * The file is loaded like the past-paper file (PYQ_FILE, comma-separated) and every question starts
 * PENDING_REVIEW until the reviewer approves it in the review sheet.
 *   npx tsx scripts/build-practice-bank.ts --out path/to/practice.json [--maths 2500] [--reasoning 2500]
 */
import { writeFileSync } from "node:fs";
import { loadConfigFile, lookupFromConfig } from "../src/lib/server/syllabus";
import { templateQuestions } from "../src/lib/questions/bank";
import { questionFingerprint } from "../src/lib/questions/fingerprint";
import { validateQuestion, hasErrors } from "../src/lib/questions/validate";
import { buildPracticeSet, MATHS_TOPICS, REASONING_TOPICS } from "../src/lib/questions/practice-bank";

const args = process.argv.slice(2);
const arg = (k: string, d?: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = arg("--out");
if (!out) throw new Error("Usage: npx tsx scripts/build-practice-bank.ts --out file.json [--maths N] [--reasoning N]");
const cfg = loadConfigFile();
const lookup = lookupFromConfig(cfg);
const weights: Record<string, number> = {};
for (const s of cfg.syllabus) for (const t of s.topics) weights[t.id] = t.weight;

// Never repeat a question the app already seeds.
const seen = new Set(templateQuestions().map(questionFingerprint));
const maths = buildPracticeSet(MATHS_TOPICS, weights, Number(arg("--maths", "2500")), seen);
const reasoning = buildPracticeSet(REASONING_TOPICS, weights, Number(arg("--reasoning", "2500")), seen);
const questions = [...maths.questions, ...reasoning.questions];
const bad = questions.filter((q) => hasErrors(validateQuestion(q, lookup)));
if (bad.length) throw new Error(`${bad.length} questions failed validation, e.g. ${bad[0].stem}`);
writeFileSync(out, JSON.stringify({ meta: { title: "MP Constable maths and reasoning practice bank", created: new Date().toISOString().slice(0, 10), maths: maths.questions.length, reasoning: reasoning.questions.length }, questions }, null, 1));
console.log(`Maths ${maths.questions.length}, reasoning ${reasoning.questions.length}, written to ${out}`);
console.log("Maths by topic:", maths.byTopic);
console.log("Reasoning by topic:", reasoning.byTopic);
console.log("By template:", { ...maths.byTemplate, ...reasoning.byTemplate });
