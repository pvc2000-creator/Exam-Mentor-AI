"use server";

import { revalidatePath } from "next/cache";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { redirect } from "next/navigation";
import { addPlanItem, savePlanSetup, setPlanItem } from "@/lib/server/my-plan";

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

/** Saves the exam date and daily hours; the plan's phases are counted from the first time this is saved. */
export async function savePlanSetupAction(form: FormData) {
  const user = await requirePageUser();
  const raw = String(form.get("examDate") ?? "");
  const hours = Number(form.get("dailyHours") ?? 0);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!m || !(hours >= 1 && hours <= 12)) return;
  // Midday India time on that date, so the day never slips across midnight.
  const date = new Date(`${raw}T12:00:00+05:30`);
  const today = new Date();
  if (Number.isNaN(date.getTime()) || date.getTime() < today.getTime() - 86_400_000 || date.getTime() > today.getTime() + 3 * 365 * 86_400_000) return;
  await savePlanSetup(user.id, date, hours);
  revalidatePath("/plan");
  revalidatePath("/dashboard");
  redirect("/plan");
}
