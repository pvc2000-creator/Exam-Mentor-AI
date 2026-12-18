/**
 * Adds English text to questions that are in the database in Hindi only, so every question can be shown
 * in both languages. The file lists each question with its Hindi text (stemHi, options[].textHi) and the
 * English text (stem, options[].text, explanation). A question is found by the fingerprint of its Hindi
 * text (the fingerprint it got when it was imported Hindi-only); only questions that still have no Hindi
 * copy (stemHi is empty) are changed. The question keeps its id, answer key and review status.
 *
 *   npm run bank:add-english -- data/bank-fixes/notes-gk-english-2026-12-18.json --dry-run
 *   npm run bank:add-english -- data/bank-fixes/notes-gk-english-2026-12-18.json
 */
import { readFileSync } from "node:fs";
import type { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/server/db";
import { questionFingerprint } from "../src/lib/questions/fingerprint";
import type { QuestionOption } from "../src/lib/questions/types";

interface FixItem {
  stem: string;
  stemHi: string;
  correctOption: string;
  options: Array<{ key: string; text: string; textHi: string }>;
  explanation?: string | null;
  explanationHi?: string | null;
}

const DEVANAGARI = /[\u0900-\u097F]/;

async function main() {
  const file = process.argv[2];
  const dry = process.argv.includes("--dry-run");
  if (!file) throw new Error("Usage: npm run bank:add-english -- <file.json> [--dry-run]");
  const items = (JSON.parse(readFileSync(file, "utf8")) as { questions: FixItem[] }).questions;
  let updated = 0, already = 0, notFound = 0, skipped = 0;
  for (const it of items) {
    if (!it.stem || DEVANAGARI.test(it.stem) || it.options.some((o) => !o.text || DEVANAGARI.test(o.text))) {
      skipped++;
      console.log(`skip (English text missing or not English): ${it.stemHi.slice(0, 60)}`);
      continue;
    }
    const fpHi = questionFingerprint({ stem: it.stemHi, correctOption: it.correctOption, options: it.options.map((o) => ({ key: o.key, text: o.textHi })) } as never);
    const fpEn = questionFingerprint({ stem: it.stem, correctOption: it.correctOption, options: it.options.map((o) => ({ key: o.key, text: o.text })) } as never);
    const q = await prisma.question.findFirst({ where: { fingerprint: { in: [fpHi, fpEn] } }, select: { id: true, fingerprint: true, stemHi: true, options: true, correctOption: true } });
    if (!q) { notFound++; continue; }
    if (q.stemHi) { already++; continue; }
    if (q.correctOption !== it.correctOption) { skipped++; console.log(`skip (answer key differs) ${q.id}`); continue; }
    const old = q.options as unknown as QuestionOption[];
    const byKey = new Map(it.options.map((o) => [o.key, o]));
    const options = old.map((o) => ({ ...o, text: byKey.get(o.key)?.text ?? o.text, textHi: byKey.get(o.key)?.textHi ?? o.text }));
    // The fingerprint follows the English text, so re-importing the bilingual bank file finds this question.
    const clash = await prisma.question.findFirst({ where: { fingerprint: fpEn, id: { not: q.id } }, select: { id: true } });
    if (!dry) {
      await prisma.question.update({
        where: { id: q.id },
        data: {
          language: "EN",
          stem: it.stem,
          stemHi: it.stemHi,
          options: options as unknown as Prisma.InputJsonValue,
          explanation: it.explanation ?? null,
          explanationHi: it.explanationHi ?? null,
          ...(clash ? {} : { fingerprint: fpEn }),
        },
      });
    }
    updated++;
  }
  const left = await prisma.question.count({ where: { language: "HI", stemHi: null, verificationStatus: { not: "REJECTED" } } });
  console.log(`${dry ? "[dry run] would update" : "updated"} ${updated} · already bilingual ${already} · not in this database ${notFound} · skipped ${skipped}`);
  console.log(`Hindi-only questions left in the database (kept out of mocks): ${left}${dry ? " (before this run)" : ""}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
