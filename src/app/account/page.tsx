import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { Card, PageHeader } from "@/components/ui";
import { DeleteAccountForm } from "@/components/DeleteAccountForm";
import { LangSwitch } from "@/components/Lang";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "Account · ExamMentor AI" };

export default async function AccountPage() {
  const user = await requirePageUser();
  const [t, attempts, responses] = await Promise.all([getT(), prisma.attempt.count({ where: { userId: user.id } }), prisma.response.count({ where: { userId: user.id } })]);
  return (
    <div className="space-y-6">
      <PageHeader title={t("Your account")} subtitle={`${user.name} · ${user.email}`} />
      <Card title={t("Language")} subtitle={t("The whole app, the questions and the explanations show in this language. Questions that have no Hindi yet stay in English.")}>
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-semibold text-slate-900">{t.lang === "HI" ? "हिन्दी" : "English"}</p>
          <LangSwitch />
        </div>
      </Card>
      <Card title={t("Your data")} subtitle={t("Only you can see how you are doing. Admins can manage questions and the syllabus, but cannot read your answers in the app.")}>
        <p className="text-sm text-slate-700">{t("Saved: {tests} tests and {answers} answers, and the study plan made from them.", { tests: attempts, answers: responses })}</p>
        <a className="btn-secondary mt-3 inline-block" href="/api/account/export" download>{t("Download all my data (JSON)")}</a>
      </Card>
      <Card title={t("Delete account")} subtitle={t("This removes your account, tests, answers, progress and study plan. It cannot be undone.")}>
        <DeleteAccountForm />
      </Card>
    </div>
  );
}
