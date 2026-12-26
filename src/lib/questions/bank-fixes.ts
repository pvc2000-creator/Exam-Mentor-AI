/**
 * Question fixes from quality checks (data/bank-fixes/quality-*.json). A fix replaces a question's content
 * but keeps its question ID, so a reported problem stays traceable. A retired question (a repeat within one
 * exam) is left out of new imports and marked REJECTED in an existing database by scripts/apply-bank-fixes.ts.
 * A held question (a fact no source has confirmed yet) is imported as PENDING_REVIEW, so mocks skip it.
 * Server and scripts only (uses fs).
 */
import fs from "node:fs";
import path from "node:path";
import type { DifficultyLevel, QuestionInput, QuestionOption } from "./types";
import { questionFingerprint, questionIdFromFingerprint } from "./fingerprint";

export interface BankFix {
  id: string; exam: string; reason: string;
  stem: string; stemHi: string | null; options: QuestionOption[]; correctOption: string;
  explanation: string; explanationHi: string | null; difficulty: DifficultyLevel;
}
export interface BankRetire { id: string; exam: string; reason: string }
export interface BankHold { id: string; exam: string; reason: string }
export interface BankFixFile { meta: Record<string, string>; fixes: BankFix[]; retire: BankRetire[]; hold?: BankHold[]; unhold?: BankRetire[]; unretire?: BankRetire[] }

export const BANK_FIX_DIR = path.join(process.cwd(), "data/bank-fixes");

/** Every quality-fix file, merged (later files win for the same id). */
export function loadBankFixes(dir = BANK_FIX_DIR): { fixes: Map<string, BankFix>; retire: Map<string, BankRetire>; hold: Map<string, BankHold> } {
  const fixes = new Map<string, BankFix>();
  const retire = new Map<string, BankRetire>();
  const hold = new Map<string, BankHold>();
  if (!fs.existsSync(dir)) return { fixes, retire, hold };
  for (const f of fs.readdirSync(dir).filter((x) => /^quality-.*\.json$/.test(x)).sort()) {
    const file = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as BankFixFile;
    // A later file wins: retiring a question that an earlier file fixed drops that fix, and the reverse.
    for (const x of file.fixes ?? []) { fixes.set(x.id, x); retire.delete(x.id); }
    for (const x of file.retire ?? []) { retire.set(x.id, x); fixes.delete(x.id); hold.delete(x.id); }
    for (const x of file.hold ?? []) if (!retire.has(x.id)) hold.set(x.id, x);
    for (const x of file.unhold ?? []) hold.delete(x.id); // a source has since confirmed it
    for (const x of file.unretire ?? []) retire.delete(x.id); // the other copy of the repeat goes instead
  }
  return { fixes, retire, hold };
}

/** Applies fixes (keeping the original id), drops retired repeats and marks held questions PENDING_REVIEW. */
export function applyBankFixes(questions: QuestionInput[], bf = loadBankFixes()): QuestionInput[] {
  const out: QuestionInput[] = [];
  for (const q of questions) {
    const id = q.id ?? questionIdFromFingerprint(questionFingerprint(q));
    if (bf.retire.has(id)) continue;
    const f = bf.fixes.get(id);
    let next: QuestionInput = f
      ? { ...q, id, stem: f.stem, stemHi: f.stemHi, options: f.options, correctOption: f.correctOption, explanation: f.explanation, explanationHi: f.explanationHi, difficulty: f.difficulty, reviewNotes: `Fixed after quality check: ${f.reason}` }
      : q;
    const h = bf.hold.get(id);
    if (h) next = { ...next, id, verificationStatus: "PENDING_REVIEW", reviewNotes: [f && next.reviewNotes, `Held out of mocks until a source confirms it: ${h.reason}`].filter(Boolean).join(" | ") };
    out.push(next);
  }
  return out;
}
