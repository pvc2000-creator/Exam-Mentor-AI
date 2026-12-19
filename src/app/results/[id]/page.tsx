import Link from "next/link";
import clsx from "clsx";
import { ArrowLeft, ArrowRight, BookOpenCheck, Lightbulb, PieChart, SearchCheck, Timer, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { testTitle } from "@/lib/labels";
import { CountUp, Ring } from "@/components/Motion";
import { loadResult, PERCENTILE_MIN_STUDENTS } from "@/lib/server/result-data";
import { attemptWins, topPatterns } from "@/lib/server/coach";
import { NewBadges, PatternCard, WinsList } from "@/components/CoachParts";
import { topicCatalog } from "@/lib/server/queries";
import { scoreVerdict } from "@/lib/result-words";
import { getLang } from "@/lib/server/lang";
import { dateText, tr, type Lang } from "@/lib/i18n";
import type { Breakdown } from "@/lib/engine/scoring";

export const metadata = { title: "My result · ExamMentor AI" };

const total = (b: Breakdown) => b.correct + b.incorrect + b.unanswered;
const share = (b: Breakdown) => (total(b) ? b.correct / total(b) : null);

export default async function Results({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadResult(id);
  const lang = await getLang();
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const { attempt } = d;
  const [wins, pats, cat] = await Promise.all([attemptWins(attempt.userId, attempt.id), topPatterns(attempt.userId, 1), topicCatalog()]);
  const top = pats.patterns[0];
  const verdict = scoreVerdict(d.percentage, lang);
  const right = attempt.correctCount ?? 0;
  const wrong = attempt.incorrectCount ?? 0;
  const blanks = attempt.unansweredCount ?? 0;
  const accuracy = right + wrong > 0 ? Math.round((right / (right + wrong)) * 100) : null;
  const usedMin = Math.floor((attempt.timeSpentSec ?? 0) / 60);
  const totalMin = Math.round(attempt.mockTest.durationSec / 60);
  const prevScore = d.sameType ? d.sameType.score ?? 0 : null;
  const diff = prevScore === null ? null : (attempt.score ?? 0) - prevScore;

  const topics = Object.entries(d.summary.byTopic ?? {}).map(([tid, b]) => ({ tid, name: d.cat.topicLabel(tid, lang), b, share: share(b) ?? 0, n: total(b) }));
  const weak = topics.filter((t) => t.share < 0.5).sort((a, b) => a.share - b.share || b.n - a.n).slice(0, 4);
  const strong = topics.filter((t) => t.share >= 0.75).sort((a, b) => b.share - a.share || b.n - a.n).slice(0, 4);
  const perfect = wrong === 0 && blanks === 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="animate-rise">
        <Link href="/results" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-brand-700"><ArrowLeft aria-hidden className="h-4 w-4" /> {t("My mock results", "मेरे मॉक रिज़ल्ट")}</Link>
        <p className="text-sm font-medium text-brand-700">{t("Your result", "आपका रिज़ल्ट")}</p>
        <h1 className="h1">{testTitle(attempt.mockTest, lang)}</h1>
        <p className="muted mt-1">
          {dateText(lang, attempt.submittedAt)}
          {attempt.status === "AUTO_SUBMITTED" && t(" · Time finished, so the test was submitted for you", " · समय खत्म हो गया, इसलिए टेस्ट अपने-आप जमा हो गया")}
        </p>
      </div>

      <NewBadges badges={wins.newBadges} lang={lang} />

      {/* 1. Marks, accuracy, percentile */}
      <section className="hero animate-rise" aria-label={t("Your score", "आपके अंक")}>
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-medium text-white/80">{t("Your marks", "आपके अंक")}</p>
            <p className="text-6xl font-extrabold leading-none tracking-tight">
              {attempt.score}<span className="text-3xl font-semibold text-white/60"> / {attempt.maxScore}</span>
            </p>
            <p className="mt-3 text-lg font-semibold">{verdict.title}</p>
            <p className="max-w-md text-sm text-white/85">{verdict.line}</p>
          </div>
          <Ring value={d.percentage} size={116} stroke={12} label={t(`${d.percentage}% marks`, `${d.percentage}% अंक`)}>
            <span className="text-2xl font-extrabold"><CountUp value={d.percentage} suffix="%" /></span>
          </Ring>
        </div>
        <div className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <HeroStat label={t("Accuracy", "सटीकता")} value={accuracy === null ? "–" : `${accuracy}%`} hint={t("right out of answered", "किए गए प्रश्नों में से सही")} />
          <HeroStat
            label={t("Percentile", "पर्सेंटाइल")}
            value={d.percentile.value === null ? t("Soon", "जल्द") : `${d.percentile.value}`}
            hint={d.percentile.value === null ? t(`needs ${PERCENTILE_MIN_STUDENTS}+ students`, `${PERCENTILE_MIN_STUDENTS}+ छात्र चाहिए`) : t(`better than ${d.percentile.value}% of students`, `${d.percentile.value}% छात्रों से बेहतर`)}
          />
          <HeroStat label={t("Right / Wrong", "सही / गलत")} value={`${right} / ${wrong}`} hint={blanks ? t(`${blanks} left blank`, `${blanks} खाली छोड़े`) : t("none left blank", "कोई खाली नहीं")} />
          <HeroStat label={t("Time used", "लगा समय")} value={`${usedMin < 1 ? "<1" : usedMin} ${t("min", "मिनट")}`} hint={t(`of ${totalMin} minutes`, `${totalMin} मिनट में से`)} />
        </div>
        {diff !== null && (
          <p className="relative mt-4 flex items-center gap-2 rounded-xl bg-white/15 px-3 py-2 text-sm">
            {diff >= 0 ? <TrendingUp aria-hidden className="h-4 w-4 shrink-0" /> : <TrendingDown aria-hidden className="h-4 w-4 shrink-0" />}
            {diff > 0
              ? t(`${diff} more marks than your last test like this. Well done!`, `पिछले ऐसे टेस्ट से ${diff} अंक ज़्यादा। शाबाश!`)
              : diff === 0
                ? t("Same marks as your last test like this.", "पिछले ऐसे टेस्ट जितने ही अंक।")
                : t(`${-diff} marks below your last test like this. Every topper has days like this. Let's win them back below.`, `पिछले ऐसे टेस्ट से ${-diff} अंक कम। हर टॉपर के ऐसे दिन आते हैं। चलिए नीचे इन्हें वापस पाएँ।`)}
          </p>
        )}
      </section>

      {/* Praise first: what went right in this test */}
      <WinsList wins={wins.wins} lang={lang} />

      {/* 2. Strong areas, then weak areas, in short */}
      <section aria-label={t("Strong and weak areas", "मज़बूत और कमज़ोर हिस्से")} className="grid gap-3 sm:grid-cols-2">
        <TopicList lang={lang} title={t("Your strong areas", "आपके मज़बूत हिस्से")} empty={t("No topic was strong enough yet. Keep going!", "अभी कोई टॉपिक पूरी तरह मज़बूत नहीं हुआ। लगे रहिए!")} tone="green" items={strong} />
        <TopicList lang={lang} title={t("Your weak areas", "आपके कमज़ोर हिस्से")} empty={t("No weak areas in this test. Well done!", "इस टेस्ट में कोई कमज़ोर हिस्सा नहीं। शाबाश!")} tone="red" items={weak} action />
      </section>

      {/* 3. Two big buttons: the error log, then what to do next. Only when there is something to fix. */}
      {perfect ? (
        <section className="rounded-3xl bg-gradient-to-br from-emerald-50 to-white p-5 text-center ring-1 ring-emerald-200 sm:p-6" aria-label={t("Perfect score", "पूरे अंक")}>
          <Trophy aria-hidden className="mx-auto h-10 w-10 text-emerald-600" />
          <p className="mt-2 text-lg font-extrabold text-slate-900">{t("No mistakes in this test. Excellent!", "इस टेस्ट में कोई गलती नहीं। बहुत बढ़िया!")}</p>
          <p className="muted mt-1">{t("Nothing to fix from this test. See how you are doing across all your tests.", "इस टेस्ट से कुछ ठीक नहीं करना है। देखें आप सभी टेस्ट में कैसा कर रहे हैं।")}</p>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <Link href="/progress" className="btn-primary py-3">{t("See my overall progress", "मेरी कुल प्रगति देखें")}</Link>
            <Link href="/mocks" className="btn-secondary py-3">{t("Take another mock", "एक और मॉक दें")}</Link>
          </div>
        </section>
      ) : (
        <nav aria-label={t("Next steps", "अगले कदम")} className="grid gap-3 sm:grid-cols-2">
          <BigLink href={`/results/${id}/mistakes`} tone="red" icon={<SearchCheck className="h-6 w-6" />} title={t("Error log", "गलतियों की सूची")} line={t(`Why you lost marks in this test (${wrong + blanks})`, `इस टेस्ट में अंक क्यों कटे (${wrong + blanks})`)} />
          <BigLink href={`/results/${id}/next`} tone="brand" icon={<Lightbulb className="h-6 w-6" />} title={t("What to do next", "आगे क्या करें")} line={t("Simple steps to get these marks back", "ये अंक वापस पाने के आसान कदम")} />
        </nav>
      )}

      {top && (
        <section aria-label={t("Your #1 pattern", "आपका #1 पैटर्न")} className="space-y-2">
          <div className="flex items-end justify-between gap-2">
            <h2 className="h2">{t(`Your #1 pattern from the last ${pats.tests} tests`, `पिछले ${pats.tests} टेस्ट से आपका #1 पैटर्न`)}</h2>
            <Link href="/patterns" className="link shrink-0 text-sm">{t("See the 3-step fix", "3 कदम का हल देखें")} <ArrowRight aria-hidden className="h-4 w-4" /></Link>
          </div>
          <PatternCard p={top} rank={1} topicName={cat.topicLabel(top.topicId, lang)} lang={lang} compact />
        </section>
      )}

      {/* 4. Everything else, one tap away */}
      <nav aria-label={t("More about this test", "इस टेस्ट के बारे में और")} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <MoreLink href="/progress" icon={<TrendingUp className="h-5 w-5" />} label={t("My overall progress", "मेरी कुल प्रगति")} />
        <MoreLink href={`/results/${id}/questions`} icon={<BookOpenCheck className="h-5 w-5" />} label={t("All questions & answers", "सभी प्रश्न और उत्तर")} />
        <MoreLink href={`/results/${id}/subjects`} icon={<PieChart className="h-5 w-5" />} label={t("Marks in each subject", "हर विषय में अंक")} />
        <MoreLink href={`/results/${id}/speed`} icon={<Timer className="h-5 w-5" />} label={t("Am I fast enough?", "क्या मेरी गति ठीक है?")} />
      </nav>
    </div>
  );
}

function HeroStat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="glass p-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-white/60">{label}</p>
      <p className="mt-0.5 text-2xl font-extrabold">{value}</p>
      <p className="text-xs text-white/60">{hint}</p>
    </div>
  );
}

