"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useT } from "./Lang";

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
  const t = useT();
  const router = useRouter();
  const storageKey = `em-pending-${props.attemptId}`;
  const [qs, setQs] = useState(props.questions);
  const [idx, setIdx] = useState(() => Math.max(0, props.questions.findIndex((q) => !q.selectedOption)));
  // Questions follow the English / हिन्दी button; the small switch on the question can flip just the questions.
  const [lang, setLang] = useState<"EN" | "HI">(props.defaultLanguage);
  useEffect(() => setLang(props.defaultLanguage), [props.defaultLanguage]);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [confirming, setConfirming] = useState(false);
  const [showNav, setShowNav] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});
  const [error, setError] = useState<string | null>(null);
  const offset = useMemo(() => new Date(props.serverNow).getTime() - Date.now(), [props.serverNow]);
  const deadline = new Date(props.deadline).getTime();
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
            setError(t(b.error ?? "This test has ended."));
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
    if (!res.ok) return setError(t(body.error ?? "Could not load feedback."));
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
        setError(t("Your last answers could not be saved. Check your internet and press Submit again."));
        return;
      }
      const res = await fetch(`/api/attempts/${props.attemptId}/submit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ auto }) });
      if (!res.ok && res.status !== 409) {
        submitted.current = false;
        setSubmitting(false);
        setError(t("Submission failed. Your answers are saved; please try again."));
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

  // Countdown and automatic submission.
  useEffect(() => {
    const timer = setInterval(() => {
      const left = deadline - (Date.now() + offset);
      setRemaining(left);
      if (left <= 0) void submit(true);
    }, 500);
    return () => clearInterval(timer);
  }, [deadline, offset, submit]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowNav(false);
      if (confirming || showNav || (e.target as HTMLElement)?.tagName === "INPUT") return;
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

  const langToggle = (
    <div role="group" aria-label={t("Question language")} className="flex shrink-0 overflow-hidden rounded-full border border-slate-300 text-xs font-semibold text-slate-700">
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
            aria-label={[t("Question {n}", { n: x.position }), x.selectedOption ? t("answered") : t("not answered"), x.markedForReview ? t("marked for review") : ""].filter(Boolean).join(", ")}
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
        <li><span className="mr-2 inline-block h-3 w-3 rounded bg-emerald-500 align-middle" />{t("Answered")} ({answered})</li>
        <li><span className="mr-2 inline-block h-3 w-3 rounded border-2 border-red-400 align-middle" />{t("Seen, not answered")}</li>
        <li><span className="mr-2 inline-block h-3 w-3 rounded bg-slate-100 align-middle" />{t("Not visited")}</li>
        <li><span className="mr-2 inline-block h-3 w-3 rounded-full bg-violet-500 align-middle" />{t("Marked for review")} ({marked})</li>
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
              {t("{done}/{total} answered", { done: answered, total: qs.length })}
              <span className="hidden sm:inline">
                {" "}· {t("marking")} +{props.marking.correct}
                {props.marking.incorrect ? ` / ${props.marking.incorrect}` : `, ${t("no negative marking")}`}
              </span>{" "}
              · <span aria-live="polite">{saveState === "saving" ? t("Saving…") : saveState === "retrying" ? t("No internet, retrying…") : saveState === "saved" ? t("Saved") : ""}</span>
            </p>
          </div>
          <div className="hidden sm:block">{langToggle}</div>
          <div className={clsx("shrink-0 rounded-lg px-2 py-1 font-mono text-base font-bold tabular-nums sm:px-3 sm:py-1.5 sm:text-lg", low ? "animate-pulse bg-red-500 text-white" : "bg-white/10 text-white")} aria-label={t("Time remaining")} role="timer">
            {fmtClock(remaining)}
          </div>
          <button className="btn-accent shrink-0 px-3 sm:px-4" type="button" onClick={() => setConfirming(true)} disabled={submitting}>
            {t("Submit")}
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
              <span className="rounded-full bg-night-900 px-2.5 py-1 font-bold text-white">{t("Question {n} of {total}", { n: q.position, total: qs.length })}</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">{q.subject}</span>
              <span>·</span>
              <span>{q.topic}</span>
              <span className={clsx("rounded-full px-2 py-0.5 sm:ml-auto", q.sourceTone === "amber" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600")}>{q.sourceLabel}</span>
              <span className="ml-auto sm:hidden">{langToggle}</span>
            </div>
            <p id="q-stem" className="whitespace-pre-line text-lg font-semibold leading-relaxed text-slate-900">{text(q.stem, q.stemHi)}</p>
            {lang === "HI" && !q.stemHi && <p className="mt-1 text-xs text-amber-700">{t("Hindi text is not available for this question yet.")}</p>}
            <fieldset className="mt-5 space-y-2" disabled={!!fb || q.feedbackShown}>
              <legend className="sr-only">{t("Options")}</legend>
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
                <p className="font-semibold">{fb.isCorrect ? t("Correct.") : t("Not quite. The answer is {key}.", { key: fb.correctOption })}</p>
                <p className="mt-1">{text(fb.explanation ?? "", fb.explanationHi)}</p>
                {!fb.isCorrect && fb.options.find((o) => o.key === q.selectedOption)?.rationale && <p className="mt-1">{t("Your choice:")} {fb.options.find((o) => o.key === q.selectedOption)?.rationale}</p>}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              <span className="w-full text-xs text-slate-500 sm:w-auto">{t("How sure are you? (optional)")}</span>
              {[[3, t("Sure")], [2, t("Unsure")], [1, t("Guessing")]].map(([v, l]) => (
                <button key={v} type="button" onClick={() => setConfidence(v as number)} aria-pressed={q.selfConfidence === v} className={clsx("rounded-full border px-3 py-1.5 text-sm sm:px-2.5 sm:py-0.5 sm:text-xs", q.selfConfidence === v ? "border-slate-800 bg-slate-800 text-white" : "border-slate-300")}>
                  {l}
                </button>
              ))}
            </div>

            {props.feedbackMode === "IMMEDIATE" && !fb && !q.feedbackShown && (
              <button type="button" className="btn-secondary mt-4 w-full sm:hidden" onClick={checkAnswer} disabled={!q.selectedOption}>{t("Check answer")}</button>
            )}

            <div className="mt-4 hidden flex-wrap gap-2 sm:flex">
              <button type="button" className="btn-secondary" onClick={() => go(idx - 1)} disabled={idx === 0}>{t("← Previous")}</button>
              <button type="button" className={clsx("btn-secondary", q.markedForReview && "border-violet-400 bg-violet-50")} onClick={toggleMark} aria-pressed={q.markedForReview}>
                {q.markedForReview ? t("Marked for review") : t("Mark for review")}
              </button>
              {props.feedbackMode === "IMMEDIATE" && !fb && !q.feedbackShown && (
                <button type="button" className="btn-secondary" onClick={checkAnswer} disabled={!q.selectedOption}>{t("Check answer")}</button>
              )}
              <button type="button" className="btn-primary ml-auto" onClick={() => (idx === qs.length - 1 ? setConfirming(true) : go(idx + 1))}>
                {idx === qs.length - 1 ? t("Finish") : t("Save & next →")}
              </button>
            </div>
            <p className="mt-3 hidden text-xs text-slate-400 sm:block">{t("Shortcuts: A–D or 1–4 to answer, N / P to move, M to mark.")}</p>
          </article>

          <aside className="card hidden h-fit sm:block" aria-label={t("Question navigator")}>
            <h2 className="mb-3 text-sm font-semibold">{t("Questions")}</h2>
            {navigator}
          </aside>
        </div>
      </div>

      {/* Phone: the buttons stay at the bottom of the screen, where the thumb is, so no scrolling is needed. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_-8px_rgba(13,19,48,0.2)] backdrop-blur sm:hidden">
        <div className="mx-auto flex max-w-md items-stretch gap-1.5">
          <button type="button" className="btn-secondary min-h-12 px-3" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label={t("Previous question")}>←</button>
          <button type="button" className="btn-secondary min-h-12 flex-col gap-0 px-2 text-xs leading-tight" onClick={() => setShowNav(true)} aria-haspopup="dialog">
            <span className="text-sm">{q.position}/{qs.length}</span>
            <span className="font-normal text-slate-500">{t("All Qs")}</span>
          </button>
          <button type="button" className={clsx("btn-secondary min-h-12 px-2 text-xs", q.markedForReview && "border-violet-400 bg-violet-50 text-violet-800")} onClick={toggleMark} aria-pressed={q.markedForReview}>
            {q.markedForReview ? t("Marked ✓") : t("Mark")}
          </button>
          <button type="button" className="btn-primary min-h-12 flex-1 text-base" onClick={() => (idx === qs.length - 1 ? setConfirming(true) : go(idx + 1))}>
            {idx === qs.length - 1 ? t("Finish") : t("Save & next →")}
          </button>
        </div>
      </div>

      {showNav && (
        <div className="fixed inset-0 z-40 flex items-end bg-slate-900/40 sm:hidden" role="dialog" aria-modal="true" aria-labelledby="nav-title" onClick={() => setShowNav(false)}>
          <div className="max-h-[85dvh] w-full animate-[slideup_0.25s_ease-out] overflow-y-auto rounded-t-[28px] bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 id="nav-title" className="font-semibold">{t("All questions")}</h2>
              <button type="button" className="btn-secondary px-3" onClick={() => setShowNav(false)} autoFocus>{t("Close")}</button>
            </div>
            {navigator}
          </div>
        </div>
      )}

      {confirming && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="card w-full max-w-md">
            <h2 id="confirm-title" className="h2">{t("Submit this test?")}</h2>
            <ul className="mt-3 space-y-1 text-sm">
              <li>{t("Answered:")} <strong>{answered}</strong></li>
              <li className={unanswered ? "text-red-700" : ""}>{t("Unanswered:")} <strong>{unanswered}</strong></li>
              <li>{t("Marked for review:")} <strong>{marked}</strong></li>
              <li>{t("Time left:")} <strong>{fmtClock(remaining)}</strong></li>
            </ul>
            {unanswered > 0 && props.marking.incorrect === 0 && <p className="mt-3 rounded bg-amber-50 p-2 text-xs text-amber-800">{t("There is no negative marking in this exam pattern, so an unanswered question can only cost you marks.")}</p>}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn-secondary" onClick={() => setConfirming(false)} autoFocus>{t("Keep working")}</button>
              <button type="button" className="btn-primary" onClick={() => submit(false)} disabled={submitting}>{submitting ? t("Submitting…") : t("Submit now")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
