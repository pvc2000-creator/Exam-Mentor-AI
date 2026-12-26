/**
 * Applies quality fixes (data/bank-fixes/quality-*.json) to the questions already in a database.
 * Dry run by default: it lists which fixed and retired question ids exist in DATABASE_URL and how many
 * past mock answers each fixed question has. Nothing is written without --apply.
 *   npm run bank:apply-fixes              (dry run)
 *   npm run bank:apply-fixes -- --apply   (writes: updates content in place, ids kept; retires repeats)
 * A fix keeps the question id and recomputes its fingerprint. A retired repeat is set to REJECTED, so it
 * leaves new mocks while past attempts that used it still show it. A held question is set to PENDING_REVIEW
 * (left out of mocks) until a source confirms it.
 */
import { prisma } from "../src/lib/server/db";
import { loadBankFixes } from "../src/lib/questions/bank-fixes";
import { questionFingerprint } from "../src/lib/questions/fingerprint";

async function main() {
  const apply = process.argv.includes("--apply");
  const { fixes, retire, hold } = loadBankFixes();
  const ids = [...fixes.keys(), ...retire.keys(), ...hold.keys()];
  const rows = await prisma.question.findMany({ where: { id: { in: ids } }, select: { id: true, verificationStatus: true, examCode: true } });
  const have = new Map(rows.map((r) => [r.id, r]));
  const used = await prisma.response.groupBy({ by: ["questionId"], where: { questionId: { in: [...fixes.keys()] } }, _count: { _all: true } });
  const usedMap = new Map(used.map((u) => [u.questionId, u._count._all]));

  console.log(`Fixes: ${fixes.size}; in this database: ${[...fixes.keys()].filter((id) => have.has(id)).length}`);
  for (const f of fixes.values()) {
    const r = have.get(f.id);
    console.log(`  ${f.id}  ${r ? `IN DB (${r.verificationStatus}, answered ${usedMap.get(f.id) ?? 0}x)` : "not in DB"}  ${f.exam}: ${f.reason}`);
  }
  const retireHere = [...retire.keys()].filter((id) => have.has(id));
  console.log(`Retire (repeats): ${retire.size}; in this database: ${retireHere.length}`);
  const holdHere = [...hold.keys()].filter((id) => have.has(id) && !retire.has(id));
  console.log(`Hold (unconfirmed facts): ${hold.size}; in this database: ${holdHere.length}`);

  if (!apply) { console.log("Dry run: nothing written. Add --apply to write."); return; }
  let updated = 0, retired = 0;
  for (const f of fixes.values()) {
    if (!have.has(f.id)) continue;
    const fingerprint = questionFingerprint({ stem: f.stem, options: f.options, correctOption: f.correctOption });
    const clash = await prisma.question.findFirst({ where: { fingerprint, NOT: { id: f.id } }, select: { id: true } });
    if (clash) { console.log(`  skipped ${f.id}: the fixed text already exists as ${clash.id}`); continue; }
    await prisma.question.update({
      where: { id: f.id },
      data: { stem: f.stem, stemHi: f.stemHi, options: f.options as object[], correctOption: f.correctOption, explanation: f.explanation, explanationHi: f.explanationHi, difficulty: f.difficulty, fingerprint, reviewNotes: `Fixed after quality check (2026-12-26): ${f.reason}` },
    });
    updated++;
  }
  const r = await prisma.question.updateMany({ where: { id: { in: retireHere }, verificationStatus: { not: "REJECTED" } }, data: { verificationStatus: "REJECTED", reviewNotes: "Retired: repeat of another question in the same exam (quality check 2026-12-26)" } });
  retired = r.count;
  const h = await prisma.question.updateMany({ where: { id: { in: holdHere }, verificationStatus: { in: ["VERIFIED", "PROVISIONAL"] } }, data: { verificationStatus: "PENDING_REVIEW", reviewNotes: "Held out of mocks until a source confirms it (quality check 2026-12-26)" } });
  console.log(`Updated ${updated} questions, retired ${retired} repeats, held ${h.count} unconfirmed questions.`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
