import { requirePageUser } from "@/lib/server/auth";
import { PageHeader } from "@/components/ui";
import { StartMockButton } from "@/components/StartMockButton";
import { ErrorLogView } from "@/components/ErrorLogView";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "My error log · ExamMentor AI" };

export default async function ErrorsPage() {
  const [user, lang] = await Promise.all([requirePageUser(), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("My error log", "मेरी गलतियों की सूची")}
        subtitle={t(
          "Every wrong answer you marked after a test. Your next practice test asks these again and gives more questions from the topics where they happen most.",
          "हर टेस्ट के बाद जिन गलत उत्तरों का कारण आपने चुना, वे सब यहाँ हैं। आपका अगला प्रैक्टिस टेस्ट इन्हें फिर पूछता है और जहाँ गलतियाँ ज़्यादा हैं, उन टॉपिक से ज़्यादा प्रश्न देता है।",
        )}
        action={<StartMockButton type="ADAPTIVE_WEAKNESS" label={t("Practice test from my mistakes", "मेरी गलतियों से प्रैक्टिस टेस्ट")} lang={lang} />}
      />
      <ErrorLogView userId={user.id} lang={lang} />
    </div>
  );
}
