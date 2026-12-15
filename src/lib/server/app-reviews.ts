import { z } from "zod";
import { prisma } from "./db";

/** How happy a student is with the app, worst to best. Shown as faces on the review page. */
export const RATINGS = [1, 2, 3, 4, 5] as const;
export const RECOMMEND = ["YES", "MAYBE", "NO"] as const;
export type Recommend = (typeof RECOMMEND)[number];
export const COMMENT_MAX = 1000;

const text = () =>
  z
    .string()
    .trim()
    .max(COMMENT_MAX)
    .optional()
    .transform((s) => (s ? s : undefined));

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  recommend: z.enum(RECOMMEND).optional(),
  comment: text(),
  improve: text(),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

/** One review per student: sending again replaces the old one and marks it new again for the admin. */
export async function saveAppReview(userId: string, input: ReviewInput) {
  const data = { rating: input.rating, recommend: input.recommend ?? null, comment: input.comment ?? null, improve: input.improve ?? null, seenAt: null };
  return prisma.appReview.upsert({ where: { userId }, create: { userId, ...data }, update: data });
}

export function getAppReview(userId: string) {
  return prisma.appReview.findUnique({ where: { userId } });
}

/** Reviews (new or changed) that no admin has opened yet. */
export function newReviewCount() {
  return prisma.appReview.count({ where: { seenAt: null } });
}

/** The admin has opened the reviews page: everything on it is no longer new. */
export function markReviewsSeen(ids: string[]) {
  return prisma.appReview.updateMany({ where: { id: { in: ids }, seenAt: null }, data: { seenAt: new Date() } });
}

/** Totals for the admin page: how many reviews, the average, and how many gave each rating. */
export async function reviewSummary() {
  const [agg, byRating, byRecommend] = await Promise.all([
    prisma.appReview.aggregate({ _count: true, _avg: { rating: true } }),
    prisma.appReview.groupBy({ by: ["rating"], _count: true }),
    prisma.appReview.groupBy({ by: ["recommend"], _count: true }),
  ]);
  const stars: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of byRating) stars[r.rating] = r._count;
  const recommend: Record<string, number> = {};
  for (const r of byRecommend) recommend[r.recommend ?? "NONE"] = r._count;
  return { total: agg._count, average: agg._avg.rating ?? 0, stars, recommend };
}
