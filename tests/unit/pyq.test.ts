import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PYQ_PAPERS, PYQ_SOURCES, loadPyqQuestions, pyqFilePath } from "@/lib/questions/pyq";
import { validateQuestion, hasErrors } from "@/lib/questions/validate";
import { loadConfigFile, lookupFromConfig } from "@/lib/server/syllabus";
import { buildReviewWorkbook, readReviewWorkbook } from "@/lib/questions/review-sheet";
import type { QuestionInput } from "@/lib/questions/types";

const cfg = loadConfigFile();
const lookup = lookupFromConfig(cfg);

describe("past-paper records", () => {
  it("every paper points at a known source, and only board papers count as verified", () => {
    const sources = new Set(PYQ_SOURCES.map((s) => s.id));
    for (const p of PYQ_PAPERS) {
      expect(sources.has(p.sourceId)).toBe(true);
      expect(p.isVerified).toBe(p.sourceId === "mppeb-mp-constable-papers");
    }
    expect(PYQ_SOURCES.every((s) => s.allowsRepublish === false)).toBe(true);
  });

  it("the exam config keeps the 40 / 30 / 30 sections and positive topic weights", () => {
    expect(cfg.sections.map((s) => s.questions)).toEqual([40, 30, 30]);
    for (const s of cfg.syllabus) for (const t of s.topics) expect(t.weight).toBeGreaterThan(0);
  });
});

const sample: QuestionInput = {
  subjectId: "gk-reasoning", topicId: "gk-mp", skillKey: "gk-mp", language: "EN",
  stem: "Out of the four dams across river Chambal the first one was", stemHi: "चंबल नदी के चार बांधों में पहला था",
  options: [{ key: "A", text: "Indira Sagar" }, { key: "B", text: "Gandhi Sagar" }, { key: "C", text: "Jawahar Sagar" }, { key: "D", text: "Rana Pratap Sagar" }],
  correctOption: "B", explanation: "The first of the four Chambal dams is Gandhi Sagar (1960).", difficulty: "MEDIUM", difficultyBasis: "default",
  expectedTimeSec: 30, origin: "OFFICIAL_PREVIOUS_YEAR", isSynthetic: false, sourceId: "mppeb-mp-constable-papers",
  sourceRef: "MP Police Constable 2016, 1 Aug, shift 1, Q24", paperId: "mpc-2016-08-01-s1", verificationStatus: "PENDING_REVIEW",
  verificationMethod: "NONE", reviewNotes: "Official key says A, but the correct answer is B (see explanation). We use B.",
};

describe("past-paper review sheet", () => {
  it("shows the paper and our check notes, and still reads back the decision", async () => {
    const bytes = await buildReviewWorkbook([sample], cfg, { title: "test" });
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes as unknown as ArrayBuffer);
    const ws = wb.getWorksheet("Questions")!;
    const headers = (ws.getRow(1).values as unknown[]).slice(1);
    expect(headers).toContain("Paper and question");
    expect(headers).toContain("Our check notes");
    ws.getCell(2, headers.indexOf("Decision") + 1).value = "Approve";
    const sheet = await readReviewWorkbook(Buffer.from(await wb.xlsx.writeBuffer()));
    expect(sheet.rows[0]).toMatchObject({ decision: "APPROVE", problem: null });
    expect(sheet.rows[0].question?.paperId).toBe("mpc-2016-08-01-s1");
  });
});

describe.skipIf(!existsSync(pyqFilePath()))("checked past-paper file (only where the file is present)", () => {
  const qs = loadPyqQuestions();
  it("has no invalid questions and nothing is pre-approved", () => {
    const papers = new Set(PYQ_PAPERS.map((p) => p.id));
    for (const q of qs) {
      const issues = validateQuestion(q, lookup);
      expect(hasErrors(issues), `${q.sourceRef}: ${issues.map((i) => i.code).join(",")}`).toBe(false);
      expect(q.verificationStatus).toBe("PENDING_REVIEW");
      expect(papers.has(q.paperId!)).toBe(true);
    }
  });
  it("never calls an unkeyed answer an official key", () => {
    for (const q of qs.filter((x) => x.sourceId === "adda247-mp-constable-2025")) {
      expect(q.origin).toBe("SOURCE_MATERIAL");
      expect(q.verificationMethod).toBe("NONE");
    }
  });
});
