import Link from "next/link";
import clsx from "clsx";
import { ArrowLeft, ArrowRight, BookOpenCheck, ChevronDown, Lightbulb, ListChecks, PieChart, Rocket, SearchCheck, ThumbsUp, Timer, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { testTitle } from "@/lib/labels";
import { Badge, Card } from "@/components/ui";
import { CountUp, Ring } from "@/components/Motion";
import { StartMockButton } from "@/components/StartMockButton";
import { Bar, ExplainBox } from "@/components/ResultParts";
import { latestRecs, loadResult, PERCENTILE_MIN_STUDENTS } from "@/lib/server/result-data";
import { MISTAKE_WORDS, howSteps, inLang, recText, scoreVerdict, strengthWord } from "@/lib/result-words";
import type { StudentErrorTypeT } from "@/lib/engine/student-errors";
import { getLang } from "@/lib/server/lang";
import { dateText, tr, type Lang } from "@/lib/i18n";
import type { Breakdown } from "@/lib/engine/scoring";

export const metadata = { title: "My result · ExamMentor AI" };

const total = (b: Breakdown) => b.correct + b.incorrect + b.unanswered;
const share = (b: Breakdown) => (total(b) ? b.correct / total(b) : null);

export default async function Results({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadResult(id);
  const [recs, lang] = await Promise.all([latestRecs(d.user.id, id, 3), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const { attempt } = d;
  const verdict = scoreVerdict(d.percentage, lang);
  const right = attempt.correctCount ?? 0;
  const wrong = attempt.incorrectCount ?? 0;
  const blanks = attempt.unansweredCount ?? 0;
  const accuracy = right + wrong > 0 ? Math.round((right / (right + wrong)) * 100) : null;
  const usedMin = Math.floor((attempt.timeSpentSec ?? 0) / 60);
  const totalMin = Math.round(attempt.mockTest.durationSec / 60);
  const prevScore = d.sameType ? d.sameType.score ?? 0 : null;
  const diff = prevScore === null ? null : (attempt.score ?? 0) - prevScore;

  const subjects = Object.entries(d.summary.bySubject ?? {}).map(([sid, b]) => ({ sid, name: d.cat.subjectLabel(sid, lang), b, share: share(b) }));
  const topics = Object.entries(d.summary.byTopic ?? {}).map(([tid, b]) => ({ tid, name: d.cat.topicLabel(tid, lang), b, share: share(b) ?? 0, n: total(b) }));
  const weak = topics.filter((t) => t.share < 0.5).sort((a, b) => a.share - b.share || b.n - a.n).slice(0, 5);
  const strong = topics.filter((t) => t.share >= 0.75).sort((a, b) => b.share - a.share || b.n - a.n).slice(0, 5);
  const maxMistake = Math.max(1, ...d.mistakeOrder.map((t) => d.mistakes[t]));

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
                : t(`${-diff} fewer marks than your last test like this. Look at your mistakes below.`, `पिछले ऐसे टेस्ट से ${-diff} अंक कम। नीचे अपनी गलतियाँ देखें।`)}
          </p>
        )}
      </section>

      {/* 2. Error log for this test */}
      <Card title={t("Why you lost marks", "आपके अंक क्यों कटे")} subtitle={t("Your error log for this test, from the reasons you marked", "इस टेस्ट की गलतियाँ, उन कारणों से जो आपने चुने")} icon={<SearchCheck className="h-5 w-5" />}>
        {d.mistakeOrder.length === 0 && blanks === 0 ? (
          <p className="flex items-center gap-2 font-semibold text-emerald-700"><Trophy aria-hidden className="h-5 w-5" /> {t("No mistakes in this test. Excellent!", "इस टेस्ट में कोई गलती नहीं। बहुत बढ़िया!")}</p>
        ) : (
          <div className="space-y-3">
            {d.mistakeOrder.length > 0 && (
              <p className="text-sm text-slate-600">
                {lang === "HI" ? (
                  <>आपके {wrong} प्रश्न गलत हुए। सबसे बड़ा कारण था <strong className="text-slate-900">&quot;{MISTAKE_WORDS[d.mistakeOrder[0]].nameHi}&quot;</strong>। किसी कारण पर टैप करें और देखें इसका मतलब क्या है और इसे कैसे ठीक करें।</>
                ) : (
                  <>You got {wrong} {wrong === 1 ? "question" : "questions"} wrong. Your biggest reason was <strong className="text-slate-900">&quot;{MISTAKE_WORDS[d.mistakeOrder[0]].name.toLowerCase()}&quot;</strong>. Tap a reason to see what it means and how to fix it.</>
                )}
              </p>
            )}
            <ul className="space-y-2">
              {d.mistakeOrder.map((k: StudentErrorTypeT, i) => (
                <li key={k}>
                  <details className="group rounded-xl border border-slate-200 bg-white open:border-brand-200 open:bg-brand-50/30" open={i === 0}>
                    <summary className="flex cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-slate-900">{inLang(MISTAKE_WORDS[k], lang).name}</span>
                          <span className="shrink-0 text-sm font-semibold text-red-600">{d.mistakes[k]}</span>
                        </span>
                        <span className="mt-1.5 block h-2 rounded-full bg-slate-100">
                          <span className={clsx("block h-2 rounded-full", i === 0 ? "bg-gradient-to-r from-red-500 to-orange-400" : "bg-red-300")} style={{ width: `${(d.mistakes[k] / maxMistake) * 100}%` }} />
                        </span>
                      </span>
                      <ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" />
                    </summary>
                    <div className="px-3 pb-3">
                      <ExplainBox {...inLang(MISTAKE_WORDS[k], lang)} tone="amber" lang={lang} />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
            {blanks > 0 && (
              <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                <strong>{t(`${blanks} left blank:`, `${blanks} खाली छोड़े:`)}</strong>{" "}
                {d.negativeMarking
                  ? t("a blank always gets 0 marks. Answer the ones you are fairly sure about.", "खाली प्रश्न के हमेशा 0 अंक मिलते हैं। जिनके बारे में आप काफ़ी पक्के हैं, उनके उत्तर दें।")
                  : t("no marks are cut for a wrong answer in this exam, so never leave a question blank. A guess can only help.", "इस परीक्षा में गलत उत्तर पर अंक नहीं कटते, इसलिए कोई प्रश्न खाली न छोड़ें। अंदाज़ा लगाने से फ़ायदा ही होगा।")}
              </p>
            )}
            <Link href={`/results/${id}/mistakes`} className="link text-sm">{t("See every wrong answer", "हर गलत उत्तर देखें")} <ArrowRight aria-hidden className="h-4 w-4" /></Link>
          </div>
        )}
      </Card>

      {/* 3. Recommendations */}
      <Card title={t("What you should do", "आपको क्या करना चाहिए")} subtitle={t("Your to-do list from this test, most important first", "इस टेस्ट से बनी आपकी करने की सूची, सबसे ज़रूरी पहले")} icon={<Lightbulb className="h-5 w-5" />}>
        {recs.length ? (
          <ol className="space-y-2.5">
            {recs.map((r, i) => {
              const how = howSteps(r.kind, r.nodeId, lang);
              const text = recText(r, lang);
              return (
                <li key={r.id} className="flex gap-3 rounded-xl border border-slate-200/80 bg-white p-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent-400 to-accent-600 text-sm font-extrabold text-white">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-slate-900">{text.title}</span>
                    <span className="block text-sm text-slate-600">{text.reason}</span>
                    {how.length > 0 && (
                      <details className="mt-1.5 text-sm">
                        <summary className="cursor-pointer font-semibold text-brand-700">{t("How to do it", "कैसे करें")}</summary>
                        <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-slate-700">{how.map((h) => <li key={h}>{h}</li>)}</ol>
                      </details>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="text-slate-600">{t("Nothing special to fix from this test. Keep taking personalised mocks.", "इस टेस्ट से कुछ खास ठीक नहीं करना है। अपने लिए बने मॉक देते रहें।")}</p>
        )}
      </Card>

      {/* 4. Weak and strong topics */}
      <Card title={t("Weak and strong topics", "कमज़ोर और मज़बूत टॉपिक")} subtitle={t("From the questions in this test", "इस टेस्ट के प्रश्नों से")} icon={<ListChecks className="h-5 w-5" />}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TopicList lang={lang} title={t("Weak topics", "कमज़ोर टॉपिक")} empty={t("No weak topics in this test.", "इस टेस्ट में कोई कमज़ोर टॉपिक नहीं।")} tone="red" items={weak} action />
          <TopicList lang={lang} title={t("Strong topics", "मज़बूत टॉपिक")} empty={t("No topic was strong enough yet. Keep going!", "अभी कोई टॉपिक पूरी तरह मज़बूत नहीं हुआ। लगे रहिए!")} tone="green" items={strong} />
        </div>
      </Card>

      {/* 5. Subjects */}
      {subjects.length > 0 && (
        <Card title={t("Marks in each subject", "हर विषय में अंक")} icon={<PieChart className="h-5 w-5" />} action={<Link href={`/results/${id}/subjects`} className="link text-sm">{t("Every topic", "सभी टॉपिक")} <ArrowRight aria-hidden className="h-4 w-4" /></Link>}>
          <ul className="space-y-4">
            {subjects.map((x) => {
              const w = strengthWord(x.share, lang);
              return (
                <li key={x.sid} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-slate-900">{x.name}</span>
                    <span className="flex items-center gap-2"><span className="text-slate-600">{x.b.score} / {x.b.maxScore} {t("marks", "अंक")}</span><Badge tone={w.tone}>{w.text}</Badge></span>
                  </div>
                  <Bar value={(x.share ?? 0) * 100} tone={w.tone} />
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {/* 6. More detail, one tap away */}
      <nav aria-label={t("More about this test", "इस टेस्ट के बारे में और")} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <MoreLink href={`/results/${id}/questions`} icon={<BookOpenCheck className="h-5 w-5" />} label={t("All questions & answers", "सभी प्रश्न और उत्तर")} />
        <MoreLink href={`/results/${id}/speed`} icon={<Timer className="h-5 w-5" />} label={t("Am I fast enough?", "क्या मेरी गति ठीक है?")} />
        <MoreLink href={`/results/${id}/progress`} icon={<TrendingUp className="h-5 w-5" />} label={t("Am I improving?", "क्या मैं सुधार रहा/रही हूँ?")} />
        <MoreLink href={`/results/${id}/next`} icon={<Lightbulb className="h-5 w-5" />} label={t("How the next test is made", "अगला टेस्ट कैसे बनता है")} />
      </nav>

      {/* 7. Next step: two choices, for everybody */}
      <section className="rounded-3xl border border-brand-200 bg-gradient-to-br from-white to-brand-50 p-5 shadow-soft sm:p-6" aria-label={t("What next", "आगे क्या")}>
        <h2 className="h2">{t("What do you want to do now?", "अब आप क्या करना चाहते हैं?")}</h2>
        <p className="muted mt-1">{t("Your next mock is made from this result: more questions from your weak topics and the mistakes above.", "आपका अगला मॉक इसी रिज़ल्ट से बनता है: कमज़ोर टॉपिक से ज़्यादा प्रश्न और ऊपर वाली गलतियाँ।")}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-2xl bg-night-900 p-4 text-white shadow-lift ring-1 ring-accent-400/40">
            <Rocket aria-hidden className="h-6 w-6 text-accent-400" />
            <p className="font-semibold">{t("I'm ready", "मैं तैयार हूँ")}</p>
            <p className="text-sm text-white/85">{t("Start the next personalised mock right now.", "अपने लिए बना अगला मॉक अभी शुरू करें।")}</p>
            <StartMockButton type="ADAPTIVE_WEAKNESS" label={t("Start personalised mock", "मेरा मॉक शुरू करें")} className="btn-accent mt-auto w-full" lang={lang} />
          </div>
          <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4">
            <ThumbsUp aria-hidden className="h-6 w-6 text-brand-600" />
            <p className="font-semibold text-slate-900">{t("I want to prepare first", "मैं पहले तैयारी करना चाहता/चाहती हूँ")}</p>
            <p className="text-sm text-slate-600">{t("Study your weak topics and to-do list, then take the mock when you feel ready.", "अपने कमज़ोर टॉपिक और करने की सूची पढ़ें, फिर तैयार लगने पर मॉक दें।")}</p>
            <Link href={weak[0] ? `/practice?topic=${weak[0].tid}` : "/plan"} className="btn-secondary mt-auto w-full">{t("Prepare first", "पहले तैयारी करें")}</Link>
          </div>
        </div>
      </section>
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

function MoreLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="group flex flex-col items-start gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:text-brand-800 hover:shadow-lift">
      <span aria-hidden className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600">{icon}</span>
      {label}
    </Link>
  );
}
