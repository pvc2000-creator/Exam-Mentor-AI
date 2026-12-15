import { describe, expect, it } from "vitest";
import { makeUser, signInAs, req, params, json } from "./helpers";
import { prisma } from "@/lib/server/db";
import { createMock, startAttempt } from "@/lib/server/mocks";
import { POST as reportRoute } from "@/app/api/attempts/[id]/report/route";
import { HOLD_AFTER_REPORTS } from "@/lib/server/reports";

/** A student with an open test; returns the first question in it. */
async function openTest() {
  const { user, token } = await makeUser();
  const mock = await createMock(user.id, { type: "DIAGNOSTIC", questionCount: 5 } as never);
  const attempt = await startAttempt(user.id, mock.id);
  const mtq = await prisma.mockTestQuestion.findFirstOrThrow({ where: { mockTestId: mock.id }, orderBy: { position: "asc" } });
  return { user, token, attempt, mtq };
}

describe("reporting a question", () => {
  it("saves one report per student per question, and only for the student's own test", async () => {
    const a = await openTest();
    signInAs(a.token);
    const r1 = await json(await reportRoute(req("POST", { mockTestQuestionId: a.mtq.id, reason: "WRONG_ANSWER", note: "should be C" }), params(a.attempt.id)));
    expect(r1.status).toBe(200);
    await reportRoute(req("POST", { mockTestQuestionId: a.mtq.id, reason: "QUESTION_MISTAKE" }), params(a.attempt.id));
    const rows = await prisma.questionReport.findMany({ where: { questionId: a.mtq.questionId, userId: a.user.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0].reason).toBe("QUESTION_MISTAKE");

    const b = await openTest();
    signInAs(b.token);
    expect((await reportRoute(req("POST", { mockTestQuestionId: a.mtq.id, reason: "OTHER" }), params(a.attempt.id))).status).toBe(404);
    expect((await reportRoute(req("POST", { mockTestQuestionId: b.mtq.id, reason: "NOT_A_REASON" }), params(b.attempt.id))).status).toBe(400);
  });

  it(`takes a question out of mocks after ${HOLD_AFTER_REPORTS} students report it`, async () => {
    const first = await openTest();
    const qid = first.mtq.questionId;
    const before = await prisma.question.findUniqueOrThrow({ where: { id: qid } });
    await prisma.question.update({ where: { id: qid }, data: { verificationStatus: "PROVISIONAL" } });
    await prisma.questionReport.deleteMany({ where: { questionId: qid } });
    // Other students already reported it.
    for (let i = 0; i < HOLD_AFTER_REPORTS - 1; i++) {
      const { user } = await makeUser();
      await prisma.questionReport.create({ data: { questionId: qid, userId: user.id, reason: "WRONG_ANSWER" } });
    }
    expect((await prisma.question.findUniqueOrThrow({ where: { id: qid } })).verificationStatus).toBe("PROVISIONAL");
    signInAs(first.token);
    const r = await json(await reportRoute(req("POST", { mockTestQuestionId: first.mtq.id, reason: "WRONG_ANSWER" }), params(first.attempt.id)));
    expect(r.body?.held).toBe(true);
    expect((await prisma.question.findUniqueOrThrow({ where: { id: qid } })).verificationStatus).toBe("PENDING_REVIEW");
    // Leave the shared test bank as it was for the other test files.
    await prisma.question.update({ where: { id: qid }, data: { verificationStatus: before.verificationStatus, reviewNotes: before.reviewNotes } });
    await prisma.questionReport.deleteMany({ where: { questionId: qid } });
  });
});
