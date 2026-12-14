import { z } from "zod";
import { prisma } from "./db";
import { HttpError } from "./http";
import { rateLimit } from "./rate-limit";

export const REPORT_REASONS = ["WRONG_ANSWER", "QUESTION_MISTAKE", "OPTIONS_WRONG", "TRANSLATION", "NEEDS_PICTURE", "OTHER"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_LABEL: Record<ReportReason, string> = {
  WRONG_ANSWER: "The answer seems wrong",
  QUESTION_MISTAKE: "Mistake in the question",
  OPTIONS_WRONG: "Options are wrong or repeated",
  TRANSLATION: "Hindi / English text is wrong",
  NEEDS_PICTURE: "Picture or table is missing",
  OTHER: "Something else",
};

/** A question reported by this many different students is taken out of mocks until an admin checks it. */
export const HOLD_AFTER_REPORTS = 3;

export const reportSchema = z.object({
  mockTestQuestionId: z.string().min(1).max(64),
  reason: z.enum(REPORT_REASONS),
  note: z.string().trim().max(500).optional().transform((v) => v || null),
});

/** Saves (or updates) one student's report on a question in their own test. */
export async function reportQuestion(userId: string, attemptId: string, raw: unknown) {
  if (!rateLimit(`report:${userId}`, 30, 60 * 60_000).ok) throw new HttpError(429, "Too many reports. Please try again later.");
  const input = reportSchema.parse(raw);
  const mtq = await prisma.mockTestQuestion.findFirst({
    where: { id: input.mockTestQuestionId, mockTest: { attempt: { id: attemptId, userId } } },
    select: { questionId: true },
  });
  if (!mtq) throw new HttpError(404, "Question not found in your test.");
  await prisma.questionReport.upsert({
    where: { questionId_userId: { questionId: mtq.questionId, userId } },
    create: { questionId: mtq.questionId, userId, attemptId, reason: input.reason, note: input.note },
    update: { reason: input.reason, note: input.note, attemptId, status: "OPEN", resolvedAt: null },
  });
  const open = await prisma.questionReport.count({ where: { questionId: mtq.questionId, status: "OPEN" } });
  let held = false;
  if (open >= HOLD_AFTER_REPORTS) {
    const r = await prisma.question.updateMany({
      where: { id: mtq.questionId, verificationStatus: { in: ["VERIFIED", "PROVISIONAL"] } },
      data: { verificationStatus: "PENDING_REVIEW", reviewNotes: `Taken out of mocks: reported by ${open} students.` },
    });
    held = r.count > 0;
  }
  return { ok: true, held };
}

/** Admin: mark every open report on a question as fixed or dismissed. */
export async function resolveReports(questionId: string, status: "FIXED" | "DISMISSED") {
  await prisma.questionReport.updateMany({ where: { questionId, status: "OPEN" }, data: { status, resolvedAt: new Date() } });
}
