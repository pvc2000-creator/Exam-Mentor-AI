"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/server/db";
import { clientKey, createSession, dummyHash, destroyCurrentSession, hashPassword, setSessionCookie, verifyPassword } from "@/lib/server/auth";
import { rateLimit } from "@/lib/server/rate-limit";
import { inviteCodeMatches, registrationMode } from "@/lib/server/registration";
import { getT } from "@/lib/i18n/server";
import { LANG_COOKIE, tx } from "@/lib/i18n/core";
import { cookies } from "next/headers";

export type FormState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

const registerSchema = z.object({
  name: z.string().trim().min(2, tx("Enter your name")).max(80),
  email: z.string().trim().toLowerCase().email(tx("Enter a valid email")).max(200),
  password: z.string().min(10, tx("Use at least 10 characters")).max(200).regex(/[A-Za-z]/, tx("Include a letter")).regex(/[0-9]/, tx("Include a number")),
  language: z.enum(["EN", "HI"]).default("EN"),
});

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  const t = await getT();
  const ip = await clientKey();
  if (!rateLimit(`register:${ip}`, 10, 60 * 60_000).ok) return { error: t("Too many sign-up attempts. Please try again later.") };
  const mode = registrationMode();
  if (mode === "closed") return { error: t("Sign-up is closed. Ask your mentor to create an account for you.") };
  if (mode === "invite" && !inviteCodeMatches(form.get("invite"))) return { fieldErrors: { invite: t("This invite code is not valid.") } };
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), t(i.message)])) };
  const { name, email, password, language } = parsed.data;
  const exists = await prisma.user.findUnique({ where: { email } });
  // Same message whether or not the account exists would leak nothing, but registration UX needs clarity;
  // we keep it generic to avoid confirming which emails are registered.
  if (exists) return { error: t("Could not create an account with these details. If you already have an account, sign in.") };
  const user = await prisma.user.create({ data: { name, email, passwordHash: await hashPassword(password), preferredLanguage: language } });
  const s = await createSession(user.id);
  await setSessionCookie(s.token, s.expiresAt);
  // The language picked on the form becomes the language of the whole app.
  (await cookies()).set(LANG_COOKIE, language, { path: "/", sameSite: "lax", maxAge: 365 * 86_400, secure: process.env.SECURE_COOKIES === "true" });
  redirect("/exams?welcome=1");
}

const loginSchema = z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200) });

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const t = await getT();
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: t("Enter your email and password.") };
  const ip = await clientKey();
  const rl = rateLimit(`login:${ip}:${parsed.data.email}`, 8, 15 * 60_000);
  if (!rl.ok) return { error: t("Too many attempts. Try again in {n} minutes.", { n: Math.ceil(rl.retryAfterSec / 60) }) };
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  const ok = user ? await verifyPassword(parsed.data.password, user.passwordHash) : await verifyPassword(parsed.data.password, await dummyHash());
  if (!user || !ok) return { error: t("Email or password is incorrect.") };
  const s = await createSession(user.id);
  await setSessionCookie(s.token, s.expiresAt);
  redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
}

export async function logoutAction() {
  await destroyCurrentSession();
  redirect("/");
}
