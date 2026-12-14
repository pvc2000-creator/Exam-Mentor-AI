"use server";

import { revalidatePath } from "next/cache";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { resolveReports } from "@/lib/server/reports";

export async function resolveReportsAction(form: FormData) {
  const admin = await requirePageUser("ADMIN");
  const questionId = String(form.get("questionId") ?? "");
  const status = form.get("status") === "FIXED" ? "FIXED" : "DISMISSED";
  if (!questionId) return;
  await resolveReports(questionId, status);
  // "Question is fine": put a question that the reports took out of mocks back in.
  if (status === "DISMISSED")
    await prisma.question.updateMany({ where: { id: questionId, verificationStatus: "PENDING_REVIEW", reviewNotes: { startsWith: "Taken out of mocks: reported" } }, data: { verificationStatus: "PROVISIONAL", reviewNotes: null } });
  await prisma.auditLog.create({ data: { userId: admin.id, action: `REPORTS_${status}`, target: questionId } });
  revalidatePath("/admin/reports");
}
