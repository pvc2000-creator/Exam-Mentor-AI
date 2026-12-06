import { prisma } from "@/lib/server/db";
import { Card, PageHeader } from "@/components/ui";
import { NewsForm } from "@/components/admin/NewsForm";
import { PostButton } from "@/components/admin/PostButton";
import { NEWS_LABEL } from "@/lib/server/news";

export const metadata = { title: "News · Admin · ExamMentor AI" };

export default async function AdminNews() {
  const items = await prisma.announcement.findMany({ orderBy: [{ publishedOn: "desc" }, { createdAt: "desc" }], take: 100 });
  return (
    <div className="space-y-6">
      <PageHeader title="Exam news" subtitle="Posts appear on the home page, the dashboard and the News page. Link every post to the official notice (MPESB or MP Police)." />
      <Card title="Post an update"><NewsForm /></Card>
      <Card title={`All posts (${items.length})`}>
        <ul className="divide-y divide-slate-100 text-sm">
          {items.map((n) => (
            <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{n.title}</p>
                <p className="text-xs text-slate-500">{NEWS_LABEL[n.category]} · {n.publishedOn.toISOString().slice(0, 10)} · {n.isPublished ? "published" : "hidden"}{n.isPinned ? " · pinned" : ""} · <a className="underline" href={n.sourceUrl} target="_blank" rel="noopener noreferrer">source</a></p>
              </div>
              <span className="flex flex-wrap gap-2">
                <PostButton url={`/api/admin/news/${n.id}`} body={{ action: "publish", value: !n.isPublished }} label={n.isPublished ? "Hide" : "Publish"} className="btn-secondary px-2 py-1 text-xs" />
                <PostButton url={`/api/admin/news/${n.id}`} body={{ action: "pin", value: !n.isPinned }} label={n.isPinned ? "Unpin" : "Pin"} className="btn-secondary px-2 py-1 text-xs" />
                <PostButton url={`/api/admin/news/${n.id}`} body={{ action: "delete" }} label="Delete" className="btn-danger px-2 py-1 text-xs" confirm="Delete this post?" />
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
