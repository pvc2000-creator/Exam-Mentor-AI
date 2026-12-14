"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { Brain, CheckCircle2, Gauge, Layers, RefreshCcw, RotateCcw, Shuffle, Target, Trophy, type LucideIcon } from "lucide-react";
import { startMock, type StartMockOptions } from "./StartMockButton";
import type { Lang } from "@/lib/i18n";

type MockType = StartMockOptions["type"];
interface Subject { id: string; name: string; topics: Array<{ id: string; name: string }> }

const LOOK: Record<string, { icon: LucideIcon; tint: string }> = {
  ADAPTIVE_WEAKNESS: { icon: RotateCcw, tint: "from-amber-400 to-orange-600" },
  FULL_LENGTH: { icon: Trophy, tint: "from-brand-500 to-brand-800" },
  SUBJECT: { icon: Layers, tint: "from-sky-400 to-brand-600" },
  TOPIC_PRACTICE: { icon: Target, tint: "from-pink-400 to-rose-600" },
  SPEED_DRILL: { icon: Gauge, tint: "from-red-400 to-red-600" },
  REVISION: { icon: RefreshCcw, tint: "from-emerald-400 to-teal-600" },
  MIXED: { icon: Shuffle, tint: "from-violet-400 to-violet-700" },
  DIAGNOSTIC: { icon: Brain, tint: "from-accent-400 to-accent-600" },
};

/** Only three kinds of test for students, plus the one-time starting test. Keep this list short. */
const TYPES: Array<{ type: MockType; label: string; labelHi: string; help: string; helpHi: string; count: number }> = [
  { type: "DIAGNOSTIC", label: "Starting test (one time)", labelHi: "शुरुआती टेस्ट (एक बार)", help: "50 questions from every topic to find out where you stand. You take it only once.", helpHi: "हर टॉपिक से 50 प्रश्न, यह जानने के लिए कि आप कहाँ खड़े हैं। यह केवल एक बार दिया जाता है।", count: 50 },
  { type: "FULL_LENGTH", label: "Full length mock", labelHi: "पूरा मॉक टेस्ट", help: "Just like the real exam: 100 questions in 120 minutes.", helpHi: "बिल्कुल असली परीक्षा जैसा: 120 मिनट में 100 प्रश्न।", count: 100 },
  { type: "TOPIC_PRACTICE", label: "Topic practice", labelHi: "टॉपिक प्रैक्टिस", help: "Pick one topic and as many questions as you want, from 5 to 60.", helpHi: "एक टॉपिक चुनें और जितने चाहें उतने प्रश्न, 5 से 60 तक।", count: 10 },
  { type: "ADAPTIVE_WEAKNESS", label: "Practise old mistakes", labelHi: "पुरानी गलतियों का अभ्यास", help: "Questions like the ones you got wrong before, mostly from your weak topics.", helpHi: "वैसे प्रश्न जो पहले गलत हुए थे, ज़्यादातर आपके कमज़ोर टॉपिक से।", count: 20 },
];

