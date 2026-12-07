import { afterAll, describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/server/db";
import { getActiveConfig, lookupFromConfig } from "@/lib/server/syllabus";
import { authoredQuestions } from "@/lib/questions/bank";
import { buildReviewWorkbook, readReviewWorkbook, questionId } from "@/lib/questions/review-sheet";
import { applyReviewSheet } from "@/lib/server/review-import";
import type { QuestionInput } from "@/lib/questions/types";

const touched: Array<{ id: string; verificationStatus: string; verificationMethod: string; reviewNotes: string | null }> = [];
const inserted: string[] = [];

afterAll(async () => {
  for (const t of touched) await prisma.question.update({ where: { id: t.id }, data: { verificationStatus: t.verificationStatus as never, verificationMethod: t.verificationMethod as never, reviewNotes: t.reviewNotes } });
  await prisma.reviewEvent.deleteMany({ where: { questionId: { in: touched.map((t) => t.id) } } });
  await prisma.question.deleteMany({ where: { id: { in: inserted } } });
});

describe("review sheet import", () => {
  it("applies Approve / Reject / Needs correction, inserts approved new questions only, and is idempotent", async () => {
    const { config } = await getActiveConfig();
    const lookup = lookupFromConfig(config);
    const bank = authoredQuestions((t) => lookup.subjectOfTopic(t)).filter((q) => q.topicId.startsWith("gk-")).slice(0, 4);
    const before = await prisma.question.findMany({ where: { id: { in: bank.map(questionId) } }, select: { id: true, verificationStatus: true, verificationMethod: true, reviewNotes: true } });
    expect(before).toHaveLength(4);
    touched.push(...before);
    const fresh = (n: number): QuestionInput => ({ ...bank[0], stem: `Review-sheet test question ${n}: which city is the capital of Madhya Pradesh?`, stemHi: null, options: [{ key: "A", text: "Bhopal" }, { key: "B", text: "Indore" }, { key: "C", text: `Gwalior ${n}` }, { key: "D", text: "Jabalpur" }], correctOption: "A", verificationStatus: "PENDING_REVIEW", verificationMethod: "NONE" });
    const newApproved = fresh(1), newRejected = fresh(2);
    inserted.push(questionId(newApproved), questionId(newRejected));

    const bytes = await buildReviewWorkbook([...bank, newApproved, newRejected], config, { title: "t" });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes as unknown as ArrayBuffer);
    const ws = wb.getWorksheet("Questions")!;
    const h = (ws.getRow(1).values as unknown[]).map((v) => String(v ?? ""));
    const set = (row: number, decision: string, comment?: string) => { ws.getCell(row, h.indexOf("Decision")).value = decision; if (comment) ws.getCell(row, h.indexOf("Reviewer comment")).value = comment; };
    set(2, "Approve");
    set(3, "Reject", "Ambiguous");
    set(4, "Needs correction", "Hindi option B is wrong");
    // row 5 left blank
    set(6, "Approve");
    set(7, "Reject");
    wb.getWorksheet("How to review")!.getRow(5).getCell(2).value = "Test Reviewer";
    const sheet = await readReviewWorkbook(Buffer.from(await wb.xlsx.writeBuffer()));

    const dry = await applyReviewSheet(sheet, lookup, { fileName: "t.xlsx", dryRun: true });
    expect(dry).toMatchObject({ approved: 2, inserted: 1, rejected: 2, needsCorrection: 1, notReviewed: 1 });
    expect(await prisma.question.count({ where: { id: { in: inserted } } })).toBe(0);
    expect((await prisma.question.findUnique({ where: { id: questionId(bank[0]) } }))?.verificationStatus).toBe(before.find((b) => b.id === questionId(bank[0]))!.verificationStatus);

    const r = await applyReviewSheet(sheet, lookup, { fileName: "t.xlsx" });
    expect(r).toMatchObject({ approved: 2, inserted: 1, rejected: 2, needsCorrection: 1, notReviewed: 1, skipped: [] });
    const after = new Map((await prisma.question.findMany({ where: { id: { in: [...bank.map(questionId), ...inserted] } } })).map((q) => [q.id, q]));
    expect(after.get(questionId(bank[0]))).toMatchObject({ verificationStatus: "VERIFIED", verificationMethod: "HUMAN_REVIEW" });
    expect(after.get(questionId(bank[1]))?.verificationStatus).toBe("REJECTED");
    expect(after.get(questionId(bank[1]))?.reviewNotes).toContain("Ambiguous");
    expect(after.get(questionId(bank[2]))?.verificationStatus).toBe("PENDING_REVIEW");
    expect(after.get(questionId(bank[3]))?.verificationStatus).toBe(before.find((b) => b.id === questionId(bank[3]))!.verificationStatus);
    expect(after.get(questionId(newApproved))).toMatchObject({ verificationStatus: "VERIFIED", verificationMethod: "HUMAN_REVIEW" });
    expect(after.has(questionId(newRejected))).toBe(false);
    expect(await prisma.reviewEvent.count({ where: { questionId: { in: [...bank.map(questionId), ...inserted] } } })).toBe(4);
    expect(await prisma.auditLog.count({ where: { action: "QUESTION_REVIEW_SHEET_IMPORT" } })).toBeGreaterThan(0);

    const again = await applyReviewSheet(sheet, lookup, { fileName: "t.xlsx" });
    expect(again).toMatchObject({ approved: 0, inserted: 0, unchanged: 4, rejected: 1 });
    expect(await prisma.reviewEvent.count({ where: { questionId: { in: [...bank.map(questionId), ...inserted] } } })).toBe(4);
  });
});
