"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { Brain, CheckCircle2, Gauge, Layers, RefreshCcw, Shuffle, Sparkles, Target, Trophy, type LucideIcon } from "lucide-react";
import { startMock, type StartMockOptions } from "./StartMockButton";
import { useT } from "./Lang";
import { tx } from "@/lib/i18n/core";

type MockType = StartMockOptions["type"];
interface Subject { id: string; name: string; topics: Array<{ id: string; name: string }> }

const LOOK: Record<string, { icon: LucideIcon; tint: string }> = {
  ADAPTIVE_WEAKNESS: { icon: Sparkles, tint: "from-accent-400 to-accent-600" },
  FULL_LENGTH: { icon: Trophy, tint: "from-brand-500 to-brand-800" },
  SUBJECT: { icon: Layers, tint: "from-sky-400 to-brand-600" },
  TOPIC_PRACTICE: { icon: Target, tint: "from-pink-400 to-rose-600" },
  SPEED_DRILL: { icon: Gauge, tint: "from-red-400 to-red-600" },
  REVISION: { icon: RefreshCcw, tint: "from-emerald-400 to-teal-600" },
  MIXED: { icon: Shuffle, tint: "from-violet-400 to-violet-700" },
  DIAGNOSTIC: { icon: Brain, tint: "from-amber-400 to-orange-600" },
};

const TYPES: Array<{ type: MockType; label: string; help: string; count: number }> = [
  { type: "ADAPTIVE_WEAKNESS", label: tx("Practice test made for you"), help: tx("Made from your own answers: more questions from weak topics and old mistakes, a few from strong topics so you don't forget them."), count: 30 },
  { type: "FULL_LENGTH", label: tx("Full exam practice"), help: tx("Just like the real exam: 100 questions in 120 minutes, subjects in the same order."), count: 100 },
  { type: "SUBJECT", label: tx("Subject test"), help: tx("Questions from one subject only."), count: 25 },
  { type: "TOPIC_PRACTICE", label: tx("Topic practice"), help: tx("Questions on one topic. Best with instant feedback."), count: 10 },
  { type: "SPEED_DRILL", label: tx("Speed practice"), help: tx("Less time for each question than the real exam, from topics where you are slow or hurry too much."), count: 15 },
  { type: "REVISION", label: tx("Revision test"), help: tx("Topics you have already learned, asked again so you don't forget them."), count: 20 },
  { type: "MIXED", label: tx("Test on all subjects"), help: tx("A few questions from every part of the syllabus."), count: 30 },
  { type: "DIAGNOSTIC", label: tx("Starting test"), help: tx("Questions from every topic, to find out what you already know. Take it first, or again later to check your level."), count: 50 },
];