export function MockPicker({ subjects, initialType = "FULL_LENGTH", initialTopic, initialFeedback = "END_OF_SET", only, lang = "EN" }: { subjects: Subject[]; initialType?: MockType; initialTopic?: string; initialFeedback?: "IMMEDIATE" | "END_OF_SET"; only?: MockType[]; lang?: Lang }) {
  const hi = lang === "HI";
  const t = (en: string, h: string) => (hi ? h : en);
  const router = useRouter();
  const types = only ? TYPES.filter((t) => only.includes(t.type)) : TYPES;
  const [type, setType] = useState<MockType>(initialType);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [topicId, setTopicId] = useState(initialTopic ?? subjects[0]?.topics[0]?.id ?? "");
  const [count, setCount] = useState<number>(types.find((t) => t.type === initialType)?.count ?? 20);
  const [feedbackMode, setFeedback] = useState<"IMMEDIATE" | "END_OF_SET">(initialFeedback);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const def = TYPES.find((t) => t.type === type) ?? TYPES[1];
  const fixed = type === "FULL_LENGTH" || type === "DIAGNOSTIC";

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        try {
          const id = await startMock({
            type,
            subjectId: type === "SUBJECT" ? subjectId : undefined,
            topicId: type === "TOPIC_PRACTICE" ? topicId : undefined,
            questionCount: fixed ? undefined : count,
            feedbackMode: type === "TOPIC_PRACTICE" ? feedbackMode : "END_OF_SET",
          });
          router.push(`/attempt/${id}`);
        } catch (e2) {
          setErr(hi ? "टेस्ट नहीं बन पाया। इंटरनेट जाँचें और फिर कोशिश करें।" : (e2 as Error).message);
          setBusy(false);
        }
      }}
    >
      {types.length > 1 && (
        <fieldset>
          <legend className="label">{t("1. Pick a type of test", "1. टेस्ट का प्रकार चुनें")}</legend>
          <div className="mt-1 grid gap-2.5 sm:grid-cols-2">
            {types.map((x) => {
              const on = type === x.type;
              const look = LOOK[x.type] ?? LOOK.MIXED;
              const Icon = look.icon;
              const n = x.count;
              return (
                <label
                  key={x.type}
                  className={clsx(
                    "relative flex cursor-pointer gap-3 rounded-3xl border-2 p-3.5 text-sm transition active:scale-[0.99] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-200",
                    on ? "border-brand-500 bg-gradient-to-br from-brand-50 to-white shadow-lift" : "border-slate-200/80 bg-white hover:border-brand-200",
                  )}
                >
                  <input type="radio" name="type" className="sr-only" value={x.type} checked={on} onChange={() => { setType(x.type); setCount(x.count); }} />
                  <span aria-hidden className={clsx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md", look.tint)}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-slate-900">{hi ? x.labelHi : x.label}</span>
                      {x.type === "DIAGNOSTIC" && <span className="rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-accent-600">{t("Start here", "यहीं से शुरू करें")}</span>}
                    </span>
                    <span className="mt-0.5 block text-slate-600">{hi ? x.helpHi : x.help}</span>
                    <span className="mt-2 inline-flex gap-1.5 text-[11px] font-bold">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{x.type === "FULL_LENGTH" || x.type === "DIAGNOSTIC" ? n : "5–60"} {t("Qs", "प्रश्न")}</span>
                      {(x.type === "FULL_LENGTH" || x.type === "DIAGNOSTIC") && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">~{Math.round(n * 1.2)} {t("min", "मिनट")}</span>}
                    </span>
                  </span>
                  {on && <CheckCircle2 aria-hidden className="absolute right-3 top-3 h-5 w-5 text-brand-600" />}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {types.length === 1 && <p className="muted">{hi ? def.helpHi : def.help}</p>}

      {!fixed && <p className="label mb-0">{types.length > 1 ? t("2. Choose the details", "2. विवरण चुनें") : t("Choose the details", "विवरण चुनें")}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        {type === "SUBJECT" && (
          <div>
            <label className="label" htmlFor="subject">{t("Subject", "विषय")}</label>
            <select id="subject" className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}
        {type === "TOPIC_PRACTICE" && (
          <div className="sm:col-span-2">
            <label className="label" htmlFor="topic">{t("Topic", "टॉपिक")}</label>
            <select id="topic" className="input" value={topicId} onChange={(e) => setTopicId(e.target.value)}>
              {subjects.map((s) => (
                <optgroup key={s.id} label={s.name}>
                  {s.topics.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
        )}
        {!fixed && (
          <div>
            <label className="label" htmlFor="count">{t("Questions", "प्रश्न")}</label>
            <input id="count" type="number" className="input" min={5} max={60} value={count} onChange={(e) => setCount(Math.max(5, Math.min(60, Number(e.target.value) || 5)))} />
          </div>
        )}
        {type === "TOPIC_PRACTICE" && (
          <div>
            <label className="label" htmlFor="feedback">{t("When to see answers", "उत्तर कब देखें")}</label>
            <select id="feedback" className="input" value={feedbackMode} onChange={(e) => setFeedback(e.target.value as "IMMEDIATE" | "END_OF_SET")}>
              <option value="IMMEDIATE">{t("After each question", "हर प्रश्न के बाद")}</option>
              <option value="END_OF_SET">{t("At the end", "आखिर में")}</option>
            </select>
          </div>
        )}
      </div>
      <div className="sticky bottom-24 z-10 -mx-1 rounded-3xl bg-white/80 p-1 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:p-0 lg:bottom-4">
        <button type="submit" className="btn-accent w-full px-5 py-3.5 text-base sm:w-auto" disabled={busy} data-testid="start-test">{busy ? t("Building your test…", "आपका टेस्ट बन रहा है…") : hi ? `${def.labelHi} शुरू करें` : `Start ${def.label.toLowerCase()}`}</button>
        {err && <p role="alert" className="mt-1 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{err}</p>}
      </div>
    </form>
  );
}
