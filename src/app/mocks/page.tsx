import { activeExamCode } from "@/lib/exams";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { expireOverdue } from "@/lib/server/mocks";
import { topicCatalog } from "@/lib/server/queries";
import { Card, PageHeader } from "@/components/ui";
import { MockPicker } from "@/components/MockPicker";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Mocks · ExamMentor AI" };

type Kind = "DIAGNOSTIC" | "FULL_LENGTH" | "TOPIC_PRACTICE" | "ADAPTIVE_WEAKNESS";

export default async function MocksPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const user = await requirePageUser();
  await expireOverdue(user.id);
  const lang = await getLang();
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const [catalog, startingDone] = await Promise.all([
    topicCatalog(activeExamCode(user.targetExam)),
    prisma.attempt.count({ where: { userId: user.id, status: { not: "IN_PROGRESS" }, mockTest: { type: "DIAGNOSTIC" } } }),
  ]);
  // The starting test is offered until the student has taken it once; then only the three kinds remain.
  const kinds: Kind[] = startingDone ? ["FULL_LENGTH", "TOPIC_PRACTICE", "ADAPTIVE_WEAKNESS"] : ["DIAGNOSTIC", "FULL_LENGTH", "TOPIC_PRACTICE", "ADAPTIVE_WEAKNESS"];
  const initialType = (kinds as string[]).includes(type ?? "") ? (type as Kind) : kinds[0];
  const subjects = catalog.subjects.map((s) => ({ id: s.id, name: catalog.subjectLabel(s.id, lang), topics: s.topics.map((x) => ({ id: x.id, name: catalog.topicLabel(x.id, lang) })) }));
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Mocks", "मॉक टेस्ट")}
        subtitle={
          startingDone
            ? t("Pick one: a full mock like the real exam, practice on one topic, or your old mistakes.", "एक चुनें: असली परीक्षा जैसा पूरा मॉक, एक टॉपिक का अभ्यास, या आपकी पुरानी गलतियाँ।")
            : t("New here? Start with the 50-question starting test to see where you stand.", "नए हैं? पहले 50 प्रश्नों का शुरुआती टेस्ट दें और देखें आप कहाँ खड़े हैं।")
        }
      />
      <Card><MockPicker key={initialType} subjects={subjects} initialType={initialType} only={kinds} lang={lang} /></Card>
    </div>
  );
}
