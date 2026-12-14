import { requirePageUser } from "@/lib/server/auth";
import { topicCatalog } from "@/lib/server/queries";
import { Card, PageHeader } from "@/components/ui";
import { MockPicker } from "@/components/MockPicker";
import { getT } from "@/lib/i18n/server";
import { nameIn } from "@/lib/i18n/core";

export const metadata = { title: "Practice · ExamMentor AI" };

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ topic?: string; feedback?: string }> }) {
  await requirePageUser();
  const { topic, feedback } = await searchParams;
  const [catalog, t] = await Promise.all([topicCatalog(), getT()]);
  const subjects = catalog.subjects.map((s) => ({ id: s.id, name: nameIn(t.lang, s), topics: s.topics.map((tp) => ({ id: tp.id, name: nameIn(t.lang, tp) })) }));
  const initialTopic = topic && catalog.topicName.has(topic) ? topic : undefined;
  return (
    <div className="space-y-6">
      <PageHeader title={t("Topic practice")} subtitle={t("Practise one topic. If you pick feedback after each question, you see the right answer and the explanation straight away. After that the answer cannot be changed.")} />
      <Card>
        <MockPicker subjects={subjects} only={["TOPIC_PRACTICE"]} initialType="TOPIC_PRACTICE" initialTopic={initialTopic} initialFeedback={feedback === "end" ? "END_OF_SET" : "IMMEDIATE"} />
      </Card>
    </div>
  );
}
