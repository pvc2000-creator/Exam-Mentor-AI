import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { buildReviewWorkbook, readReviewWorkbook, parseDecision, questionId } from "@/lib/questions/review-sheet";
import { authoredQuestions } from "@/lib/questions/bank";
import { loadConfigFile, lookupFromConfig } from "@/lib/server/syllabus";

const cfg = loadConfigFile();
const lookup = lookupFromConfig(cfg);
const gk = authoredQuestions((t) => lookup.subjectOfTopic(t)).filter((q) => q.topicId.startsWith("gk-")).slice(0, 6);

async function edit(bytes: Buffer, fn: (ws: ExcelJS.Worksheet, col: (h: string) => number, wb: ExcelJS.Workbook) => void) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(bytes as unknown as ArrayBuffer);
  const ws = wb.getWorksheet("Questions")!;
  const headers = (ws.getRow(1).values as unknown[]).map((v) => String(v ?? ""));
  fn(ws, (h) => headers.indexOf(h), wb);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

describe("reviewer spreadsheet", () => {
  it("parses decisions leniently and rejects unknown words", () => {
    expect(parseDecision("Approve")).toBe("APPROVE");
    expect(parseDecision(" approved ")).toBe("APPROVE");
    expect(parseDecision("REJECT")).toBe("REJECT");
    expect(parseDecision("Needs correction")).toBe("NEEDS_CORRECTION");
    expect(parseDecision("")).toBeNull();
    expect(parseDecision("maybe")).toBe("INVALID");
  });

  it("round-trips decisions, comments and the reviewer name", async () => {
    const bytes = await buildReviewWorkbook(gk, cfg, { title: "t" });
    const reviewed = await edit(bytes, (ws, col, wb) => {
      ws.getCell(2, col("Decision")).value = "Approve";
      ws.getCell(3, col("Decision")).value = "Reject";
      ws.getCell(3, col("Reviewer comment")).value = "Two options are correct";
      ws.getCell(4, col("Decision")).value = "Needs correction";
      ws.getCell(6, col("Decision")).value = "perhaps";
      wb.getWorksheet("How to review")!.getRow(5).getCell(2).value = "R. Sharma";
    });
    const sheet = await readReviewWorkbook(reviewed);
    expect(sheet.reviewer).toBe("R. Sharma");
    expect(sheet.rows).toHaveLength(gk.length);
    expect(sheet.rows.map((r) => r.decision)).toEqual(["APPROVE", "REJECT", "NEEDS_CORRECTION", null, null, null]);
    expect(sheet.rows[1].comment).toBe("Two options are correct");
    expect(sheet.rows[4].problem).toMatch(/not Approve/);
    expect(sheet.rows[0].id).toBe(questionId(gk[0]));
    expect(sheet.rows[0].question?.stem).toBe(gk[0].stem);
    expect(sheet.rows[0].problem).toBeNull();
  });

  it("refuses to approve a row whose question or answer was edited in the sheet", async () => {
    const bytes = await buildReviewWorkbook(gk, cfg, { title: "t" });
    const reviewed = await edit(bytes, (ws, col) => {
      ws.getCell(2, col("Decision")).value = "Approve";
      ws.getCell(2, col("Correct answer")).value = "B) something else";
      ws.getCell(3, col("Decision")).value = "Reject";
      ws.getCell(3, col("Question (English)")).value = "Edited stem";
    });
    const sheet = await readReviewWorkbook(reviewed);
    expect(sheet.rows[0].problem).toMatch(/Edited in the sheet \(Correct answer\)/);
    expect(sheet.rows[1].problem).toBeNull(); // rejecting an edited row is fine
  });

  it("still reads the sheet after rows are sorted or deleted", async () => {
    const bytes = await buildReviewWorkbook(gk, cfg, { title: "t" });
    const reviewed = await edit(bytes, (ws, col) => {
      ws.spliceRows(2, 2);
      ws.getCell(2, col("Decision")).value = "Approve";
    });
    const sheet = await readReviewWorkbook(reviewed);
    expect(sheet.rows).toHaveLength(gk.length - 2);
    expect(sheet.rows[0].id).toBe(questionId(gk[2]));
    expect(sheet.rows[0].decision).toBe("APPROVE");
    expect(sheet.rows[0].problem).toBeNull();
  });

  it("puts a Hindi-only question under the Hindi columns and leaves English empty", async () => {
    const hi = { ...gk[0], language: "HI" as const, stem: "मध्य प्रदेश की राजधानी क्या है?", stemHi: null, explanation: "भोपाल मध्य प्रदेश की राजधानी है।", explanationHi: null };
    const bytes = await buildReviewWorkbook([hi], cfg, { title: "t" });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes as unknown as ArrayBuffer);
    const ws = wb.getWorksheet("Questions")!;
    const headers = (ws.getRow(1).values as unknown[]).map((v) => String(v ?? ""));
    const cell = (h: string) => String(ws.getCell(2, headers.indexOf(h)).value ?? "");
    expect(cell("Question (English)")).toBe("");
    expect(cell("Question (Hindi)")).toBe(hi.stem);
    expect(cell("Explanation (English)")).toBe("");
    expect(cell("Explanation (Hindi)")).toBe(hi.explanation);
    const reviewed = await edit(bytes, (w, col) => { w.getCell(2, col("Decision")).value = "Approve"; });
    const sheet = await readReviewWorkbook(reviewed);
    expect(sheet.rows[0].decision).toBe("APPROVE");
    expect(sheet.rows[0].problem).toBeNull();
  });
});
