import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, ArrowRight, BookOpen, CalendarCheck, Check, ChevronRight, CircleCheck, ClipboardList, Flame, Layers, Lightbulb, Megaphone, PlayCircle, RotateCcw, Sparkles, Sun, Target, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/server/auth";
import { examByCode, examName } from "@/lib/exams";
import { getDashboard } from "@/lib/server/queries";
import { prisma } from "@/lib/server/db";
import { latestNews, NEWS_LABEL, NEWS_LABEL_HI } from "@/lib/server/news";
import { errorLog } from "@/lib/server/review";
import { Card, ScoreRing } from "@/components/ui";
import { StartMockButton } from "@/components/StartMockButton";
import { CountUp, GrowBar, Ring } from "@/components/Motion";
import { NewsRail, PerfTabs, RefreshButton, type RailNews, type SubjectRow, type TrendPoint } from "@/components/DashboardParts";
import { pct, secs, testTitle } from "@/lib/labels";
import { MISTAKE_WORDS, inLang, recText, scoreVerdict } from "@/lib/result-words";
import { STUDENT_ERROR_TYPES, countByType } from "@/lib/engine/student-errors";
import { getLang } from "@/lib/server/lang";
import { dateText, tr } from "@/lib/i18n";

export const metadata = { title: "Dashboard · ExamMentor AI" };