export function MockPicker({ subjects, initialType = "ADAPTIVE_WEAKNESS", initialTopic, initialFeedback = "END_OF_SET", only }: { subjects: Subject[]; initialType?: MockType; initialTopic?: string; initialFeedback?: "IMMEDIATE" | "END_OF_SET"; only?: MockType[] }) {
  const t = useT();
  const router = useRouter();
  const types = only ? TYPES.filter((t) => only.includes(t.type)) : TYPES;
  const [type, setType] = useState<MockType>(initialType);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [topicId, setTopicId] = useState(initialTopic ?? subjects[0]?.topics[0]?.id ?? "");
  const [count, setCount] = useState<number>(types.find((t) => t.type === initialType)?.count ?? 20);
  const [feedbackMode, setFeedback] = useState<"IMMEDIATE" | "END_OF_SET">(initialFeedback);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const def = TYPES.find((t) => t.type === type)!;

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
            questionCount: type === "FULL_LENGTH" ? undefined : count,
            feedbackMode: type === "FULL_LENGTH" ? "END_OF_SET" : feedbackMode,
          });
          router.push(`/attempt/${id}`);
        } catch (e2) {
          setErr(t((e2 as Error).message));
          setBusy(false);
        }
      }}
    >
      {types.length > 1 && (
        <fieldset>
          <legend className="label">{t("1. Pick a type of test")}</legend>
          <div className="mt-1 grid gap-2.5 sm:grid-cols-2">
            {types.map((ty) => {
              const on = type === ty.type;
              const look = LOOK[ty.type] ?? LOOK.MIXED;
              const Icon = look.icon;
              const n = ty.type === "FULL_LENGTH" ? 100 : ty.count;
              return (
                <label
                  key={ty.type}
                  className={clsx(
                    "relative flex cursor-pointer gap-3 rounded-3xl border-2 p-3.5 text-sm transition active:scale-[0.99] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-200",
                    on ? "border-brand-500 bg-gradient-to-br from-brand-50 to-white shadow-lift" : "border-slate-200/80 bg-white hover:border-brand-200",
                  )}
                >
                  <input type="radio" name="type" className="sr-only" value={ty.type} checked={on} onChange={() => { setType(ty.type); setCount(ty.count); }} />
                  <span aria-hidden className={clsx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md", look.tint)}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-slate-900">{t(ty.label)}</span>
                      {ty.type === "ADAPTIVE_WEAKNESS" && <span className="rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-accent-600">{t("Best for you")}</span>}
                    </span>
                    <span className={clsx("mt-0.5 block text-slate-600", !on && "max-sm:hidden")}>{t(ty.help)}</span>
                    <span className="mt-2 inline-flex gap-1.5 text-[11px] font-bold">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{t("{n} Qs", { n })}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{t("~{n} min", { n: Math.round(n * 1.2) })}</span>
                    </span>
                  </span>
                  {on && <CheckCircle2 aria-hidden className="absolute right-3 top-3 h-5 w-5 text-brand-600" />}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {types.length === 1 && <p className="muted">{t(def.help)}</p>}

      {type !== "FULL_LENGTH" && <p className="label mb-0">{t("2. Choose the details")}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        {type === "SUBJECT" && (
          <div>
            <label className="label" htmlFor="subject">{t("Subject")}</label>
            <select id="subject" className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}
        {type === "TOPIC_PRACTICE" && (
          <div className="sm:col-span-2">
            <label className="label" htmlFor="topic">{t("Topic")}</label>
            <select id="topic" className="input" value={topicId} onChange={(e) => setTopicId(e.target.value)}>
              {subjects.map((s) => (
                <optgroup key={s.id} label={s.name}>
                  {s.topics.map((tp) => <option key={tp.id} value={tp.id}>{tp.name}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
        )}
        {type !== "FULL_LENGTH" && (
          <div>
            <label className="label" htmlFor="count">{t("Questions")}</label>
            <input id="count" type="number" className="input" min={5} max={60} value={count} onChange={(e) => setCount(Math.max(5, Math.min(60, Number(e.target.value) || 5)))} />
          </div>
        )}
        {type !== "FULL_LENGTH" && (
          <div>
            <label className="label" htmlFor="feedback">{t("Feedback")}</label>
            <select id="feedback" className="input" value={feedbackMode} onChange={(e) => setFeedback(e.target.value as "IMMEDIATE" | "END_OF_SET")}>
              <option value="IMMEDIATE">{t("After each question")}</option>
              <option value="END_OF_SET">{t("At the end")}</option>
            </select>
          </div>
        )}
      </div>
      <div className="sticky bottom-24 z-10 -mx-1 rounded-3xl bg-white/80 p-1 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:p-0 lg:bottom-4">
        <button type="submit" className="btn-accent w-full px-5 py-3.5 text-base sm:w-auto" disabled={busy} data-testid="start-test">{busy ? t("Building your test…") : t("Start {test}", { test: t.lang === "HI" ? t(def.label) : def.label.toLowerCase() })}</button>
        {err && <p role="alert" className="mt-1 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{err}</p>}
      </div>
    </form>
  );
}
