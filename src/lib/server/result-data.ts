/**
 * Loads one finished attempt for the result pages (summary and the detail pages behind its buttons).
 * Scoped to the signed-in student; redirects to the test or the review while the result is still locked.
 */
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { requirePageUser } from "./auth";
import { prisma } from "./db";
import { topicCatalog } from "./queries";
import { reviewPending } from "./review";
import type { Breakdown } from "../engine/scoring";
import type { ErrorCategoryT } from "../engine/errors";
import { countByType, STUDENT_ERROR_TYPES, type StudentErrorTypeT } from "../engine/student-errors";
import type { SpeedKey } from "../result-words";

export const loadResult = cache(async (id: string) => {
  const user = await requirePageUser();
  const attempt = await prisma.attempt.findFirst({
    where: { id, userId: user.id },
    include: {
      mockTest: { include: { questions: { orderBy: { position: "asc" } } } },
      responses: { include: { question: true, mockTestQuestion: true } },
    },
  });
  if (!attempt) notFound();
  if (attempt.status === "IN_PROGRESS") redirect(`/attempt/${id}`);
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
    taggedTotal: mistakeOrder.reduce((a, t) => a + mistakes[t], 0),
    negativeMarking: (marking.incorrect ?? 0) < 0,
  };
});

export type ResultData = Awaited<ReturnType<typeof loadResult>>;
