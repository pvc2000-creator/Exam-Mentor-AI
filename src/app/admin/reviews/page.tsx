import { prisma } from "@/lib/server/db";
import { Badge, Card, Empty, PageHeader, Progress, Stat } from "@/components/ui";
import { markReviewsSeen, reviewSummary } from "@/lib/server/app-reviews";
import { FACES } from "@/lib/review-faces";

export const metadata = { title: "Student reviews · Admin" };
export const dynamic = "force-dynamic";

const RECOMMEND_LABEL: Record<string, string> = { YES: "Would tell a friend", MAYBE: "Maybe would tell a friend", NO: "Would not tell a friend" };
const RECOMMEND_TONE = { YES: "green", MAYBE: "amber", NO: "red" } as const;

function Stars({ n }: { n: number }) {
  return (
    <span aria-label={`${n} out of 5 stars`} className="text-xl leading-none tracking-tight">
      <span className="text-amber-400">{"★".repeat(n)}</span>
      <span className="text-slate-300">{"★".repeat(5 - n)}</span>
    </span>
  );
}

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
  const fresh = reviews.filter((r) => !r.seenAt);
  // They are shown now, so they are no longer "new" next time.
  if (fresh.length) await markReviewsSeen(fresh.map((r) => r.id));
  const pct = (n: number) => (summary.total ? Math.round((n / summary.total) * 100) : 0);
  return (
    <div className="space-y-6">
      <PageHeader title="Student reviews" subtitle="Every review students send: stars, who sent it, what they liked and what they did not. Newest first. A student who changes a review shows up as new again." />
      {fresh.length > 0 && <p className="rounded-2xl bg-pink-50 px-4 py-3 font-semibold text-pink-800">🔔 {fresh.length} new {fresh.length === 1 ? "review" : "reviews"} since you last looked. They are marked “New” below.</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Reviews" value={summary.total} />
        <Stat label="Average stars" value={summary.total ? `${summary.average.toFixed(1)} / 5` : "–"} />
        <Stat label="Happy (4 or 5 stars)" value={`${pct(summary.stars[4] + summary.stars[5])}%`} />
        <Stat label="Would tell a friend" value={`${pct(summary.recommend.YES ?? 0)}%`} />
      </div>
      <Card title="How many stars students gave">
        <ul className="space-y-2">
          {[5, 4, 3, 2, 1].map((n) => (
            <li key={n}>
              <a href={filter === n ? "/admin/reviews" : `/admin/reviews?rating=${n}`} className={`grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 rounded-lg px-1 py-0.5 text-sm hover:bg-slate-50 ${filter === n ? "bg-brand-50" : ""}`}>
                <Stars n={n} />
                <Progress value={pct(summary.stars[n])} tone={n >= 4 ? "green" : n === 3 ? "amber" : "red"} label={`${n} stars: ${summary.stars[n]}`} />
                <span className="text-right tabular-nums">{summary.stars[n]}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-slate-500">Click a row to see only those reviews.</p>
      </Card>
      {filter && (
        <p className="text-sm">Showing only {filter}-star reviews. <a className="font-semibold text-brand-700 underline" href="/admin/reviews">Show all</a></p>
      )}
      {reviews.length === 0 ? (
        <Empty title="No reviews yet">Students can send one from “Give your review” in the menu.</Empty>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {reviews.map((r) => {
            const face = FACES[r.rating - 1];
            return (
              <Card key={r.id} className={!r.seenAt ? "ring-2 ring-pink-300" : undefined}>
                <div className="flex flex-wrap items-center gap-2">
                  <Stars n={r.rating} />
                  <strong className="text-sm">{r.rating}/5 · {face.en} <span aria-hidden>{face.emoji}</span></strong>
                  {!r.seenAt && <Badge tone="red">New</Badge>}
                </div>
                <p className="mt-2 font-semibold text-slate-900">{r.user.name}</p>
                <p className="text-sm"><a className="text-brand-700 underline" href={`mailto:${r.user.email}`}>{r.user.email}</a> · <span className="text-slate-500">{r.updatedAt.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}</span></p>
                {r.recommend && <div className="mt-2"><Badge tone={RECOMMEND_TONE[r.recommend as keyof typeof RECOMMEND_TONE] ?? "gray"}>{RECOMMEND_LABEL[r.recommend] ?? r.recommend}</Badge></div>}
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="rounded-xl bg-emerald-50 p-2.5">
                    <dt className="font-semibold text-emerald-800">👍 Liked</dt>
                    <dd className="whitespace-pre-wrap text-slate-800">{r.comment ?? <span className="text-slate-400">Nothing written</span>}</dd>
                  </div>
                  <div className="rounded-xl bg-red-50 p-2.5">
                    <dt className="font-semibold text-red-800">👎 Did not like / make better</dt>
                    <dd className="whitespace-pre-wrap text-slate-800">{r.improve ?? <span className="text-slate-400">Nothing written</span>}</dd>
                  </div>
                </dl>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
