/**
 * Reviewer spreadsheet: questions go out as an .xlsx file with a Decision column (Approve / Reject /
 * Needs correction) and a comment column, and come back in the same file. Pure code (no database).
 *
 * Each row's full question record travels in a hidden "_data" sheet. On import the record's fingerprint
 * must match the row's Question ID, and the visible question, options, answer and explanations must still
 * match the record. A row whose visible text was edited is never approved: it comes back as "edited", so a
 * question goes into the bank only in exactly the form the reviewer saw.
 */
import ExcelJS from "exceljs";
import type { ExamConfig } from "../exam-config";
import { questionFingerprint, questionIdFromFingerprint } from "./fingerprint";
import type { QuestionInput, Verification } from "./types";

export const DECISIONS = ["Approve", "Reject", "Needs correction"] as const;
export type Decision = "APPROVE" | "REJECT" | "NEEDS_CORRECTION";

export interface SheetQuestion extends QuestionInput {
  /** Status in the database at export time, when exported from a database. */
  currentStatus?: Verification;
}

export interface ReviewRow {
  row: number; // spreadsheet row number, for messages
  id: string;
  decision: Decision | null;
  comment: string | null;
  question: QuestionInput | null; // null when the hidden record is missing (e.g. a CSV round trip)
  problem: string | null; // set when the row cannot be used as the reviewer marked it
}

export interface ReviewSheet {
  reviewer: string | null;
  exportedAt: string | null;
  rows: ReviewRow[];
}

const ORIGIN_LABEL: Record<QuestionInput["origin"], string> = {
  OFFICIAL_PREVIOUS_YEAR: "Official previous-year paper",
  SOURCE_MATERIAL: "From source material",
  SYNTHETIC_TEMPLATE: "Practice question, answer computed by code",
  AI_AUTHORED: "Practice question written by AI, needs checking",
  HUMAN_AUTHORED: "Practice question written by a person",
};

const STATUS_LABEL: Record<Verification, string> = {
  VERIFIED: "Verified",
  PROVISIONAL: "Provisional (not yet reviewed)",
  PENDING_REVIEW: "Waiting for review",
  REJECTED: "Rejected",
};

export function questionId(q: Pick<QuestionInput, "stem" | "options" | "correctOption">) {
  return questionIdFromFingerprint(questionFingerprint(q));
}

/** The text a reviewer reads for each question. Import compares these to detect edits. */
function visibleContent(q: QuestionInput, optionCount: number) {
  const opt = (i: number) => {
    const o = q.options[i];
    if (!o) return "";
    return o.textHi && o.textHi !== o.text ? `${o.text}\n${o.textHi}` : o.text;
  };
  const correct = q.options.find((o) => o.key === q.correctOption);
  // A Hindi-only question keeps its text in `stem`; show it under Hindi and leave English empty
  // so the English columns never repeat Hindi text.
  const hindiOnly = q.language === "HI" && (!q.stemHi || q.stemHi === q.stem);
  if (hindiOnly) {
    return {
      "Question (English)": "",
      "Question (Hindi)": q.stem,
      ...Object.fromEntries(Array.from({ length: optionCount }, (_, i) => [`Option ${"ABCDEF"[i]}`, q.options[i]?.text ?? ""])),
      "Correct answer": correct ? `${correct.key}) ${correct.text}` : q.correctOption,
      "Explanation (English)": "",
      "Explanation (Hindi)": q.explanation ?? "",
    } as Record<string, string>;
  }
  return {
    "Question (English)": q.stem,
    "Question (Hindi)": q.stemHi ?? "",
    ...Object.fromEntries(Array.from({ length: optionCount }, (_, i) => [`Option ${"ABCDEF"[i]}`, opt(i)])),
    "Correct answer": correct ? `${correct.key}) ${correct.text}` : q.correctOption,
    "Explanation (English)": q.explanation ?? "",
    "Explanation (Hindi)": q.explanationHi ?? "",
  } as Record<string, string>;
}

const clean = (v: string) => v.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").trim();

function cellText(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "object") {
    if ("richText" in v && Array.isArray(v.richText)) return v.richText.map((r) => r.text).join("");
    if ("text" in v && typeof v.text === "string") return v.text;
    if ("result" in v && v.result !== undefined && v.result !== null) return String(v.result);
  }
  return String(v);
}

export function parseDecision(raw: string): Decision | null | "INVALID" {
  const s = raw.trim().toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ");
  if (!s) return null;
  if (["approve", "approved", "yes", "ok", "accept", "accepted"].includes(s)) return "APPROVE";
  if (["reject", "rejected", "no", "delete", "remove"].includes(s)) return "REJECT";
  if (["needs correction", "need correction", "correction", "fix", "needs fix", "edit", "change"].includes(s)) return "NEEDS_CORRECTION";
  return "INVALID";
}

