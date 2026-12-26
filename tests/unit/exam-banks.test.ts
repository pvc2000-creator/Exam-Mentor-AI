import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfigFile, lookupFromConfig, EXAM_CONFIG_FILES } from "@/lib/server/syllabus";
import { examAuthoredFile, examAuthoredQuestions } from "@/lib/questions/exam-bank";
import { validateQuestion } from "@/lib/questions/validate";
import { questionFingerprint } from "@/lib/questions/fingerprint";
import { applyBankFixes, loadBankFixes } from "@/lib/questions/bank-fixes";
import { allocateMock } from "@/lib/engine/allocation";
import { selectQuestions, type CandidateQuestion } from "@/lib/engine/selection";
import { DEFAULT_POLICY } from "@/lib/engine/policy";
import { STRATEGIES } from "@/lib/coach";
import { EXAMS } from "@/lib/exams";

const now = new Date("2026-12-25T00:00:00Z");
const exams = EXAM_CONFIG_FILES.filter((f) => f.authored).map((f) => {
  const cfg = loadConfigFile(path.join(process.cwd(), "data/exam-config", f.config));
  const lookup = lookupFromConfig(cfg);
  const file = examAuthoredFile(f.authored!);
  return { f, cfg, lookup, file, questions: applyBankFixes(examAuthoredQuestions(file, (id) => lookup.subjectOfTopic(id))) };
});

describe("exam banks for UPSC, MPPSC, UPPSC, Railways and Banking", () => {
  it("covers every exam in the picker with a config, and all are open", () => {
    const codes = new Set([loadConfigFile().examCode, ...exams.map((e) => e.cfg.examCode)]);
    for (const e of EXAMS) {
      expect(codes.has(e.code)).toBe(true);
      expect(e.open).toBe(true);
    }
  });

  it.each(exams.map((e) => [e.cfg.examCode, e] as const))("%s: questions pass the importer's checks with no warnings", (_code, e) => {
    expect(e.file.meta.examCode).toBe(e.cfg.examCode);
    for (const q of e.questions) expect(validateQuestion(q, e.lookup, e.cfg.pattern.optionsPerQuestion), q.stem).toEqual([]);
  });

  it("no two questions across the exams share a fingerprint (the importer would drop the second)", () => {
    const fps = exams.flatMap((e) => e.questions.map((q) => questionFingerprint(q)));
    expect(new Set(fps).size).toBe(fps.length);
  });

  it.each(exams.map((e) => [e.cfg.examCode, e] as const))("%s: a full-length mock fills every section", (_code, e) => {
    const topics = e.cfg.syllabus.flatMap((s) => s.topics.map((t) => ({ id: t.id, subjectId: s.id, name: t.name, weight: t.weight })));
    const slots = allocateMock({ type: "FULL_LENGTH", totalQuestions: e.cfg.pattern.totalQuestions, topics, profiles: new Map(), policy: DEFAULT_POLICY, now, sections: e.cfg.sections.map((s) => ({ subjectId: s.subjectId, questions: s.questions })) });
    const pool: CandidateQuestion[] = e.questions.map((q, i) => ({ id: `q${i}`, topicId: q.topicId, subtopicId: q.subtopicId ?? null, subjectId: q.subjectId, skillKey: q.skillKey, difficulty: q.difficulty }));
    const topicSubject = new Map(topics.map((t) => [t.id, t.subjectId] as [string, string]));
    const r = selectQuestions({ slots, pool, exposure: new Map(), wrongSkills: new Set(), topicStates: new Map(), policy: DEFAULT_POLICY, seed: 11, now, topicSubject });
    expect(r.selected).toHaveLength(e.cfg.pattern.totalQuestions);
    const bySubject = new Map<string, number>();
    for (const s of r.selected) bySubject.set(topicSubject.get(s.topicId)!, (bySubject.get(topicSubject.get(s.topicId)!) ?? 0) + 1);
    for (const sec of e.cfg.sections) expect(bySubject.get(sec.subjectId), sec.subjectId).toBe(sec.questions);
  });

  it.each(exams.map((e) => [e.cfg.examCode, e] as const))("%s: the coach's strategy matches the config's paper", (_code, e) => {
    const s = STRATEGIES.find((x) => x.code === e.cfg.examCode)!;
    expect(s.questions).toBe(e.cfg.pattern.totalQuestions);
    expect(s.options).toBe(e.cfg.pattern.optionsPerQuestion);
    expect(s.marking.correct).toBeCloseTo(e.cfg.pattern.marking.correct);
    expect(s.marking.incorrect).toBeCloseTo(e.cfg.pattern.marking.incorrect);
  });
});

describe("quality fixes (data/bank-fixes)", () => {
  const bf = loadBankFixes();
  it("each fix has a valid answer key, distinct options and keeps a q_ id", () => {
    expect(bf.fixes.size).toBeGreaterThan(0);
    for (const f of bf.fixes.values()) {
      expect(f.id).toMatch(/^q_[0-9a-f]{20}$/);
      const keys = f.options.map((o) => o.key);
      expect(keys).toContain(f.correctOption);
      expect(new Set(f.options.map((o) => o.text)).size).toBe(f.options.length);
      expect(f.explanation.length).toBeGreaterThan(10);
    }
  });
  it("no question is both fixed and retired", () => {
    for (const id of bf.retire.keys()) expect(bf.fixes.has(id)).toBe(false);
  });
  it("a fixed question keeps its id after the content changes", () => {
    const e = exams.find((x) => x.cfg.examCode === "RAILWAYS")!;
    const fixed = e.questions.find((q) => q.id === "q_87163aaaeec6a54154d1");
    expect(fixed?.options.find((o) => o.key === fixed.correctOption)?.text).toBe("Godavari");
  });
});
