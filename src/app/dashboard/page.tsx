import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, ArrowRight, BookOpen, CalendarCheck, Check, ChevronRight, CircleCheck, ClipboardList, Flame, Layers, Lightbulb, Megaphone, PlayCircle, RotateCcw, Sparkles, Sun, Target, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/server/auth";
import { examByCode } from "@/lib/exams";
import { getDashboard } from "@/lib/server/queries";
import { prisma } from "@/lib/server/db";
import { latestNews, NEWS_LABEL } from "@/lib/server/news";
import { errorLog } from "@/lib/server/review";
import { Card, ScoreRing } from "@/components/ui";
import { StartMockButton } from "@/components/StartMockButton";
import { CountUp, GrowBar, Ring } from "@/components/Motion";
import { NewsRail, PerfTabs, RefreshButton, type RailNews, type SubjectRow, type TrendPoint } from "@/components/DashboardParts";
import { pct, secs, testTitle } from "@/lib/labels";
import { MISTAKE_WORDS, scoreVerdict } from "@/lib/result-words";
import { STUDENT_ERROR_TYPES, countByType } from "@/lib/engine/student-errors";

export const metadata = { title: "Dashboard · ExamMentor AI" };

const TONE_TEXT = { red: "text-red-300", amber: "text-accent-300", blue: "text-brand-300", green: "text-emerald-300" } as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requirePageUser();
  const exam = examByCode(user.targetExam);
  if (!exam?.open) redirect("/exams");
  const d = await getDashboard(user.id);
  const [pendingReview, news, mistakes] = await Promise.all([
    prisma.attempt.findFirst({ where: { userId: user.id, status: { not: "IN_PROGRESS" }, reviewCompletedAt: null }, orderBy: { submittedAt: "desc" }, select: { id: true, mockTest: { select: { title: true, type: true } } } }),
    latestNews(6),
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

  // Practice streak: days in a row (India time) with at least one finished test, counting today or yesterday.
  const dayKey = (t: Date) => t.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const days = new Set(d.attempts.filter((a) => a.submittedAt).map((a) => dayKey(a.submittedAt!)));
  const today = new Date();
  const dayAgo = (n: number) => dayKey(new Date(today.getTime() - n * 86_400_000));
  let streak = 0;
  for (let n = days.has(dayAgo(0)) ? 0 : 1; days.has(dayAgo(n)); n++) streak++;
  const week = Array.from({ length: 7 }, (_, i) => {
    const t = new Date(today.getTime() - (6 - i) * 86_400_000);
    return { key: dayKey(t), letter: t.toLocaleDateString("en-IN", { weekday: "narrow", timeZone: "Asia/Kolkata" }), done: days.has(dayKey(t)), today: i === 6 };
  });
  const recent3 = d.attempts.slice(0, 3);
  const avg3 = recent3.length ? Math.round((recent3.reduce((s, a) => s + a.pct, 0) / recent3.length) * 100) : 0;

  const railNews: RailNews[] = news.map((n) => ({
    id: n.id,
    title: n.title,
    titleHi: n.titleHi,
    label: NEWS_LABEL[n.category],
    date: n.publishedOn.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }),
    dateIso: n.publishedOn.toISOString().slice(0, 10),
    url: n.sourceUrl,
    pinned: n.isPinned,
  }));
  const trendPts: TrendPoint[] = trend.map((a) => ({ id: a.id, pct: Math.round(a.pct * 100), title: testTitle(a), date: a.submittedAt?.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) ?? "" }));
  const subjRows: SubjectRow[] = d.subjects.map((s) => ({ id: s.id, name: s.name, correct: s.correct, total: s.total }));

  const quick = [
    { href: "/mocks?type=FULL_LENGTH", label: "Full exam", sub: "100 Qs · 2 hrs", icon: Trophy, tint: "from-accent-400 to-accent-600" },
    { href: "/mocks?type=SUBJECT", label: "Subject test", sub: "One subject", icon: Layers, tint: "from-brand-400 to-brand-700" },
    { href: "/practice", label: "Topic practice", sub: "Answers shown", icon: Target, tint: "from-pink-400 to-rose-600" },
    { href: "/review", label: "Old mistakes", sub: "Try them again", icon: RotateCcw, tint: "from-amber-400 to-orange-600" },
    { href: "/plan", label: "Study plan", sub: "What to study", icon: CalendarCheck, tint: "from-emerald-400 to-teal-600" },
    { href: "/syllabus", label: "Syllabus", sub: "All topics", icon: BookOpen, tint: "from-sky-400 to-cyan-600" },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Welcome */}
      <section className="hero animate-rise" aria-label="Welcome">
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">
                <Sun aria-hidden className="h-3.5 w-3.5 text-accent-300" /> {greet}, {first}
              </p>
              <Link href="/exams" className="inline-flex items-center gap-1.5 rounded-full bg-accent-500/15 px-3 py-1 text-xs font-bold text-accent-300 ring-1 ring-accent-400/30 hover:bg-accent-500/25">
                <span aria-hidden>{exam.emoji}</span> {exam.name} <span className="text-white/50">· Change</span>
              </Link>
            </div>
            <h1 className="mt-3 text-[32px] font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              Every mistake tells a <span className="bg-gradient-to-r from-accent-300 to-accent-500 bg-clip-text text-transparent">story.</span>
            </h1>
            <p className="mt-3 max-w-lg text-[15px] text-white/80 sm:text-base">
              ExamMentor helps you understand yours: where you lose marks, why you lose them, and what to practise next.
            </p>
            <p className="mt-3 inline-flex max-w-lg items-start gap-2 rounded-2xl bg-white/[0.08] px-3 py-2 text-sm font-semibold text-accent-100 ring-1 ring-white/10">
              <Sparkles aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" />
              {fresh
                ? welcome
                  ? "Smart students first find their level. Check your strength with a 50-question test, and every mock after it is made just for you."
                  : "Smart students first find their level. Check your strength with the 50-question starting test, and every mock after it is made just for you."
                : `${d.attempts.length} ${d.attempts.length === 1 ? "test" : "tests"} done. You are getting sharper. Turn today's mistakes into tomorrow's marks.`}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {fresh ? (
                <StartMockButton type="DIAGNOSTIC" label="Take the starting test" className="btn-accent px-5 py-3 text-base" />
              ) : (
                <StartMockButton type="ADAPTIVE_WEAKNESS" label="Next personalised mock" className="btn-accent px-5 py-3 text-base" />
              )}
              <Link href="/mocks" className="btn-ghost-light px-5 py-3 text-base">All mock tests</Link>
            </div>
          </div>
        </div>

        <div className="relative mt-6 flex items-center gap-4 sm:gap-6">
          <Ring value={fresh ? 0 : avg3} size={124} stroke={12} label={fresh ? "No tests yet" : `Average marks in your last ${recent3.length} tests: ${avg3}%`}>
            <span>
              <span className="block text-3xl font-extrabold">{fresh ? "–" : <CountUp value={avg3} suffix="%" />}</span>
              <span className="block px-2 text-[10px] font-semibold leading-tight text-white/60">{fresh ? "no tests yet" : `average, last ${recent3.length}`}</span>
            </span>
          </Ring>
          <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-3 sm:gap-3">
            <HeroStat icon={<Flame className="h-4 w-4 text-accent-400" />} value={streak} label="day streak" />
            <HeroStat icon={<ClipboardList className="h-4 w-4 text-brand-300" />} value={d.attempts.length} label={d.attempts.length === 1 ? "test done" : "tests done"} />
            <HeroStat icon={<CircleCheck className="h-4 w-4 text-emerald-300" />} value={d.totals.correct} label="right answers" />
          </div>
        </div>
        <div className="glass relative mt-3 flex items-center justify-between gap-2 px-3 py-2.5" aria-label="Days with a finished test this week">
          <span className="hidden text-xs font-semibold text-white/60 sm:block">This week</span>
          <ol className="flex flex-1 justify-between gap-1 sm:flex-none sm:gap-3">
            {week.map((w) => (
              <li key={w.key} className="flex flex-col items-center gap-1">
                <span className={clsx("grid h-8 w-8 place-items-center rounded-full text-xs font-bold", w.done ? "bg-gradient-to-br from-accent-300 to-accent-500 text-night-900" : "bg-white/10 text-white/50", w.today && !w.done && "ring-2 ring-white/40")}>
                  {w.done ? <Check aria-hidden className="h-4 w-4" strokeWidth={3} /> : w.letter}
                </span>
                <span className="sr-only">{w.key}: {w.done ? "practised" : "no test"}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {(d.inProgress || pendingReview) && (
        <div className="space-y-3">
          {d.inProgress && (
            <Link href={`/attempt/${d.inProgress.id}`} className="card-link flex items-center gap-3 border-brand-200 bg-gradient-to-r from-brand-50 to-white">
              <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white"><PlayCircle className="h-6 w-6" /></span>
              <span className="min-w-0 flex-1"><span className="block font-bold">Finish your test: {testTitle(d.inProgress.mockTest)}</span><span className="muted block">Your answers are saved.</span></span>
              <span className="btn-primary shrink-0">Resume</span>
            </Link>
          )}
          {pendingReview && (
            <Link href={`/results/${pendingReview.id}/review`} className="card-link flex items-center gap-3 border-red-200 bg-gradient-to-r from-red-50 to-white">
              <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-500 text-white"><AlertTriangle className="h-6 w-6" /></span>
              <span className="min-w-0 flex-1"><span className="block font-bold">Mark your mistakes: {testTitle(pendingReview.mockTest)}</span><span className="muted block">Your result opens after you mark why each wrong answer went wrong.</span></span>
              <span className="btn-primary shrink-0">Continue</span>
            </Link>
          )}
        </div>
      )}

      {/* Quick actions: one tap to any kind of practice. */}
      <section aria-label="Quick start" className="animate-rise">
        <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
          {quick.map((q) => {
            const Icon = q.icon;
            return (
              <li key={q.href} className="w-[30%] min-w-[104px] shrink-0 sm:w-auto">
                <Link href={q.href} className="group flex h-full flex-col items-start gap-2 rounded-3xl border border-slate-200/70 bg-white p-3 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift active:scale-95">
                  <span aria-hidden className={clsx("grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md transition group-hover:scale-105", q.tint)}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block text-sm font-extrabold leading-tight text-slate-900">{q.label}</span>
                    <span className="block text-[11px] font-medium text-slate-500">{q.sub}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 2. Government updates */}
      <section aria-labelledby="updates-h" className="animate-rise">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 id="updates-h" className="h2 flex items-center gap-2"><Megaphone aria-hidden className="h-5 w-5 text-sky-500" /> Government updates</h2>
            <p className="muted">Latest notices for {exam.name}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <RefreshButton className="hidden sm:inline-flex" />
            <Link href="/news" className="link text-sm">See all <ArrowRight aria-hidden className="h-4 w-4" /></Link>
          </div>
        </div>
        {railNews.length ? <NewsRail items={railNews} /> : <p className="card muted">No updates posted yet. New notices will show here.</p>}
      </section>

      {/* 3. Performance */}
      <Card title="My performance" subtitle={fresh ? "Shows after your first test" : `From ${d.attempts.length} ${d.attempts.length === 1 ? "test" : "tests"}`} icon={<TrendingUp className="h-5 w-5" />}>
        {fresh ? (
          <p className="text-slate-600">Your marks, accuracy and speed will show here after your first test. The starting test has 50 questions and takes about 60 minutes.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-5">
            <div className="space-y-3 md:col-span-2">
              <Link href={`/results/${last.id}`} className="group block rounded-3xl bg-night-900 p-4 text-white shadow-lift transition hover:brightness-110">
                <span className="block text-xs font-bold uppercase tracking-wider text-white/50">Latest test</span>
                <span className="mt-1 block text-5xl font-extrabold tracking-tight">
                  <CountUp value={last.score ?? 0} /><span className="text-xl font-semibold text-white/40"> / {last.maxScore}</span>
                </span>
                <span className={clsx("mt-1 block text-sm font-bold", TONE_TEXT[scoreVerdict(lastPct).tone])}>{lastPct}% · {scoreVerdict(lastPct).title}</span>
                {change !== null && (
                  <span className={clsx("mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold", change >= 0 ? "bg-emerald-400/15 text-emerald-300" : "bg-red-400/15 text-red-300")}>
                    {change >= 0 ? <TrendingUp aria-hidden className="h-3.5 w-3.5" /> : <TrendingDown aria-hidden className="h-3.5 w-3.5" />}
                    {change === 0 ? "Same as the test before" : `${Math.abs(change)}% ${change > 0 ? "up" : "down"} from the test before`}
                  </span>
                )}
                <span className="mt-3 flex items-center gap-1 text-sm font-bold text-accent-300">{testTitle(last)} <ChevronRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
              </Link>
              <div className="grid grid-cols-3 gap-2">
                <Mini label="Accuracy" value={pct(d.totals.accuracy)} hint="of answered" />
                <Mini label="Answered" value={String(d.totals.answered)} hint="questions" />
                <Mini label="Speed" value={secs(d.totals.avgTimeMs)} hint="per question" />
              </div>
            </div>
            <div className="md:col-span-3">
              <PerfTabs trend={trendPts} subjects={subjRows} />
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
                  <span className="font-bold text-slate-900">{MISTAKE_WORDS[t].name}</span>
                  <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-600">{counts[t]} {counts[t] === 1 ? "time" : "times"}</span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                  <GrowBar value={(counts[t] / maxMistake) * 100} className={clsx("h-3 rounded-full", i === 0 ? "bg-gradient-to-r from-red-500 to-accent-400" : "bg-red-300")} />
                </div>
                {i === 0 && (
                  <p className="mt-3 flex gap-2 rounded-2xl bg-accent-50 p-3 text-sm text-amber-900 ring-1 ring-accent-100">
                    <Lightbulb aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
                    <span><strong>Try this:</strong> {MISTAKE_WORDS[t].fix[0]}</span>
                  </p>
                )}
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
              <li key={r.id} className={clsx("flex gap-3 rounded-2xl p-3.5", i === 0 ? "bg-gradient-to-r from-brand-50 to-white ring-1 ring-brand-100" : "border border-slate-200/80 bg-white")}>
                <span className={clsx("grid h-8 w-8 shrink-0 place-items-center rounded-xl text-sm font-extrabold text-white", i === 0 ? "bg-gradient-to-br from-accent-400 to-accent-600" : "bg-gradient-to-br from-brand-500 to-brand-700")}>{i + 1}</span>
                <span className="min-w-0">
                  <span className="block font-bold text-slate-900">{r.title}</span>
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
            <ul className="space-y-2">
              {d.attempts.slice(0, 3).map((a) => {
                const p = Math.round(a.pct * 100);
                return (
                  <li key={a.id}>
                    <Link href={`/results/${a.id}`} className="group flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/50 px-3 py-3 transition hover:border-brand-200 hover:bg-brand-50/60 active:scale-[0.99]">
                      <ScoreRing value={p} />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 block font-bold text-slate-900">{testTitle(a)}</span>
                        <span className="block text-xs text-slate-500">{a.submittedAt?.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                      </span>
                      <span className="shrink-0 text-right font-extrabold text-slate-900">{a.score}/{a.maxScore}</span>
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

function HeroStat({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="glass flex items-center gap-2.5 px-3 py-2 sm:block sm:p-3">
      <span aria-hidden className="block sm:mb-1">{icon}</span>
      <span className="text-xl font-extrabold leading-none sm:block sm:text-2xl"><CountUp value={value} /></span>
      <span className="block truncate text-[11px] font-semibold text-white/60 sm:mt-1">{label}</span>
    </div>
  );
}

function Mini({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-3 text-center">
      <p className="text-[11px] font-bold text-slate-500">{label}</p>
      <p className="mt-0.5 text-xl font-extrabold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500">{hint}</p>
    </div>
  );
}
