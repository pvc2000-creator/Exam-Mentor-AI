/**
 * Pausing a test. While a test is running its `summary` column is unused (it is written at submission),
 * so the pause time is kept there as { pausedAt }. That needs no database change. On resume the deadline
 * moves later by the time spent paused, so a pause never costs the student any test time.
 */
import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { HttpError } from "./http";

export function pausedAt(summary: Prisma.JsonValue | null | undefined): Date | null {
  const v = summary && typeof summary === "object" && !Array.isArray(summary) ? (summary as Record<string, unknown>).pausedAt : null;
  return typeof v === "string" ? new Date(v) : null;
}

async function openAttempt(userId: string, attemptId: string) {
  const a = await prisma.attempt.findFirst({ where: { id: attemptId, userId }, select: { id: true, status: true, deadlineAt: true, summary: true } });
  if (!a) throw new HttpError(404, "Test not found.");
  if (a.status !== "IN_PROGRESS") throw new HttpError(409, "This test has already ended.");
  return a;
}

export async function pauseAttempt(userId: string, attemptId: string, now = new Date()) {
  const a = await openAttempt(userId, attemptId);
  if (pausedAt(a.summary)) return { paused: true, deadline: a.deadlineAt.toISOString() };
  if (a.deadlineAt <= now) throw new HttpError(409, "Time is up for this test.");
  await prisma.attempt.update({ where: { id: a.id }, data: { summary: { pausedAt: now.toISOString() } as Prisma.InputJsonValue } });
  return { paused: true, deadline: a.deadlineAt.toISOString() };
}

export async function resumeAttempt(userId: string, attemptId: string, now = new Date()) {
  const a = await openAttempt(userId, attemptId);
  const since = pausedAt(a.summary);
  if (!since) return { paused: false, deadline: a.deadlineAt.toISOString() };
  const deadlineAt = new Date(a.deadlineAt.getTime() + Math.max(0, now.getTime() - since.getTime()));
  await prisma.attempt.update({ where: { id: a.id }, data: { deadlineAt, summary: Prisma.DbNull } });
  return { paused: false, deadline: deadlineAt.toISOString() };
}
