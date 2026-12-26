import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, ArrowRight, CalendarCheck, Check, CircleCheck, ClipboardList, Compass, Flame, Lightbulb, RotateCcw, Sparkles, Sun, Target, Trophy } from "lucide-react";
import { badgeBoard, performanceCards } from "@/lib/server/coach";
import { planOverview } from "@/lib/server/my-plan";
import { BadgeGrid } from "@/components/CoachParts";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/server/auth";
import { examByCode, examName } from "@/lib/exams";
import { getDashboard } from "@/lib/server/queries";
import { prisma } from "@/lib/server/db";
import { latestNews, NEWS_LABEL, NEWS_LABEL_HI } from "@/lib/server/news";
import { errorLog } from "@/lib/server/review";
import { StartMockButton } from "@/components/StartMockButton";
import { CountUp, Ring } from "@/components/Motion";
import { UpdatesDrawer, type RailNews } from "@/components/DashboardParts";
import { testTitle } from "@/lib/labels";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";
import { getActiveConfig } from "@/lib/server/syllabus";

export const metadata = { title: "Dashboard · ExamMentor AI" };

// The full mock's length comes from the student's own exam (Banking is 60 minutes, Railways 90).
function paperTime(min: number, lang: "en" | "hi") {
  const h = Math.floor(min / 60), m = min % 60;
  if (lang === "hi") return [h === 1 ? "1 घंटा" : h ? `${h} घंटे` : "", m ? `${m} मिनट` : ""].filter(Boolean).join(" ");
  return [h ? `${h} hr${h > 1 ? "s" : ""}` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}


export default async function Dashboard({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requirePageUser();
  const exam = examByCode(user.targetExam);
  if (!exam?.open) redirect("/exams");
  const d = await getDashboard(user.id, exam.code);
  const { config: paper } = await getActiveConfig(exam.code);
  const [pendingReview, news, mistakes, lang, startingDone, perf, board, plan] = await Promise.all([
    prisma.attempt.findFirst({ where: { userId: user.id, status: { not: "IN_PROGRESS" }, reviewCompletedAt: null }, orderBy: { submittedAt: "desc" }, select: { id: true, mockTest: { select: { title: true, type: true } } } }),
    latestNews(10),
    errorLog(user.id),
    getLang(),
    prisma.attempt.count({ where: { userId: user.id, status: { not: "IN_PROGRESS" }, mockTest: { type: "DIAGNOSTIC" } } }),
    performanceCards(user.id),
    badgeBoard(user.id),
    planOverview(user.id),
  ]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const { welcome } = await searchParams;
  const fresh = d.attempts.length === 0;
  const first = user.name.split(" ")[0];
  const hour = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const greet = hour < 12 ? t("Good morning", "सुप्रभात") : hour < 17 ? t("Good afternoon", "नमस्ते") : t("Good evening", "शुभ संध्या");

  const last = d.attempts[0];


  // Practice streak: days in a row (India time) with at least one finished test, counting today or yesterday.
  const dayKey = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const days = new Set(d.attempts.filter((a) => a.submittedAt).map((a) => dayKey(a.submittedAt!)));
  const today = new Date();
  const dayAgo = (n: number) => dayKey(new Date(today.getTime() - n * 86_400_000));
  let streak = 0;
  for (let n = days.has(dayAgo(0)) ? 0 : 1; days.has(dayAgo(n)); n++) streak++;
  const week = Array.from({ length: 7 }, (_, i) => {
    const x = new Date(today.getTime() - (6 - i) * 86_400_000);
    return { key: dayKey(x), letter: x.toLocaleDateString(lang === "HI" ? "hi-IN" : "en-IN", { weekday: "narrow", timeZone: "Asia/Kolkata" }), done: days.has(dayKey(x)), today: i === 6 };
  });
  const recent3 = d.attempts.slice(0, 3);
  const avg3 = recent3.length ? Math.round((recent3.reduce((s, a) => s + a.pct, 0) / recent3.length) * 100) : 0;

  const railNews: RailNews[] = news.map((n) => ({
    id: n.id,
    title: n.title,
    titleHi: n.titleHi,
    label: NEWS_LABEL[n.category],
    labelShown: lang === "HI" ? NEWS_LABEL_HI[n.category] : NEWS_LABEL[n.category],
    date: n.publishedOn.toLocaleDateString(lang === "HI" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", timeZone: "UTC" }),
    dateIso: n.publishedOn.toISOString().slice(0, 10),
    url: n.sourceUrl,
    pinned: n.isPinned,
  }));

  const tiles = [
    { href: "/mocks?type=FULL_LENGTH", label: t("Full length mock", "पूरा मॉक टेस्ट"), sub: t(`${paper.pattern.totalQuestions} Qs · ${paperTime(paper.pattern.durationMinutes, "en")}, like the real exam`, `${paper.pattern.totalQuestions} प्रश्न · ${paperTime(paper.pattern.durationMinutes, "hi")}, असली परीक्षा जैसा`), icon: Trophy, tint: "from-accent-400 to-accent-600" },
    { href: "/mocks?type=TOPIC_PRACTICE", label: t("Topic practice", "टॉपिक प्रैक्टिस"), sub: t("One topic, 5 to 60 Qs", "एक टॉपिक, 5 से 60 प्रश्न"), icon: Target, tint: "from-pink-400 to-rose-600" },
    { href: "/mocks?type=ADAPTIVE_WEAKNESS", label: t("Practise old mistakes", "पुरानी गलतियों का अभ्यास"), sub: t("Fix what went wrong", "जो गलत हुआ, उसे ठीक करें"), icon: RotateCcw, tint: "from-amber-400 to-orange-600" },
    { href: "/results", label: t("My results", "मेरे रिज़ल्ट"), sub: fresh ? t("After your first test", "पहले टेस्ट के बाद") : t(`${d.attempts.length} ${d.attempts.length === 1 ? "test" : "tests"}`, `${d.attempts.length} टेस्ट`), icon: ClipboardList, tint: "from-violet-400 to-violet-700" },
    { href: "/errors", label: t("Error log", "गलतियों की सूची"), sub: mistakes.length ? t(`${mistakes.length} mistakes marked`, `${mistakes.length} गलतियाँ`) : t("Why answers went wrong", "उत्तर क्यों गलत हुए"), icon: AlertTriangle, tint: "from-red-400 to-red-600" },
    { href: last ? `/results/${last.id}/next` : "/plan", label: t("What to do next", "आगे क्या करें"), sub: t("Simple next steps", "आसान अगले कदम"), icon: Lightbulb, tint: "from-brand-400 to-brand-700" },
    { href: "/plan", label: t("My plan", "मेरा प्लान"), sub: plan ? t(`Day ${plan.day} of ${plan.totalDays}`, `दिन ${plan.day} / ${plan.totalDays}`) : t("Day by day to your exam", "परीक्षा तक दिन-ब-दिन"), icon: CalendarCheck, tint: "from-emerald-400 to-teal-600" },
    { href: "/strategy", label: t("Exam strategy", "परीक्षा रणनीति"), sub: t("Time plan and when to skip", "समय का प्लान और कब छोड़ें"), icon: Compass, tint: "from-sky-400 to-cyan-600" },
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-16">
      {/* 1. Welcome */}
      <section className="hero animate-rise" aria-label={t("Welcome", "स्वागत")}>
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">
                <Sun aria-hidden className="h-3.5 w-3.5 text-accent-300" /> {greet}, {first}
              </p>
              <Link href="/exams" className="inline-flex items-center gap-1.5 rounded-full bg-accent-500/15 px-3 py-1 text-xs font-bold text-accent-300 ring-1 ring-accent-400/30 hover:bg-accent-500/25">
                <span aria-hidden>{exam.emoji}</span> {examName(exam, lang)} <span className="text-white/50">· {t("Change", "बदलें")}</span>
              </Link>
            </div>
            <h1 className="mt-3 text-[32px] font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              {lang === "HI" ? (
                <>हर गलती कुछ <span className="bg-gradient-to-r from-accent-300 to-accent-500 bg-clip-text text-transparent">सिखाती है।</span></>
              ) : (
                <>Every mistake tells a <span className="bg-gradient-to-r from-accent-300 to-accent-500 bg-clip-text text-transparent">story.</span></>
              )}
            </h1>
            <p className="mt-3 max-w-lg text-[15px] text-white/80 sm:text-base">
              {t(
                "ExamMentor helps you understand yours: where you lose marks, why you lose them, and what to practise next.",
                "ExamMentor आपकी गलतियाँ समझने में मदद करता है: अंक कहाँ कटते हैं, क्यों कटते हैं, और आगे क्या अभ्यास करें।",
              )}
            </p>
            <p className="mt-3 inline-flex max-w-lg items-start gap-2 rounded-2xl bg-white/[0.08] px-3 py-2 text-sm font-semibold text-accent-100 ring-1 ring-white/10">
              <Sparkles aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" />
              {fresh
                ? welcome
                  ? t("Smart students first find their level. Check your strength with a 50-question test, and every mock after it is made just for you.", "समझदार छात्र पहले अपना स्तर जानते हैं। 50 प्रश्नों के टेस्ट से अपनी ताकत जाँचें, उसके बाद हर मॉक केवल आपके लिए बनेगा।")
                  : t("Smart students first find their level. Check your strength with the 50-question starting test, and every mock after it is made just for you.", "समझदार छात्र पहले अपना स्तर जानते हैं। 50 प्रश्नों के शुरुआती टेस्ट से अपनी ताकत जाँचें, उसके बाद हर मॉक केवल आपके लिए बनेगा।")
                : perf.accuracyChange !== null && perf.accuracyChange > 0
                  ? t(`${d.attempts.length} tests done, and your accuracy is up ${perf.accuracyChange}%. That's real progress, keep it going!`, `${d.attempts.length} टेस्ट पूरे, और आपकी सटीकता ${perf.accuracyChange}% बढ़ी। यह असली प्रगति है, जारी रखें!`)
                  : t(`${d.attempts.length} ${d.attempts.length === 1 ? "test" : "tests"} done. That's real effort, and it shows. Turn today's mistakes into tomorrow's marks.`, `${d.attempts.length} टेस्ट पूरे। यह असली मेहनत है। आज की गलतियों को कल के अंकों में बदलें।`)}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {!startingDone ? (
                <StartMockButton type="DIAGNOSTIC" label={t("Take the starting test", "शुरुआती टेस्ट दें")} className="btn-accent px-5 py-3 text-base" lang={lang} />
              ) : (
                <Link href="/mocks" className="btn-accent px-5 py-3 text-base">{t("Take a mock", "मॉक टेस्ट दें")}</Link>
              )}
              <Link href="/progress" className="btn-ghost-light px-5 py-3 text-base">{t("My overall progress", "मेरी कुल प्रगति")}</Link>
            </div>
          </div>
        </div>

        <div className="relative mt-6 flex items-center gap-4 sm:gap-6">
          <Ring value={fresh ? 0 : avg3} size={124} stroke={12} label={fresh ? t("No tests yet", "अभी कोई टेस्ट नहीं") : t(`Average marks in your last ${recent3.length} tests: ${avg3}%`, `पिछले ${recent3.length} टेस्ट के औसत अंक: ${avg3}%`)}>
            <span>
              <span className="block text-3xl font-extrabold">{fresh ? "–" : <CountUp value={avg3} suffix="%" />}</span>
              <span className="block px-2 text-[10px] font-semibold leading-tight text-white/60">{fresh ? t("no tests yet", "अभी कोई टेस्ट नहीं") : t(`average, last ${recent3.length}`, `औसत, पिछले ${recent3.length}`)}</span>
            </span>
          </Ring>
          <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-3 sm:gap-3">
            <HeroStat icon={<Flame className="h-4 w-4 text-accent-400" />} value={streak} label={t("day streak", "दिन लगातार")} />
            <HeroStat icon={<ClipboardList className="h-4 w-4 text-brand-300" />} value={d.attempts.length} label={t(d.attempts.length === 1 ? "test done" : "tests done", "टेस्ट पूरे")} />
            <HeroStat icon={<CircleCheck className="h-4 w-4 text-emerald-300" />} value={d.totals.correct} label={t("right answers", "सही उत्तर")} />
          </div>
        </div>
        <div className="glass relative mt-3 flex items-center justify-between gap-2 px-3 py-2.5" aria-label={t("Days with a finished test this week", "इस हफ़्ते जिन दिनों टेस्ट दिया")}>
          <span className="hidden text-xs font-semibold text-white/60 sm:block">{t("This week", "इस हफ़्ते")}</span>
          <ol className="flex flex-1 justify-between gap-1 sm:flex-none sm:gap-3">
            {week.map((w) => (
              <li key={w.key} className="flex flex-col items-center gap-1">
                <span className={clsx("grid h-8 w-8 place-items-center rounded-full text-xs font-bold", w.done ? "bg-gradient-to-br from-accent-300 to-accent-500 text-night-900" : "bg-white/10 text-white/50", w.today && !w.done && "ring-2 ring-white/40")}>
                  {w.done ? <Check aria-hidden className="h-4 w-4" strokeWidth={3} /> : w.letter}
                </span>
                <span className="sr-only">{w.key}: {w.done ? t("practised", "अभ्यास किया") : t("no test", "टेस्ट नहीं")}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {pendingReview && (
        <Link href={`/results/${pendingReview.id}/review`} className="card-link flex items-center gap-3 border-red-200 bg-gradient-to-r from-red-50 to-white">
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-500 text-white"><AlertTriangle className="h-6 w-6" /></span>
          <span className="min-w-0 flex-1"><span className="block font-bold">{t("Check your answers:", "अपने उत्तर जाँचें:")} {testTitle(pendingReview.mockTest, lang)}</span><span className="muted block">{t("See the right answers, tell us what happened on each mistake, then open your result.", "सही उत्तर देखें, हर गलती पर बताएँ कि क्या हुआ, फिर रिज़ल्ट खोलें।")}</span></span>
          <span className="btn-primary shrink-0">{t("Continue", "आगे बढ़ें")}</span>
        </Link>
      )}

      {/* Performance cards: last 3 tests against the 3 before them. */}
      {!fresh && (
        <section aria-labelledby="perf-h" className="animate-rise space-y-3">
          <div className="flex items-end justify-between gap-2">
            <h2 id="perf-h" className="h2">{t("Your performance", "आपका प्रदर्शन")}</h2>
            <Link href="/progress" className="link text-sm">{t("See all", "सब देखें")}</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <PerfCard label={t("Accuracy", "सटीकता")} value={perf.accuracy === null ? "–" : `${perf.accuracy}%`} change={perf.accuracyChange === null ? null : perf.accuracyChange >= 0 ? { good: true, text: t(`▲ ${perf.accuracyChange}% vs before`, `▲ पहले से ${perf.accuracyChange}%`) } : { good: false, text: t(`${perf.accuracyChange}% vs before`, `पहले से ${perf.accuracyChange}%`) }} />
            <PerfCard label={t("Time per question", "प्रति प्रश्न समय")} value={perf.avgSec === null ? "–" : `${perf.avgSec}s`} change={perf.avgSecChange === null || perf.avgSecChange === 0 ? null : perf.avgSecChange < 0 ? { good: true, text: t(`▼ ${-perf.avgSecChange}s faster`, `▼ ${-perf.avgSecChange} सेकंड तेज़`) } : { good: false, text: t(`${perf.avgSecChange}s slower`, `${perf.avgSecChange} सेकंड धीमे`) }} />
            <PerfCard label={t("Careless slips", "जल्दबाज़ी की चूक")} value={perf.slips === null ? "–" : String(perf.slips)} change={perf.slips === null || perf.slipsBefore === null ? null : perf.slips <= perf.slipsBefore ? { good: true, text: perf.slips < perf.slipsBefore ? t(`Down from ${perf.slipsBefore}`, `${perf.slipsBefore} से कम`) : t("Steady", "स्थिर") } : { good: false, text: t(`Up from ${perf.slipsBefore}`, `${perf.slipsBefore} से ज़्यादा`) }} />
            <PerfCard href="/plan" label={t("My plan", "मेरा प्लान")} value={plan ? t(`Day ${plan.day}`, `दिन ${plan.day}`) : t("Set up", "बनाएँ")} change={plan ? { good: plan.status !== "BEHIND", text: plan.status === "BEHIND" ? t("Let's catch up", "चलिए पकड़ें") : plan.status === "AHEAD" ? t("Ahead of plan", "प्लान से आगे") : t("On track", "सही रास्ते पर") } : { good: true, text: t("2 quick questions", "2 छोटे सवाल") }} />
          </div>
          {perf.scores.length >= 2 && (
            <div className="card">
              <div className="flex items-center justify-between"><h3 className="text-sm font-bold text-slate-900">{t(`Marks in your last ${perf.scores.length} tests`, `पिछले ${perf.scores.length} टेस्ट के अंक`)}</h3><span className="text-xs text-slate-500">%</span></div>
              <ol className="mt-3 flex h-28 items-end gap-3">
                {perf.scores.map((x, i) => (
                  <li key={x.id} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <Link href={`/results/${x.id}`} aria-label={t(`Test ${i + 1}: ${x.pct}%`, `टेस्ट ${i + 1}: ${x.pct}%`)} className={clsx("w-full rounded-lg transition hover:opacity-80", i === perf.scores.length - 1 ? "bg-gradient-to-b from-brand-500 to-brand-700" : "bg-brand-100")} style={{ height: `${Math.max(6, x.pct)}%` }} />
                    <span className={clsx("text-xs", i === perf.scores.length - 1 ? "font-extrabold text-slate-900" : "text-slate-500")}>{x.pct}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <div className="card">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">{t(`Your badges · ${board.badges.filter((b) => b.earned).length} of ${board.badges.length}`, `आपके बैज · ${board.badges.length} में से ${board.badges.filter((b) => b.earned).length}`)}</h3>
              <Link href="/progress#badges" className="link text-xs">{t("All badges", "सभी बैज")}</Link>
            </div>
            <BadgeGrid badges={board.badges} lang={lang} compact />
          </div>
        </section>
      )}

      {/* 2. The exam the student is preparing for: one tap to its mocks. */}
      <section aria-labelledby="exam-h" className="animate-rise">
        <h2 id="exam-h" className="h2 mb-3">{t("My exam", "मेरी परीक्षा")}</h2>
        <div className="flex items-center gap-3 rounded-3xl border-2 border-accent-200 bg-gradient-to-r from-accent-50 to-white p-4 shadow-soft">
          <span aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white text-3xl shadow-sm">{exam.emoji}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-extrabold leading-tight text-slate-900">{examName(exam, lang)}</span>
            <Link href="/exams" className="text-sm font-semibold text-slate-500 underline-offset-2 hover:text-brand-700 hover:underline">{t("Change exam", "परीक्षा बदलें")}</Link>
          </span>
          <Link href="/mocks" className="btn-accent shrink-0 px-4 py-3">{t("Enter", "शुरू करें")} <ArrowRight aria-hidden className="h-4 w-4" /></Link>
        </div>
      </section>

      {/* 3. Everything a student needs, as big simple tiles. */}
      <section aria-labelledby="go-h" className="animate-rise">
        <h2 id="go-h" className="h2 mb-3">{t("What do you want to do?", "आप क्या करना चाहते हैं?")}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {tiles.map((q) => {
            const Icon = q.icon;
            return (
              <li key={q.href}>
                <Link href={q.href} className="group flex h-full flex-col items-start gap-2.5 rounded-3xl border border-slate-200/70 bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift active:scale-95">
                  <span aria-hidden className={clsx("grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md transition group-hover:scale-105", q.tint)}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <span>
                    <span className="block text-[15px] font-extrabold leading-tight text-slate-900">{q.label}</span>
                    <span className="mt-0.5 block text-xs font-medium text-slate-500">{q.sub}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Government updates: a bar at the bottom that pops up the full list. */}
      <UpdatesDrawer items={railNews} lang={lang} />
    </div>
  );
}

function PerfCard({ label, value, change, href }: { label: string; value: string; change: { good: boolean; text: string } | null; href?: string }) {
  const body = (
    <>
      <span className="block text-xs font-semibold text-slate-500">{label}</span>
      <span className="mt-0.5 block text-2xl font-extrabold tracking-tight text-slate-900">{value}</span>
      {change && <span className={clsx("mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold", change.good ? "bg-emerald-50 text-emerald-700" : "bg-accent-50 text-accent-600")}>{change.text}</span>}
    </>
  );
  return href ? <Link href={href} className="card-link p-3.5">{body}</Link> : <div className="card p-3.5">{body}</div>;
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
