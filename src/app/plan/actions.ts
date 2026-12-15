"use server";

import { revalidatePath } from "next/cache";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { addPlanItem, setPlanItem } from "@/lib/server/my-plan";

export async function addPlanItemAction(form: FormData) {
  const user = await requirePageUser();
  await addPlanItem(user.id, String(form.get("title") ?? ""));
  revalidatePath("/plan");
}

/** Copies one of the mentor's suggestions into the student's own plan. */
export async function addSuggestionAction(form: FormData) {
  const user = await requirePageUser();
  const rec = await prisma.recommendation.findFirst({ where: { id: String(form.get("id") ?? ""), userId: user.id } });
  if (rec) await addPlanItem(user.id, String(form.get("title") ?? rec.title), rec.nodeId);
  revalidatePath("/plan");
}

export async function setPlanItemAction(form: FormData) {
  const user = await requirePageUser();
  const action = String(form.get("action"));
  if (action === "done" || action === "undo" || action === "remove") await setPlanItem(user.id, String(form.get("id") ?? ""), action);
  revalidatePath("/plan");
}
