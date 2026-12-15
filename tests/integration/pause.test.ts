import { describe, expect, it } from "vitest";
import { makeUser } from "./helpers";
import { prisma } from "@/lib/server/db";
import { createMock, expireOverdue, startAttempt, submitAttempt } from "@/lib/server/mocks";
import { pauseAttempt, pausedAt, resumeAttempt } from "@/lib/server/pause";
import { addPlanItem, myPlan, setPlanItem } from "@/lib/server/my-plan";
import { refreshRecommendations } from "@/lib/server/profile";

describe("pausing a test", () => {
  it("stops the clock: a paused test is never auto-submitted, and resuming moves the deadline later", async () => {
    const { user } = await makeUser();
    const mock = await createMock(user.id, { type: "DIAGNOSTIC", questionCount: 5 } as never);
    const attempt = await startAttempt(user.id, mock.id);
    const t0 = new Date(attempt.deadlineAt.getTime() - 60_000); // one minute before time runs out
    await pauseAttempt(user.id, attempt.id, t0);
    expect(pausedAt((await prisma.attempt.findUniqueOrThrow({ where: { id: attempt.id } })).summary)).toEqual(t0);

    // A day later the old deadline is long gone, but the paused test stays open.
    const later = new Date(t0.getTime() + 86_400_000);
    await expireOverdue(user.id, later);
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: attempt.id } })).status).toBe("IN_PROGRESS");

    const r = await resumeAttempt(user.id, attempt.id, later);
    expect(new Date(r.deadline).getTime()).toBe(later.getTime() + 60_000);
    const after = await prisma.attempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(pausedAt(after.summary)).toBeNull();

    // Time used does not include the day spent paused.
    await submitAttempt(user.id, attempt.id, { now: new Date(later.getTime() + 10_000) });
    const done = await prisma.attempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(done.status).toBe("SUBMITTED");
    expect(done.timeSpentSec).toBeLessThanOrEqual(mock.durationSec);
    expect(done.timeSpentSec).toBe(mock.durationSec - 50);
  });
});

describe("my own plan", () => {
  it("keeps the student's own steps when the mentor's suggestions are rebuilt", async () => {
    const { user } = await makeUser();
    await addPlanItem(user.id, "  Revise   percentage ");
    await addPlanItem(user.id, "Revise percentage"); // duplicate, ignored
    await addPlanItem(user.id, "Learn MP rivers");
    let mine = await myPlan(user.id);
    expect(mine.map((m) => m.title)).toEqual(["Revise percentage", "Learn MP rivers"]);
    await setPlanItem(user.id, mine[0].id, "done");
    await refreshRecommendations(user.id);
    mine = await myPlan(user.id);
    expect(mine).toHaveLength(2);
    expect(mine.find((m) => m.title === "Revise percentage")?.status).toBe("COMPLETED");
    await setPlanItem(user.id, mine[1].id, "remove");
    expect(await myPlan(user.id)).toHaveLength(1);
  });
});