const TONE_TEXT = { red: "text-red-300", amber: "text-accent-300", blue: "text-brand-300", green: "text-emerald-300" } as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requirePageUser();
  const exam = examByCode(user.targetExam);
  if (!exam?.open) redirect("/exams");
  const d = await getDashboard(user.id);
  const [pendingReview, news, mistakes, lang] = await Promise.all([
    prisma.attempt.findFirst({ where: { userId: user.id, status: { not: "IN_PROGRESS" }, reviewCompletedAt: null }, orderBy: { submittedAt: "desc" }, select: { id: true, mockTest: { select: { title: true, type: true } } } }),
    latestNews(6),
    errorLog(user.id),
    getLang(),
  ]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const { welcome } = await searchParams;
  const fresh = d.attempts.length === 0;
  const first = user.name.split(" ")[0];
  const hour = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const greet = hour < 12 ? t("Good morning", "सुप्रभात") : hour < 17 ? t("Good afternoon", "नमस्ते") : t("Good evening", "शुभ संध्या");

  const last = d.attempts[0];
  const prev = d.attempts[1];
  const lastPct = last ? Math.round(last.pct * 100) : 0;
  const change = last && prev ? lastPct - Math.round(prev.pct * 100) : null;
  const trend = [...d.attempts].slice(0, 8).reverse();

  const counts = countByType(mistakes);
  const topMistakes = STUDENT_ERROR_TYPES.filter((k) => counts[k] > 0).sort((a, b) => counts[b] - counts[a]).slice(0, 3);
  const maxMistake = Math.max(1, ...topMistakes.map((k) => counts[k]));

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
  const trendPts: TrendPoint[] = trend.map((a) => ({ id: a.id, pct: Math.round(a.pct * 100), title: testTitle(a, lang), date: dateText(lang, a.submittedAt, { day: "numeric", month: "short" }) }));
  const subjRows: SubjectRow[] = d.subjects.map((s) => ({ id: s.id, name: d.catalog.subjectLabel(s.id, lang), correct: s.correct, total: s.total }));

  const quick = [
    { href: "/mocks?type=FULL_LENGTH", label: t("Full exam", "पूरी परीक्षा"), sub: t("100 Qs · 2 hrs", "100 प्रश्न · 2 घंटे"), icon: Trophy, tint: "from-accent-400 to-accent-600" },
    { href: "/mocks?type=SUBJECT", label: t("Subject test", "विषय टेस्ट"), sub: t("One subject", "एक विषय"), icon: Layers, tint: "from-brand-400 to-brand-700" },
    { href: "/practice", label: t("Topic practice", "टॉपिक प्रैक्टिस"), sub: t("Answers shown", "उत्तर के साथ"), icon: Target, tint: "from-pink-400 to-rose-600" },
    { href: "/review", label: t("Old mistakes", "पुरानी गलतियाँ"), sub: t("Try them again", "फिर से करें"), icon: RotateCcw, tint: "from-amber-400 to-orange-600" },
    { href: "/plan", label: t("Study plan", "स्टडी प्लान"), sub: t("What to study", "क्या पढ़ें"), icon: CalendarCheck, tint: "from-emerald-400 to-teal-600" },
    { href: "/syllabus", label: t("Syllabus", "सिलेबस"), sub: t("All topics", "सभी टॉपिक"), icon: BookOpen, tint: "from-sky-400 to-cyan-600" },
  ];

  return (
    <div className="space-y-6">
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
                : t(`${d.attempts.length} ${d.attempts.length === 1 ? "test" : "tests"} done. You are getting sharper. Turn today's mistakes into tomorrow's marks.`, `${d.attempts.length} टेस्ट पूरे। आप बेहतर हो रहे हैं। आज की गलतियों को कल के अंकों में बदलें।`)}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {fresh ? (
                <StartMockButton type="DIAGNOSTIC" label={t("Take the starting test", "शुरुआती टेस्ट दें")} className="btn-accent px-5 py-3 text-base" lang={lang} />
              ) : (
                <StartMockButton type="ADAPTIVE_WEAKNESS" label={t("Next personalised mock", "मेरे लिए बना अगला मॉक")} className="btn-accent px-5 py-3 text-base" lang={lang} />
              )}
              <Link href="/mocks" className="btn-ghost-light px-5 py-3 text-base">{t("All mock tests", "सभी मॉक टेस्ट")}</Link>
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

      {(d.inProgress || pendingReview) && (
        <div className="space-y-3">
          {d.inProgress && (
            <Link href={`/attempt/${d.inProgress.id}`} className="card-link flex items-center gap-3 border-brand-200 bg-gradient-to-r from-brand-50 to-white">
              <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white"><PlayCircle className="h-6 w-6" /></span>
              <span className="min-w-0 flex-1"><span className="block font-bold">{t("Finish your test:", "अपना टेस्ट पूरा करें:")} {testTitle(d.inProgress.mockTest, lang)}</span><span className="muted block">{t("Your answers are saved.", "आपके उत्तर सेव हैं।")}</span></span>
              <span className="btn-primary shrink-0">{t("Resume", "जारी रखें")}</span>
            </Link>
          )}
          {pendingReview && (
            <Link href={`/results/${pendingReview.id}/review`} className="card-link flex items-center gap-3 border-red-200 bg-gradient-to-r from-red-50 to-white">
              <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-500 text-white"><AlertTriangle className="h-6 w-6" /></span>
              <span className="min-w-0 flex-1"><span className="block font-bold">{t("Mark your mistakes:", "अपनी गलतियों के कारण चुनें:")} {testTitle(pendingReview.mockTest, lang)}</span><span className="muted block">{t("Your result opens after you mark why each wrong answer went wrong.", "हर गलत उत्तर का कारण चुनने के बाद आपका रिज़ल्ट खुलेगा।")}</span></span>
              <span className="btn-primary shrink-0">{t("Continue", "आगे बढ़ें")}</span>
            </Link>
          )}
        </div>
      )}

      {/* Quick actions: one tap to any kind of practice. */}
      <section aria-label={t("Quick start", "जल्दी शुरू करें")} className="animate-rise">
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
            <h2 id="updates-h" className="h2 flex items-center gap-2"><Megaphone aria-hidden className="h-5 w-5 text-sky-500" /> {t("Government updates", "सरकारी अपडेट")}</h2>
            <p className="muted">{t(`Latest notices for ${exam.name}`, `${exam.nameHi} की नई सूचनाएँ`)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <RefreshButton className="hidden sm:inline-flex" lang={lang} />
            <Link href="/news" className="link text-sm">{t("See all", "सभी देखें")} <ArrowRight aria-hidden className="h-4 w-4" /></Link>
          </div>
        </div>
        {railNews.length ? <NewsRail items={railNews} lang={lang} /> : <p className="card muted">{t("No updates posted yet. New notices will show here.", "अभी कोई अपडेट नहीं। नई सूचनाएँ यहाँ दिखेंगी।")}</p>}
      </section>

      {/* 3. Performance */}
      <Card title={t("My performance", "मेरा प्रदर्शन")} subtitle={fresh ? t("Shows after your first test", "पहले टेस्ट के बाद दिखेगा") : t(`From ${d.attempts.length} ${d.attempts.length === 1 ? "test" : "tests"}`, `${d.attempts.length} टेस्ट से`)} icon={<TrendingUp className="h-5 w-5" />}>
        {fresh ? (
          <p className="text-slate-600">{t("Your marks, accuracy and speed will show here after your first test. The starting test has 50 questions and takes about 60 minutes.", "आपके अंक, सटीकता और गति पहले टेस्ट के बाद यहाँ दिखेंगे। शुरुआती टेस्ट में 50 प्रश्न हैं और लगभग 60 मिनट लगते हैं।")}</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-5">
            <div className="space-y-3 md:col-span-2">
              <Link href={`/results/${last.id}`} className="group block rounded-3xl bg-night-900 p-4 text-white shadow-lift transition hover:brightness-110">
                <span className="block text-xs font-bold uppercase tracking-wider text-white/50">{t("Latest test", "पिछला टेस्ट")}</span>
                <span className="mt-1 block text-5xl font-extrabold tracking-tight">
                  <CountUp value={last.score ?? 0} /><span className="text-xl font-semibold text-white/40"> / {last.maxScore}</span>
                </span>
                <span className={clsx("mt-1 block text-sm font-bold", TONE_TEXT[scoreVerdict(lastPct).tone])}>{lastPct}% · {scoreVerdict(lastPct, lang).title}</span>
                {change !== null && (
                  <span className={clsx("mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold", change >= 0 ? "bg-emerald-400/15 text-emerald-300" : "bg-red-400/15 text-red-300")}>
                    {change >= 0 ? <TrendingUp aria-hidden className="h-3.5 w-3.5" /> : <TrendingDown aria-hidden className="h-3.5 w-3.5" />}
                    {change === 0 ? t("Same as the test before", "पिछले टेस्ट जितना") : t(`${Math.abs(change)}% ${change > 0 ? "up" : "down"} from the test before`, `पिछले टेस्ट से ${Math.abs(change)}% ${change > 0 ? "ज़्यादा" : "कम"}`)}
                  </span>
                )}
                <span className="mt-3 flex items-center gap-1 text-sm font-bold text-accent-300">{testTitle(last, lang)} <ChevronRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
              </Link>
              <div className="grid grid-cols-3 gap-2">
                <Mini label={t("Accuracy", "सटीकता")} value={pct(d.totals.accuracy)} hint={t("of answered", "हल किए में")} />
                <Mini label={t("Answered", "हल किए")} value={String(d.totals.answered)} hint={t("questions", "प्रश्न")} />
                <Mini label={t("Speed", "गति")} value={secs(d.totals.avgTimeMs)} hint={t("per question", "प्रति प्रश्न")} />
              </div>
            </div>
            <div className="md:col-span-3">
              <PerfTabs trend={trendPts} subjects={subjRows} lang={lang} />
            </div>
          </div>
        )}
      </Card>

      {/* 4. Error log pattern */}
      <Card
        title={t("My mistake pattern", "मेरी गलतियों का पैटर्न")}
        subtitle={t("Why your answers go wrong most often", "आपके उत्तर सबसे ज़्यादा किस कारण से गलत होते हैं")}
        icon={<AlertTriangle className="h-5 w-5" />}
        action={mistakes.length ? <Link href="/errors" className="link text-sm">{t("Full error log", "पूरी सूची")} <ArrowRight aria-hidden className="h-4 w-4" /></Link> : undefined}
      >
        {topMistakes.length ? (
          <ul className="space-y-4">
            {topMistakes.map((k, i) => (
              <li key={k}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-bold text-slate-900">{inLang(MISTAKE_WORDS[k], lang).name}</span>
                  <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-600">{t(`${counts[k]} ${counts[k] === 1 ? "time" : "times"}`, `${counts[k]} बार`)}</span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                  <GrowBar value={(counts[k] / maxMistake) * 100} className={clsx("h-3 rounded-full", i === 0 ? "bg-gradient-to-r from-red-500 to-accent-400" : "bg-red-300")} />
                </div>
                {i === 0 && (
                  <p className="mt-3 flex gap-2 rounded-2xl bg-accent-50 p-3 text-sm text-amber-900 ring-1 ring-accent-100">
                    <Lightbulb aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
                    <span><strong>{t("Try this:", "यह करें:")}</strong> {inLang(MISTAKE_WORDS[k], lang).fix[0]}</span>
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-600">{t("After each test you mark why every wrong answer went wrong. Your most common reasons will show here.", "हर टेस्ट के बाद आप बताते हैं कि हर गलत उत्तर क्यों गलत हुआ। आपके सबसे आम कारण यहाँ दिखेंगे।")}</p>
        )}
      </Card>

      {/* 5. Recommendations */}
      <Card
        title={t("What to do next", "आगे क्या करें")}
        subtitle={t("Most important first", "सबसे ज़रूरी पहले")}
        icon={<Lightbulb className="h-5 w-5" />}
        action={<Link href="/plan" className="link text-sm">{t("Full plan", "पूरा प्लान")} <ArrowRight aria-hidden className="h-4 w-4" /></Link>}
      >
        {d.recs.length ? (
          <ol className="space-y-2.5">
            {d.recs.slice(0, 3).map((r, i) => (
              <li key={r.id} className={clsx("flex gap-3 rounded-2xl p-3.5", i === 0 ? "bg-gradient-to-r from-brand-50 to-white ring-1 ring-brand-100" : "border border-slate-200/80 bg-white")}>
                <span className={clsx("grid h-8 w-8 shrink-0 place-items-center rounded-xl text-sm font-extrabold text-white", i === 0 ? "bg-gradient-to-br from-accent-400 to-accent-600" : "bg-gradient-to-br from-brand-500 to-brand-700")}>{i + 1}</span>
                <span className="min-w-0">
                  <span className="block font-bold text-slate-900">{recText(r, lang).title}</span>
                  <span className="block text-sm text-slate-600">{recText(r, lang).reason}</span>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-slate-600">{fresh ? t("Take the starting test first. Your to-do list is made from your answers.", "पहले शुरुआती टेस्ट दें। आपकी करने की सूची आपके उत्तरों से बनती है।") : t("Nothing pending. Take your next personalised mock.", "कुछ बाकी नहीं। अपना अगला मॉक दें।")}</p>
        )}
      </Card>

      {/* 6. Mock results */}
      <Card
        title={t("My mock results", "मेरे मॉक रिज़ल्ट")}
        subtitle={fresh ? t("Your tests will be listed here", "आपके टेस्ट यहाँ दिखेंगे") : t("Tap a test to see its full result", "पूरा रिज़ल्ट देखने के लिए टेस्ट पर टैप करें")}
        icon={<ClipboardList className="h-5 w-5" />}
        action={!fresh ? <Link href="/results" className="link text-sm">{t("See all", "सभी देखें")} <ArrowRight aria-hidden className="h-4 w-4" /></Link> : undefined}
      >
        {fresh ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-slate-600">{t("No tests yet. Start with the starting test above,", "अभी कोई टेस्ट नहीं। ऊपर से शुरुआती टेस्ट शुरू करें,")}</p>
            <Link href="/practice" className="btn-secondary">{t("or practise one topic first", "या पहले एक टॉपिक का अभ्यास करें")}</Link>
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
                        <span className="line-clamp-2 block font-bold text-slate-900">{testTitle(a, lang)}</span>
                        <span className="block text-xs text-slate-500">{dateText(lang, a.submittedAt, { day: "numeric", month: "short", year: "numeric" })}</span>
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
                <Sparkles aria-hidden className="h-4 w-4" /> {t(`See all ${d.attempts.length} mock results`, `सभी ${d.attempts.length} मॉक रिज़ल्ट देखें`)}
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
