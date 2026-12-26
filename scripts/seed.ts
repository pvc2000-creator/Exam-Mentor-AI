/**
 * Seeds the exam configurations, syllabus taxonomies and the development question bank for every exam
 * (MP Constable plus UPSC, MPPSC, UPPSC, Railways and Banking; see EXAM_CONFIG_FILES).
 * Safe to run repeatedly: everything is upserted or de-duplicated by fingerprint.
 * Set SEED_AI_AUTHORED=false to skip the AI-authored set (it then arrives only via a reviewed sheet).
 * Past papers: the paper records are always added. The checked past-paper questions are added too when
 * their file is on this machine (PYQ_FILE, default data/questions/pyq/questions.json; SEED_PYQ=false skips
 * them). They come in as PENDING_REVIEW, so they stay out of mocks until the reviewer approves them.
 * Creates no user accounts (see scripts/create-admin.ts).
 */
import { prisma } from "../src/lib/server/db";
import path from "node:path";
import { installExamConfig, loadConfigFile, lookupFromConfig, EXAM_CONFIG_FILES, MP_AUTHORED_FILE } from "../src/lib/server/syllabus";
import { examAuthoredFile, examAuthoredQuestions } from "../src/lib/questions/exam-bank";
import { applyBankFixes } from "../src/lib/questions/bank-fixes";
import { importQuestions } from "../src/lib/server/importer";
import { authoredQuestions, templateQuestions, BANK_SOURCES } from "../src/lib/questions/bank";
import { loadPyqQuestions, pyqFilePath, upsertPyqPapers, PYQ_PAPERS } from "../src/lib/questions/pyq";

const none = { created: 0, duplicates: 0, invalid: 0, flagged: 0, items: [] };

async function main() {
  const cfg = loadConfigFile();
  await installExamConfig(cfg, { activate: true });
  const lookup = lookupFromConfig(cfg);
  for (const s of BANK_SOURCES) await prisma.source.upsert({ where: { id: s.id }, create: s, update: s });
  await upsertPyqPapers(prisma);

  const variants = Number(process.env.SEED_VARIANTS ?? 14);
  const t = await importQuestions({ questions: applyBankFixes(templateQuestions(variants)), unresolved: [] }, lookup, { fileName: "templates", format: "template" });
  // SEED_AI_AUTHORED=false keeps the unreviewed AI-authored set out of this database; those questions then
  // enter only through a reviewed sheet (npm run review:import).
  const seedAuthored = (process.env.SEED_AI_AUTHORED ?? "true") !== "false";
  const a = seedAuthored
    ? await importQuestions({ questions: applyBankFixes(authoredQuestions((id) => lookup.subjectOfTopic(id))), unresolved: [] }, lookup, { fileName: "authored-gk-science.json", format: "json" })
    : none;
  // Topics the templates do not cover (picture reasoning, assumptions, emotional intelligence, decision making, word meaning).
  if (seedAuthored) {
    const m = await importQuestions(
      { questions: applyBankFixes(examAuthoredQuestions(examAuthoredFile(MP_AUTHORED_FILE), (id) => lookup.subjectOfTopic(id))), unresolved: [] },
      lookup,
      { fileName: MP_AUTHORED_FILE, format: "json", expectedOptions: cfg.pattern.optionsPerQuestion, examCode: cfg.examCode },
    );
    console.log(`MP Constable extra topics: ${m.created} created, ${m.duplicates} duplicates, ${m.invalid} invalid.`);
  }
  const seedPyq = (process.env.SEED_PYQ ?? "true") !== "false";
  const pyq = seedPyq ? loadPyqQuestions() : [];
  const p = pyq.length ? await importQuestions({ questions: pyq, unresolved: [] }, lookup, { fileName: "past-papers", format: "json" }) : none;
  if (pyq.length) {
    for (const paper of PYQ_PAPERS) {
      const count = await prisma.question.count({ where: { paperId: paper.id } });
      await prisma.paperRecord.update({ where: { id: paper.id }, data: { questionCount: count } });
    }
  }
  // The other exams: config, then their own AI-authored set (original questions; never past-paper text).
  const others: string[] = [];
  for (const f of EXAM_CONFIG_FILES.slice(1)) {
    const c = loadConfigFile(path.join(process.cwd(), "data/exam-config", f.config));
    await installExamConfig(c, { activate: true });
    if (!seedAuthored || !f.authored) { others.push(`${c.examCode}: config ${c.version}`); continue; }
    const lk = lookupFromConfig(c);
    const r = await importQuestions(
      { questions: applyBankFixes(examAuthoredQuestions(examAuthoredFile(f.authored), (id) => lk.subjectOfTopic(id))), unresolved: [] },
      lk,
      { fileName: f.authored, format: "json", expectedOptions: c.pattern.optionsPerQuestion, examCode: c.examCode },
    );
    for (const i of r.items.filter((x) => x.status === "invalid")) console.log("  invalid:", f.authored, i.stem, i.issues.map((x) => x.code).join(","));
    others.push(`${c.examCode}: config ${c.version}; ${r.created} created, ${r.duplicates} duplicates, ${r.invalid} invalid, ${r.flagged} flagged`);
  }
  console.log(`Exam config ${cfg.version} installed and active.`);
  for (const o of others) console.log(`Exam ${o}`);
  console.log(`Templates:   ${t.created} created, ${t.duplicates} duplicates, ${t.invalid} invalid, ${t.flagged} flagged.`);
  console.log(`Authored:    ${a.created} created, ${a.duplicates} duplicates, ${a.invalid} invalid, ${a.flagged} flagged.`);
  console.log(
    pyq.length
      ? `Past papers: ${p.created} created, ${p.duplicates} duplicates, ${p.invalid} invalid (all waiting for review).`
      : `Past papers: ${PYQ_PAPERS.length} paper records; questions ${seedPyq ? `not added (no file at ${pyqFilePath()})` : "skipped (SEED_PYQ=false)"}.`,
  );
  for (const r of [...t.items, ...a.items, ...p.items].filter((i) => i.status === "invalid")) console.log("  invalid:", r.stem, r.issues.map((i) => i.code).join(","));
  console.log(`Question bank now holds ${await prisma.question.count()} questions.`);
}

main().finally(() => prisma.$disconnect());
