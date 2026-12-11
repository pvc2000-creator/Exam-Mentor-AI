/**
 * Applies a reviewed spreadsheet to the database:
 *   Approve          -> VERIFIED by HUMAN_REVIEW (inserted first if the question is not in the database yet)
 *   Reject           -> REJECTED (never used in mocks; nothing is inserted for an unknown question)
 *   Needs correction -> PENDING_REVIEW (taken out of mocks until fixed and reviewed again)
 *   empty            -> left as it is
 * Every status change writes a ReviewEvent and one AuditLog row summarises the file. Safe to re-run.
 */
import type { Prisma, VerificationStatus } from "@prisma/client";
import { prisma } from "./db";
import { importQuestions } from "./importer";
import type { SyllabusLookup } from "../questions/validate";
import type { ReviewSheet, ReviewRow } from "../questions/review-sheet";
import { BANK_SOURCES } from "../questions/bank";
import { upsertPyqPapers } from "../questions/pyq";

export interface ReviewImportReport {
  approved: number; // now VERIFIED by human review (including inserted)
  inserted: number; // approved questions that were not in the database before
  rejected: number;
  needsCorrection: number;
  unchanged: number; // already in the state the sheet asks for
  notReviewed: number; // decision left empty
  skipped: Array<{ row: number; id: string; reason: string }>;
}

const TARGET: Record<NonNullable<ReviewRow["decision"]>, VerificationStatus> = {
  APPROVE: "VERIFIED",
  REJECT: "REJECTED",
  NEEDS_CORRECTION: "PENDING_REVIEW",
};

export async function applyReviewSheet(
  sheet: ReviewSheet,
  lookup: SyllabusLookup,
  opts: { fileName: string; dryRun?: boolean; adminId?: string | null; now?: Date },
): Promise<ReviewImportReport> {
  const now = opts.now ?? new Date();
  const who = sheet.reviewer ? `reviewer ${sheet.reviewer}` : "reviewer (name not given)";
  const report: ReviewImportReport = { approved: 0, inserted: 0, rejected: 0, needsCorrection: 0, unchanged: 0, notReviewed: 0, skipped: [] };

  const usable: ReviewRow[] = [];
  for (const r of sheet.rows) {
    if (r.problem) report.skipped.push({ row: r.row, id: r.id, reason: r.problem });
    else if (!r.decision) report.notReviewed++;
    else usable.push(r);
  }

  const existing = new Map(
    (await prisma.question.findMany({
      where: { id: { in: usable.map((r) => r.id) } },
      select: { id: true, verificationStatus: true, verificationMethod: true, qualityFlags: true },
    })).map((q) => [q.id, q]),
  );

  // Approved questions that are not in the database yet are inserted from the sheet's own record.
  const toInsert = usable.filter((r) => r.decision === "APPROVE" && !existing.has(r.id));
  const insertable = toInsert.filter((r) => {
    if (r.question) return true;
    report.skipped.push({ row: r.row, id: r.id, reason: "Not in the database and the sheet has no question record (was it re-saved as CSV?)." });
    return false;
  });
  if (insertable.length && !opts.dryRun) {
    for (const s of BANK_SOURCES) await prisma.source.upsert({ where: { id: s.id }, create: s, update: {} });
    // Approved past-paper questions point at their paper, so make sure the paper records exist.
    if (insertable.some((r) => r.question?.paperId)) await upsertPyqPapers(prisma);
    const res = await importQuestions(
      { questions: insertable.map((r) => ({ ...r.question!, verificationStatus: "PENDING_REVIEW", verificationMethod: "NONE" })), unresolved: [] },
      lookup,
      { fileName: opts.fileName, format: "review-sheet", importedBy: opts.adminId ?? null },
    );
    for (const it of res.items.filter((i) => i.status === "invalid")) {
      const r = insertable[it.index];
      report.skipped.push({ row: r.row, id: r.id, reason: `Failed validation: ${it.issues.filter((x) => x.severity === "error").map((x) => x.message).join("; ")}` });
    }
    const created = await prisma.question.findMany({
      where: { id: { in: insertable.map((r) => r.id) } },
      select: { id: true, verificationStatus: true, verificationMethod: true, qualityFlags: true },
    });
    for (const q of created) existing.set(q.id, q);
    const touchedPapers = [...new Set(insertable.map((r) => r.question?.paperId).filter((x): x is string => !!x))];
    for (const paperId of touchedPapers) {
      await prisma.paperRecord.update({ where: { id: paperId }, data: { questionCount: await prisma.question.count({ where: { paperId } }) } });
    }
    report.inserted = res.created;
  } else if (opts.dryRun) {
    report.inserted = insertable.length;
  }

  for (const r of usable) {
    const q = existing.get(r.id);
    const to = TARGET[r.decision!];
    if (!q) {
      if (r.decision === "APPROVE" && opts.dryRun && r.question) report.approved++;
      // Rejected or needing correction and not in the database: nothing to do; it simply stays out.
      else if (r.decision === "REJECT") report.rejected++;
      else if (r.decision === "NEEDS_CORRECTION") report.needsCorrection++;
      continue;
    }
    const alreadyThere = q.verificationStatus === to && (to !== "VERIFIED" || q.verificationMethod === "HUMAN_REVIEW");
    if (alreadyThere) {
      report.unchanged++;
      continue;
    }
    if (r.decision === "APPROVE") report.approved++;
    else if (r.decision === "REJECT") report.rejected++;
    else report.needsCorrection++;
    if (opts.dryRun) continue;
    const note = [r.decision === "APPROVE" ? "Approved" : r.decision === "REJECT" ? "Rejected" : "Needs correction", `by ${who} in ${opts.fileName}`, r.comment ? `: ${r.comment}` : ""].join(" ").replace(" :", ":");
    const data: Prisma.QuestionUpdateInput = { verificationStatus: to, lastReviewedAt: now, reviewNotes: note.slice(0, 2000) };
    if (to === "VERIFIED") {
      data.verificationMethod = "HUMAN_REVIEW";
      data.qualityFlags = q.qualityFlags.filter((f) => f !== "POSSIBLE_DUPLICATE_STEM");
    }
    await prisma.$transaction([
      prisma.question.update({ where: { id: q.id }, data }),
      prisma.reviewEvent.create({ data: { questionId: q.id, reviewerId: opts.adminId ?? null, fromStatus: q.verificationStatus, toStatus: to, note: note.slice(0, 1000) } }),
    ]);
  }

  if (!opts.dryRun) {
    await prisma.auditLog.create({
      data: {
        userId: opts.adminId ?? null,
        action: "QUESTION_REVIEW_SHEET_IMPORT",
        target: opts.fileName.slice(0, 200),
        detail: { reviewer: sheet.reviewer, exportedAt: sheet.exportedAt, ...report, skipped: report.skipped.slice(0, 200) } as Prisma.InputJsonValue,
      },
    });
  }
  return report;
}
