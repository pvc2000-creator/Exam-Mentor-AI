"use server";

import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { examByCode } from "@/lib/exams";

/** Saves the exam a student is preparing for, then opens their dashboard. Only open exams can be chosen. */
export async function chooseExamAction(form: FormData) {
  const user = await requirePageUser();
  const exam = examByCode(String(form.get("exam") ?? ""));
  if (!exam?.open) redirect("/exams");
  await prisma.user.update({ where: { id: user.id }, data: { targetExam: exam.code } });
  redirect(form.get("welcome") === "1" ? "/dashboard?welcome=1" : "/dashboard");
}
