import { activeExamCode } from "@/lib/exams";
import Link from "next/link";
import { requirePageUser } from "@/lib/server/auth";
import { topicCatalog } from "@/lib/server/queries";
import { topPatterns } from "@/lib/server/coach";
import { PatternCard } from "@/components/CoachParts";
import { Empty, PageHeader } from "@/components/ui";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "My mistake patterns · ExamMentor AI" };

/** The student's top mistake patterns from their last 2 to 4 tests, each with a 3-step fix. */
export default async function PatternsPage() {
  const [user, lang] = await Promise.all([requirePageUser(), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const [{ patterns, tests }, cat] = await Promise.all([topPatterns(user.id), topicCatalog(activeExamCode(user.targetExam))]);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title={t("Where your marks go", "आपके अंक कहाँ जाते हैं")}
        subtitle={t(
          "We looked at your last few tests and the reasons you gave. Fix the first one and you will feel the difference in your next mock.",
          "हमने आपके पिछले कुछ टेस्ट और आपके बताए कारण देखे। पहले वाले को सुधारें, अगले मॉक में फ़र्क महसूस होगा।",
        )}
      />
      {patterns.length === 0 ? (
        <Empty title={tests < 2 ? t("Take one more test", "एक और टेस्ट दें") : t("No clear pattern yet. Great going!", "अभी कोई साफ़ पैटर्न नहीं। बहुत बढ़िया!")}>
          {tests < 2
            ? <>{t("After 2 tests and their reviews, your patterns show up here.", "2 टेस्ट और उनकी जाँच के बाद आपके पैटर्न यहाँ दिखेंगे।")} <Link className="underline" href="/mocks">{t("Choose a mock", "मॉक चुनें")}</Link></>
            : t("Your mistakes are spread out, not stuck on one topic. Keep taking mocks.", "आपकी गलतियाँ किसी एक टॉपिक में नहीं अटकी हैं। मॉक देते रहें।")}
        </Empty>
      ) : (
        patterns.map((p, i) => <PatternCard key={p.topicId} p={p} rank={i + 1} topicName={cat.topicLabel(p.topicId, lang)} lang={lang} />)
      )}
    </div>
  );
}
