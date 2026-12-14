/**
 * The student's own study plan. Items are stored as Recommendation rows with kind "MY_PLAN" (no database
 * change needed). The mentor's own suggestions are replaced after every test; these rows never are.
 */
import { prisma } from "./db";

export const MY_PLAN = "MY_PLAN";
const MAX_ITEMS = 50;

export function myPlan(userId: string) {
  return prisma.recommendation.findMany({ where: { userId, kind: MY_PLAN, status: { in: ["ACTIVE", "COMPLETED"] } }, orderBy: [{ status: "asc" }, { createdAt: "asc" }], take: MAX_ITEMS });
}

export async function addPlanItem(userId: string, raw: string, nodeId: string | null = null) {
  const title = raw.replace(/\s+/g, " ").trim().slice(0, 200);
  if (!title) return;
  const count = await prisma.recommendation.count({ where: { userId, kind: MY_PLAN, status: "ACTIVE" } });
  if (count >= MAX_ITEMS) return;
  const dup = await prisma.recommendation.findFirst({ where: { userId, kind: MY_PLAN, status: "ACTIVE", title } });
  if (dup) return;
  await prisma.recommendation.create({ data: { userId, kind: MY_PLAN, nodeId, title, reason: "", priority: 0 } });
}

export async function setPlanItem(userId: string, id: string, action: "done" | "undo" | "remove") {
  const status = action === "done" ? "COMPLETED" : action === "undo" ? "ACTIVE" : "DISMISSED";
  await prisma.recommendation.updateMany({ where: { id, userId, kind: MY_PLAN }, data: { status } });
}
