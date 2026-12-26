import { describe, expect, it } from "vitest";
import { groupSets, keepSetsTogether, setTagOf, type SetTag } from "../../src/lib/engine/question-sets";

type S = { questionId: string; topicId: string; slotCategory: string; reason: string; previouslySeen: boolean };
const sel = (id: string, topicId: string, slotCategory = "COVERAGE"): S => ({ questionId: id, topicId, slotCategory, reason: "r", previouslySeen: false });

// Reasoning: two puzzle sets of 5 (p1-*, p2-*) and 10 single questions; maths: 5 single questions.
const pool = [
  ...[1, 2, 3, 4, 5].map((i) => ({ id: `p1-${i}`, topicId: "puz", subjectId: "rsn" })),
  ...[1, 2, 3, 4, 5].map((i) => ({ id: `p2-${i}`, topicId: "puz", subjectId: "rsn" })),
  ...Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, topicId: "syl", subjectId: "rsn" })),
  ...Array.from({ length: 5 }, (_, i) => ({ id: `m${i}`, topicId: "num", subjectId: "qa" })),
];
const tags = new Map<string, SetTag>();
for (const q of pool) {
  const m = /^p(\d)-(\d)$/.exec(q.id);
  if (m) tags.set(q.id, setTagOf(`Directions: ... [Puzzle set ${m[1]}, question ${m[2]} of 5] Who sits ...`, q.topicId)!);
}
const opts = { rank: (id: string) => id.charCodeAt(id.length - 1), seen: () => false, make: (b: S, q: { id: string; topicId: string }, reason: string, previouslySeen: boolean) => ({ ...b, questionId: q.id, topicId: q.topicId, reason, previouslySeen }) };

describe("puzzle and data sets in a mock", () => {
  it("reads the set tag from a stem", () => {
    expect(setTagOf("[Data set 8, question 3 of 5] The table shows", "di")).toEqual({ key: "di|Data set 8", label: "Data set 8", position: 3, size: 5 });
    expect(setTagOf("What is 2 + 2?", "x")).toBeNull();
  });

  it("completes a set that appears once and keeps each subject's seats", () => {
    const selected = [sel("p1-3", "puz"), sel("r0", "syl"), sel("r1", "syl"), sel("r2", "syl"), sel("r3", "syl"), sel("r4", "syl"), sel("r5", "syl"), sel("r6", "syl"), sel("r7", "syl"), sel("r8", "syl"), sel("m0", "num"), sel("m1", "num")];
    const out = keepSetsTogether(selected, pool, tags, opts);
    expect(out).toHaveLength(selected.length);
    expect(out.filter((s) => s.questionId.startsWith("p1-")).map((s) => s.questionId).sort()).toEqual(["p1-1", "p1-2", "p1-3", "p1-4", "p1-5"]);
    expect(out.filter((s) => s.questionId.startsWith("m"))).toHaveLength(2);
    expect(new Set(out.map((s) => s.questionId)).size).toBe(out.length);
  });

  it("keeps sets to half of a subject's seats and fills the rest with single questions", () => {
    const selected = [sel("p1-1", "puz"), sel("p2-4", "puz"), sel("r0", "syl"), sel("r1", "syl"), sel("r2", "syl"), sel("r3", "syl"), sel("r4", "syl"), sel("r5", "syl"), sel("r6", "syl"), sel("r7", "syl")];
    const out = keepSetsTogether(selected, pool, tags, opts);
    expect(out).toHaveLength(10);
    const setIds = out.filter((s) => tags.has(s.questionId)).map((s) => s.questionId);
    expect(setIds).toHaveLength(5);
    expect(setIds.every((id) => id.startsWith("p1-"))).toBe(true);
  });

  it("drops a set that is no longer whole", () => {
    const partial = pool.filter((q) => q.id !== "p2-2");
    const selected = [sel("p2-3", "puz"), sel("r0", "syl"), sel("r1", "syl")];
    const out = keepSetsTogether(selected, partial, tags, opts);
    expect(out).toHaveLength(3);
    expect(out.some((s) => s.questionId.startsWith("p2-"))).toBe(false);
  });

  it("topic practice on a set-only topic shows whole sets", () => {
    const only = pool.filter((q) => q.topicId === "puz");
    const selected = ["p1-1", "p1-4", "p2-2", "p2-5", "p1-2", "p2-1", "p1-5", "p2-3", "p1-3", "p2-4"].map((id) => sel(id, "puz"));
    const out = keepSetsTogether(selected.slice(0, 6).concat(selected.slice(6)), only, tags, opts);
    expect(out.map((s) => s.questionId).sort()).toEqual(only.map((q) => q.id).sort());
  });

  it("groups a set's questions together and in order", () => {
    const ordered = [sel("r0", "syl"), sel("p1-4", "puz"), sel("m0", "num"), sel("p1-1", "puz"), sel("p1-2", "puz"), sel("r1", "syl"), sel("p1-5", "puz"), sel("p1-3", "puz")];
    expect(groupSets(ordered, tags).map((s) => s.questionId)).toEqual(["r0", "p1-1", "p1-2", "p1-3", "p1-4", "p1-5", "m0", "r1"]);
  });
});
