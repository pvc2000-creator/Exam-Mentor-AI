import { activeExamCode } from "@/lib/exams";
import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, ArrowRight, Award, CalendarCheck, ClipboardList, Clock, Compass, Gauge, Lightbulb, RotateCcw, SearchCheck, Target, TrendingUp, Trophy, type LucideIcon } from "lucide-react";
import { badgeBoard } from "@/lib/server/coach";
import { BadgeGrid } from "@/components/CoachParts";
import { requirePageUser } from "@/lib/server/auth";
import { getDashboard } from "@/lib/server/queries";
import { PerfTabs, type SubjectRow, type TrendPoint } from "@/components/DashboardParts";
import { CountUp, Ring } from "@/components/Motion";
import { Card } from "@/components/ui";
import { secs, testTitle } from "@/lib/labels";
import { getLang } from "@/lib/server/lang";
import { dateText, tr } from "@/lib/i18n";

export const metadata = { title: "My overall progress · ExamMentor AI" };

/** One page with the student's whole picture: averages from every test, and a button for everything else. */
export default async function ProgressPage() {
  const user = await requirePageUser();
  const [d, lang, board] = await Promise.all([getDashboard(user.id, activeExamCode(user.targetExam)), getLang(), badgeBoard(user.id)]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const n = d.attempts.length;
  const avgPct = n ? Math.round((d.attempts.reduce((s, a) => s + a.pct, 0) / n) * 100) : 0;
  const best = n ? Math.round(Math.max(...d.attempts.map((a) => a.pct)) * 100) : 0;
  const timed = d.attempts.filter((a) => a.timeSpentSec);
  const avgMin = timed.length ? Math.round(timed.reduce((s, a) => s + (a.timeSpentSec ?? 0), 0) / timed.length / 60) : 0;
  const accuracy = d.totals.accuracy === null ? null : Math.round(d.totals.accuracy * 100);
  const trend: TrendPoint[] = [...d.attempts].slice(0, 8).reverse().map((a) => ({ id: a.id, pct: Math.round(a.pct * 100), title: testTitle(a, lang), date: dateText(lang, a.submittedAt, { day: "numeric", month: "short" }) }));
  const subjects: SubjectRow[] = d.subjects.map((s) => ({ id: s.id, name: d.catalog.subjectLabel(s.id, lang), correct: s.correct, total: s.total }));
  const latest = d.attempts[0];

  const buttons: Array<{ href: string; label: string; line: string; icon: LucideIcon; tint: string }> = [
    { href: "/results", label: t("My results", "मेरे रिज़ल्ट"), line: t("Every test you took", "आपके सभी टेस्ट"), icon: ClipboardList, tint: "from-violet-400 to-violet-600" },
    { href: latest ? `/results/${latest.id}/next` : "/mocks", label: t("What to do next", "आगे क्या करें"), line: t("From your latest test", "आपके पिछले टेस्ट से"), icon: Lightbulb, tint: "from-accent-400 to-accent-600" },
    { href: "/errors", label: t("Error log", "गलतियों की सूची"), line: t("Why answers went wrong", "उत्तर क्यों गलत हुए"), icon: AlertTriangle, tint: "from-red-400 to-red-600" },
    { href: "/syllabus", label: t("Strong & weak areas", "मज़बूत और कमज़ोर हिस्से"), line: t("By the exam syllabus", "परीक्षा के सिलेबस के हिसाब से"), icon: Target, tint: "from-teal-400 to-teal-600" },
    { href: "/practice", label: t("Practise a topic", "टॉपिक का अभ्यास"), line: t("Choose 5 to 60 questions", "5 से 60 प्रश्न चुनें"), icon: Gauge, tint: "from-pink-400 to-rose-600" },
    { href: "/mocks?type=ADAPTIVE_WEAKNESS", label: t("Practise old mistakes", "पुरानी गलतियों का अभ्यास"), line: t("Questions like your wrong ones", "आपके गलत प्रश्नों जैसे प्रश्न"), icon: RotateCcw, tint: "from-amber-400 to-orange-600" },
    { href: "/patterns", label: t("Where my marks go", "मेरे अंक कहाँ जाते हैं"), line: t("Your #1 pattern and a 3-step fix", "आपका #1 पैटर्न और 3 कदम का हल"), icon: SearchCheck, tint: "from-fuchsia-400 to-fuchsia-600" },
    { href: "/plan", label: t("My plan", "मेरा प्लान"), line: t("Day by day to your exam", "परीक्षा तक दिन-ब-दिन"), icon: CalendarCheck, tint: "from-emerald-400 to-emerald-600" },
    { href: "/strategy", label: t("Exam strategy", "परीक्षा रणनीति"), line: t("Time plan and when to skip", "समय का प्लान और कब छोड़ें"), icon: Compass, tint: "from-sky-400 to-cyan-600" },
  ];

  return (
    <div className="space-y-6">
      <section className="hero animate-rise" aria-labelledby="progress-h">
        <p className="relative text-sm font-semibold text-accent-300">{t("All your tests together", "आपके सभी टेस्ट एक साथ")}</p>
        <h1 id="progress-h" className="relative mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{t("My overall progress", "मेरी कुल प्रगति")}</h1>
        {n === 0 ? (
          <div className="relative mt-4">
            <p className="text-white/80">{t("Take your first test and your averages will show here.", "पहला टेस्ट दें, आपके औसत यहाँ दिखेंगे।")}</p>
            <Link href="/mocks" className="btn-accent mt-4 px-5 py-3">{t("Go to mocks", "मॉक पर जाएँ")}</Link>
          </div>
        ) : (
          <div className="relative mt-5 flex flex-wrap items-center gap-5">
            <Ring value={avgPct} size={124} stroke={12} label={t(`Average marks: ${avgPct}%`, `औसत अंक: ${avgPct}%`)}>
              <span>
                <span className="block text-3xl font-extrabold"><CountUp value={avgPct} suffix="%" /></span>
                <span className="block text-[10px] font-semibold text-white/60">{t("average marks", "औसत अंक")}</span>
              </span>
            </Ring>
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4">
              <Stat icon={<ClipboardList className="h-4 w-4 text-brand-300" />} value={String(n)} label={t(n === 1 ? "test taken" : "tests taken", "टेस्ट दिए")} />
              <Stat icon={<Trophy className="h-4 w-4 text-accent-300" />} value={`${best}%`} label={t("best score", "सबसे अच्छा")} />
              <Stat icon={<Target className="h-4 w-4 text-emerald-300" />} value={accuracy === null ? "–" : `${accuracy}%`} label={t("right out of answered", "किए गए में से सही")} />
              <Stat icon={<Clock className="h-4 w-4 text-sky-300" />} value={`${avgMin < 1 ? "<1" : avgMin} ${t("min", "मिनट")}`} label={t(`per test · ${secs(d.totals.avgTimeMs)} per question`, `प्रति टेस्ट · ${secs(d.totals.avgTimeMs)} प्रति प्रश्न`)} />
            </div>
          </div>
        )}
      </section>

      <nav aria-label={t("Everything about my progress", "मेरी प्रगति के बारे में सब")} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {buttons.map((b) => {
          const Icon = b.icon;
          return (
            <Link key={b.href} href={b.href} className="group flex flex-col gap-2 rounded-3xl border border-slate-200/70 bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift active:scale-95">
              <span aria-hidden className={clsx("grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md", b.tint)}><Icon className="h-5 w-5" /></span>
              <span className="font-extrabold leading-tight text-slate-900">{b.label}</span>
              <span className="text-xs text-slate-500">{b.line}</span>
            </Link>
          );
        })}
      </nav>

      {n > 0 && (
        <Card title={t("My marks over time", "समय के साथ मेरे अंक")} icon={<TrendingUp className="h-5 w-5" />} action={<Link href="/results" className="link text-sm">{t("All results", "सभी रिज़ल्ट")} <ArrowRight aria-hidden className="h-4 w-4" /></Link>}>
          <PerfTabs trend={trend} subjects={subjects} lang={lang} />
        </Card>
      )}

      <Card id="badges" title={t(`My badges · ${board.badges.filter((b) => b.earned).length} of ${board.badges.length}`, `मेरे बैज · ${board.badges.length} में से ${board.badges.filter((b) => b.earned).length}`)} subtitle={board.streak > 0 ? t(`🔥 ${board.streak}-day streak. Keep it going!`, `🔥 ${board.streak} दिन लगातार। जारी रखें!`) : t("Every badge celebrates a step forward.", "हर बैज आगे बढ़े एक कदम का जश्न है।")} icon={<Award className="h-5 w-5" />}>
        <BadgeGrid badges={board.badges} lang={lang} />
      </Card>

      {(d.strong.length > 0 || d.weak.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Chips title={t("Strong areas", "मज़बूत हिस्से")} tone="green" items={d.strong.map((s) => ({ id: s.nodeId, name: d.catalog.topicLabel(s.nodeId, lang) }))} empty={t("None yet. Keep practising!", "अभी कोई नहीं। अभ्यास जारी रखें!")} />
          <Chips title={t("Weak areas", "कमज़ोर हिस्से")} tone="red" items={d.weak.map((s) => ({ id: s.nodeId, name: d.catalog.topicLabel(s.nodeId, lang) }))} empty={t("No weak areas right now.", "अभी कोई कमज़ोर हिस्सा नहीं।")} />
        </div>
      )}
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="glass p-3">
      <span aria-hidden className="block">{icon}</span>
      <span className="mt-1 block text-xl font-extrabold leading-none sm:text-2xl">{value}</span>
      <span className="mt-1 block text-[11px] font-semibold text-white/60">{label}</span>
    </div>
  );
}

function Chips({ title, items, tone, empty }: { title: string; items: Array<{ id: string; name: string }>; tone: "green" | "red"; empty: string }) {
  return (
    <div className={clsx("rounded-3xl p-4", tone === "green" ? "bg-emerald-50 ring-1 ring-emerald-100" : "bg-red-50 ring-1 ring-red-100")}>
      <p className={clsx("mb-2 text-sm font-extrabold", tone === "green" ? "text-emerald-700" : "text-red-700")}>{title}</p>
      {items.length ? (
        <ul className="flex flex-wrap gap-2">
          {items.map((x) => (
            <li key={x.id}>
              <Link href={tone === "red" ? `/practice?topic=${x.id}` : `/syllabus/${x.id}`} className="inline-block rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 shadow-sm hover:text-brand-700">{x.name}</Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-600">{empty}</p>
      )}
    </div>
  );
}
