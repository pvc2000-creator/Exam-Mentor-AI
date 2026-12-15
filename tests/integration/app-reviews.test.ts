import { describe, expect, it, vi } from "vitest";
import { makeUser, signInAs, jar } from "./helpers";
import { prisma } from "@/lib/server/db";
import { markReviewsSeen, newReviewCount, reviewSummary } from "@/lib/server/app-reviews";
import { exportAccount, deleteAccount } from "@/lib/server/account";

vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
const { sendReviewAction } = await import("@/app/feedback/actions");

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe("student app reviews", () => {
  it("saves one review per student, and sending again updates it", async () => {
    const { user, token } = await makeUser();
    signInAs(token);
    expect(await sendReviewAction(undefined, form({ rating: "4", recommend: "YES", comment: "  Very useful mocks  ", improve: "More GK" }))).toEqual({ ok: true });
    expect(await prisma.appReview.findUniqueOrThrow({ where: { userId: user.id } })).toMatchObject({ rating: 4, comment: "Very useful mocks", improve: "More GK", seenAt: null });
    expect(await sendReviewAction(undefined, form({ rating: "2", recommend: "MAYBE", comment: "" }))).toEqual({ ok: true });
    const rows = await prisma.appReview.findMany({ where: { userId: user.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ rating: 2, recommend: "MAYBE", comment: null, improve: null });
  });

  it("refuses a missing or out-of-range rating and a too-long comment, in the student's language", async () => {
    const { user, token } = await makeUser();
    signInAs(token);
    expect((await sendReviewAction(undefined, form({ comment: "hi" })))?.error).toMatch(/tap a face/);
    expect((await sendReviewAction(undefined, form({ rating: "9" })))?.error).toMatch(/tap a face/);
    expect((await sendReviewAction(undefined, form({ rating: "3", recommend: "SURE" })))?.error).toBeTruthy();
    jar.set("lang", "HI");
    expect((await sendReviewAction(undefined, form({ rating: "5", comment: "x".repeat(1001) })))?.error).toMatch(/बहुत लंबा/);
    expect(await prisma.appReview.count({ where: { userId: user.id } })).toBe(0);
  });

  it("flags new and changed reviews for the admin until the admin has seen them", async () => {
    await prisma.appReview.deleteMany();
    const { user, token } = await makeUser();
    signInAs(token);
    await sendReviewAction(undefined, form({ rating: "5" }));
    expect(await newReviewCount()).toBe(1);
    const r = await prisma.appReview.findUniqueOrThrow({ where: { userId: user.id } });
    await markReviewsSeen([r.id]);
    expect(await newReviewCount()).toBe(0);
    await sendReviewAction(undefined, form({ rating: "3", improve: "Too slow on my phone" }));
    expect(await newReviewCount()).toBe(1);
  });

  it("needs a signed-in student", async () => {
    signInAs(null);
    await expect(sendReviewAction(undefined, form({ rating: "5" }))).rejects.toThrow();
  });

  it("counts reviews for the admin page, is in the data export, and goes when the account is deleted", async () => {
    await prisma.appReview.deleteMany();
    const a = await makeUser();
    const b = await makeUser();
    await prisma.appReview.create({ data: { userId: a.user.id, rating: 5, recommend: "YES" } });
    await prisma.appReview.create({ data: { userId: b.user.id, rating: 3, recommend: "NO", comment: "Needs more GK" } });
    const s = await reviewSummary();
    expect(s.total).toBe(2);
    expect(s.average).toBe(4);
    expect(s.stars).toEqual({ 1: 0, 2: 0, 3: 1, 4: 0, 5: 1 });
    expect(s.recommend).toMatchObject({ YES: 1, NO: 1 });
    expect((await exportAccount(b.user.id)).appReview).toMatchObject({ rating: 3, comment: "Needs more GK" });
    await deleteAccount(b.user.id);
    expect(await prisma.appReview.count()).toBe(1);
  });
});
