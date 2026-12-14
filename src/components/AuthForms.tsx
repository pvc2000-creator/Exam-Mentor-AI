"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, registerAction, type FormState } from "@/app/actions/auth";
import type { Lang } from "@/lib/i18n";

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-red-600">{msg}</p> : null;
}

export function RegisterForm({ needsInvite = false, lang = "EN" }: { needsInvite?: boolean; lang?: Lang }) {
  const [state, action, pending] = useActionState<FormState, FormData>(registerAction, undefined);
  const t = (en: string, hi: string) => (lang === "HI" ? hi : en);
  return (
    <form action={action} className="space-y-4" noValidate>
      {state?.error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {needsInvite && (
        <div>
          <label className="label" htmlFor="invite">{t("Invite code", "इनवाइट कोड")}</label>
          <input className="input" id="invite" name="invite" autoComplete="off" required />
          <p className="mt-1 text-xs text-slate-500">{t("This is a private trial. Your mentor gives you the code.", "यह निजी ट्रायल है। कोड आपके मेंटर देंगे।")}</p>
          <FieldError msg={state?.fieldErrors?.invite} />
        </div>
      )}
      <div>
        <label className="label" htmlFor="name">{t("Full name", "पूरा नाम")}</label>
        <input className="input" id="name" name="name" autoComplete="name" required />
        <FieldError msg={state?.fieldErrors?.name} />
      </div>
      <div>
        <label className="label" htmlFor="email">{t("Email", "ईमेल")}</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
        <FieldError msg={state?.fieldErrors?.email} />
      </div>
      <div>
        <label className="label" htmlFor="password">{t("Password", "पासवर्ड")}</label>
        <input className="input" id="password" name="password" type="password" autoComplete="new-password" required aria-describedby="pw-help" />
        <p id="pw-help" className="mt-1 text-xs text-slate-500">{t("At least 10 characters with a letter and a number.", "कम से कम 10 अक्षर, जिसमें एक अक्षर (a-z) और एक अंक (0-9) हो।")}</p>
        <FieldError msg={state?.fieldErrors?.password} />
      </div>
      <div>
        <label className="label" htmlFor="language">{t("App and question language", "ऐप और प्रश्नों की भाषा")}</label>
        <select className="input" id="language" name="language" defaultValue={lang}>
          <option value="EN">English</option>
          <option value="HI">हिन्दी (Hindi)</option>
        </select>
      </div>
      <button className="btn-accent w-full py-3.5 text-base" disabled={pending} type="submit">{pending ? t("Creating account…", "खाता बन रहा है…") : t("Create account", "खाता बनाएँ")}</button>
      <p className="muted text-center">{t("Already registered?", "पहले से खाता है?")} <Link className="link" href="/login">{t("Sign in", "साइन इन")}</Link></p>
    </form>
  );
}

export function LoginForm({ lang = "EN" }: { lang?: Lang }) {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, undefined);
  const t = (en: string, hi: string) => (lang === "HI" ? hi : en);
  return (
    <form action={action} className="space-y-4" noValidate>
      {state?.error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <div>
        <label className="label" htmlFor="email">{t("Email", "ईमेल")}</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <label className="label" htmlFor="password">{t("Password", "पासवर्ड")}</label>
        <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <button className="btn-accent w-full py-3.5 text-base" disabled={pending} type="submit">{pending ? t("Signing in…", "साइन इन हो रहा है…") : t("Sign in", "साइन इन")}</button>
      <p className="muted text-center">{t("New here?", "नए हैं?")} <Link className="link" href="/register">{t("Create an account", "खाता बनाएँ")}</Link></p>
    </form>
  );
}
