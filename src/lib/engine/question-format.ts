/**
 * Question format: "direct" (one fact, one line) or "structured" (statements, pairs, match the list,
 * assertion-reason, sequence). Some papers fix the mix: UPPSC 2026 had only about 13% direct questions,
 * so a full mock caps the direct share (pattern.maxDirectShare in the exam config).
 */
const STRUCTURED = /How many of the|Which of the statements given above|Which of the above|Statement-I:|Assertion \(A\)|Select the correct code|Consider the following|chronological|List-I|correct order|Arrange/i;

export function isStructuredStem(stem: string): boolean {
  return STRUCTURED.test(stem);
}

export interface FormatCandidate { id: string; topicId: string; subjectId: string; direct: boolean }

/**
 * Swaps direct questions beyond each section's cap (round(section size × share)) for unused structured
 * questions from the same section, same topic first. Re-tests of the student's own mistakes are never
 * swapped. If a section runs out of structured questions, the rest stay direct. Pure and deterministic.
 */
export function limitDirectQuestions<T extends { questionId: string; topicId: string; slotCategory?: string }>(
  selected: T[],
  pool: FormatCandidate[],
  sections: Array<{ subjectId: string; questions: number }>,
  share: number,
  rank: (id: string) => number = () => 0,
): { selected: T[]; direct: number; swapped: number } {
  const byId = new Map(pool.map((q) => [q.id, q]));
  const used = new Set(selected.map((s) => s.questionId));
  const out = [...selected];
  let swapped = 0;
  for (const sec of sections) {
    const cap = Math.round(sec.questions * share);
    const idx = out.map((s, i) => [s, i] as const).filter(([s]) => byId.get(s.questionId)?.subjectId === sec.subjectId);
    const direct = idx.filter(([s]) => byId.get(s.questionId)?.direct);
    let over = direct.length - cap;
    if (over <= 0) continue;
    const spare = pool
      .filter((q) => q.subjectId === sec.subjectId && !q.direct && !used.has(q.id))
      .sort((a, b) => rank(a.id) - rank(b.id) || (a.id < b.id ? -1 : 1));
    // swap the later direct picks first, keeping mistake re-tests
    for (const [s, i] of [...direct].reverse()) {
      if (over <= 0 || !spare.length) break;
      if (s.slotCategory === "MISTAKE_RETEST") continue;
      const k = Math.max(0, spare.findIndex((q) => q.topicId === s.topicId));
      const [rep] = spare.splice(k, 1);
      used.add(rep.id);
      out[i] = { ...s, questionId: rep.id, topicId: rep.topicId };
      over--; swapped++;
    }
  }
  return { selected: out, direct: out.filter((s) => byId.get(s.questionId)?.direct).length, swapped };
}
