import { activeExamCode } from "@/lib/exams";
import { requirePageUser } from "@/lib/server/auth";
import { topicCatalog } from "@/lib/server/queries";
import { Card, PageHeader } from "@/components/ui";
import { MockPicker } from "@/components/MockPicker";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Practice · ExamMentor AI" };

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ topic?: string; feedback?: string }> }) {
  const user = await requirePageUser();
  const { topic, feedback } = await searchParams;
  const [catalog, lang] = await Promise.all([topicCatalog(activeExamCode(user.targetExam)), getLang()]);
  const subjects = catalog.subjects.map((s) => ({ id: s.id, name: catalog.subjectLabel(s.id, lang), topics: s.topics.map((t) => ({ id: t.id, name: catalog.topicLabel(t.id, lang) })) }));
  const initialTopic = topic && catalog.topicName.has(topic) ? topic : undefined;
  return (
    <div className="space-y-6">
      <PageHeader
        title={tr(lang, "Topic practice", "टॉपिक प्रैक्टिस")}
        subtitle={tr(
          lang,
          "Practise one topic. If you choose to see answers after each question, you see the right answer, how to solve it and why your choice was wrong before you move on. Once you see the answer, you cannot change yours.",
          "एक टॉपिक का अभ्यास करें। अगर आप हर प्रश्न के बाद उत्तर देखना चुनते हैं, तो आगे बढ़ने से पहले सही उत्तर, हल करने का तरीका और आपका उत्तर गलत क्यों था, दिखेगा। उत्तर देखने के बाद आप अपना उत्तर नहीं बदल सकते।",
        )}
      />
      <Card>
        <MockPicker subjects={subjects} only={["TOPIC_PRACTICE"]} initialType="TOPIC_PRACTICE" initialTopic={initialTopic} initialFeedback={feedback === "end" ? "END_OF_SET" : "IMMEDIATE"} lang={lang} />
      </Card>
    </div>
  );
}
