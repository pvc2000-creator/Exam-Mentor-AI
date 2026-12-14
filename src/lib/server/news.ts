/**
 * Exam news board (vacancies, admit cards, results). Items are posted by an admin and must link to the
 * official source; nothing is scraped. Public pages only ever see published items.
 */
import { z } from "zod";
import { prisma } from "./db";
import { HttpError } from "./http";

export const NEWS_CATEGORIES = ["VACANCY", "APPLICATION", "ADMIT_CARD", "EXAM_DATE", "ANSWER_KEY", "RESULT", "SYLLABUS", "OTHER"] as const;
export const NEWS_LABEL: Record<(typeof NEWS_CATEGORIES)[number], string> = {
  VACANCY: "Vacancy",
  APPLICATION: "Application",
  ADMIT_CARD: "Admit card",
  EXAM_DATE: "Exam date",
  ANSWER_KEY: "Answer key",
  RESULT: "Result",
  SYLLABUS: "Syllabus",
  OTHER: "Update",
};

export const NEWS_LABEL_HI: Record<(typeof NEWS_CATEGORIES)[number], string> = {
  VACANCY: "भर्ती",
  APPLICATION: "आवेदन",
  ADMIT_CARD: "एडमिट कार्ड",
  EXAM_DATE: "परीक्षा तिथि",
  ANSWER_KEY: "आंसर की",
  RESULT: "रिज़ल्ट",
  SYLLABUS: "सिलेबस",
  OTHER: "अपडेट",
};

export const newsSchema = z.object({
  title: z.string().trim().min(5).max(200),
  titleHi: z.string().trim().max(200).optional().transform((v) => v || null),
  summary: z.string().trim().max(1000).optional().transform((v) => v || null),
  category: z.enum(NEWS_CATEGORIES),
  sourceUrl: z.string().trim().url().max(500).refine((u) => u.startsWith("https://"), "The source link must start with https://"),
  sourceName: z.string().trim().max(100).optional().transform((v) => v || null),
  publishedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date of the official notice (YYYY-MM-DD)"),
  isPinned: z.boolean().optional(),
  isPublished: z.boolean().optional(),
});

export const newsActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("update"), data: newsSchema }),
  z.object({ action: z.literal("delete") }),
  z.object({ action: z.literal("publish"), value: z.boolean() }),
  z.object({ action: z.literal("pin"), value: z.boolean() }),
]);

export async function latestNews(limit = 5) {
  return prisma.announcement.findMany({
    where: { isPublished: true },
    orderBy: [{ isPinned: "desc" }, { publishedOn: "desc" }, { createdAt: "desc" }],
    take: limit,
    select: { id: true, title: true, titleHi: true, summary: true, category: true, sourceUrl: true, sourceName: true, publishedOn: true, isPinned: true },
  });
}

export async function createNews(adminId: string, raw: unknown) {
  const d = newsSchema.parse(raw);
  const item = await prisma.announcement.create({
    data: { ...d, publishedOn: new Date(`${d.publishedOn}T00:00:00Z`), isPinned: d.isPinned ?? false, isPublished: d.isPublished ?? true, createdById: adminId },
  });
  await prisma.auditLog.create({ data: { userId: adminId, action: "NEWS_CREATE", target: item.id, detail: { title: d.title } } });
  return item;
}

export async function changeNews(adminId: string, id: string, raw: unknown) {
  const input = newsActionSchema.parse(raw);
  const existing = await prisma.announcement.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new HttpError(404, "News item not found.");
  if (input.action === "delete") await prisma.announcement.delete({ where: { id } });
  else if (input.action === "publish") await prisma.announcement.update({ where: { id }, data: { isPublished: input.value } });
  else if (input.action === "pin") await prisma.announcement.update({ where: { id }, data: { isPinned: input.value } });
  else {
    const d = input.data;
    await prisma.announcement.update({ where: { id }, data: { ...d, publishedOn: new Date(`${d.publishedOn}T00:00:00Z`) } });
  }
  await prisma.auditLog.create({ data: { userId: adminId, action: `NEWS_${input.action.toUpperCase()}`, target: id } });
  return { ok: true };
}
