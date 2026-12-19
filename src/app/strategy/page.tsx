import Link from "next/link";
import clsx from "clsx";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { topicCatalog } from "@/lib/server/queries";
import { Card, PageHeader } from "@/components/ui";
import { STRATEGIES, markText, skipAdvice, strategyFor, timePlan, type SkipAdvice } from "@/lib/coach";
import { EXAMS } from "@/lib/exams";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Exam strategy · ExamMentor AI" };

const COLORS = ["bg-brand-500", "bg-violet-500", "bg-accent-500", "bg-pink-500", "bg-sky-500"];

/** Exam strategy coach: a time plan per section and, with negative marking, when to attempt or skip. */
export default async function StrategyPage({ searchParams }: { searchParams: Promise<{ exam?: string }> }) {
  const [user, lang] = await Promise.all([requirePageUser(), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const hi = lang === "HI";
  const sp = await searchParams;
  const me = await prisma.user.findUnique({ where: { id: user.id }, select: { targetExam: true } });
  const s = strategyFor(sp.exam ?? me?.targetExam);
  const exam = EXAMS.find((e) => e.code === s.code);
  const plan = timePlan(s);
  const neg = s.marking.incorrect < 0;

  // The student's own last full test: where the time went and what guesses cost or earned.
  const last = await prisma.attempt.findFirst({
    where: { userId: user.id, status: { not: "IN_PROGRESS" }, mockTest: { type: { in: ["FULL_LENGTH", "DIAGNOSTIC"] } } },
    orderBy: { submittedAt: "desc" },
    select: { id: true, mockTest: { select: { durationSec: true } }, responses: { select: { topicId: true, timeSpentMs: true, isCorrect: true, selectedOption: true, studentErrorType: true } } },
  });
  const cat = await topicCatalog();
  const bySubject = new Map<string, number>();
  for (const r of last?.responses ?? []) {
    const sid = cat.topicSubject.get(r.topicId) ?? "other";
    bySubject.set(sid, (bySubject.get(sid) ?? 0) + r.timeSpentMs);
  }
  const subjectMinutes = [...bySubject.entries()].map(([sid, ms]) => ({ name: cat.subjectLabel(sid, lang), min: Math.round(ms / 60000) })).sort((a, b) => b.min - a.min);
  const blanks = last?.responses.filter((r) => !r.selectedOption).length ?? 0;
  const guessedWrong = last?.responses.filter((r) => r.isCorrect === false && r.studentErrorType === "GUESSED").length ?? 0;

  const advice: Record<SkipAdvice, { label: string; tone: string }> = {
    ATTEMPT: { label: t("Attempt", "करें"), tone: "bg-emerald-50 text-emerald-700" },
    YOUR_CALL: { label: t("Your call", "आपकी मर्ज़ी"), tone: "bg-accent-50 text-accent-600" },
    SKIP: { label: t("Skip", "छोड़ें"), tone: "bg-red-50 text-red-600" },
  };
  const rows: Array<[string, SkipAdvice]> = [
    [t("Sure of the answer", "उत्तर पक्का पता है"), "ATTEMPT"],
    [t("Cut it down to 2 options", "2 विकल्प तक पहुँच गए"), skipAdvice(2, s.marking.correct, s.marking.incorrect)],
    [t("Cut it down to 3 options", "3 विकल्प तक पहुँच गए"), skipAdvice(3, s.marking.correct, s.marking.incorrect)],
    [t("No idea at all", "बिल्कुल पता नहीं"), skipAdvice(s.options, s.marking.correct, s.marking.incorrect)],
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title={t("Play the exam smart", "परीक्षा समझदारी से खेलें")} subtitle={t("A simple time plan and clear rules for guessing, made for your exam.", "आपकी परीक्षा के लिए समय का आसान प्लान और अंदाज़ा लगाने के साफ़ नियम।")} />

      <nav aria-label={t("Exams", "परीक्षाएँ")} className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
        {STRATEGIES.map((x) => {
          const e = EXAMS.find((y) => y.code === x.code);
          return (
            <Link key={x.code} href={`/strategy?exam=${x.code}`} aria-current={x.code === s.code} className={clsx("chip border", x.code === s.code ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white text-slate-700")}>
              {e ? (hi ? e.nameHi : e.short) : x.code}
            </Link>
          );
        })}
      </nav>

      <Card title={t(`Time plan · ${s.minutes} minutes`, `समय का प्लान · ${s.minutes} मिनट`)} subtitle={`${exam ? (hi ? exam.nameHi : exam.name) : ""} · ${hi ? s.paperHi : s.paper} · ${s.questions} ${t("questions", "प्रश्न")}`}>
        <div className="flex h-10 overflow-hidden rounded-xl text-[11px] font-bold text-white">
          {plan.sections.map((x, i) => (
            <div key={x.name} className={clsx("grid min-w-0 place-items-center px-1 text-center leading-tight", COLORS[i % COLORS.length])} style={{ flex: x.minutes }}>
              <span className="truncate">{x.minutes}m</span>
            </div>
          ))}
          {plan.check > 0 && <div className="grid place-items-center bg-emerald-500 px-1" style={{ flex: plan.check }}>✓ {plan.check}m</div>}
        </div>
        <ul className="mt-3 space-y-1.5 text-sm">
          {plan.sections.map((x, i) => (
            <li key={x.name} className="flex items-center gap-2">
              <span aria-hidden className={clsx("h-3 w-3 shrink-0 rounded", COLORS[i % COLORS.length])} />
              <span className="min-w-0 flex-1">{hi ? x.nameHi : x.name} · {x.questions} {t("Qs", "प्रश्न")}</span>
              <strong>{x.minutes} {t("min", "मिनट")}</strong>
            </li>
          ))}
          {plan.check > 0 && (
            <li className="flex items-center gap-2"><span aria-hidden className="h-3 w-3 shrink-0 rounded bg-emerald-500" /><span className="flex-1">{t('Last minutes: re-check your "Not sure" answers', 'आखिरी मिनट: "पक्का नहीं" वाले उत्तर दोबारा जाँचें')}</span><strong>{plan.check} {t("min", "मिनट")}</strong></li>
          )}
        </ul>
        {s.sectionalMinutes && <p className="mt-2 text-sm text-slate-600">{t(`Each section has its own fixed ${s.sectionalMinutes} minutes, so keep a minute at the end of each to re-check.`, `हर सेक्शन के अपने ${s.sectionalMinutes} मिनट तय हैं, इसलिए हर सेक्शन के अंत में एक मिनट जाँच के लिए रखें।`)}</p>}
        <p className="mt-2 text-sm text-slate-600">{t("Stuck for more than 2 minutes? Mark it Not sure, move on, and come back at the end.", "2 मिनट से ज़्यादा अटके? \"पक्का नहीं\" चिह्नित करें, आगे बढ़ें और अंत में लौटें।")}</p>
      </Card>

      <Card title={neg ? t(`Negative marking: ${markText(s.marking.incorrect)} for a wrong answer`, `नेगेटिव मार्किंग: गलत उत्तर पर ${markText(s.marking.incorrect)}`) : t("No negative marking", "नेगेटिव मार्किंग नहीं")} subtitle={neg ? t(`A right answer gives ${markText(s.marking.correct)}. When should you skip?`, `सही उत्तर पर ${markText(s.marking.correct)}। कब छोड़ें?`) : t("A wrong answer costs nothing, so never leave a question blank.", "गलत उत्तर से कुछ नहीं कटता, इसलिए कोई प्रश्न खाली न छोड़ें।")}>
        {neg ? (
          <ul className="space-y-2">
            {rows.map(([label, a]) => (
              <li key={label} className={clsx("flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm", advice[a].tone)}>
                <span className="font-semibold text-slate-800">{label}</span>
                <strong>{advice[a].label}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{t("Cut out the options you know are wrong, then pick the best of the rest. Even a pure guess can win a mark here.", "जो विकल्प गलत पता हैं उन्हें हटाएँ, फिर बचे हुए में सबसे अच्छा चुनें। यहाँ अंदाज़े से भी अंक मिल सकता है।")}</p>
        )}
        {(s.note || neg) && <p className="mt-2 text-xs text-slate-500">{hi ? s.noteHi : s.note} {t("Patterns can change: always check the latest official notice.", "पैटर्न बदल सकता है: हमेशा ताज़ा आधिकारिक सूचना देखें।")}</p>}
      </Card>

      {last && s.code === (me?.targetExam ?? "MP_POLICE_CONSTABLE") && (
        <Card title={t("From your last full test", "आपके पिछले फ़ुल टेस्ट से")}>
          <ul className="space-y-1.5 text-sm">
            {subjectMinutes.map((x) => <li key={x.name} className="flex justify-between gap-2"><span>{x.name}</span><strong>{x.min} {t("min", "मिनट")}</strong></li>)}
          </ul>
          <p className="mt-3 rounded-xl bg-brand-50 p-3 text-sm text-slate-800">
            {neg
              ? guessedWrong > 0
                ? t(`Blind guesses cost you about ${(guessedWrong * -s.marking.incorrect).toFixed(1)} marks. Keep the 50-50 guesses, drop the blind ones. 💪`, `अंधे अंदाज़ों से लगभग ${(guessedWrong * -s.marking.incorrect).toFixed(1)} अंक कटे। 50-50 वाले रखें, अंधे अंदाज़े छोड़ें। 💪`)
                : t("No blind guesses went wrong. Smart play!", "कोई अंधा अंदाज़ा गलत नहीं हुआ। समझदारी भरा खेल!")
              : blanks > 0
                ? t(`You left ${blanks} blank. With no negative marking, a guess could have won marks there.`, `आपने ${blanks} खाली छोड़े। नेगेटिव मार्किंग नहीं है, तो अंदाज़े से अंक मिल सकते थे।`)
                : t("You answered every question. That's exactly right for this exam!", "आपने हर प्रश्न का उत्तर दिया। इस परीक्षा के लिए यही सही है!")}
          </p>
        </Card>
      )}
    </div>
  );
}