function TopicList({ title, items, empty, tone, action, lang }: { title: string; items: Array<{ tid: string; name: string; b: Breakdown; n: number; share: number }>; empty: string; tone: "red" | "green"; action?: boolean; lang: Lang }) {
  return (
    <div className={clsx("rounded-2xl p-3.5", tone === "red" ? "bg-red-50/70" : "bg-emerald-50/70")}>
      <p className={clsx("mb-2 text-sm font-bold", tone === "red" ? "text-red-700" : "text-emerald-700")}>{title}</p>
      {items.length ? (
        <ul className="space-y-2">
          {items.map((t) => (
            <li key={t.tid} className="flex items-center justify-between gap-2 rounded-xl bg-white p-2.5 text-sm shadow-sm">
              <span className="min-w-0">
                <span className="block font-medium text-slate-900">{t.name}</span>
                <span className="text-xs text-slate-500">{tr(lang, `${t.b.correct} of ${t.n} right`, `${t.n} में से ${t.b.correct} सही`)}</span>
              </span>
              {action && <Link href={`/practice?topic=${t.tid}`} className="shrink-0 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200">{tr(lang, "Practise", "अभ्यास करें")}</Link>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-600">{empty}</p>
      )}
    </div>
  );
}

function BigLink({ href, icon, title, line, tone }: { href: string; icon: React.ReactNode; title: string; line: string; tone: "red" | "brand" }) {
  return (
    <Link
      href={href}
      className={clsx(
        "group flex items-center gap-4 rounded-3xl p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.99] sm:p-5",
        tone === "red" ? "bg-white ring-2 ring-red-200" : "bg-night-900 text-white ring-2 ring-accent-400/50",
      )}
    >
      <span aria-hidden className={clsx("grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white shadow-md", tone === "red" ? "bg-gradient-to-br from-red-400 to-red-600" : "bg-gradient-to-br from-accent-400 to-accent-600")}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className={clsx("block text-lg font-extrabold", tone === "red" ? "text-slate-900" : "text-white")}>{title}</span>
        <span className={clsx("block text-sm", tone === "red" ? "text-slate-600" : "text-white/75")}>{line}</span>
      </span>
      <ArrowRight aria-hidden className={clsx("h-5 w-5 shrink-0 transition group-hover:translate-x-1", tone === "red" ? "text-red-500" : "text-accent-300")} />
    </Link>
  );
}

function MoreLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="group flex flex-col items-start gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:text-brand-800 hover:shadow-lift">
      <span aria-hidden className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600">{icon}</span>
      {label}
    </Link>
  );
}
