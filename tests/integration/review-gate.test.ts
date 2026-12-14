import { describe, expect, it } from "vitest";
import { makeUser, signInAs, req, params, json } from "./helpers";
import { prisma } from "@/lib/server/db";
import { createMock, startAttempt, saveAnswer, submitAttempt } from "@/lib/server/mocks";
import { POST as tagRoute } from "@/app/api/attempts/[id]/error-tag/route";
import { POST as completeRoute } from "@/app/api/attempts/[id]/review-complete/route";
import { POST as newsCreate } from "@/app/api/admin/news/route";
import { POST as newsChange } from "@/app/api/admin/news/[id]/route";
import { latestNews } from "@/lib/server/news";
import { openMistakes } from "@/lib/server/profile";

const DAY = 86_400_000;

/** A submitted diagnostic with the first `wrong` questions answered incorrectly and the rest correctly. */
async function submitted(wrong: number, now = new Date()) {
  const { user, token } = await makeUser();
  const mock = await createMock(user.id, { type: "DIAGNOSTIC", questionCount: 10 } as never, { now });
  const attempt = await startAttempt(user.id, mock.id, now);
  const mtqs = await prisma.mockTestQuestion.findMany({ where: { mockTestId: mock.id }, orderBy: { position: "asc" } });
  for (const [i, m] of mtqs.entries()) {
    const sel = i < wrong ? (m.correctOptionSnapshot === "A" ? "B" : "A") : m.correctOptionSnapshot;
    await saveAnswer(user.id, attempt.id, { mockTestQuestionId: m.id, selectedOption: sel, timeSpentMs: 30_000 }, new Date(now.getTime() + 1000));
  }
  await submitAttempt(user.id, attempt.id, { now: new Date(now.getTime() + 60_000) });
  const wrongResponses = await prisma.response.findMany({ where: { attemptId: attempt.id, isCorrect: false } });
  return { user, token, attempt, wrongResponses };
}

describe("post-mock review gate", () => {
  it("locks the result until every wrong answer is tagged", async () => {
    const { token, attempt, wrongResponses } = await submitted(3);
    expect(wrongResponses).toHaveLength(3);
    signInAs(token);
    const early = await json(await completeRoute(req("POST"), params(attempt.id)));
    expect(early.status).toBe(409);
    expect(String(early.body?.error)).toMatch(/3 more/);
    for (const r of wrongResponses.slice(0, 2)) expect((await tagRoute(req("POST", { responseId: r.id, errorType: "CONCEPT" }), params(attempt.id))).status).toBe(200);
    expect((await completeRoute(req("POST"), params(attempt.id))).status).toBe(409);
    expect((await tagRoute(req("POST", { responseId: wrongResponses[2].id, errorType: "READING", note: "misread NOT" }), params(attempt.id))).status).toBe(200);
    expect((await completeRoute(req("POST"), params(attempt.id))).status).toBe(200);
    const a = await prisma.attempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(a.reviewCompletedAt).not.toBeNull();
    const tagged = await prisma.response.findUniqueOrThrow({ where: { id: wrongResponses[2].id } });
    expect(tagged).toMatchObject({ studentErrorType: "READING", studentErrorNote: "misread NOT", errorCategory: "MISREAD", errorIsTentative: false });
    expect((tagged.errorEvidence as Record<string, unknown>).systemCategory).toBeDefined();
    // Completing twice is harmless.
    expect((await completeRoute(req("POST"), params(attempt.id))).status).toBe(200);
  });

  it("unlocks immediately when nothing was wrong, and rejects tagging a correct answer", async () => {
    const { token, attempt } = await submitted(0);
    signInAs(token);
    const correct = await prisma.response.findFirstOrThrow({ where: { attemptId: attempt.id } });
    expect((await tagRoute(req("POST", { responseId: correct.id, errorType: "RUSHED" }), params(attempt.id))).status).toBe(400);
    expect((await completeRoute(req("POST"), params(attempt.id))).status).toBe(200);
  });

  it("rejects unknown error types and other students' attempts", async () => {
    const a = await submitted(1);
    const b = await makeUser();
    signInAs(a.token);
    expect((await tagRoute(req("POST", { responseId: a.wrongResponses[0].id, errorType: "LAZY" }), params(a.attempt.id))).status).toBe(400);
    signInAs(b.token);
    expect((await tagRoute(req("POST", { responseId: a.wrongResponses[0].id, errorType: "CONCEPT" }), params(a.attempt.id))).status).toBe(404);
    expect((await completeRoute(req("POST"), params(a.attempt.id))).status).toBe(404);
    signInAs(null);
    expect((await tagRoute(req("POST", { responseId: a.wrongResponses[0].id, errorType: "CONCEPT" }), params(a.attempt.id))).status).toBe(401);
  });

  it("re-tests tagged mistakes in the next personalised mock and recommends fixes for the common type", async () => {
    const t0 = new Date(Date.now() - 5 * DAY);
    const { user, token, attempt, wrongResponses } = await submitted(4, t0);
    signInAs(token);
    for (const r of wrongResponses) await tagRoute(req("POST", { responseId: r.id, errorType: "RUSHED" }), params(attempt.id));
    await completeRoute(req("POST"), params(attempt.id));
    const recs = await prisma.recommendation.findMany({ where: { userId: user.id, status: "ACTIVE" } });
    expect(recs.some((r) => r.kind === "FIX_ERROR_TYPE" && r.nodeId === "RUSHED")).toBe(true);
    expect(recs.some((r) => r.kind === "RETEST_MISTAKES")).toBe(true);
    const mock = await createMock(user.id, { type: "ADAPTIVE_WEAKNESS", questionCount: 20 } as never);
    const qs = await prisma.mockTestQuestion.findMany({ where: { mockTestId: mock.id } });
    const retests = qs.filter((q) => q.slotCategory === "MISTAKE_RETEST");
    expect(retests.length).toBeGreaterThan(0);
    expect(retests.length).toBeLessThanOrEqual(5);
    // Slips older than the gap are re-tested with the very same question.
    const wrongIds = new Set(wrongResponses.map((r) => r.questionId));
    expect(retests.every((q) => wrongIds.has(q.questionId))).toBe(true);
    expect(qs).toHaveLength(20);
    expect(new Set(qs.map((q) => q.questionId)).size).toBe(20);
  });
});

