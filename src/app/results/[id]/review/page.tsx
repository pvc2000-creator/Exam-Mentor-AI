import { testTitle } from "@/lib/labels";
import { getHindiNames, getT } from "@/lib/i18n/server";
import { notFound, redirect } from "next/navigation";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { topicCatalog } from "@/lib/server/queries";
import { MistakeReview, type ReviewItem } from "@/components/MistakeReview";
import type { QuestionOption } from "@/lib/questions/types";
import type { StudentErrorTypeT } from "@/lib/engine/student-errors";

export const metadata = { title: "Review your answers · ExamMentor AI" };

export default async function ReviewAttempt({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const attempt = await prisma.attempt.findFirst({
    where: { id, userId: user.id },
    include: {
      mockTest: { select: { title: true } },
      responses: { include: { question: { select: { stem: true, stemHi: true, options: true, explanation: true, explanationHi: true } }, mockTestQuestion: { select: { position: true, correctOptionSnapshot: true } } } },
    },
  });
  if (!attempt) notFound();
  if (attempt.status === "IN_PROGRESS") redirect(`/attempt/${id}`);
  const [cat, t, names] = await Promise.all([topicCatalog(), getT(), getHindiNames()]);
  const items: ReviewItem[] = [...attempt.responses]
    .sort((a, b) => a.mockTestQuestion.position - b.mockTestQuestion.position)
    .map((r) => ({
      responseId: r.id,
      questionId: r.questionId,
      position: r.mockTestQuestion.position,
      topic: cat.topicIn(r.topicId, t.lang),
      stem: r.question.stem,
      stemHi: r.question.stemHi,
      options: (r.question.options as unknown as QuestionOption[]).map((o) => ({ key: o.key, text: o.text, textHi: o.textHi ?? null, rationale: o.rationale ?? null })),
      correctOption: r.mockTestQuestion.correctOptionSnapshot,
      selectedOption: r.selectedOption,
      isCorrect: r.isCorrect,
      explanation: r.question.explanation,
      explanationHi: r.question.explanationHi,
      errorType: (r.studentErrorType as StudentErrorTypeT | null) ?? null,
      note: r.studentErrorNote,
    }));
  return (
    <MistakeReview
      attemptId={attempt.id}
      title={testTitle(attempt.mockTest, t, names)}
      items={items}
      completed={!!attempt.reviewCompletedAt}
      defaultLanguage={t.lang}
    />
  );
}
