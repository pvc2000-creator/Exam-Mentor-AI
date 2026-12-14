"use server";

import { cookies } from "next/headers";
import { prisma } from "@/lib/server/db";
import { getCurrentUser } from "@/lib/server/auth";
import { isLang, LANG_COOKIE } from "@/lib/i18n/core";

/** Remember the English / Hindi choice: a year-long cookie, and on the account so it follows the student to other phones. */
export async function setLanguageAction(lang: unknown) {
  if (!isLang(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", sameSite: "lax", maxAge: 365 * 86_400, secure: process.env.SECURE_COOKIES === "true" });
  const user = await getCurrentUser();
  if (user && user.preferredLanguage !== lang) await prisma.user.update({ where: { id: user.id }, data: { preferredLanguage: lang } });
}