describe("mistake loop accuracy", () => {
  it("changing a reason after the review refreshes the to-do list, in English and Hindi", async () => {
    const { user, token, attempt, wrongResponses } = await submitted(3);
    signInAs(token);
    for (const r of wrongResponses) await tagRoute(req("POST", { responseId: r.id, errorType: "RUSHED" }), params(attempt.id));
    await completeRoute(req("POST"), params(attempt.id));
    let recs = await prisma.recommendation.findMany({ where: { userId: user.id, status: "ACTIVE", kind: "FIX_ERROR_TYPE" } });
    expect(recs.map((r) => r.nodeId)).toContain("RUSHED");
    for (const r of wrongResponses) expect((await tagRoute(req("POST", { responseId: r.id, errorType: "READING" }), params(attempt.id))).status).toBe(200);
    recs = await prisma.recommendation.findMany({ where: { userId: user.id, status: "ACTIVE", kind: "FIX_ERROR_TYPE" } });
    expect(recs.map((r) => r.nodeId)).toContain("READING");
    expect(recs.map((r) => r.nodeId)).not.toContain("RUSHED");
    const all = await prisma.recommendation.findMany({ where: { userId: user.id, status: "ACTIVE" } });
    for (const r of all) { expect(r.titleHi).toBeTruthy(); expect(r.reasonHi).toBeTruthy(); }
  });

  it("a mistake closes once a later question on the same skill is answered right", async () => {
    const { user, attempt, wrongResponses } = await submitted(2);
    const before = await openMistakes(user.id);
    expect(before.map((m) => m.responseId).sort()).toEqual(wrongResponses.map((r) => r.id).sort());
    // Simulate a later correct answer on the first mistake's skill (a sibling question in a later test).
    const target = wrongResponses[0];
    const correct = await prisma.response.findFirstOrThrow({ where: { attemptId: attempt.id, isCorrect: true } });
    await prisma.response.update({ where: { id: correct.id }, data: { skillKey: target.skillKey, answeredAt: new Date(Date.now() + DAY) } });
    const after = await openMistakes(user.id);
    expect(after.map((m) => m.responseId)).not.toContain(target.id);
    expect(after.map((m) => m.responseId)).toContain(wrongResponses[1].id);
  });
});

describe("exam news", () => {
  const item = { title: "Admit cards released for the constable exam", category: "ADMIT_CARD", sourceUrl: "https://esb.mp.gov.in/", publishedOn: "2026-12-01" };

  it("only admins can post, links must be https, and hidden posts stay off public lists", async () => {
    const student = await makeUser();
    const admin = await makeUser("ADMIN");
    signInAs(student.token);
    expect((await newsCreate(req("POST", item))).status).toBe(403);
    signInAs(admin.token);
    expect((await newsCreate(req("POST", { ...item, sourceUrl: "http://example.com" }))).status).toBe(400);
    const created = await json(await newsCreate(req("POST", item)));
    expect(created.status).toBe(200);
    const id = String(created.body?.id);
    expect((await latestNews(50)).some((n) => n.id === id)).toBe(true);
    expect((await newsChange(req("POST", { action: "publish", value: false }), params(id))).status).toBe(200);
    expect((await latestNews(50)).some((n) => n.id === id)).toBe(false);
    signInAs(student.token);
    expect((await newsChange(req("POST", { action: "delete" }), params(id))).status).toBe(403);
    signInAs(admin.token);
    expect((await newsChange(req("POST", { action: "delete" }), params(id))).status).toBe(200);
    expect(await prisma.announcement.findUnique({ where: { id } })).toBeNull();
  });
});
