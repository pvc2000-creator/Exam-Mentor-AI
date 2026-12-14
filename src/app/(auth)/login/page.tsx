import { redirect } from "next/navigation";
import { LoginForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/server/auth";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Sign in · ExamMentor AI" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  const lang = await getLang();
  const t = (en: string, hi: string) => tr(lang, en, hi);
  return (
    <div className="mx-auto max-w-md">
      <div className="card animate-pop overflow-hidden">
        <div className="hero -mx-4 -mt-4 mb-6 rounded-b-none rounded-t-3xl px-5 py-6 sm:-mx-6 sm:-mt-6 sm:px-6">
          <p className="relative text-xs font-bold uppercase tracking-widest text-accent-300">{t("Welcome back", "फिर से स्वागत है")}</p>
          <h1 className="relative mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{t("Sign in", "साइन इन")}</h1>
          <p className="relative mt-1 text-sm text-white/70">{t("Continue your preparation where you left off.", "जहाँ छोड़ा था, वहीं से तैयारी जारी रखें।")}</p>
        </div>
        <LoginForm lang={lang} />
      </div>
    </div>
  );
}
