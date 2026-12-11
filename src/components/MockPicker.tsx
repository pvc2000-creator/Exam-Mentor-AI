"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { startMock, type StartMockOptions } from "./StartMockButton";

type MockType = StartMockOptions["type"];
interface Subject { id: string; name: string; topics: Array<{ id: string; name: string }> }

const TYPES: Array<{ type: MockType; label: string; help: string; count: number }> = [
  { type: "ADAPTIVE_WEAKNESS", label: "Practice test made for you", help: "Made from your own answers: more questions from weak topics and old mistakes, a few from strong topics so you don't forget them.", count: 30 },
  { type: "FULL_LENGTH", label: "Full exam practice", help: "Just like the real exam: 100 questions in 120 minutes, subjects in the same order.", count: 100 },
  { type: "SUBJECT", label: "Subject test", help: "Questions from one subject only.", count: 25 },
  { type: "TOPIC_PRACTICE", label: "Topic practice", help: "Questions on one topic. Best with instant feedback.", count: 10 },
  { type: "SPEED_DRILL", label: "Speed practice", help: "Less time for each question than the real exam, from topics where you are slow or hurry too much.", count: 15 },
  { type: "REVISION", label: "Revision test", help: "Topics you have already learned, asked again so you don't forget them.", count: 20 },
  { type: "MIXED", label: "Test on all subjects", help: "A few questions from every part of the syllabus.", count: 30 },
  { type: "DIAGNOSTIC", label: "Starting test", help: "Questions from every topic, to find out what you already know. Take it first, or again later to check your level.", count: 30 },
];

export function MockPicker({ subjects, initialType = "ADAPTIVE_WEAKNESS", initialTopic, initialFeedback = "END_OF_SET", only }: { subjects: Subject[]; initialType?: MockType; initialTopic?: string; initialFeedback?: "IMMEDIATE" | "END_OF_SET"; only?: MockType[] }) {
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
          setErr((e2 as Error).message);
          setBusy(false);
        }
      }}
    >
      {types.length > 1 && (
        <fieldset>
          <legend className="label">Type of test</legend>
          <div className="mt-1 grid gap-2 sm:grid-cols-2">
            {types.map((t) => (
              <label key={t.type} className={`cursor-pointer rounded-xl border-2 p-3.5 text-sm transition hover:border-brand-300 ${type === t.type ? "border-brand-500 bg-brand-50 shadow-sm ring-4 ring-brand-100" : "border-slate-200 bg-white"}`}>
                <input type="radio" name="type" className="sr-only" value={t.type} checked={type === t.type} onChange={() => { setType(t.type); setCount(t.count); }} />
                <span className="font-semibold text-slate-900">{t.label}</span>
                <span className="mt-0.5 block text-slate-600">{t.help}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {types.length === 1 && <p className="muted">{def.help}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        {type === "SUBJECT" && (
          <div>
            <label className="label" htmlFor="subject">Subject</label>
            <select id="subject" className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}
        {type === "TOPIC_PRACTICE" && (
          <div className="sm:col-span-2">
            <label className="label" htmlFor="topic">Topic</label>
            <select id="topic" className="input" value={topicId} onChange={(e) => setTopicId(e.target.value)}>
              {subjects.map((s) => (
                <optgroup key={s.id} label={s.name}>
                  {s.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
        )}
        {type !== "FULL_LENGTH" && (
          <div>
            <label className="label" htmlFor="count">Questions</label>
            <input id="count" type="number" className="input" min={5} max={60} value={count} onChange={(e) => setCount(Math.max(5, Math.min(60, Number(e.target.value) || 5)))} />
          </div>
        )}
        {type !== "FULL_LENGTH" && (
          <div>
            <label className="label" htmlFor="feedback">Feedback</label>
            <select id="feedback" className="input" value={feedbackMode} onChange={(e) => setFeedback(e.target.value as "IMMEDIATE" | "END_OF_SET")}>
              <option value="IMMEDIATE">After each question</option>
              <option value="END_OF_SET">At the end</option>
            </select>
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className="btn-primary px-5 py-3 text-base" disabled={busy} data-testid="start-test">{busy ? "Building your test…" : `Start ${def.label.toLowerCase()}`}</button>
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      </div>
    </form>
  );
}
