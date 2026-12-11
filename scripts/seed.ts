/**
 * Seeds the exam configuration, syllabus taxonomy and the synthetic development question bank.
 * Safe to run repeatedly: everything is upserted or de-duplicated by fingerprint.
 * Set SEED_AI_AUTHORED=false to skip the AI-authored set (it then arrives only via a reviewed sheet).
 * Creates no user accounts (see scripts/create-admin.ts).
 */
import { prisma } from "../src/lib/server/db";
import { installExamConfig, loadConfigFile, lookupFromConfig } from "../src/lib/server/syllabus";
import { importQuestions } from "../src/lib/server/importer";
import { authoredQuestions, templateQuestions, BANK_SOURCES } from "../src/lib/questions/bank";

async function main() {
  const cfg = loadConfigFile();
  await installExamConfig(cfg, { activate: true });
  const lookup = lookupFromConfig(cfg);
  for (const s of BANK_SOURCES) await prisma.source.upsert({ where: { id: s.id }, create: s, update: s });

  const variants = Number(process.env.SEED_VARIANTS ?? 14);
  const t = await importQuestions({ questions: templateQuestions(variants), unresolved: [] }, lookup, { fileName: "templates", format: "template" });
  // SEED_AI_AUTHORED=false keeps the unreviewed AI-authored set out of this database; those questions then
  // enter only through a reviewed sheet (npm run review:import).
  const seedAuthored = (process.env.SEED_AI_AUTHORED ?? "true") !== "false";
  const a = seedAuthored
    ? await importQuestions({ questions: authoredQuestions((id) => lookup.subjectOfTopic(id)), unresolved: [] }, lookup, { fileName: "authored-gk-science.json", format: "json" })
    : { created: 0, duplicates: 0, invalid: 0, flagged: 0, items: [] };
  console.log(`Exam config ${cfg.version} installed and active.`);
  console.log(`Templates: ${t.created} created, ${t.duplicates} duplicates, ${t.invalid} invalid, ${t.flagged} flagged.`);
  console.log(`Authored:  ${a.created} created, ${a.duplicates} duplicates, ${a.invalid} invalid, ${a.flagged} flagged.`);
  for (const r of [...t.items, ...a.items].filter((i) => i.status === "invalid")) console.log("  invalid:", r.stem, r.issues.map((i) => i.code).join(","));
  console.log(`Question bank now holds ${await prisma.question.count()} questions.`);
}

main().finally(() => prisma.$disconnect());
