/**
 * Loads one finished attempt for the result pages (summary and the detail pages behind its buttons).
 * Scoped to the signed-in student; redirects to the test or the review while the result is still locked.
 */
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { requirePageUser, sendToOpenTest } from "./auth";
import { prisma } from "./db";
import { topicCatalog } from "./queries";
import { reviewPending } from "./review";
import type { Breakdown } from "../engine/scoring";
import type { ErrorCategoryT } from "../engine/errors";
import { countByType, STUDENT_ERROR_TYPES, type StudentErrorTypeT } from "../engine/student-errors";
import type { SpeedKey } from "../result-words";

export const loadResult = cache(async (id: string) => {
  // Someone else's result is "not found" even while a test of one's own is open.
  const user = await requirePageUser(undefined, { allowOpenTest: true });
  const attempt = await prisma.attempt.findFirst({
    where: { id, userId: user.id },
    include: {
      mockTest: { include: { questions: { orderBy: { position: "asc" } } } },
      responses: { include: { question: true, mockTestQuestion: true } },
    },
  });
  if (!attempt) notFound();
  if (attempt.status === "IN_PROGRESS") redirect(`/attempt/${id}`);
  await sendToOpenTest(user.id);
  // The result unlocks only after every question is reviewed and each wrong answer is tagged.
  if (reviewPending(attempt)) redirect(`/results/${id}/review`);

  const [cat, previous] = await Promise.all([
    topicCatalog(),
    prisma.attempt.findMany({
      where: { userId: user.id, status: { not: "IN_PROGRESS" }, submittedAt: { lt: attempt.submittedAt ?? new Date() } },
      orderBy: { submittedAt: "desc" },
      take: 5,
      include: { mockTest: { select: { type: true, title: true } } },
    }),
  ]);

  const summary = (attempt.summary ?? {}) as {
    percentage?: number;
    bySubject?: Record<string, Breakdown>;
    byTopic?: Record<string, Breakdown>;
    errorPatterns?: Array<{ category: ErrorCategoryT; count: number; weight: number; status: string }>;
  };
  const responses = [...attempt.responses].sort((a, b) => a.mockTestQuestion.position - b.mockTestQuestion.position);

  const speed: Record<SpeedKey, number> = { fastRight: 0, slowRight: 0, fastWrong: 0, slowWrong: 0 };
  for (const r of responses) {
    if (r.isCorrect === null) continue;
    const slow = r.timeSpentMs > r.question.expectedTimeSec * 1000;
    if (r.isCorrect) slow ? speed.slowRight++ : speed.fastRight++;
    else slow ? speed.slowWrong++ : speed.fastWrong++;
  }

  const curPct = attempt.maxScore ? (attempt.score ?? 0) / attempt.maxScore : 0;
  const percentage = Math.round(summary.percentage ?? curPct * 100);
  const sameType = previous.find((p) => p.mockTest.type === attempt.mockTest.type) ?? null;
  const prevPct = sameType?.maxScore ? (sameType.score ?? 0) / sameType.maxScore : null;

  const percentile = await percentileFor(user.id, attempt.mockTest.type, curPct);

  const mistakes = countByType(responses);
  const mistakeOrder = STUDENT_ERROR_TYPES.filter((t) => mistakes[t] > 0).sort((a, b) => mistakes[b] - mistakes[a]) as StudentErrorTypeT[];
  const marking = (attempt.mockTest.markingScheme ?? {}) as { incorrect?: number };

  return {
    user,
    attempt,
    cat,
    previous,
    summary,
    responses,
    speed,
    curPct,
    percentage,
    sameType,
    prevPct,
    mistakes,
    mistakeOrder,
    percentile,
    taggedTotal: mistakeOrder.reduce((a, t) => a + mistakes[t], 0),
    negativeMarking: (marking.incorrect ?? 0) < 0,
  };
});

/** Smallest group the percentile is shown for; with fewer it would mislead. */
export const PERCENTILE_MIN_STUDENTS = 5;

/**
 * Percentile among other students' finished tests of the same kind: the share that scored lower
 * (ties count half). Null until enough other students have taken this kind of test.
 */
async function percentileFor(userId: string, type: string, pct: number) {
  const others = await prisma.attempt.findMany({
    where: { userId: { not: userId }, status: { not: "IN_PROGRESS" }, maxScore: { gt: 0 }, mockTest: { type: type as never } },
    select: { userId: true, score: true, maxScore: true },
    orderBy: { submittedAt: "desc" },
    take: 5000,
  });
  const students = new Set(others.map((o) => o.userId)).size;
  if (students < PERCENTILE_MIN_STUDENTS) return { value: null, students };
  let below = 0;
  for (const o of others) {
    const p = (o.score ?? 0) / (o.maxScore ?? 1);
    if (p < pct - 1e-9) below += 1;
    else if (Math.abs(p - pct) <= 1e-9) below += 0.5;
  }
  return { value: Math.round((below / others.length) * 100), students };
}

/** The latest to-do list made for this test (it is refreshed after the test and again after the review), once each. */
export async function latestRecs(userId: string, attemptId: string, take = 4) {
  const latest = await prisma.recommendation.findFirst({ where: { userId, attemptId }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  const all = latest ? await prisma.recommendation.findMany({ where: { userId, attemptId, createdAt: latest.createdAt }, orderBy: { priority: "desc" } }) : [];
  const seen = new Set<string>();
  return all.filter((r) => (seen.has(r.title) ? false : (seen.add(r.title), true))).slice(0, take);
}

export type ResultData = Awaited<ReturnType<typeof loadResult>>;
