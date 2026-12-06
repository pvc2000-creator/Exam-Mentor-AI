import { latestNews } from "@/lib/server/news";
import { Card, PageHeader } from "@/components/ui";
import { NewsList } from "@/components/NewsList";

export const metadata = { title: "Exam news · ExamMentor AI" };
export const dynamic = "force-dynamic";

export default async function NewsPage() {
  const items = await latestNews(50);
  return (
    <div className="space-y-6">
      <PageHeader title="Exam news" subtitle="Vacancies, application dates, admit cards, answer keys and results for MP Police Constable. Always confirm on the official website before acting." />
      <Card><NewsList items={items} /></Card>
    </div>
  );
}
