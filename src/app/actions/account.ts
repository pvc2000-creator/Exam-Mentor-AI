"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/server/db";
import { destroyCurrentSession, requireUser, verifyPassword } from "@/lib/server/auth";
import { rateLimit } from "@/lib/server/rate-limit";
import { deleteAccount } from "@/lib/server/account";
import { getLang } from "@/lib/server/lang";

export type DeleteState = { error?: string } | undefined;

const schema = z.object({ password: z.string().min(1).max(200), confirm: z.literal("DELETE", { errorMap: () => ({ message: "Type DELETE to confirm." }) }) });

const HI: Record<string, string> = {
  "Type DELETE to confirm.": "पक्का करने के लिए अंग्रेज़ी में DELETE लिखें।",
  "Too many attempts. Try again later.": "बहुत बार कोशिश हुई। थोड़ी देर बाद फिर कोशिश करें।",
  "Invalid request.": "कुछ गलत हुआ। फिर से कोशिश करें।",
  "Password is incorrect.": "पासवर्ड गलत है।",
};

export async function deleteAccountAction(_: DeleteState, form: FormData): Promise<DeleteState> {
  const user = await requireUser();
  const hi = (await getLang()) === "HI";
  const say = (en: string) => (hi ? HI[en] ?? en : en);
  if (!rateLimit(`delete:${user.id}`, 5, 15 * 60_000).ok) return { error: say("Too many attempts. Try again later.") };
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: say(parsed.error.issues[0]?.message ?? "Invalid request.") };
  const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await verifyPassword(parsed.data.password, row.passwordHash))) return { error: say("Password is incorrect.") };
  await destroyCurrentSession();
  await deleteAccount(user.id);
  redirect("/?deleted=1");
}