function syllabusNames(cfg: ExamConfig) {
  const names = new Map<string, string>();
  const subjectOfTopic = new Map<string, string>();
  for (const s of cfg.syllabus) {
    names.set(s.id, s.name);
    for (const t of s.topics) {
      names.set(t.id, t.name);
      subjectOfTopic.set(t.id, s.name);
      for (const st of t.subtopics) names.set(st.id, st.name);
    }
  }
  return { names, subjectOfTopic };
}

const BASE_HEADERS = ["Question ID", "Subject", "Topic", "Subtopic", "Difficulty"];
const TAIL_HEADERS = ["Type", "Current status", "Decision", "Reviewer comment"];
const PAPER_HEADERS = ["Paper and question", "Our check notes"];

/** Builds the reviewer workbook. Returns the .xlsx bytes. */
export async function buildReviewWorkbook(
  questions: SheetQuestion[],
  cfg: ExamConfig,
  meta: { title: string; exportedAt?: Date },
): Promise<Buffer> {
  const { names, subjectOfTopic } = syllabusNames(cfg);
  const optionCount = Math.max(4, ...questions.map((q) => q.options.length));
  const contentHeaders = Object.keys(visibleContent(questions[0] ?? ({ options: [] } as unknown as QuestionInput), optionCount));
  // Past-paper questions also show where they came from and our own check notes (never compared on import).
  const hasPapers = questions.some((q) => q.paperId);
  const paperHeaders = hasPapers ? PAPER_HEADERS : [];
  const headers = [...BASE_HEADERS, ...contentHeaders, ...paperHeaders, ...TAIL_HEADERS];
  const exportedAt = (meta.exportedAt ?? new Date()).toISOString();

  const wb = new ExcelJS.Workbook();
  wb.creator = "ExamMentor AI";
  wb.created = new Date(exportedAt);

  // 1. Instructions
  const info = wb.addWorksheet("How to review");
  info.getColumn(1).width = 26;
  info.getColumn(2).width = 100;
  const lines: Array<[string, string]> = [
    [meta.title, ""],
    ["Exam", `${cfg.examName} (${cfg.cycle})`],
    ["Questions in this file", String(questions.length)],
    ["Exported", exportedAt.slice(0, 10)],
    ["Reviewer name", ""],
    ["", ""],
    ["What to check", "Is the question clear and correct? Is the marked answer the only correct option? Is the Hindi text a faithful translation? Is the explanation right?"],
    ["Decision column", "Pick one from the drop-down: Approve, Reject, or Needs correction. Leave it empty if you have not reviewed the row yet."],
    ["Approve", "The question is correct as shown. Only approved questions are used in mock tests."],
    ["Reject", "The question should not be used. Please say why in the comment column."],
    ["Needs correction", "Something is wrong but the question is worth keeping. Write the correction in the comment column (for example: correct answer is C; Hindi option B should read ...). It stays out of mock tests until it is fixed and reviewed again."],
    ["Please do not", "Edit the question, option, answer or explanation cells, or the Question ID. Put every correction in the comment column instead. Rows whose text was edited are not approved."],
    ["Sorting and filtering", "Fine to use. You can also delete rows you did not review; they are simply left as they are."],
    ["Type column", "Shows where the question came from. None of these are official previous-year questions unless the Type says so."],
    ...(hasPapers
      ? ([
          ["Past-paper questions", "\"Paper and question\" says which paper and question number it is. \"Our check notes\" says whether our answer matches the official key, or why it needs a careful look (for example: no official key, the official key looks wrong, or the fact may be out of date). Please read these notes before you approve."],
        ] as Array<[string, string]>)
      : []),
  ];
  lines.forEach(([a, b], i) => {
    const r = info.getRow(i + 1);
    r.getCell(1).value = a;
    r.getCell(2).value = b;
    r.getCell(1).font = { bold: true };
    r.getCell(2).alignment = { wrapText: true, vertical: "top" };
  });
  info.getRow(1).getCell(1).font = { bold: true, size: 14 };
  const nameCell = info.getRow(5).getCell(2);
  nameCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF2CC" } };
  nameCell.border = { bottom: { style: "thin" } };

  // 2. Questions
  const ws = wb.addWorksheet("Questions", { views: [{ state: "frozen", xSplit: 1, ySplit: 1 }] });
  ws.columns = headers.map((h) => ({
    header: h,
    key: h,
    width: h === "Question ID" ? 25 : h.startsWith("Question (") || h.startsWith("Explanation") ? 50 : h.startsWith("Option") || h === "Correct answer" ? 24 : h === "Reviewer comment" || h === "Our check notes" ? 45 : h === "Paper and question" ? 28 : h === "Type" ? 30 : 18,
  }));
  for (const q of questions) {
    const row = ws.addRow({
      "Question ID": questionId(q),
      Subject: subjectOfTopic.get(q.topicId) ?? q.subjectId,
      Topic: names.get(q.topicId) ?? q.topicId,
      Subtopic: q.subtopicId ? (names.get(q.subtopicId) ?? q.subtopicId) : "",
      Difficulty: q.difficulty[0] + q.difficulty.slice(1).toLowerCase(),
      ...visibleContent(q, optionCount),
      ...(hasPapers ? { "Paper and question": q.sourceRef ?? "", "Our check notes": q.reviewNotes ?? "" } : {}),
      Type: ORIGIN_LABEL[q.origin],
      "Current status": STATUS_LABEL[q.currentStatus ?? q.verificationStatus],
      Decision: "",
      "Reviewer comment": "",
    });
    row.alignment = { wrapText: true, vertical: "top" };
  }
  const header = ws.getRow(1);
  header.font = { bold: true };
  header.alignment = { wrapText: true, vertical: "middle" };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD9E1F2" } };
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
  const decisionCol = headers.indexOf("Decision") + 1;
  const commentCol = headers.indexOf("Reviewer comment") + 1;
  for (let r = 2; r <= questions.length + 1; r++) {
    const d = ws.getCell(r, decisionCol);
    d.dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: [`"${DECISIONS.join(",")}"`],
      showErrorMessage: true,
      errorTitle: "Decision",
      error: "Choose Approve, Reject or Needs correction.",
    };
    for (const c of [d, ws.getCell(r, commentCol)]) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF2CC" } };
  }
  ws.getCell(1, decisionCol).fill = ws.getCell(1, commentCol).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFD966" } };
  const ref = `${ws.getColumn(decisionCol).letter}2:${ws.getColumn(decisionCol).letter}${questions.length + 1}`;
  ws.addConditionalFormatting({
    ref,
    rules: [
      { type: "containsText", operator: "containsText", text: "Approve", priority: 1, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFC6EFCE" } } } },
      { type: "containsText", operator: "containsText", text: "Reject", priority: 2, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFFC7CE" } } } },
      { type: "containsText", operator: "containsText", text: "Needs", priority: 3, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFFEB9C" } } } },
    ],
  });

  // 3. Hidden full records, used by the importer.
  const data = wb.addWorksheet("_data", { state: "hidden" });
  data.addRow(["Question ID", "Record", "Exported at"]);
  for (const q of questions) {
    const { currentStatus: _ignored, ...record } = q;
    data.addRow([questionId(q), JSON.stringify(record), exportedAt]);
  }

  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** Reads a reviewed workbook. Never throws for a bad row: the row carries a `problem` instead. */
export async function readReviewWorkbook(bytes: Buffer | ArrayBuffer): Promise<ReviewSheet> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(bytes as ArrayBuffer);
  const ws = wb.getWorksheet("Questions") ?? wb.worksheets.find((w) => w.name !== "_data" && w.name !== "How to review");
  if (!ws) throw new Error('No "Questions" sheet in this file.');

  const col = new Map<string, number>();
  ws.getRow(1).eachCell((c, n) => col.set(clean(cellText(c.value)), n));
  for (const h of ["Question ID", "Decision"]) if (!col.has(h)) throw new Error(`The Questions sheet has no "${h}" column.`);

  const records = new Map<string, QuestionInput>();
  let exportedAt: string | null = null;
  const data = wb.getWorksheet("_data");
  data?.eachRow((r, n) => {
    if (n === 1) return;
    const id = cellText(r.getCell(1).value).trim();
    try {
      records.set(id, JSON.parse(cellText(r.getCell(2).value)) as QuestionInput);
    } catch {
      /* a damaged record is reported per row below */
    }
    exportedAt ??= cellText(r.getCell(3).value) || null;
  });
  const reviewerRaw = wb.getWorksheet("How to review")?.getRow(5).getCell(2).value;
  const reviewer = clean(cellText(reviewerRaw ?? "")) || null;

  const rows: ReviewRow[] = [];
  const seen = new Set<string>();
  ws.eachRow((r, n) => {
    if (n === 1) return;
    const get = (h: string) => (col.has(h) ? clean(cellText(r.getCell(col.get(h)!).value)) : "");
    const id = get("Question ID");
    if (!id) return;
    const parsed = parseDecision(get("Decision"));
    const comment = get("Reviewer comment") || null;
    const row: ReviewRow = { row: n, id, decision: parsed === "INVALID" ? null : parsed, comment, question: null, problem: null };
    if (parsed === "INVALID") row.problem = `Decision "${get("Decision")}" is not Approve, Reject or Needs correction.`;
    if (seen.has(id)) row.problem = "This Question ID appears more than once in the sheet.";
    seen.add(id);

    const q = records.get(id) ?? null;
    if (q) {
      if (questionId(q) !== id) {
        row.problem ??= "The hidden question record does not match this Question ID.";
      } else {
        row.question = q;
        const optionCount = [..."ABCDEF"].filter((k) => col.has(`Option ${k}`)).length;
        const expected = visibleContent(q, optionCount);
        const edited = Object.entries(expected).filter(([h, v]) => col.has(h) && get(h) !== clean(v)).map(([h]) => h);
        if (edited.length && row.decision === "APPROVE") row.problem = `Edited in the sheet (${edited.join(", ")}), so it was not approved. Put corrections in the comment column.`;
      }
    }
    rows.push(row);
  });
  return { reviewer, exportedAt, rows };
}
