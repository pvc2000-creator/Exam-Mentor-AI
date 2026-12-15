"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flag, Pause, Play } from "lucide-react";

export interface RunnerQuestion {
  mtqId: string;
  position: number;
  subject: string;
  topic: string;
  stem: string;
  stemHi: string | null;
  options: Array<{ key: string; text: string; textHi?: string }>;
  sourceLabel: string;
  sourceTone: string;
  selectedOption: string | null;
  markedForReview: boolean;
  timeSpentMs: number;
  visited: boolean;
  feedbackShown: boolean;
  selfConfidence: number | null;
}

interface Feedback {
  correctOption: string;
  isCorrect: boolean;
  explanation: string | null;
  explanationHi: string | null;
  options: Array<{ key: string; text: string; rationale?: string }>;
}

interface Props {
  attemptId: string;
  title: string;
  deadline: string;
  serverNow: string;
  /** True when the student paused the test earlier: the clock stays stopped until they press Continue. */
  paused?: boolean;
  feedbackMode: "IMMEDIATE" | "END_OF_SET";
  questions: RunnerQuestion[];
  defaultLanguage: "EN" | "HI";
  marking: { correct: number; incorrect: number; unanswered: number };
}

type SaveState = "idle" | "saving" | "saved" | "retrying";

function fmtClock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return (h ? `${h}:` : "") + `${String(m).padStart(h ? 2 : 1, "0")}:${String(sec).padStart(2, "0")}`;
}

