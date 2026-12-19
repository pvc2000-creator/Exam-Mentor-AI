/**
 * Post-mock review. After submitting, the student steps through every question. On a wrong answer, once
 * they have read the explanation and tap Next, a "What happened here?" sheet asks for the reason with
 * five one-tap choices; saving it opens the next question. The reason always comes from the student
 * (Aqua, 2026-12-19): the app never fills in its own guess. The result opens once every wrong answer has
 * a reason. Tags feed error patterns, the next mocks and recommendations.
 * All functions are scoped to the authenticated userId.
 */
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { HttpError } from "./http";
import { refreshRecommendations } from "./profile";
import { summariseErrorPatterns, type ErrorCategoryT } from "../engine/errors";
import { STUDENT_ERROR_INFO, STUDENT_ERROR_TYPES, type StudentErrorTypeT } from "../engine/student-errors";

export const tagSchema = z.object({
  responseId: z.string().min(1).max(64),
  errorType: z.enum(STUDENT_ERROR_TYPES),
  note: z.string().trim().max(300).optional(),
  /** Milliseconds the student spent on this question in the review before answering the sheet. */
  reviewMs: z.number().int().min(0).max(3_600_000).optional(),
});

/** True when the attempt is finished but its result is still locked behind the review. */
export function reviewPending(a: { status: string; reviewCompletedAt: Date | null }) {
  return a.status !== "IN_PROGRESS" && !a.reviewCompletedAt;
}

async function ownedFinishedAttempt(userId: string, attemptId: string) {
  const attempt = await prisma.attempt.findFirst({ where: { id: attemptId, userId }, select: { id: true, status: true, reviewCompletedAt: true, summary: true } });
  if (!attempt) throw new HttpError(404, "Attempt not found.");
  if (attempt.status === "IN_PROGRESS") throw new HttpError(409, "Submit the test before reviewing it.");
  return attempt;
}

export async function tagError(userId: string, attemptId: string, raw: unknown, now = new Date()) {
  const input = tagSchema.parse(raw);
  const attempt = await ownedFinishedAttempt(userId, attemptId);
  const resp = await prisma.response.findFirst({ where: { id: input.responseId, attemptId, userId }, select: { id: true, isCorrect: true, errorCategory: true, errorConfidence: true, errorEvidence: true } });
  if (!resp) throw new HttpError(404, "Question not found in this attempt.");
  if (resp.isCorrect !== false) throw new HttpError(400, "Only wrong answers are tagged.");
  const type = input.errorType as StudentErrorTypeT;
  const evidence = (resp.errorEvidence ?? {}) as Record<string, unknown>;
  // Keep the automatic diagnosis for comparison; the student's own reason becomes the working category.
  if (!("systemCategory" in evidence)) {
    evidence.systemCategory = resp.errorCategory;
    evidence.systemConfidence = resp.errorConfidence;
  }
  delete evidence.autoTagged;
  await prisma.response.update({
    where: { id: resp.id },
    data: {
      studentErrorType: type,
      studentErrorNote: input.note || null,
      studentTaggedAt: now,
      ...(input.reviewMs !== undefined ? { reviewTimeMs: input.reviewMs } : {}),
      errorCategory: STUDENT_ERROR_INFO[type].category,
      errorConfidence: 0.8,
      errorIsTentative: false,
      errorEvidence: evidence as Prisma.InputJsonValue,
    },
  });
  // Changing a reason after the result is open must update the result's patterns and the to-do list too.
  if (attempt.reviewCompletedAt) await rebuildAfterTags(userId, attemptId, (attempt.summary ?? {}) as Record<string, unknown>, now);
  return { ok: true };
}

/** True when the reason on this response is the app's guess, not the student's own pick. */
export function isAutoTagged(errorEvidence: unknown) {
  return !!(errorEvidence as { autoTagged?: boolean } | null)?.autoTagged;
}

export async function completeReview(userId: string, attemptId: string, now = new Date()) {
  const attempt = await ownedFinishedAttempt(userId, attemptId);
  if (attempt.reviewCompletedAt) return { ok: true, alreadyCompleted: true };
  const untagged = await prisma.response.count({ where: { attemptId, userId, isCorrect: false, studentErrorType: null } });
  if (untagged > 0) throw new HttpError(409, `Tell us what happened on ${untagged} more ${untagged === 1 ? "question" : "questions"} first.`);
  const claimed = await prisma.attempt.updateMany({ where: { id: attemptId, userId, reviewCompletedAt: null }, data: { reviewCompletedAt: now } });
  if (claimed.count === 0) return { ok: true, alreadyCompleted: true };
  await rebuildAfterTags(userId, attemptId, (attempt.summary ?? {}) as Record<string, unknown>, now);
  return { ok: true, alreadyCompleted: false };
}

/** Rebuilds this attempt's error patterns from the student's tags, then refreshes the to-do list. */
async function rebuildAfterTags(userId: string, attemptId: string, summary: Record<string, unknown>, now: Date) {
  const rows = await prisma.response.findMany({ where: { attemptId, isCorrect: { not: true }, errorCategory: { not: null } }, select: { errorCategory: true, errorConfidence: true } });
  const patterns = summariseErrorPatterns(rows.map((r) => ({ category: r.errorCategory as ErrorCategoryT, confidence: r.errorConfidence ?? 0.3 })));
  await prisma.attempt.update({ where: { id: attemptId }, data: { summary: { ...summary, errorPatterns: patterns } as Prisma.InputJsonValue } });
  await refreshRecommendations(userId, now, attemptId);
}

/** The student's tagged mistakes, for the error log page and the admin view. */
export async function errorLog(userId: string, opts: { since?: Date } = {}) {
  return prisma.response.findMany({
    where: { userId, isCorrect: false, studentErrorType: { not: null }, ...(opts.since ? { studentTaggedAt: { gte: opts.since } } : {}) },
    select: { id: true, topicId: true, studentErrorType: true, studentErrorNote: true, studentTaggedAt: true, attemptId: true, difficulty: true, errorEvidence: true, question: { select: { stem: true, stemHi: true, subjectId: true } } },
    orderBy: { studentTaggedAt: "desc" },
  });
}
