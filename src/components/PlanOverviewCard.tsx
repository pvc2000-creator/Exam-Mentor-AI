import Link from "next/link";
import clsx from "clsx";
import { BookOpen, Check, RotateCcw, Target, Timer } from "lucide-react";
import { StartMockButton } from "./StartMockButton";
import type { PlanOverview } from "@/lib/server/my-plan";
import { dateText, tr, type Lang } from "@/lib/i18n";

/** The first-time setup: exam date and daily hours. */
export function PlanSetupForm({ action, lang, examDate, dailyHours }: { action: (f: FormData) => Promise<void>; lang: Lang; examDate?: string; dailyHours?: number }) {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  return (
    <form action={action} className="card space-y-4">
      <div>
        <h2 className="h2">{t("Let's build your plan together", "चलिए साथ मिलकर आपका प्लान बनाएँ")}</h2>
        <p className="muted">{t("Two quick questions and we'll map out every day until your exam.", "दो छोटे सवाल, और हम परीक्षा तक हर दिन का प्लान बना देंगे।")}</p>
      </div>
      <div>
        <label htmlFor="examDate" className="label">{t("When is your exam?", "आपकी परीक्षा कब है?")}</label>
        <input id="examDate" name="examDate" type="date" required defaultValue={examDate} className="input" />
        <p className="mt-1 text-xs text-slate-500">{t("Not sure yet? Pick the expected date. You can change it any time.", "अभी पक्का नहीं? अनुमानित तारीख चुनें। आप इसे कभी भी बदल सकते हैं।")}</p>
      </div>
      <fieldset>
        <legend className="label">{t("How many hours can you study each day?", "आप हर दिन कितने घंटे पढ़ सकते हैं?")}</legend>
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((h) => (
            <label key={h} className="cursor-pointer">
              <input type="radio" name="dailyHours" value={h} defaultChecked={(dailyHours ?? 3) === h || (h === 4 && (dailyHours ?? 0) > 4)} className="peer sr-only" />
              <span className="flex min-h-12 items-center justify-center rounded-2xl border-2 border-slate-200 bg-white text-base font-bold text-slate-700 transition peer-checked:border-brand-500 peer-checked:bg-brand-50 peer-checked:text-brand-700 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-200">{h === 4 ? "4 h+" : `${h} h`}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="submit" className="btn-accent w-full py-3 text-base">{t("Create my plan →", "मेरा प्लान बनाएँ →")}</button>
    </form>
  );
}

type Task = { key: string; icon: React.ReactNode; title: string; minutes: number; done: boolean; action?: React.ReactNode };

/** The plan at a glance: day, status, the four phases, today's tasks and a kind nudge. */
export function PlanOverviewCard({ o, lang, weakTopic }: { o: PlanOverview; lang: Lang; weakTopic: { id: string; name: string } | null }) {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const hi = lang === "HI";
  const mins = o.dailyHours * 60;
  const statusWord = {
    AHEAD: { en: "Ahead of plan", hi: "प्लान से आगे", cls: "text-emerald-300" },
    ON_TRACK: { en: "On track", hi: "सही रास्ते पर", cls: "text-emerald-300" },
    BEHIND: { en: "A little behind", hi: "थोड़ा पीछे", cls: "text-accent-300" },
  }[o.status];
  const headline =
    o.status === "BEHIND"
      ? t(`${o.daysLeft} days to go. A small push and you're back on track.`, `${o.daysLeft} दिन बाकी। थोड़ी-सी मेहनत और आप फिर से सही रास्ते पर।`)
      : o.status === "AHEAD"
        ? t(`${o.daysLeft} days to go, and you're ahead of your plan. Brilliant!`, `${o.daysLeft} दिन बाकी, और आप प्लान से आगे हैं। शानदार!`)
        : t(`${o.daysLeft} days to go, and you're right where you should be.`, `${o.daysLeft} दिन बाकी, और आप बिल्कुल सही जगह पर हैं।`);

  const topicName = weakTopic?.name ?? t("your weakest topic", "आपका सबसे कमज़ोर टॉपिक");
  const notes = weakTopic ? <Link href={`/syllabus/${weakTopic.id}`} className="link text-xs">{t("Open notes", "नोट्स खोलें")}</Link> : null;
  const practice = (n: number) => weakTopic
    ? <StartMockButton type="TOPIC_PRACTICE" topicId={weakTopic.id} questionCount={n} feedbackMode="IMMEDIATE" className="btn-primary px-3 py-1.5 text-xs" label={t("Start", "शुरू करें")} lang={lang} />
    : <Link href="/mocks" className="btn-primary px-3 py-1.5 text-xs">{t("Start", "शुरू करें")}</Link>;
  const mistakes = <StartMockButton type="ADAPTIVE_WEAKNESS" className="btn-secondary px-3 py-1.5 text-xs" label={t("Start", "शुरू करें")} lang={lang} />;
  const mock = <StartMockButton type="FULL_LENGTH" className="btn-accent px-3 py-1.5 text-xs" label={t("Start", "शुरू करें")} lang={lang} />;
  const practiceDone = o.done.today.practice > 0;
  const mockDone = o.done.today.mocks > 0;
  const tasks: Task[] =
    o.phase.id === 1
      ? [
          { key: "read", icon: <BookOpen className="h-4 w-4" />, title: t(`Read: ${topicName}`, `पढ़ें: ${topicName}`), minutes: Math.round(mins * 0.5), done: false, action: notes },
          { key: "practice", icon: <Target className="h-4 w-4" />, title: t(`Practise 10 questions: ${topicName}`, `10 प्रश्न अभ्यास: ${topicName}`), minutes: Math.round(mins * 0.3), done: practiceDone, action: practice(10) },
          { key: "retry", icon: <RotateCcw className="h-4 w-4" />, title: t("Retry old mistakes", "पुरानी गलतियाँ फिर से करें"), minutes: Math.round(mins * 0.2), done: false, action: mistakes },
        ]
      : o.phase.id === 2
        ? [
            { key: "practice", icon: <Target className="h-4 w-4" />, title: t(`Topic practice, 20 questions: ${topicName}`, `टॉपिक अभ्यास, 20 प्रश्न: ${topicName}`), minutes: Math.round(mins * 0.5), done: practiceDone, action: practice(20) },
            { key: "read", icon: <BookOpen className="h-4 w-4" />, title: t("Revise notes of yesterday's topic", "कल के टॉपिक के नोट्स दोहराएँ"), minutes: Math.round(mins * 0.25), done: false, action: notes },
            { key: "retry", icon: <RotateCcw className="h-4 w-4" />, title: t("Retry old mistakes", "पुरानी गलतियाँ फिर से करें"), minutes: Math.round(mins * 0.25), done: false, action: mistakes },
          ]
        : [
            { key: "mock", icon: <Timer className="h-4 w-4" />, title: o.phase.id === 3 ? t("Timed full-length mock (past-paper level)", "समय वाला फ़ुल मॉक (पुराने पेपर के स्तर का)") : t("New full-length mock", "नया फ़ुल-लेंथ मॉक"), minutes: Math.min(mins, 120), done: mockDone, action: mock },
            { key: "retry", icon: <RotateCcw className="h-4 w-4" />, title: t("Review the mock and retry mistakes", "मॉक की जाँच और गलतियाँ फिर से"), minutes: Math.max(20, Math.round(mins * 0.3)), done: false, action: mistakes },
            { key: "read", icon: <BookOpen className="h-4 w-4" />, title: t(`Quick revision: ${topicName}`, `जल्दी रिवीज़न: ${topicName}`), minutes: Math.max(15, Math.round(mins * 0.2)), done: false, action: notes },
          ];

  return (
    <div className="space-y-4">
      <section className="hero">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="glass px-3 py-1 text-xs font-semibold">{t(`My plan · Day ${o.day} of ${o.totalDays}`, `मेरा प्लान · दिन ${o.day} / ${o.totalDays}`)}</span>
          <span className={clsx("glass px-3 py-1 text-xs font-bold", statusWord.cls)}>● {hi ? statusWord.hi : statusWord.en}</span>
        </div>
        <h2 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight">{headline}</h2>
        <p className="mt-1 text-sm text-white/70">{t(`Exam on ${dateText(lang, o.examDate, { day: "numeric", month: "long", year: "numeric" })} · ${o.dailyHours} h a day`, `परीक्षा ${dateText(lang, o.examDate, { day: "numeric", month: "long", year: "numeric" })} को · रोज़ ${o.dailyHours} घंटे`)}</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-2 rounded-full bg-gradient-to-r from-accent-300 to-accent-500" style={{ width: `${Math.round((o.day / o.totalDays) * 100)}%` }} /></div>
      </section>

      {o.idleDays >= 2 && (
        <p className="rounded-3xl bg-accent-50 p-4 text-sm text-slate-800 ring-1 ring-accent-100">
          🤗 <strong>{t("We missed you!", "हमें आपकी याद आई!")}</strong>{" "}
          {t("Life gets busy, and that's okay. Even 20 minutes today keeps your streak of progress alive.", "ज़िंदगी में व्यस्तता आती है, कोई बात नहीं। आज सिर्फ़ 20 मिनट भी आपकी प्रगति जारी रखेंगे।")}
        </p>
      )}
      {o.catchUp && (
        <p className="rounded-3xl bg-brand-50 p-4 text-sm text-slate-800 ring-1 ring-brand-100">
          🔁 <strong>{t("We reshuffled your plan.", "हमने आपका प्लान फिर से सजाया।")}</strong>{" "}
          {t(
            `What's left is now spread over the ${o.daysLeft} days to your exam: about ${o.catchUp.practicePerWeek} practice sets and ${o.catchUp.mocksPerWeek} mocks a week. You can do this.`,
            `बचा हुआ काम अब परीक्षा तक के ${o.daysLeft} दिनों में बाँट दिया है: हर हफ़्ते लगभग ${o.catchUp.practicePerWeek} अभ्यास सेट और ${o.catchUp.mocksPerWeek} मॉक। आप कर सकते हैं।`,
          )}
        </p>
      )}

      <section className="card">
        <h2 className="h2">{t(`Today · ${o.dailyHours} ${o.dailyHours === 1 ? "hour" : "hours"}`, `आज · ${o.dailyHours} घंटे`)}</h2>
        <ul className="mt-3 space-y-2">
          {tasks.map((x) => (
            <li key={x.key} className={clsx("flex items-center gap-3 rounded-2xl p-2.5", x.done ? "bg-emerald-50" : "border border-slate-200")}>
              <span aria-hidden className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-xl", x.done ? "bg-emerald-500 text-white" : "bg-brand-50 text-brand-600")}>{x.done ? <Check className="h-4 w-4" /> : x.icon}</span>
              <span className="min-w-0 flex-1">
                <span className={clsx("block text-sm font-semibold", x.done ? "text-slate-500 line-through" : "text-slate-900")}>{x.title}</span>
                <span className="text-xs text-slate-500">{x.minutes} {t("min", "मिनट")}</span>
              </span>
              {!x.done && x.action}
            </li>
          ))}
        </ul>
        {tasks.some((x) => x.done) && <p className="mt-2 text-sm font-semibold text-emerald-700">{t("Great work today! Every task done is a mark closer.", "आज बढ़िया काम! हर पूरा काम आपको एक अंक और करीब लाता है।")}</p>}
      </section>

      <section className="card">
        <h2 className="h2">{t("Your 4 phases", "आपके 4 चरण")}</h2>
        <ol className="mt-3 space-y-3">
          {o.phases.map((p) => {
            const done = o.day > p.endDay;
            const now = p.id === o.phase.id;
            const share = now ? Math.min(100, Math.round(((o.day - p.startDay + 1) / (p.endDay - p.startDay + 1)) * 100)) : 0;
            return (
              <li key={p.id} className="flex gap-3">
                <span aria-hidden className={clsx("grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold", done ? "bg-emerald-500 text-white" : now ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500")}>{done ? <Check className="h-4 w-4" /> : p.id}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900">{t(`Phase ${p.id} · ${p.name}`, `चरण ${p.id} · ${p.nameHi}`)}</p>
                  <p className="text-sm text-slate-500">{t(`Days ${p.startDay}–${p.endDay} · ${p.what}`, `दिन ${p.startDay}–${p.endDay} · ${p.whatHi}`)}</p>
                  {now && <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${share}%` }} /></div>}
                </div>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-xs text-slate-500">{t(`So far: ${o.done.practice} practice sets and ${o.done.mocks} mocks since you started this plan.`, `अब तक: प्लान शुरू करने के बाद ${o.done.practice} अभ्यास सेट और ${o.done.mocks} मॉक।`)}</p>
      </section>
    </div>
  );
}
