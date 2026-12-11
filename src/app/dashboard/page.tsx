import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, ArrowRight, ChevronRight, ClipboardList, Lightbulb, Megaphone, PlayCircle, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { requirePageUser } from "@/lib/server/auth";
import { getDashboard } from "@/lib/server/queries";
import { prisma } from "@/lib/server/db";
import { latestNews, NEWS_LABEL } from "@/lib/server/news";
import { errorLog } from "@/lib/server/review";
import { Card, ScoreRing } from "@/components/ui";
import { StartMockButton } from "@/components/StartMockButton";
import { pct, secs, testTitle } from "@/lib/labels";
import { MISTAKE_WORDS, scoreVerdict } from "@/lib/result-words";
import { STUDENT_ERROR_TYPES, countByType } from "@/lib/engine/student-errors";

export const metadata = { title: "Dashboard · ExamMentor AI" };

const TONE_TEXT = { red: "text-red-600", amber: "text-amber-600", blue: "text-brand-600", green: "text-emerald-600" } as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requirePageUser();
  const d = await getDashboard(user.id);
  const [pendingReview, news, mistakes] = await Promise.all([
    prisma.attempt.findFirst({ where: { userId: user.id, status: { not: "IN_PROGRESS" }, reviewCompletedAt: null }, orderBy: { submittedAt: "desc" }, select: { id: true, mockTest: { select: { title: true, type: true } } } }),
    latestNews(3),
    errorLog(user.id),
  ]);
  const { welcome } = await searchParams;
  const fresh = d.attempts.length === 0;
  const first = user.name.split(" ")[0];
  const hour = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const last = d.attempts[0];
  const prev = d.attempts[1];
  const lastPct = last ? Math.round(last.pct * 100) : 0;
  const change = last && prev ? lastPct - Math.round(prev.pct * 100) : null;
  const trend = [...d.attempts].slice(0, 8).reverse();

  const counts = countByType(mistakes);
  const topMistakes = STUDENT_ERROR_TYPES.filter((t) => counts[t] > 0).sort((a, b) => counts[b] - counts[a]).slice(0, 3);
  const maxMistake = Math.max(1, ...topMistakes.map((t) => counts[t]));

  return (
    <div className="space-y-6">
      {/* 1. Welcome */}
      <section className="hero animate-rise" aria-label="Welcome">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-fuchsia-300/20 blur-2xl" />
        <div className="relative">
          <p className="text-sm font-medium text-white/80">{greet} 👋</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Welcome, {first}</h1>
          <p className="mt-2 max-w-xl text-white/85">
            {fresh
              ? welcome
                ? "Let's find your starting point with one short test."
                : "Take the starting test so the app can make practice tests just for you."
              : "Here is how you are doing, and what to do next."}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {fresh ? (
              <StartMockButton type="DIAGNOSTIC" label="Take the starting test" className="btn-light px-5 py-3 text-base" />
            ) : (
              <StartMockButton type="ADAPTIVE_WEAKNESS" label="Next personalised mock" className="btn-light px-5 py-3 text-base" />
            )}
            <Link href="/mocks" className="btn-ghost-light px-5 py-3 text-base">All mock tests</Link>
          </div>
        </div>
      </section>

      {(d.inProgress || pendingReview) && (
        <div className="space-y-3">
          {d.inProgress && (
            <Link href={`/attempt/${d.inProgress.id}`} className="card-link flex items-center gap-3 border-brand-200 bg-brand-50/80">
              <PlayCircle aria-hidden className="h-8 w-8 shrink-0 text-brand-600" />
              <span className="min-w-0 flex-1"><span className="block font-semibold">Finish your test: {testTitle(d.inProgress.mockTest)}</span><span className="muted block">Your answers are saved.</span></span>
              <span className="btn-primary shrink-0">Resume</span>
            </Link>
          )}
          {pendingReview && (
            <Link href={`/results/${pendingReview.id}/review`} className="card-link flex items-center gap-3 border-red-200 bg-red-50/80">
              <AlertTriangle aria-hidden className="h-8 w-8 shrink-0 text-red-600" />
              <span className="min-w-0 flex-1"><span className="block font-semibold">Mark your mistakes: {testTitle(pendingReview.mockTest)}</span><span className="muted block">Your result opens after you mark why each wrong answer went wrong.</span></span>
              <span className="btn-primary shrink-0">Continue</span>
            </Link>
          )}
        </div>
      )}

      {/* 2. Government updates */}
      <Card
        title="Government updates"
        subtitle="Latest notices for MP Police Constable"
        icon={<Megaphone className="h-5 w-5" />}
        action={<Link href="/news" className="link text-sm">See all <ArrowRight aria-hidden className="h-4 w-4" /></Link>}
      >
        {news.length ? (
          <ul className="grid gap-3 md:grid-cols-3">
            {news.map((n) => (
              <li key={n.id}>
                <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer" className="group block h-full rounded-xl border border-slate-200 bg-slate-50/60 p-3 transition hover:border-brand-200 hover:bg-brand-50/60">
                  <span className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="rounded-full bg-brand-100 px-2 py-0.5 font-semibold text-brand-700">{NEWS_LABEL[n.category]}</span>
                    {n.isPinned && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">Important</span>}
                    <time className="text-slate-500" dateTime={n.publishedOn.toISOString().slice(0, 10)}>{n.publishedOn.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}</time>
                  </span>
                  <span className="mt-1.5 line-clamp-2 block font-semibold text-slate-900 group-hover:text-brand-800">{n.title}</span>
                  {n.titleHi && <span className="mt-0.5 line-clamp-1 block text-sm text-slate-600">{n.titleHi}</span>}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No updates posted yet. New notices will show here.</p>
        )}
      </Card>

      {/* 3. Performance */}
      <Card title="My performance" subtitle={fresh ? "Shows after your first test" : `From ${d.attempts.length} ${d.attempts.length === 1 ? "test" : "tests"}`} icon={<TrendingUp className="h-5 w-5" />}>
        {fresh ? (
          <p className="text-slate-600">Your marks, accuracy and speed will show here after your first test. The starting test has 30 questions and takes about 36 minutes.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-5">
            <Link href={`/results/${last.id}`} className="group rounded-2xl bg-gradient-to-br from-brand-50 to-violet-50 p-4 ring-1 ring-brand-100 transition hover:ring-brand-300 md:col-span-2">
              <span className="block text-xs font-semibold uppercase tracking-wide text-brand-700">Latest test</span>
              <span className="mt-1 block text-4xl font-extrabold text-slate-900">
                {last.score}<span className="text-xl font-semibold text-slate-400"> / {last.maxScore}</span>
              </span>
              <span className={clsx("mt-1 block text-sm font-semibold", TONE_TEXT[scoreVerdict(lastPct).tone])}>{lastPct}% · {scoreVerdict(lastPct).title}</span>
              {change !== null && (
                <span className={clsx("mt-1 flex items-center gap-1 text-sm", change >= 0 ? "text-emerald-700" : "text-red-600")}>
                  {change >= 0 ? <TrendingUp aria-hidden className="h-4 w-4" /> : <TrendingDown aria-hidden className="h-4 w-4" />}
                  {change === 0 ? "Same as the test before" : `${Math.abs(change)}% ${change > 0 ? "up" : "down"} from the test before`}
                </span>
              )}
              <span className="mt-2 flex items-center gap-1 text-sm font-semibold text-brand-700">{testTitle(last)} <ChevronRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
            </Link>
            <div className="grid grid-cols-3 gap-3 md:col-span-3 md:grid-cols-3">
              <Mini label="Accuracy" value={pct(d.totals.accuracy)} hint="of answered" />
              <Mini label="Answered" value={String(d.totals.answered)} hint="questions" />
              <Mini label="Speed" value={secs(d.totals.avgTimeMs)} hint="per question" />
              <div className="col-span-3 rounded-2xl border border-slate-200/70 bg-white p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Marks in recent tests</p>
                <div className="flex h-20 items-end gap-1.5" role="img" aria-label={`Recent scores: ${trend.map((a) => `${Math.round(a.pct * 100)}%`).join(", ")}`}>
                  {trend.map((a, i) => (
                    <Link key={a.id} href={`/results/${a.id}`} title={`${testTitle(a)}: ${Math.round(a.pct * 100)}%`} className="group flex h-full flex-1 flex-col justify-end">
                      <span
                        className={clsx("block rounded-t-md transition group-hover:opacity-80", i === trend.length - 1 ? "bg-gradient-to-t from-brand-600 to-violet-500" : "bg-brand-200")}
                        style={{ height: `${Math.max(6, Math.round(a.pct * 100))}%` }}
                      />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* 4. Error log pattern */}
      <Card
        title="My mistake pattern"
        subtitle="Why your answers go wrong most often"
        icon={<AlertTriangle className="h-5 w-5" />}
        action={mistakes.length ? <Link href="/errors" className="link text-sm">Full error log <ArrowRight aria-hidden className="h-4 w-4" /></Link> : undefined}
      >
        {topMistakes.length ? (
          <ul className="space-y-4">
            {topMistakes.map((t, i) => (
              <li key={t}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold text-slate-900">{MISTAKE_WORDS[t].name}</span>
                  <span className="shrink-0 text-sm text-slate-500">{counts[t]} {counts[t] === 1 ? "time" : "times"}</span>
                </div>
                <div className="mt-1.5 h-2.5 rounded-full bg-slate-100">
                  <div className={clsx("h-2.5 rounded-full", i === 0 ? "bg-gradient-to-r from-red-500 to-orange-400" : "bg-red-300")} style={{ width: `${(counts[t] / maxMistake) * 100}%` }} />
                </div>
                {i === 0 && <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><strong>Try this:</strong> {MISTAKE_WORDS[t].fix[0]}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-600">After each test you mark why every wrong answer went wrong. Your most common reasons will show here.</p>
        )}
      </Card>

      {/* 5. Recommendations */}
      <Card
        title="What to do next"
        subtitle="Most important first"
        icon={<Lightbulb className="h-5 w-5" />}
        action={<Link href="/plan" className="link text-sm">Full plan <ArrowRight aria-hidden className="h-4 w-4" /></Link>}
      >
        {d.recs.length ? (
          <ol className="space-y-2.5">
            {d.recs.slice(0, 3).map((r, i) => (
              <li key={r.id} className="flex gap-3 rounded-xl border border-slate-200/80 bg-white p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-violet-600 text-sm font-bold text-white">{i + 1}</span>
                <span className="min-w-0">
                  <span className="block font-semibold text-slate-900">{r.title}</span>
                  <span className="block text-sm text-slate-600">{r.reason}</span>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-slate-600">{fresh ? "Take the starting test first. Your to-do list is made from your answers." : "Nothing pending. Take your next personalised mock."}</p>
        )}
      </Card>

      {/* 6. Mock results */}
      <Card
        title="My mock results"
        subtitle={fresh ? "Your tests will be listed here" : "Tap a test to see its full result"}
        icon={<ClipboardList className="h-5 w-5" />}
        action={!fresh ? <Link href="/results" className="link text-sm">See all <ArrowRight aria-hidden className="h-4 w-4" /></Link> : undefined}
      >
        {fresh ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-slate-600">No tests yet. Start with the starting test above,</p>
            <Link href="/practice" className="btn-secondary">or practise one topic first</Link>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {d.attempts.slice(0, 3).map((a) => {
                const p = Math.round(a.pct * 100);
                return (
                  <li key={a.id}>
                    <Link href={`/results/${a.id}`} className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-brand-50/60">
                      <ScoreRing value={p} />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 block font-semibold text-slate-900">{testTitle(a)}</span>
                        <span className="block text-xs text-slate-500">{a.submittedAt?.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-bold text-slate-900">{a.score}/{a.maxScore}</span>
                      </span>
                      <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                    </Link>
                  </li>
                );
              })}
            </ul>
            {d.attempts.length > 3 && (
              <Link href="/results" className="btn-secondary mt-3 w-full">
                <Sparkles aria-hidden className="h-4 w-4" /> See all {d.attempts.length} mock results
              </Link>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

function Mini({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-3 text-center sm:text-left">
      <p className="text-[11px] font-semibold text-slate-500 sm:uppercase sm:tracking-wide">{label}</p>
      <p className="mt-0.5 text-xl font-bold text-slate-900 sm:text-2xl">{value}</p>
      <p className="text-xs text-slate-500">{hint}</p>
    </div>
  );
}
