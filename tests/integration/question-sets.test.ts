import { describe, expect, it } from "vitest";
import { makeUser } from "./helpers";
import { prisma } from "@/lib/server/db";
import { createMock } from "@/lib/server/mocks";
import { setTagOf } from "@/lib/engine/question-sets";

describe("puzzle and data sets in real mocks", () => {
  it("every Banking mock shows each set whole, in order, and keeps the paper's section sizes", async () => {
    const { user } = await makeUser();
    await prisma.user.update({ where: { id: user.id }, data: { targetExam: "BANKING" } });
    for (const [type, extra] of [["FULL_LENGTH", {}], ["DIAGNOSTIC", {}], ["TOPIC_PRACTICE", { topicId: "ibps-rsn-puzzle", questionCount: 10 }]] as const) {
      const mock = await createMock(user.id, { type, ...extra } as never);
      const items = await prisma.mockTestQuestion.findMany({ where: { mockTestId: mock.id }, orderBy: { position: "asc" }, include: { question: { select: { stem: true, topicId: true, subjectId: true } } } });
      expect(items).toHaveLength(mock.questionCount);
      const runs = new Map<string, number[]>();
      items.forEach((it, i) => { const t = setTagOf(it.question.stem, it.question.topicId); if (t) runs.set(t.key, [...(runs.get(t.key) ?? []), i]); });
      expect(runs.size).toBeGreaterThan(0);
      for (const [key, idx] of runs) {
        expect(idx, key).toHaveLength(5);
        expect(idx[4] - idx[0], key).toBe(4);
        expect(idx.map((i) => setTagOf(items[i].question.stem, items[i].question.topicId)!.position), key).toEqual([1, 2, 3, 4, 5]);
      }
      if (type === "FULL_LENGTH") {
        const per = new Map<string, number>();
        for (const it of items) per.set(it.question.subjectId, (per.get(it.question.subjectId) ?? 0) + 1);
        expect(Object.fromEntries(per)).toEqual({ "ibps-english": 30, "ibps-quant": 35, "ibps-reasoning": 35 });
      }
    }
  });
});
