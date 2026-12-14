import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { Card, PageHeader } from "@/components/ui";
import { DeleteAccountForm } from "@/components/DeleteAccountForm";
import { LanguageToggle } from "@/components/LanguageToggle";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Account · ExamMentor AI" };

export default async function AccountPage() {
  const user = await requirePageUser();
  const lang = await getLang();
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const [attempts, responses] = await Promise.all([prisma.attempt.count({ where: { userId: user.id } }), prisma.response.count({ where: { userId: user.id } })]);
  return (
    <div className="space-y-6">
      <PageHeader title={t("Your account", "आपका खाता")} subtitle={`${user.name} · ${user.email}`} />
      <Card title={t("Language", "भाषा")} subtitle={t("The whole app, your results and explanations switch to this language.", "पूरा ऐप, आपके रिज़ल्ट और हल इसी भाषा में दिखेंगे।")}>
        <p className="mb-3 text-sm text-slate-700">{t("Now: English", "अभी: हिन्दी")}</p>
        <LanguageToggle lang={lang} />
      </Card>
      <Card title={t("Your data", "आपका डेटा")} subtitle={t("Your learning profile is visible only to you. Administrators can manage questions and syllabus, not read your answers through the app.", "आपकी पढ़ाई की जानकारी केवल आप देख सकते हैं। एडमिन प्रश्न और सिलेबस संभालते हैं, ऐप में आपके उत्तर नहीं पढ़ सकते।")}>
        <p className="text-sm text-slate-700">{t(`Stored: ${attempts} test attempts and ${responses} answer records, plus the progress and to-do lists made from them.`, `सेव है: ${attempts} टेस्ट और ${responses} उत्तर, और उनसे बनी प्रगति और करने की सूचियाँ।`)}</p>
        <a className="btn-secondary mt-3 inline-block" href="/api/account/export" download>{t("Download all my data (JSON)", "मेरा सारा डेटा डाउनलोड करें (JSON)")}</a>
      </Card>
      <Card title={t("Delete account", "खाता हटाएँ")} subtitle={t("This removes your account, tests, answers, progress and to-do lists. It cannot be undone.", "इससे आपका खाता, टेस्ट, उत्तर, प्रगति और सूचियाँ हट जाएँगी। यह वापस नहीं हो सकता।")}>
        <DeleteAccountForm lang={lang} />
      </Card>
    </div>
  );
}
