import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, BookOpen, Check, PlayCircle, Library } from "lucide-react";
import { StartMockButton } from "./StartMockButton";
import { KIND_WORDS, type BadgeId } from "@/lib/engine/coach";
import type { PatternView, Win } from "@/lib/server/coach";
import { tr, type Lang } from "@/lib/i18n";

/** "Today's wins": what went right in a test, shown before anything else on the result page. */
export function WinsList({ wins, lang }: { wins: Win[]; lang: Lang }) {
  const hi = lang === "HI";
  return (
    <section aria-label={tr(lang, "Today's wins", "आज की जीत")} className="space-y-2.5">
      <h2 className="h2">{tr(lang, "Today's wins", "आज की जीत")}</h2>
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {wins.map((w) => (
          <li key={w.title} className="card flex animate-rise items-center gap-3 p-3.5 sm:p-4">
            <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-50 to-violet-100 text-xl">{w.emoji}</span>
            <span className="min-w-0">
              <span className="block font-bold text-slate-900">{hi ? w.titleHi : w.title}</span>
              <span className="block text-sm text-slate-500">{hi ? w.detailHi : w.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

type BadgeLite = { id: BadgeId; emoji: string; name: string; nameHi: string; how: string; howHi: string; earned?: boolean };

/** A banner for each badge a test just earned. */
export function NewBadges({ badges, lang }: { badges: BadgeLite[]; lang: Lang }) {
  if (!badges.length) return null;
  const hi = lang === "HI";
  return (
    <div className="space-y-2">
      {badges.map((b) => (
        <div key={b.id} role="status" className="flex animate-pop items-center gap-3 rounded-3xl bg-gradient-to-br from-brand-600 to-violet-500 p-4 text-white shadow-lift">
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/20 text-2xl">{b.emoji}</span>
          <span className="min-w-0">
            <span className="block font-extrabold">{tr(lang, `New badge: ${b.name}!`, `नया बैज: ${b.nameHi}!`)}</span>
            <span className="block text-sm text-white/85">{hi ? b.howHi : b.how}. {tr(lang, "You earned it.", "आपने यह कमाया है।")}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** All badges: earned ones in colour, the rest faded with how to earn them. */
export function BadgeGrid({ badges, lang, compact }: { badges: BadgeLite[]; lang: Lang; compact?: boolean }) {
  const hi = lang === "HI";
  const list = compact ? [...badges.filter((b) => b.earned), ...badges.filter((b) => !b.earned)].slice(0, 4) : badges;
  return (
    <ul className={clsx("grid gap-2.5", compact ? "grid-cols-4" : "grid-cols-2 sm:grid-cols-5")}>
      {list.map((b) => (
        <li key={b.id} className={clsx("flex flex-col items-center rounded-2xl p-2.5 text-center", b.earned ? "bg-white shadow-soft ring-1 ring-slate-200/70" : "bg-slate-50 opacity-60")}>
          <span aria-hidden className={clsx("grid h-12 w-12 place-items-center rounded-full text-2xl", b.earned ? "bg-gradient-to-br from-accent-100 to-brand-100" : "bg-slate-200 grayscale")}>{b.emoji}</span>
          <span className="mt-1.5 text-xs font-bold leading-tight text-slate-900">{hi ? b.nameHi : b.name}</span>
          {!compact && <span className="mt-0.5 text-[11px] leading-tight text-slate-500">{b.earned ? tr(lang, "Earned ✓", "मिल गया ✓") : hi ? b.howHi : b.how}</span>}
        </li>
      ))}
    </ul>
  );
}

const ytSearch = (topic: string, lang: Lang) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${topic} ${lang === "HI" ? "in Hindi " : ""}MP Police Constable`)}`;

/** One mistake pattern with its 3-step fix and study resources. */
export function PatternCard({ p, topicName, rank, lang, compact }: { p: PatternView; topicName: string; rank: number; lang: Lang; compact?: boolean }) {
  const t = (en: string, hiText: string) => tr(lang, en, hiText);
  const hi = lang === "HI";
  const words = KIND_WORDS[p.kind];
  const steps = [
    { done: p.stepPractice, title: t("Revise the basics", "बुनियाद दोहराएँ"), line: hi ? words.reviseHi : words.revise, action: <Link href={`/syllabus/${p.topicId}`} className="link text-sm">{t("Open topic notes", "टॉपिक नोट्स खोलें")} <ArrowRight aria-hidden className="h-4 w-4" /></Link> },
    { done: p.stepPractice, title: t("Topic practice · 20 questions", "टॉपिक अभ्यास · 20 प्रश्न"), line: t("Easy to hard, with the answer after each question.", "आसान से कठिन, हर प्रश्न के बाद उत्तर के साथ।"), action: <StartMockButton type="TOPIC_PRACTICE" topicId={p.topicId} questionCount={20} feedbackMode="IMMEDIATE" className="btn-primary px-4 py-2 text-sm" label={t("Start practice", "अभ्यास शुरू करें")} lang={lang} /> },
    { done: p.stepMock, title: t("Back to a full mock", "फिर से फ़ुल मॉक"), line: t("See the marks come back. Your mock brings more questions on this topic.", "अंक वापस आते देखें। आपके मॉक में इस टॉपिक के और प्रश्न आएँगे।"), action: p.stepPractice ? <StartMockButton type="FULL_LENGTH" className="btn-accent px-4 py-2 text-sm" label={t("Start full mock", "फ़ुल मॉक शुरू करें")} lang={lang} /> : null },
  ];
  return (
    <article className="card space-y-3">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-pink-400 to-rose-600 text-lg font-extrabold text-white">#{rank}</span>
        <div className="min-w-0">
          <h3 className="text-base font-extrabold text-slate-900">{topicName}</h3>
          <p className="text-sm text-slate-500">
            {t(`${p.wrong} wrong in your last ${p.attempts} tests`, `पिछले ${p.attempts} टेस्ट में ${p.wrong} गलत`)}
            {p.perTest >= 1 && t(` · fix this to gain about ${Math.round(p.perTest)} marks a test`, ` · इसे सुधारकर हर टेस्ट में लगभग ${Math.round(p.perTest)} अंक पाएँ`)}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-bold text-violet-700">{hi ? words.tagHi : words.tag}</span>
            {p.avgSec > 0 && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">{t(`about ${p.avgSec} s a question`, `प्रति प्रश्न लगभग ${p.avgSec} सेकंड`)}</span>}
          </div>
        </div>
      </div>
      {!compact && (
        <>
          <ol className="space-y-3">
            {steps.map((s, i) => {
              const current = i === steps.findIndex((x) => !x.done);
              return (
                <li key={s.title} className="flex gap-3">
                  <span aria-hidden className={clsx("grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold", s.done ? "bg-emerald-500 text-white" : current ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500")}>{s.done ? <Check className="h-4 w-4" /> : i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900">{s.title}</p>
                    <p className="text-sm text-slate-600">{s.line}</p>
                    {s.action && !s.done && <div className="mt-2">{s.action}</div>}
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-sm font-bold text-slate-900">{t("Strengthen your basics", "अपनी बुनियाद मज़बूत करें")}</p>
            <ul className="mt-2 space-y-2 text-sm">
              <li><Link href={`/syllabus/${p.topicId}`} className="flex items-center gap-2 font-semibold text-brand-700 hover:underline"><BookOpen aria-hidden className="h-4 w-4 shrink-0" /> {t("Topic notes in the app (main idea and practice)", "ऐप में टॉपिक नोट्स (मूल बात और अभ्यास)")}</Link></li>
              <li><a href={ytSearch(topicName, lang)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 font-semibold text-brand-700 hover:underline"><PlayCircle aria-hidden className="h-4 w-4 shrink-0" /> {t("Free video lessons on YouTube", "YouTube पर मुफ़्त वीडियो पाठ")}</a></li>
              <li><a href="https://ncert.nic.in/textbook.php" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 font-semibold text-brand-700 hover:underline"><Library aria-hidden className="h-4 w-4 shrink-0" /> {t("Free NCERT books (Class 6 to 10 cover the basics)", "मुफ़्त NCERT किताबें (कक्षा 6 से 10 में बुनियाद)")}</a></li>
            </ul>
          </div>
        </>
      )}
    </article>
  );
}
