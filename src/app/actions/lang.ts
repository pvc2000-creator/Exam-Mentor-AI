"use server";

import { cookies } from "next/headers";
import { prisma } from "@/lib/server/db";
import { getCurrentUser } from "@/lib/server/auth";
import { LANG_COOKIE, isLang } from "@/lib/i18n";

/** Switch the whole app between English and Hindi. Saved in a cookie and, when signed in, on the account. */
export async function setLanguageAction(lang: string) {
  if (!isLang(lang)) return { ok: false };
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: false, secure: process.env.SECURE_COOKIES === "true" });
  const user = await getCurrentUser().catch(() => null);
  if (user && user.preferredLanguage !== lang) await prisma.user.update({ where: { id: user.id }, data: { preferredLanguage: lang } });
  return { ok: true };
}
