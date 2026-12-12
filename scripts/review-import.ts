/**
 * Loads a reviewed spreadsheet into the database that DATABASE_URL points at.
 *   npm run review:import -- reviewed.xlsx --dry-run     # show what would change, write nothing
 *   npm run review:import -- reviewed.xlsx
 * Approve -> verified by human review (added to the bank if missing); Reject -> rejected;
 * Needs correction -> taken out of mocks until fixed; empty -> unchanged. Rows whose question text was
 * edited in the sheet are never approved. To serve only approved/verified questions in mocks, set
 * ALLOW_PROVISIONAL_QUESTIONS=false in the app's environment.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "../src/lib/server/db";
import { getActiveConfig, lookupFromConfig } from "../src/lib/server/syllabus";
import { readReviewWorkbook } from "../src/lib/questions/review-sheet";
import { applyReviewSheet } from "../src/lib/server/review-import";

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) throw new Error("Usage: npm run review:import -- <reviewed.xlsx> [--dry-run]");
  if (!/\.xlsx$/i.test(file)) throw new Error("Please give the reviewed .xlsx file (CSV loses the hidden question records).");
  const dryRun = args.includes("--dry-run");
  const sheet = await readReviewWorkbook(await readFile(file));
  const { config } = await getActiveConfig();
  const r = await applyReviewSheet(sheet, lookupFromConfig(config), { fileName: path.basename(file), dryRun });
  const host = (() => { try { return new URL(process.env.DATABASE_URL ?? "").host; } catch { return "?"; } })();
  console.log(`${dryRun ? "DRY RUN (nothing written) " : ""}Database ${host}. Reviewer: ${sheet.reviewer ?? "(name not filled in)"}. Rows: ${sheet.rows.length}.`);
  console.log(`  Approved: ${r.approved} (${r.inserted} new to the database)`);
  console.log(`  Rejected: ${r.rejected}`);
  console.log(`  Needs correction: ${r.needsCorrection}`);
  console.log(`  Already up to date: ${r.unchanged}`);
  console.log(`  Not reviewed yet: ${r.notReviewed}`);
  console.log(`  Skipped: ${r.skipped.length}`);
  for (const s of r.skipped) console.log(`    row ${s.row} (${s.id}): ${s.reason}`);
}

main()
  .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
