import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Stand-in for the Anthropic client: counts calls and returns a fixed explanation.
const create = vi.fn(async (body: { model: string }) => ({
  stop_reason: "end_turn",
  model: body.model,
  content: [{ type: "text", text: "1. What the question asks...\n2. How to solve it...\n4. Remember: read every option." }],
}));
vi.mock("@anthropic-ai/sdk", () => ({ default: class { messages = { create }; } }));

import { makeUser } from "./helpers";
import { prisma } from "@/lib/server/db";
import { createMock, startAttempt, saveAnswer } from "@/lib/server/mocks";
import { DEFAULT_TUTOR_MODEL, explainQuestion } from "@/lib/server/tutor";

let questionId: string, mtqId: string, attemptId: string;
let a: Awaited<ReturnType<typeof makeUser>>;

async function answered(userId: string) {
  const mock = await createMock(userId, { type: "TOPIC_PRACTICE", topicId: "gk-mp", questionCount: 5, feedbackMode: "IMMEDIATE" });
  const attempt = await startAttempt(userId, mock.id);
  const mtq = await prisma.mockTestQuestion.findFirstOrThrow({ where: { mockTestId: mock.id }, orderBy: { position: "asc" } });
  await saveAnswer(userId, attempt.id, { mockTestQuestionId: mtq.id, selectedOption: "A", timeSpentMs: 4000 });
  await prisma.response.updateMany({ where: { attemptId: attempt.id, mockTestQuestionId: mtq.id }, data: { feedbackShown: true } });
  return { attemptId: attempt.id, mtqId: mtq.id, questionId: mtq.questionId };
}

beforeAll(async () => {
  vi.stubEnv("AI_PROVIDER", "anthropic");
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("ANTHROPIC_MODEL", "");
  a = await makeUser();
  ({ questionId, mtqId, attemptId } = await answered(a.user.id));
});

afterAll(() => vi.unstubAllEnvs());

describe("AI tutor saves and reuses explanations", () => {
  it("asks the small model once, then reuses the saved explanation", async () => {
    const first = await explainQuestion(a.user.id, questionId, "A", "EN");
    expect(first.provider).toBe("anthropic");
    expect(first.cached).toBeUndefined();
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0].model).toBe(DEFAULT_TUTOR_MODEL);
    expect(DEFAULT_TUTOR_MODEL).toBe("claude-haiku-5-5");

    const again = await explainQuestion(a.user.id, questionId, "A", "EN");
    expect(again.cached).toBe(true);
    expect(again.explanation).toBe(first.explanation);
    expect(create).toHaveBeenCalledTimes(1);
    const row = await prisma.tutorExplanation.findFirstOrThrow({ where: { questionId, language: "EN" } });
    expect(row.hits).toBe(1);
  });

  it("asks again for a different language or option", async () => {
    await explainQuestion(a.user.id, questionId, "A", "HI");
    expect(create).toHaveBeenCalledTimes(2);
    await explainQuestion(a.user.id, questionId, null, "EN");
    expect(create).toHaveBeenCalledTimes(3);
  });

  it("makes a fresh explanation after the question is edited", async () => {
    const q = await prisma.question.findUniqueOrThrow({ where: { id: questionId } });
    await prisma.question.update({ where: { id: questionId }, data: { explanation: `${q.explanation ?? ""} (edited)` } });
    await explainQuestion(a.user.id, questionId, "A", "EN");
    expect(create).toHaveBeenCalledTimes(4);
    await prisma.question.update({ where: { id: questionId }, data: { explanation: q.explanation } });
  });

  it("still keeps answers private: no explanation for a question the student has not answered", async () => {
    const other = await prisma.mockTestQuestion.findFirstOrThrow({ where: { mockTest: { attempt: { id: attemptId } }, NOT: { id: mtqId } } });
    await expect(explainQuestion(a.user.id, other.questionId, "A", "EN")).rejects.toThrow();
  });
});
