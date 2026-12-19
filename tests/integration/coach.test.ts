import { describe, expect, it } from "vitest";
import { makeUser } from "./helpers";
import { prisma } from "@/lib/server/db";
import { createMock, startAttempt, saveAnswer, submitAttempt } from "@/lib/server/mocks";
import { completeReview, tagError } from "@/lib/server/review";
import { attemptWins, badgeBoard, performanceCards, topPatterns } from "@/lib/server/coach";
import { planOverview, savePlanSetup } from "@/lib/server/my-plan";

const DAY = 86_400_000;

/** One reviewed diagnostic: the first `wrong` questions wrong (tagged CONCEPT), the rest right. */
async function reviewedTest(userId: string, wrong: number, now: Date, selfCheck = false) {
  const mock = await createMock(userId, { type: "DIAGNOSTIC", questionCount: 10 } as never, { now });
  const attempt = await startAttempt(userId, mock.id, now);
  const mtqs = await prisma.mockTestQuestion.findMany({ where: { mockTestId: mock.id }, orderBy: { position: "asc" } });
  for (const [i, m] of mtqs.entries()) {
    const sel = i < wrong ? (m.correctOptionSnapshot === "A" ? "B" : "A") : m.correctOptionSnapshot;
    await saveAnswer(userId, attempt.id, { mockTestQuestionId: m.id, selectedOption: sel, timeSpentMs: 20_000 }, new Date(now.getTime() + 1000));
  }
  await submitAttempt(userId, attempt.id, { now: new Date(now.getTime() + 60_000), selfCheck });
  const wrongs = await prisma.response.findMany({ where: { attemptId: attempt.id, isCorrect: false } });
  for (const r of wrongs) await tagError(userId, attempt.id, { responseId: r.id, errorType: "CONCEPT" }, new Date(now.getTime() + 120_000));
  await completeReview(userId, attempt.id, new Date(now.getTime() + 180_000));
  return { attempt, wrongs };
}

describe("mentor coaching", () => {
  it("praises wins, awards badges and finds a pattern after two reviewed tests", async () => {
    const { user } = await makeUser();
    const t0 = new Date(Date.now() - 2 * DAY);
    const first = await reviewedTest(user.id, 6, t0);
    const w1 = await attemptWins(user.id, first.attempt.id);
    expect(w1.newBadges.map((b) => b.id)).toContain("FIRST_STEP");
    expect(w1.wins.length).toBeGreaterThan(0);
    expect((await topPatterns(user.id)).patterns).toEqual([]);

    const second = await reviewedTest(user.id, 2, new Date(t0.getTime() + DAY), true);
    const w2 = await attemptWins(user.id, second.attempt.id);
    expect(w2.best).toBe(true);
    expect(w2.wins.map((w) => w.title)).toEqual(expect.arrayContaining(["Best score yet!", "Checked your work"]));
    const ids = w2.newBadges.map((b) => b.id);
    expect(ids).toEqual(expect.arrayContaining(["SCORE_CLIMBER", "CALM_FINISHER"]));
    expect(ids).not.toContain("FIRST_STEP");

    const board = await badgeBoard(user.id);
    expect(board.badges.find((b) => b.id === "FIRST_STEP")?.earned).toBe(true);
    const perf = await performanceCards(user.id);
    expect(perf.tests).toBe(2);
    expect(perf.scores).toHaveLength(2);
    expect(perf.accuracy).not.toBeNull();
    const pats = await topPatterns(user.id);
    expect(pats.tests).toBe(2);
    for (const p of pats.patterns) expect(p.wrong).toBeGreaterThanOrEqual(2);
  });

  it("plans by exam date and reports on-track status with phases", async () => {
    const { user } = await makeUser();
    const now = new Date();
    expect(await planOverview(user.id, now)).toBeNull();
    await savePlanSetup(user.id, new Date(now.getTime() + 60 * DAY), 3, now);
    const o = await planOverview(user.id, now);
    expect(o).not.toBeNull();
    expect(o!.day).toBe(1);
    expect(o!.phase.id).toBe(1);
    expect(o!.phases).toHaveLength(4);
    expect(o!.status).toBe("ON_TRACK");
    // Thirty days later with nothing done, the plan is behind and spreads what is left over the days left.
    const later = await planOverview(user.id, new Date(now.getTime() + 30 * DAY));
    expect(later!.status).toBe("BEHIND");
    expect(later!.catchUp!.practicePerWeek).toBeGreaterThan(0);
    expect(later!.idleDays).toBeGreaterThanOrEqual(2);
  });
});
