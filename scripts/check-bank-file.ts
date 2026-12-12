/**
 * Checks a question-bank JSON file ({ questions: [...] } or a plain list) without a database:
 * runs the same validator the importer uses and reports duplicates by fingerprint.
 *   npx tsx scripts/check-bank-file.ts path/to/file.json [more files...]
 */
import { readFileSync } from "node:fs";
import { loadConfigFile, lookupFromConfig } from "../src/lib/server/syllabus";
import { validateQuestion } from "../src/lib/questions/validate";
import { questionFingerprint } from "../src/lib/questions/fingerprint";
import type { QuestionInput } from "../src/lib/questions/types";

const lookup = lookupFromConfig(loadConfigFile());
const seen = new Map<string, string>();
let bad = 0;
for (const file of process.argv.slice(2)) {
  const data = JSON.parse(readFileSync(file, "utf8")) as { questions?: QuestionInput[] } | QuestionInput[];
  const list = Array.isArray(data) ? data : (data.questions ?? []);
  let errors = 0, warnings = 0, dups = 0;
  list.forEach((q, i) => {
    const issues = validateQuestion(q, lookup, q.options?.length ?? 4);
    const errs = issues.filter((x) => x.severity === "error");
    if (errs.length) { errors++; if (errors <= 20) console.log(`${file} #${i + 1}: ${errs.map((x) => x.code).join(", ")} | ${q.stem.slice(0, 60)}`); }
    else if (issues.length) warnings++;
    const fp = questionFingerprint(q);
    if (seen.has(fp)) { dups++; if (dups <= 10) console.log(`${file} #${i + 1}: duplicate of ${seen.get(fp)}`); }
    else seen.set(fp, `${file} #${i + 1}`);
  });
  bad += errors;
  console.log(`${file}: ${list.length} questions, ${errors} with errors, ${warnings} with warnings only, ${dups} duplicates`);
}
process.exit(bad ? 1 : 0);
