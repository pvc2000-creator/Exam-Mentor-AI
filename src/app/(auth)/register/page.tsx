import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/server/auth";
import { registrationMode } from "@/lib/server/registration";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export const metadata = { title: "Create account · ExamMentor AI" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  const mode = registrationMode();
  const lang = await getLang();
  const t = (en: string, hi: string) => tr(lang, en, hi);
  if (mode === "closed")
    return (
      <div className="mx-auto max-w-md">
        <div className="card">
          <h1 className="h1 mb-1">{t("Sign-up is closed", "अभी नया खाता नहीं बन सकता")}</h1>
          <p className="muted">{t("This is a private trial. Ask your mentor to create an account for you, then", "यह निजी ट्रायल है। अपने मेंटर से खाता बनवाएँ, फिर")} <a className="text-brand-600 underline" href="/login">{t("sign in", "साइन इन करें")}</a>.</p>
        </div>
      </div>
    );
  return (
    <div className="mx-auto max-w-md">
      <div className="card animate-pop overflow-hidden">
        <div className="hero -mx-4 -mt-4 mb-6 rounded-b-none rounded-t-3xl px-5 py-6 sm:-mx-6 sm:-mt-6 sm:px-6">
          <p className="relative text-xs font-bold uppercase tracking-widest text-accent-300">{t("Welcome", "स्वागत है")}</p>
          <h1 className="relative mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{t("Create your account", "अपना खाता बनाएँ")}</h1>
          <p className="relative mt-1 text-sm text-white/70">{t("Your progress is private to you. Nothing is shared with other students.", "आपकी प्रगति केवल आप देख सकते हैं। दूसरे छात्रों से कुछ भी साझा नहीं होता।")}</p>
        </div>
        <RegisterForm needsInvite={mode === "invite"} lang={lang} />
      </div>
    </div>
  );
}
