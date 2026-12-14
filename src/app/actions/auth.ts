"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/server/db";
import { clientKey, createSession, dummyHash, destroyCurrentSession, hashPassword, setSessionCookie, verifyPassword } from "@/lib/server/auth";
import { rateLimit } from "@/lib/server/rate-limit";
import { inviteCodeMatches, registrationMode } from "@/lib/server/registration";
import { getLang } from "@/lib/server/lang";
import { cookies } from "next/headers";
import { LANG_COOKIE } from "@/lib/i18n";

/** Hindi for the form messages, used when the app is set to Hindi. */
const HI: Record<string, string> = {
  "Enter your name": "अपना नाम लिखें",
  "Enter a valid email": "सही ईमेल लिखें",
  "Use at least 10 characters": "कम से कम 10 अक्षर रखें",
  "Include a letter": "कम से कम एक अक्षर (a-z) रखें",
  "Include a number": "कम से कम एक अंक (0-9) रखें",
  "Too many sign-up attempts. Please try again later.": "बहुत बार कोशिश हुई। थोड़ी देर बाद फिर कोशिश करें।",
  "Sign-up is closed. Ask your mentor to create an account for you.": "अभी नया खाता नहीं बन सकता। अपने मेंटर से खाता बनवाएँ।",
  "This invite code is not valid.": "यह इनवाइट कोड सही नहीं है।",
  "Could not create an account with these details. If you already have an account, sign in.": "इन जानकारियों से खाता नहीं बन पाया। अगर आपका खाता पहले से है, तो साइन इन करें।",
  "Enter your email and password.": "अपना ईमेल और पासवर्ड लिखें।",
  "Email or password is incorrect.": "ईमेल या पासवर्ड गलत है।",
};
async function say(en: string) {
  return (await getLang()) === "HI" ? HI[en] ?? en : en;
}

export type FormState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200),
  password: z.string().min(10, "Use at least 10 characters").max(200).regex(/[A-Za-z]/, "Include a letter").regex(/[0-9]/, "Include a number"),
  language: z.enum(["EN", "HI"]).default("EN"),
});

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  const ip = await clientKey();
  if (!rateLimit(`register:${ip}`, 10, 60 * 60_000).ok) return { error: await say("Too many sign-up attempts. Please try again later.") };
  const mode = registrationMode();
  if (mode === "closed") return { error: await say("Sign-up is closed. Ask your mentor to create an account for you.") };
  if (mode === "invite" && !inviteCodeMatches(form.get("invite"))) return { fieldErrors: { invite: await say("This invite code is not valid.") } };
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: Object.fromEntries(await Promise.all(parsed.error.issues.map(async (i) => [String(i.path[0]), await say(i.message)]))) };
  const { name, email, password, language } = parsed.data;
  const exists = await prisma.user.findUnique({ where: { email } });
  // Same message whether or not the account exists would leak nothing, but registration UX needs clarity;
  // we keep it generic to avoid confirming which emails are registered.
  if (exists) return { error: await say("Could not create an account with these details. If you already have an account, sign in.") };
  const user = await prisma.user.create({ data: { name, email, passwordHash: await hashPassword(password), preferredLanguage: language } });
  const s = await createSession(user.id);
  await setSessionCookie(s.token, s.expiresAt);
  // The language picked at sign-up becomes the app's language straight away.
  (await cookies()).set(LANG_COOKIE, language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: process.env.SECURE_COOKIES === "true" });
  redirect("/exams?welcome=1");
}

const loginSchema = z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200) });

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: await say("Enter your email and password.") };
  const ip = await clientKey();
  const rl = rateLimit(`login:${ip}:${parsed.data.email}`, 8, 15 * 60_000);
  if (!rl.ok) {
    const min = Math.ceil(rl.retryAfterSec / 60);
    return { error: (await getLang()) === "HI" ? `बहुत बार कोशिश हुई। ${min} मिनट बाद फिर कोशिश करें।` : `Too many attempts. Try again in ${min} minute(s).` };
  }
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  const ok = user ? await verifyPassword(parsed.data.password, user.passwordHash) : await verifyPassword(parsed.data.password, await dummyHash());
  if (!user || !ok) return { error: await say("Email or password is incorrect.") };
  const s = await createSession(user.id);
  await setSessionCookie(s.token, s.expiresAt);
  redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
}

export async function logoutAction() {
  await destroyCurrentSession();
  redirect("/");
}
