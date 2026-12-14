"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { TutorPanel } from "./TutorPanel";
import { useT } from "./Lang";
import { STUDENT_ERROR_INFO, STUDENT_ERROR_TYPES, type StudentErrorTypeT } from "@/lib/engine/student-errors";

export interface ReviewItem {
  responseId: string;
  questionId: string;
  position: number;
  topic: string;
  stem: string;
  stemHi: string | null;
  options: Array<{ key: string; text: string; textHi: string | null; rationale: string | null }>;
  correctOption: string;
  selectedOption: string | null;
  isCorrect: boolean | null;
  explanation: string | null;
  explanationHi: string | null;
  errorType: StudentErrorTypeT | null;
  note: string | null;
}

interface Props {
  attemptId: string;
  title: string;
  items: ReviewItem[];
  completed: boolean;
  defaultLanguage: "EN" | "HI";
}

/**
 * Step-by-step review after a mock. Every question is shown with the correct answer; for a wrong answer
 * the student must pick an error type before moving on. The result unlocks after the last question.
 */
export function MistakeReview(props: Props) {
  const t = useT();
  const router = useRouter();
  const [items, setItems] = useState(props.items);
  const [idx, setIdx] = useState(() => {
    const first = props.items.findIndex((i) => i.isCorrect === false && !i.errorType);
    return props.completed || first < 0 ? 0 : first;
  });
  // Follows the English / हिन्दी button; the small switch here flips only the question and explanation.
  const [lang, setLang] = useState<"EN" | "HI">(props.defaultLanguage);
  useEffect(() => setLang(props.defaultLanguage), [props.defaultLanguage]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState(items[idx]?.note ?? "");

  const wrong = items.filter((i) => i.isCorrect === false);
  const tagged = wrong.filter((i) => i.errorType).length;
  const correct = items.filter((i) => i.isCorrect === true).length;
  const unanswered = items.filter((i) => i.isCorrect === null).length;
  // The student may move freely up to (and including) the first wrong answer that still needs a tag.
  const firstBlocked = useMemo(() => {
    const i = items.findIndex((x) => x.isCorrect === false && !x.errorType);
    return i < 0 ? items.length : i;
  }, [items]);

  const q = items[idx];
  const needsTag = q?.isCorrect === false && !q.errorType;
  const isLast = idx === items.length - 1;

  const go = (i: number) => {
    if (i < 0 || i >= items.length || i > firstBlocked) return;
    setIdx(i);
    setNote(items[i].note ?? "");
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const tag = async (type: StudentErrorTypeT) => {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/attempts/${props.attemptId}/error-tag`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ responseId: q.responseId, errorType: type, note: note.trim() || undefined }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const body = await res?.json().catch(() => ({}));
      setError(t(body?.error ?? "Could not save. Check your connection and try again."));
      return;
    }
    setItems((list) => list.map((x, i) => (i === idx ? { ...x, errorType: type, note: note.trim() || null } : x)));
  };

  const finish = async () => {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/attempts/${props.attemptId}/review-complete`, { method: "POST" }).catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      const body = await res?.json().catch(() => ({}));
      setError(t(body?.error ?? "Could not open the result. Check your connection and try again."));
      return;
    }
    router.replace(`/results/${props.attemptId}`);
    router.refresh();
  };

  if (!q) return <p className="muted">{t("This test has no questions.")}</p>;
  const hi = lang === "HI";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-slate-900">{t("Review:")} {props.title}</h1>
            <p className="muted text-sm">
              {t("{right} correct · {wrong} wrong · {blank} unanswered.", { right: correct, wrong: wrong.length, blank: unanswered })} {t("Mark why each wrong answer went wrong to unlock your result.")}
            </p>
          </div>
          <button type="button" className="btn-secondary px-3 py-1.5 text-sm" onClick={() => setLang(hi ? "EN" : "HI")} title={t("Show this question in the other language")}>{hi ? "Question in English" : "प्रश्न हिन्दी में"}</button>
        </div>
        <div className="mt-3 h-2 w-full rounded-full bg-slate-100" role="progressbar" aria-label={t("Wrong answers tagged")} aria-valuenow={tagged} aria-valuemin={0} aria-valuemax={wrong.length}>
          <div className="h-2 rounded-full bg-red-500" style={{ width: `${wrong.length ? (tagged / wrong.length) * 100 : 100}%` }} />
        </div>
        <p className="mt-1 text-xs text-slate-500">{t("Reasons marked: {n} of {total}", { n: tagged, total: wrong.length })}</p>
        <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 py-1 sm:flex-wrap sm:overflow-visible" aria-label={t("Questions")}>
          {items.map((x, i) => (
            <button
              key={x.responseId}
              type="button"
              onClick={() => go(i)}
              disabled={i > firstBlocked}
              aria-current={i === idx}
              title={i > firstBlocked ? t("Mark the earlier wrong answers first") : undefined}
              className={clsx(
                "h-10 w-10 shrink-0 rounded text-sm font-semibold sm:h-8 sm:w-8 sm:text-xs",
                x.isCorrect === true && "bg-emerald-100 text-emerald-800",
                x.isCorrect === false && (x.errorType ? "bg-red-200 text-red-900" : "bg-red-500 text-white"),
                x.isCorrect === null && "bg-slate-100 text-slate-600",
                i === idx && "ring-2 ring-brand-600 ring-offset-1",
                i > firstBlocked && "opacity-40",
              )}
            >
              {x.position}
            </button>
          ))}
        </div>
      </div>

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-slate-500">Q{q.position}</span>
          <span className={clsx("rounded-full px-2 py-0.5 text-xs font-medium", q.isCorrect ? "bg-emerald-100 text-emerald-800" : q.isCorrect === false ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-700")}>
            {q.isCorrect ? t("Correct") : q.isCorrect === false ? t("Wrong") : t("Not answered")}
          </span>
          <span className="text-xs text-slate-500">{q.topic}</span>
        </div>
        <p className="whitespace-pre-line text-base text-slate-900">{hi && q.stemHi ? q.stemHi : q.stem}</p>
        <ul className="space-y-2">
          {q.options.map((o) => {
            const isRight = o.key === q.correctOption;
            const isMine = o.key === q.selectedOption;
            return (
              <li
                key={o.key}
                className={clsx(
                  "rounded-lg border p-3 text-sm",
                  isRight ? "border-emerald-400 bg-emerald-50" : isMine ? "border-red-400 bg-red-50" : "border-slate-200",
                )}
              >
                <span className="font-semibold">{o.key}.</span> {hi && o.textHi ? o.textHi : o.text}
                {isRight && <span className="ml-2 text-xs font-semibold text-emerald-700">{t("✓ Correct answer")}</span>}
                {isMine && !isRight && <span className="ml-2 text-xs font-semibold text-red-700">{t("Your answer")}</span>}
                {isMine && !isRight && o.rationale && <span className="mt-1 block text-xs text-slate-600">{t("Why it is wrong:")} {o.rationale}</span>}
              </li>
            );
          })}
        </ul>
        {(q.explanation || q.explanationHi) && (
          <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm"><strong>{t("Explanation:")}</strong> {hi && q.explanationHi ? q.explanationHi : q.explanation ?? q.explanationHi}</p>
        )}

        {q.isCorrect === false && (
          <fieldset className="rounded-lg border-2 border-red-200 p-3">
            <legend className="px-1 text-sm font-semibold text-red-800">{t("Why did you get this wrong?")} {needsTag && <span className="font-normal">{t("(required)")}</span>}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {STUDENT_ERROR_TYPES.map((k) => {
                const info = STUDENT_ERROR_INFO[k];
                const on = q.errorType === k;
                return (
                  <button
                    key={k}
                    type="button"
                    disabled={busy}
                    onClick={() => tag(k)}
                    aria-pressed={on}
                    className={clsx("min-h-12 rounded-lg border p-2.5 text-left text-sm transition", on ? "border-red-500 bg-red-50 ring-1 ring-red-500" : "border-slate-200 hover:border-slate-400")}
                  >
                    <span className="block font-medium">{t(info.label)}</span>
                    <span className="block text-xs text-slate-500">{t(info.hint)}</span>
                  </button>
                );
              })}
            </div>
            <label className="mt-3 block text-xs text-slate-600">
              {t("Note for yourself (optional)")}
              <input
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-base sm:text-sm"
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onBlur={() => q.errorType && note.trim() !== (q.note ?? "") && tag(q.errorType)}
                placeholder={t("e.g. forgot to convert minutes to hours")}
              />
            </label>
          </fieldset>
        )}

        {q.isCorrect !== true && <TutorPanel questionId={q.questionId} selectedOption={q.selectedOption} />}

        {error && <p role="alert" className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-white pt-3 max-sm:sticky max-sm:bottom-0 max-sm:-mx-4 max-sm:px-4 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" className="btn-secondary" onClick={() => go(idx - 1)} disabled={idx === 0 || busy}>{t("Previous")}</button>
          {isLast ? (
            <button type="button" className="btn-primary" onClick={finish} disabled={busy || firstBlocked < items.length}>
              {busy ? t("Opening…") : t("See my result")}
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => go(idx + 1)} disabled={needsTag || busy}>
              {needsTag ? t("Mark the reason to continue") : t("Next question")}
            </button>
          )}
        </div>
        {!isLast && firstBlocked >= items.length && !props.completed && (
          <p className="text-right text-xs text-slate-500">
            {t("All wrong answers are marked.")} <button type="button" className="underline" onClick={finish} disabled={busy}>{t("See my result now")}</button>
          </p>
        )}
      </div>
    </div>
  );
}
