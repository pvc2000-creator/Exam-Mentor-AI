import path from "node:path";
import { describe, expect, it } from "vitest";
import { isStructuredStem, limitDirectQuestions } from "@/lib/engine/question-format";
import { loadConfigFile, lookupFromConfig } from "@/lib/server/syllabus";
import { examAuthoredFile, examAuthoredQuestions } from "@/lib/questions/exam-bank";
import { applyBankFixes } from "@/lib/questions/bank-fixes";
import { questionFingerprint, questionIdFromFingerprint } from "@/lib/questions/fingerprint";

describe("question format", () => {
  it("tells structured stems from direct ones", () => {
    expect(isStructuredStem("Consider the following statements: 1. ... How many of the statements given above are correct?")).toBe(true);
    expect(isStructuredStem("Match List-I with List-II. ... Select the correct code.")).toBe(true);
    expect(isStructuredStem("Which river joins the Ganga at Prayagraj?")).toBe(false);
  });

  it("swaps extra direct questions for structured ones in the same section and keeps re-tests", () => {
    const pool = [
      { id: "d1", topicId: "t1", subjectId: "s", direct: true }, { id: "d2", topicId: "t1", subjectId: "s", direct: true },
      { id: "d3", topicId: "t2", subjectId: "s", direct: true }, { id: "x1", topicId: "t2", subjectId: "s", direct: false },
      { id: "x2", topicId: "t1", subjectId: "s", direct: false },
    ];
    const sel = [{ questionId: "d1", topicId: "t1", slotCategory: "MISTAKE_RETEST" }, { questionId: "d2", topicId: "t1" }, { questionId: "d3", topicId: "t2" }];
    const r = limitDirectQuestions(sel, pool, [{ subjectId: "s", questions: 4 }], 0.25);
    expect(r.swapped).toBe(2);
    expect(r.selected.map((s) => s.questionId)).toEqual(["d1", "x2", "x1"]);
    expect(r.direct).toBe(1);
  });

  it("a full UPPSC mock gets at most 13% direct questions from the current bank, even if direct ones are drawn first", () => {
    const cfg = loadConfigFile(path.join(process.cwd(), "data/exam-config/uppsc-pcs-prelims-2027.json"));
    const lk = lookupFromConfig(cfg);
    const qs = applyBankFixes(examAuthoredQuestions(examAuthoredFile("authored-uppsc.json"), (id) => lk.subjectOfTopic(id)));
    const pool = qs.map((q) => ({ id: q.id ?? questionIdFromFingerprint(questionFingerprint(q)), topicId: q.topicId, subjectId: q.subjectId, direct: !isStructuredStem(q.stem) }));
    const worst = cfg.sections.flatMap((s) => pool.filter((q) => q.subjectId === s.subjectId).sort((a, b) => Number(b.direct) - Number(a.direct)).slice(0, s.questions))
      .map((q) => ({ questionId: q.id, topicId: q.topicId }));
    expect(worst).toHaveLength(150);
    const r = limitDirectQuestions(worst, pool, cfg.sections, cfg.pattern.maxDirectShare!);
    expect(r.selected).toHaveLength(150);
    expect(new Set(r.selected.map((s) => s.questionId)).size).toBe(150);
    expect(r.direct).toBeLessThanOrEqual(20);
  });
});
