/**
 * Offline check of every exam's config and AI-authored set (no database): configs parse, every question
 * passes the importer's validator with no warnings, option counts match the paper, and each section of a
 * full-length mock has enough questions. Run: npx tsx scripts/check-exam-banks.ts
 */
import path from "node:path";
import { loadConfigFile, lookupFromConfig, EXAM_CONFIG_FILES, MP_AUTHORED_FILE } from "../src/lib/server/syllabus";
import { examAuthoredFile, examAuthoredQuestions } from "../src/lib/questions/exam-bank";
import { validateQuestion } from "../src/lib/questions/validate";
import { questionFingerprint } from "../src/lib/questions/fingerprint";
import { applyBankFixes } from "../src/lib/questions/bank-fixes";

let failed = false;
const fps = new Set<string>();
for (const f of EXAM_CONFIG_FILES) {
  const cfg = loadConfigFile(path.join(process.cwd(), "data/exam-config", f.config));
  if (!f.authored) {
    // MP Constable: main bank from bank.ts; check its extra authored set (no section minimum).
    const lk = lookupFromConfig(cfg);
    const extra = applyBankFixes(examAuthoredQuestions(examAuthoredFile(MP_AUTHORED_FILE), (id) => lk.subjectOfTopic(id)));
    let bad = 0;
    for (const q of extra) {
      const iss = validateQuestion(q, lk, cfg.pattern.optionsPerQuestion);
      if (iss.length) { bad++; failed = true; console.log("  issue:", iss.map((i) => i.code).join(","), q.stem.slice(0, 70)); }
    }
    console.log(`${cfg.examCode}: config ${cfg.version} OK (bank seeded from bank.ts); ${MP_AUTHORED_FILE}: ${extra.length} questions, ${bad} with issues`);
    continue;
  }
  const lk = lookupFromConfig(cfg);
  const file = examAuthoredFile(f.authored);
  if (file.meta.examCode !== cfg.examCode) { console.log(`  ${f.authored}: examCode ${file.meta.examCode} != ${cfg.examCode}`); failed = true; }
  const qs = applyBankFixes(examAuthoredQuestions(file, (id) => lk.subjectOfTopic(id)));
  const bySubject = new Map<string, number>();
  let issues = 0;
  for (const q of qs) {
    const iss = validateQuestion(q, lk, cfg.pattern.optionsPerQuestion);
    if (iss.length) { issues++; failed = true; console.log("  issue:", iss.map((i) => i.code).join(","), q.stem.slice(0, 70)); }
    const fp = questionFingerprint(q);
    if (fps.has(fp)) { failed = true; console.log("  same fingerprint as another question:", q.stem.slice(0, 70)); }
    fps.add(fp);
    bySubject.set(q.subjectId, (bySubject.get(q.subjectId) ?? 0) + 1);
  }
  const short = cfg.sections.filter((s) => (bySubject.get(s.subjectId) ?? 0) < s.questions);
  if (short.length) failed = true;
  console.log(`${cfg.examCode}: ${qs.length} questions, ${issues} with issues; sections ${cfg.sections.map((s) => `${s.subjectId} ${bySubject.get(s.subjectId) ?? 0}/${s.questions}`).join(", ")}`);
}
if (failed) { console.log("FAILED"); process.exit(1); }
console.log("All exam banks OK.");