export function ExamRunner(props: Props) {
  const router = useRouter();
  const storageKey = `em-pending-${props.attemptId}`;
  const [qs, setQs] = useState(props.questions);
  const [idx, setIdx] = useState(() => Math.max(0, props.questions.findIndex((q) => !q.selectedOption)));
  const [lang, setLang] = useState<"EN" | "HI">(props.defaultLanguage);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [confirming, setConfirming] = useState(false);
  const [showNav, setShowNav] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});
  const [error, setError] = useState<string | null>(null);
  const offset = useMemo(() => new Date(props.serverNow).getTime() - Date.now(), [props.serverNow]);
  const [deadline, setDeadline] = useState(() => new Date(props.deadline).getTime());
  const [paused, setPaused] = useState(!!props.paused);
  const [pauseBusy, setPauseBusy] = useState(false);
  const [remaining, setRemaining] = useState(deadline - (Date.now() + offset));
  const enteredAt = useRef<number>(Date.now());
  const pending = useRef<Map<string, Record<string, unknown>>>(new Map());
  const flushing = useRef(false);
  const submitted = useRef(false);

  const q = qs[idx];

  // --- persistence: every change is queued, written to localStorage, and flushed with retries ---
  const persistQueue = useCallback(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...pending.current.values()]));
    } catch {
      /* storage unavailable: the in-memory queue still retries */
    }
  }, [storageKey]);

  const flush = useCallback(async (): Promise<boolean> => {
    if (flushing.current) return false;
    flushing.current = true;
    try {
      let attempt = 0;
      while (pending.current.size) {
        const [key, body] = pending.current.entries().next().value as [string, Record<string, unknown>];
        setSaveState(attempt ? "retrying" : "saving");
        try {
          const res = await fetch(`/api/attempts/${props.attemptId}/answer`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
          if (res.status === 409) {
            const b = await res.json().catch(() => ({}));
            pending.current.clear();
            persistQueue();
            setError(b.error ?? "This test has ended.");
            submitted.current = true;
            router.replace(`/results/${props.attemptId}/review`);
            return false;
          }
          if (!res.ok && res.status >= 500) throw new Error("server");
          if (pending.current.get(key) === body) pending.current.delete(key);
          persistQueue();
          attempt = 0;
        } catch {
          attempt++;
          await new Promise((r) => setTimeout(r, Math.min(8000, 500 * 2 ** attempt)));
          if (attempt > 6) return false;
        }
      }
      setSaveState("saved");
      return true;
    } finally {
      flushing.current = false;
    }
  }, [persistQueue, props.attemptId, router]);

  const enqueue = useCallback(
    (mtqId: string, patch: Record<string, unknown>) => {
      const prev = pending.current.get(mtqId) ?? { mockTestQuestionId: mtqId };
      pending.current.set(mtqId, { ...prev, ...patch });
      persistQueue();
      void flush();
    },
    [flush, persistQueue],
  );

  // Restore unsent changes from an interrupted session.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        for (const b of JSON.parse(raw) as Array<Record<string, unknown>>) pending.current.set(String(b.mockTestQuestionId), b);
        void flush();
      }
    } catch {
      /* ignore */
    }
  }, [flush, storageKey]);

  // Time accounting: add the time spent on the current question when leaving it.
  const commitTime = useCallback(
    (visit = false) => {
      const now = Date.now();
      const delta = now - enteredAt.current;
      enteredAt.current = now;
      let total = 0;
      setQs((list) =>
        list.map((x, i) => {
          if (i !== idx) return x;
          total = x.timeSpentMs + delta;
          return { ...x, timeSpentMs: total, visited: true };
        }),
      );
      return { total: (qs[idx]?.timeSpentMs ?? 0) + delta, visit };
    },
    [idx, qs],
  );

  const go = useCallback(
    (to: number) => {
      if (to < 0 || to >= qs.length || to === idx) return;
      const { total } = commitTime();
      enqueue(qs[idx].mtqId, { timeSpentMs: total, visit: true });
      setIdx(to);
    },
    [commitTime, enqueue, idx, qs],
  );

  const select = (key: string) => {
    if (q.feedbackShown || feedback[q.mtqId]) return;
    const { total } = commitTime();
    const next = q.selectedOption === key ? null : key;
    setQs((list) => list.map((x, i) => (i === idx ? { ...x, selectedOption: next, timeSpentMs: total } : x)));
    enqueue(q.mtqId, { selectedOption: next, timeSpentMs: total });
  };

  const toggleMark = () => {
    setQs((list) => list.map((x, i) => (i === idx ? { ...x, markedForReview: !x.markedForReview } : x)));
    enqueue(q.mtqId, { markedForReview: !q.markedForReview, timeSpentMs: q.timeSpentMs + (Date.now() - enteredAt.current) });
  };

  const setConfidence = (c: number) => {
    setQs((list) => list.map((x, i) => (i === idx ? { ...x, selfConfidence: x.selfConfidence === c ? null : c } : x)));
    enqueue(q.mtqId, { selfConfidence: q.selfConfidence === c ? null : c, timeSpentMs: q.timeSpentMs + (Date.now() - enteredAt.current) });
  };

  const checkAnswer = async () => {
    const { total } = commitTime();
    enqueue(q.mtqId, { timeSpentMs: total });
    await flush();
    const res = await fetch(`/api/attempts/${props.attemptId}/feedback`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mockTestQuestionId: q.mtqId }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return setError(body.error ?? "Could not load feedback.");
    setFeedback((f) => ({ ...f, [q.mtqId]: body }));
    setQs((list) => list.map((x, i) => (i === idx ? { ...x, feedbackShown: true } : x)));
  };

  const submit = useCallback(
    async (auto: boolean) => {
      if (submitted.current) return;
      submitted.current = true;
      setSubmitting(true);
      const { total } = commitTime();
      enqueue(qs[idx].mtqId, { timeSpentMs: total });
      // A save may already be on its way (common on slow phone data): wait for it, then send what is left,
      // so the last answers are stored before the test is marked.
      for (let i = 0; i < 300 && flushing.current; i++) await new Promise((r) => setTimeout(r, 100));
      const saved = await flush();
      if (!saved && pending.current.size && !auto) {
        submitted.current = false;
        setSubmitting(false);
        setError(ui("Your last answers could not be saved. Check your internet and press Submit again.", "आपके पिछले उत्तर सेव नहीं हो पाए। इंटरनेट जाँचें और फिर से जमा करें दबाएँ।"));
        return;
      }
      const res = await fetch(`/api/attempts/${props.attemptId}/submit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ auto }) });
      if (!res.ok && res.status !== 409) {
        submitted.current = false;
        setSubmitting(false);
        setError(ui("Submission failed. Your answers are saved; please try again.", "जमा नहीं हो पाया। आपके उत्तर सेव हैं; फिर से कोशिश करें।"));
        return;
      }
      try {
        localStorage.removeItem(storageKey);
      } catch {
        /* ignore */
      }
      router.replace(`/results/${props.attemptId}/review`);
    },
    [commitTime, enqueue, flush, idx, props.attemptId, qs, router, storageKey],
  );

  // Pause stops the clock on the server too; Continue moves the deadline later by the paused time.
  const setPause = async (pause: boolean) => {
    setPauseBusy(true);
    setError(null);
    if (pause) {
      const { total } = commitTime();
      enqueue(qs[idx].mtqId, { timeSpentMs: total });
      await flush();
    }
    const res = await fetch(`/api/attempts/${props.attemptId}/pause`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pause ? {} : { resume: true }) }).catch(() => null);
    setPauseBusy(false);
    if (!res?.ok) {
      if (res?.status === 409) return router.replace(`/results/${props.attemptId}/review`);
      return setError(ui("Could not reach the server. Check your internet and try again.", "सर्वर तक नहीं पहुँच पाए। इंटरनेट जाँचें और फिर कोशिश करें।"));
    }
    const body = (await res.json()) as { deadline: string };
    const d = new Date(body.deadline).getTime();
    setDeadline(d);
    setRemaining(d - (Date.now() + offset));
    enteredAt.current = Date.now();
    setPaused(pause);
  };

  // Countdown and automatic submission (stopped while paused).
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      const left = deadline - (Date.now() + offset);
      setRemaining(left);
      if (left <= 0) void submit(true);
    }, 500);
    return () => clearInterval(t);
  }, [deadline, offset, submit, paused]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowNav(false);
      if (paused || confirming || showNav || reporting || ["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) return;
      const k = e.key.toUpperCase();
      const map: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3, A: 0, B: 1, C: 2, D: 3 };
      if (k in map && q.options[map[k]]) select(q.options[map[k]].key);
      else if (k === "N" || e.key === "ArrowRight") go(idx + 1);
      else if (k === "P" || e.key === "ArrowLeft") go(idx - 1);
      else if (k === "M") toggleMark();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const answered = qs.filter((x) => x.selectedOption).length;
  const marked = qs.filter((x) => x.markedForReview).length;
  const unanswered = qs.length - answered;
  const fb = feedback[q.mtqId];
  const low = remaining < 5 * 60_000;
  const text = (en: string, hi?: string | null) => (lang === "HI" && hi ? hi : en);
  /** Words of the test screen itself (buttons, labels) follow the same language switch as the questions. */
  const ui = (en: string, hi: string) => (lang === "HI" ? hi : en);

  const langToggle = (
    <div role="group" aria-label={ui("Question language", "प्रश्न की भाषा")} className="flex shrink-0 overflow-hidden rounded-full border border-slate-300 text-xs font-semibold text-slate-700">
      {(["EN", "HI"] as const).map((l) => (
        <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l} className={clsx("px-2.5 py-1.5 max-sm:min-h-9", lang === l ? "bg-night-900 text-white" : "bg-white")}>
          {l === "EN" ? "English" : "हिन्दी"}
        </button>
      ))}
    </div>
  );

  const navigator = (
    <>
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-6">
        {qs.map((x, i) => (
          <button
            key={x.mtqId}
            type="button"
            onClick={() => {
              go(i);
              setShowNav(false);
            }}
            aria-label={ui(`Question ${x.position}${x.selectedOption ? ", answered" : ", not answered"}${x.markedForReview ? ", marked for review" : ""}`, `प्रश्न ${x.position}${x.selectedOption ? ", हल किया" : ", हल नहीं किया"}${x.markedForReview ? ", मार्क किया" : ""}`)}
            aria-current={i === idx}
            className={clsx(
              "relative h-10 rounded-xl text-sm font-bold sm:h-9 sm:text-xs",
              x.selectedOption ? "bg-emerald-500 text-white" : x.visited ? "border-2 border-red-400 bg-white text-red-700" : "bg-slate-100 text-slate-600",
              i === idx && "ring-2 ring-brand-600 ring-offset-1",
            )}
          >
            {x.position}
            {x.markedForReview && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-violet-500" aria-hidden />}
          </button>
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-1 text-xs text-slate-600 lg:grid-cols-1">
        <li><span className="mr-2 inline-block h-3 w-3 rounded bg-emerald-500 align-middle" />{ui("Answered", "हल किए")} ({answered})</li>
        <li><span className="mr-2 inline-block h-3 w-3 rounded border-2 border-red-400 align-middle" />{ui("Seen, not answered", "देखा, हल नहीं किया")}</li>
        <li><span className="mr-2 inline-block h-3 w-3 rounded bg-slate-100 align-middle" />{ui("Not visited", "नहीं देखा")}</li>
        <li><span className="mr-2 inline-block h-3 w-3 rounded-full bg-violet-500 align-middle" />{ui("Marked for review", "दोबारा देखने के लिए मार्क")} ({marked})</li>
      </ul>
    </>
  );

  return (
    <div className="-mx-4 -my-5 min-h-[80vh] px-2 pb-28 pt-2 sm:-my-8 sm:px-4 sm:py-6">
      <div className="mx-auto max-w-6xl">
        <div className="sticky top-[62px] z-10 mb-3 overflow-hidden rounded-2xl bg-night-900 text-white shadow-lift sm:top-[66px] sm:mb-4">
          <div className="flex items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold sm:text-base">{props.title}</h1>
            <p className="truncate text-xs text-white/60">
              {answered}/{qs.length} {ui("answered", "हल किए")}
              <span className="hidden sm:inline">
                {" "}· {ui("marking", "अंक")} +{props.marking.correct}
                {props.marking.incorrect ? ` / ${props.marking.incorrect}` : ui(", no negative marking", ", नेगेटिव मार्किंग नहीं")}
              </span>{" "}
              · <span aria-live="polite">{saveState === "saving" ? ui("Saving…", "सेव हो रहा है…") : saveState === "retrying" ? ui("No internet, retrying…", "इंटरनेट नहीं, फिर कोशिश…") : saveState === "saved" ? ui("Saved", "सेव हुआ") : ""}</span>
            </p>
          </div>
          <div className="hidden sm:block">{langToggle}</div>
          <div className={clsx("shrink-0 rounded-lg px-2 py-1 font-mono text-base font-bold tabular-nums sm:px-3 sm:py-1.5 sm:text-lg", low ? "animate-pulse bg-red-500 text-white" : "bg-white/10 text-white")} aria-label={ui("Time remaining", "बचा समय")} role="timer">
            {fmtClock(remaining)}
          </div>
          <button
            type="button"
            onClick={() => setPause(true)}
            disabled={pauseBusy || submitting}
            aria-label={ui("Pause the test", "टेस्ट रोकें")}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            <Pause aria-hidden className="h-5 w-5" />
          </button>
          <button className="btn-accent shrink-0 px-3 sm:px-4" type="button" onClick={() => setConfirming(true)} disabled={submitting}>
            {ui("Submit", "जमा करें")}
          </button>
          </div>
          <div className="h-1.5 bg-white/10" aria-hidden>
            <div className="h-1.5 rounded-r-full bg-gradient-to-r from-accent-300 to-accent-500 transition-all duration-500" style={{ width: `${(answered / Math.max(1, qs.length)) * 100}%` }} />
          </div>
        </div>

        {error && <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
          <article className="card" aria-labelledby="q-stem">
            <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="rounded-full bg-night-900 px-2.5 py-1 font-bold text-white">{ui(`Question ${q.position} of ${qs.length}`, `प्रश्न ${q.position} / ${qs.length}`)}</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">{q.subject}</span>
              <span>·</span>
              <span>{q.topic}</span>
              <span className={clsx("rounded-full px-2 py-0.5 sm:ml-auto", q.sourceTone === "amber" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600")}>{q.sourceLabel}</span>
              <span className="ml-auto sm:hidden">{langToggle}</span>
              <button
                type="button"
                onClick={() => setReporting(true)}
                disabled={reported[q.mtqId]}
                className={clsx("inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 py-1 font-semibold transition", reported[q.mtqId] ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:text-red-600")}
                aria-label={reported[q.mtqId] ? ui("Question reported", "प्रश्न की शिकायत भेजी") : ui("Report a problem with this question", "इस प्रश्न में गलती बताएँ")}
              >
                <Flag aria-hidden className="h-3.5 w-3.5" /> {reported[q.mtqId] ? ui("Reported", "भेजा") : ui("Report", "गलती बताएँ")}
              </button>
            </div>
            <p id="q-stem" className="whitespace-pre-line text-lg font-semibold leading-relaxed text-slate-900">{text(q.stem, q.stemHi)}</p>
            {lang === "HI" && !q.stemHi && <p className="mt-1 text-xs text-amber-700">इस प्रश्न का हिन्दी अनुवाद अभी उपलब्ध नहीं है।</p>}
            <fieldset className="mt-5 space-y-2" disabled={!!fb || q.feedbackShown}>
              <legend className="sr-only">{ui("Options", "विकल्प")}</legend>
              {q.options.map((o) => {
                const chosen = q.selectedOption === o.key;
                const isRight = fb && fb.correctOption === o.key;
                const isWrong = fb && chosen && !fb.isCorrect;
                return (
                  <label key={o.key} className={clsx("flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 text-base transition active:scale-[0.99] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-200", chosen ? "border-brand-500 bg-brand-50 shadow-md shadow-brand-500/10" : "border-slate-200 bg-white hover:border-brand-200", isRight && "border-emerald-500 bg-emerald-50", isWrong && "border-red-500 bg-red-50")}>
                    <input type="radio" name={`q-${q.mtqId}`} className="sr-only" checked={chosen} onChange={() => select(o.key)} onClick={() => chosen && select(o.key)} />
                    <span className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm font-extrabold transition", isRight ? "bg-emerald-500 text-white" : isWrong ? "bg-red-500 text-white" : chosen ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600")}>{o.key}<span className="sr-only">.</span></span>
                    <span className="font-medium text-slate-800">{text(o.text, o.textHi)}</span>
                  </label>
                );
              })}
            </fieldset>

            {fb && (
              <div className={clsx("mt-4 rounded-lg p-4 text-sm", fb.isCorrect ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900")} aria-live="polite">
                <p className="font-semibold">{fb.isCorrect ? ui("Correct.", "सही!") : ui(`Not quite. The answer is ${fb.correctOption}.`, `सही नहीं। उत्तर ${fb.correctOption} है।`)}</p>
                <p className="mt-1">{text(fb.explanation ?? "", fb.explanationHi)}</p>
                {!fb.isCorrect && fb.options.find((o) => o.key === q.selectedOption)?.rationale && <p className="mt-1">{ui("Your choice:", "आपका चुनाव:")} {fb.options.find((o) => o.key === q.selectedOption)?.rationale}</p>}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              <span className="w-full text-xs text-slate-500 sm:w-auto">{ui("How sure are you? (optional)", "आप कितने पक्के हैं? (चाहें तो)")}</span>
              {[[3, ui("Sure", "पक्का")], [2, ui("Unsure", "पक्का नहीं")], [1, ui("Guessing", "अंदाज़ा")]].map(([v, l]) => (
                <button key={v} type="button" onClick={() => setConfidence(v as number)} aria-pressed={q.selfConfidence === v} className={clsx("rounded-full border px-3 py-1.5 text-sm sm:px-2.5 sm:py-0.5 sm:text-xs", q.selfConfidence === v ? "border-slate-800 bg-slate-800 text-white" : "border-slate-300")}>
                  {l}
                </button>
              ))}
            </div>

            {props.feedbackMode === "IMMEDIATE" && !fb && !q.feedbackShown && (
              <button type="button" className="btn-secondary mt-4 w-full sm:hidden" onClick={checkAnswer} disabled={!q.selectedOption}>{ui("Check answer", "उत्तर जाँचें")}</button>
            )}

            <div className="mt-4 hidden flex-wrap gap-2 sm:flex">
              <button type="button" className="btn-secondary" onClick={() => go(idx - 1)} disabled={idx === 0}>← {ui("Previous", "पिछला")}</button>
              <button type="button" className={clsx("btn-secondary", q.markedForReview && "border-violet-400 bg-violet-50")} onClick={toggleMark} aria-pressed={q.markedForReview}>
                {q.markedForReview ? ui("Marked for review", "मार्क किया") : ui("Mark for review", "दोबारा देखने के लिए मार्क करें")}
              </button>
              {props.feedbackMode === "IMMEDIATE" && !fb && !q.feedbackShown && (
                <button type="button" className="btn-secondary" onClick={checkAnswer} disabled={!q.selectedOption}>{ui("Check answer", "उत्तर जाँचें")}</button>
              )}
              <button type="button" className="btn-primary ml-auto" onClick={() => (idx === qs.length - 1 ? setConfirming(true) : go(idx + 1))}>
                {idx === qs.length - 1 ? ui("Finish", "समाप्त करें") : ui("Save & next →", "सेव करें, आगे →")}
              </button>
            </div>
            <p className="mt-3 hidden text-xs text-slate-400 sm:block">{ui("Shortcuts: A–D or 1–4 to answer, N / P to move, M to mark.", "शॉर्टकट: उत्तर के लिए A–D या 1–4, आगे-पीछे के लिए N / P, मार्क के लिए M।")}</p>
          </article>

          <aside className="card hidden h-fit sm:block" aria-label={ui("Question navigator", "प्रश्न सूची")}>
            <h2 className="mb-3 text-sm font-semibold">{ui("Questions", "प्रश्न")}</h2>
            {navigator}
          </aside>
        </div>
      </div>

      {/* Phone: the buttons stay at the bottom of the screen, where the thumb is, so no scrolling is needed. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_-8px_rgba(13,19,48,0.2)] backdrop-blur sm:hidden">
        <div className="mx-auto flex max-w-md items-stretch gap-1.5">
          <button type="button" className="btn-secondary min-h-12 px-3" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label={ui("Previous question", "पिछला प्रश्न")}>←</button>
          <button type="button" className="btn-secondary min-h-12 flex-col gap-0 px-2 text-xs leading-tight" onClick={() => setShowNav(true)} aria-haspopup="dialog">
            <span className="text-sm">{q.position}/{qs.length}</span>
            <span className="font-normal text-slate-500">{ui("All Qs", "सभी")}</span>
          </button>
          <button type="button" className={clsx("btn-secondary min-h-12 px-2 text-xs", q.markedForReview && "border-violet-400 bg-violet-50 text-violet-800")} onClick={toggleMark} aria-pressed={q.markedForReview}>
            {q.markedForReview ? ui("Marked ✓", "मार्क ✓") : ui("Mark", "मार्क")}
          </button>
          <button type="button" className="btn-primary min-h-12 flex-1 text-base" onClick={() => (idx === qs.length - 1 ? setConfirming(true) : go(idx + 1))}>
            {idx === qs.length - 1 ? ui("Finish", "समाप्त करें") : ui("Save & next →", "सेव करें, आगे →")}
          </button>
        </div>
      </div>

      {showNav && (
        <div className="fixed inset-0 z-40 flex items-end bg-slate-900/40 sm:hidden" role="dialog" aria-modal="true" aria-labelledby="nav-title" onClick={() => setShowNav(false)}>
          <div className="max-h-[85dvh] w-full animate-[slideup_0.25s_ease-out] overflow-y-auto rounded-t-[28px] bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 id="nav-title" className="font-semibold">{ui("All questions", "सभी प्रश्न")}</h2>
              <button type="button" className="btn-secondary px-3" onClick={() => setShowNav(false)} autoFocus>{ui("Close", "बंद करें")}</button>
            </div>
            {navigator}
          </div>
        </div>
      )}

      {reporting && (
        <ReportDialog
          lang={lang}
          onClose={() => setReporting(false)}
          onSend={async (reason, note) => {
            const res = await fetch(`/api/attempts/${props.attemptId}/report`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mockTestQuestionId: q.mtqId, reason, note }) });
            if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? "Could not send.");
            setReported((m) => ({ ...m, [q.mtqId]: true }));
            setReporting(false);
            setToast(ui("Thank you! We will check this question.", "धन्यवाद! हम इस प्रश्न की जाँच करेंगे।"));
            setTimeout(() => setToast(null), 3500);
          }}
        />
      )}

      {paused && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-night-950/95 p-4 backdrop-blur" role="dialog" aria-modal="true" aria-labelledby="paused-title">
          <div className="w-full max-w-sm text-center text-white">
            <span aria-hidden className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white/10 ring-4 ring-accent-400/40">
              <Pause className="h-9 w-9 text-accent-300" />
            </span>
            <h2 id="paused-title" className="mt-5 text-2xl font-extrabold">{ui("Test paused", "टेस्ट रुका हुआ है")}</h2>
            <p className="mt-2 text-white/75">
              {ui(
                `The clock is stopped at ${fmtClock(remaining)}. Your answers are saved. You can close the app; this test opens again when you come back.`,
                `घड़ी ${fmtClock(remaining)} पर रुकी है। आपके उत्तर सेव हैं। आप ऐप बंद कर सकते हैं; लौटने पर यही टेस्ट फिर खुलेगा।`,
              )}
            </p>
            <p className="mt-1 text-sm text-white/60">{ui(`${answered} of ${qs.length} answered`, `${qs.length} में से ${answered} हल किए`)}</p>
            {error && <p role="alert" className="mt-3 rounded-xl bg-red-500/20 p-2 text-sm text-red-100">{error}</p>}
            <button type="button" className="btn-accent mt-6 w-full py-3.5 text-base" onClick={() => setPause(false)} disabled={pauseBusy} autoFocus>
              <Play aria-hidden className="h-5 w-5" /> {pauseBusy ? ui("Starting…", "शुरू हो रहा है…") : ui("Continue test", "टेस्ट जारी रखें")}
            </button>
            <button type="button" className="mt-3 w-full rounded-2xl px-4 py-3 text-sm font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline" onClick={() => submit(false)} disabled={submitting || pauseBusy}>
              {submitting ? ui("Submitting…", "जमा हो रहा है…") : ui("Quit and see my result so far", "छोड़ें और अब तक का रिज़ल्ट देखें")}
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed inset-x-0 bottom-24 z-50 mx-auto w-fit max-w-[90vw] animate-pop rounded-2xl bg-night-900 px-4 py-3 text-sm font-semibold text-white shadow-lift sm:bottom-8">
          {toast}
        </div>
      )}

      {confirming && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="card w-full max-w-md">
            <h2 id="confirm-title" className="h2">{ui("Submit this test?", "यह टेस्ट जमा करें?")}</h2>
            <ul className="mt-3 space-y-1 text-sm">
              <li>{ui("Answered:", "हल किए:")} <strong>{answered}</strong></li>
              <li className={unanswered ? "text-red-700" : ""}>{ui("Unanswered:", "खाली:")} <strong>{unanswered}</strong></li>
              <li>{ui("Marked for review:", "मार्क किए:")} <strong>{marked}</strong></li>
              <li>{ui("Time left:", "बचा समय:")} <strong>{fmtClock(remaining)}</strong></li>
            </ul>
            {unanswered > 0 && props.marking.incorrect === 0 && <p className="mt-3 rounded bg-amber-50 p-2 text-xs text-amber-800">{ui("There is no negative marking in this exam pattern, so leaving a question blank can only cost you marks. Make your best guess.", "इस परीक्षा में नेगेटिव मार्किंग नहीं है, इसलिए खाली छोड़ने से केवल नुकसान है। अपना सबसे अच्छा अंदाज़ा लगाएँ।")}</p>}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn-secondary" onClick={() => setConfirming(false)} autoFocus>{ui("Keep working", "जारी रखें")}</button>
              <button type="button" className="btn-primary" onClick={() => submit(false)} disabled={submitting}>{submitting ? ui("Submitting…", "जमा हो रहा है…") : ui("Submit now", "अभी जमा करें")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const REASONS: Array<[string, string, string]> = [
  ["WRONG_ANSWER", "The answer seems wrong", "उत्तर गलत लगता है"],
  ["QUESTION_MISTAKE", "Mistake in the question", "प्रश्न में गलती है"],
  ["OPTIONS_WRONG", "Options are wrong or repeated", "विकल्प गलत या दोहराए गए हैं"],
  ["TRANSLATION", "Hindi / English text is wrong", "हिन्दी / अंग्रेज़ी में गलती है"],
  ["NEEDS_PICTURE", "Picture or table is missing", "चित्र या तालिका नहीं है"],
  ["OTHER", "Something else", "कुछ और"],
];

/** Lets a student tell us a question looks wrong, without leaving the test. */
function ReportDialog({ lang, onClose, onSend }: { lang: string; onClose: () => void; onSend: (reason: string, note: string) => Promise<void> }) {
  const hi = lang === "HI";
  const [reason, setReason] = useState("WRONG_ANSWER");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-night-950/50 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="report-title" onClick={onClose}>
      <form
        className="max-h-[90dvh] w-full animate-[slideup_0.25s_ease-out] overflow-y-auto rounded-t-[28px] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-w-md sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          try {
            await onSend(reason, note);
          } catch (e2) {
            setErr((e2 as Error).message);
            setBusy(false);
          }
        }}
      >
        <h2 id="report-title" className="h2 flex items-center gap-2"><Flag aria-hidden className="h-5 w-5 text-red-500" /> {hi ? "इस प्रश्न में क्या गलत है?" : "What is wrong with this question?"}</h2>
        <p className="muted mt-1">{hi ? "आपकी शिकायत से हम प्रश्न ठीक करते हैं। आपका टेस्ट चलता रहेगा।" : "Your report helps us fix questions. Your test keeps going."}</p>
        <fieldset className="mt-4 space-y-2">
          <legend className="sr-only">{hi ? "कारण" : "Reason"}</legend>
          {REASONS.map(([k, en, h]) => (
            <label key={k} className={clsx("flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 px-3 py-2 text-sm font-semibold transition", reason === k ? "border-red-400 bg-red-50 text-red-800" : "border-slate-200 text-slate-700")}>
              <input type="radio" name="report-reason" value={k} checked={reason === k} onChange={() => setReason(k)} className="h-4 w-4 accent-red-500" />
              {hi ? h : en}
            </label>
          ))}
        </fieldset>
        <label className="label mt-4" htmlFor="report-note">{hi ? "और बताएँ (ज़रूरी नहीं)" : "Tell us more (optional)"}</label>
        <textarea id="report-note" className="input min-h-20" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder={hi ? "जैसे: सही उत्तर C होना चाहिए" : "For example: the right answer should be C"} />
        {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-secondary" onClick={onClose}>{hi ? "रद्द करें" : "Cancel"}</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? (hi ? "भेज रहे हैं…" : "Sending…") : hi ? "शिकायत भेजें" : "Send report"}</button>
        </div>
      </form>
    </div>
  );
}
