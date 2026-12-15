import { prisma } from "@/lib/server/db";
import { Badge, Card, Empty, PageHeader, Progress, Stat } from "@/components/ui";
import { reviewSummary } from "@/lib/server/app-reviews";
import { FACES } from "@/lib/review-faces";

export const metadata = { title: "Student reviews · Admin" };
export const dynamic = "force-dynamic";

const RECOMMEND_LABEL: Record<string, string> = { YES: "Would tell a friend", MAYBE: "Maybe", NO: "Would not" };
const RECOMMEND_TONE = { YES: "green", MAYBE: "amber", NO: "red" } as const;

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ rating?: string }> }) {
  const sp = await searchParams;
  const only = Number(sp.rating);
  const filter = only >= 1 && only <= 5 ? only : null;
  const [summary, reviews] = await Promise.all([
    reviewSummary(),
    prisma.appReview.findMany({
      where: filter ? { rating: filter } : undefined,
      orderBy: { updatedAt: "desc" },
      take: 500,
      include: { user: { select: { name: true, email: true } } },
    }),
  ]);
  const pct = (n: number) => (summary.total ? Math.round((n / summary.total) * 100) : 0);
  return (
    <div className="space-y-6">
      <PageHeader title="Student reviews" subtitle="What students say about the app. Each student has one review and can change it; the newest changes come first." />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Reviews" value={summary.total} />
        <Stat label="Average (out of 5)" value={summary.total ? summary.average.toFixed(1) : "–"} />
        <Stat label="Happy (4 or 5)" value={`${pct(summary.stars[4] + summary.stars[5])}%`} />
        <Stat label="Would tell a friend" value={`${pct(summary.recommend.YES ?? 0)}%`} />
      </div>
      <Card title="How happy students are">
        <ul className="space-y-2">
          {[...FACES].reverse().map((f) => (
            <li key={f.value}>
              <a href={filter === f.value ? "/admin/reviews" : `/admin/reviews?rating=${f.value}`} className="grid grid-cols-[7rem_1fr_3rem] items-center gap-3 rounded-lg px-1 py-0.5 text-sm hover:bg-slate-50">
                <span><span aria-hidden>{f.emoji}</span> {f.en}</span>
                <Progress value={pct(summary.stars[f.value])} tone={f.value >= 4 ? "green" : f.value === 3 ? "amber" : "red"} label={`${f.en}: ${summary.stars[f.value]}`} />
                <span className="text-right tabular-nums">{summary.stars[f.value]}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-slate-500">Click a row to see only those reviews.</p>
      </Card>
      {filter && (
        <p className="text-sm">Showing only “{FACES[filter - 1].en}” reviews. <a className="font-semibold text-brand-700 underline" href="/admin/reviews">Show all</a></p>
      )}
      {reviews.length === 0 ? (
        <Empty title="No reviews yet">Students can send one from “Give your review” in the menu.</Empty>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {reviews.map((r) => {
            const face = FACES[r.rating - 1];
            return (
              <Card key={r.id}>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-2xl" aria-hidden>{face.emoji}</span>
                  <strong>{r.rating}/5 · {face.en}</strong>
                  {r.recommend && <Badge tone={RECOMMEND_TONE[r.recommend as keyof typeof RECOMMEND_TONE] ?? "gray"}>{RECOMMEND_LABEL[r.recommend] ?? r.recommend}</Badge>}
                </div>
                {r.comment ? <p className="mt-2 whitespace-pre-wrap text-slate-800">“{r.comment}”</p> : <p className="mt-2 text-sm text-slate-400">No comment written.</p>}
                <p className="mt-2 text-xs text-slate-500">{r.user.name} · {r.user.email} · {r.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}</p>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
