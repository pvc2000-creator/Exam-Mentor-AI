"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { TutorPanel } from "./TutorPanel";
import { LanguageToggle } from "./LanguageToggle";
import { STUDENT_ERROR_INFO, STUDENT_ERROR_TYPES, type StudentErrorTypeT } from "@/lib/engine/student-errors";
import { MISTAKE_WORDS, inLang } from "@/lib/result-words";
import type { Lang } from "@/lib/i18n";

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
  lang: Lang;
}

/**
 * Step-by-step review after a mock. Every question is shown with the correct answer; for a wrong answer
 * the student must pick an error type before moving on. The result unlocks after the last question.
 */
export function MistakeReview(props: Props) {
  const router = useRouter();
  const [items, setItems] = useState(props.items);
  const [idx, setIdx] = useState(() => {
    const first = props.items.findIndex((i) => i.isCorrect === false && !i.errorType);
    return props.completed || first < 0 ? 0 : first;
  });
  const hi = props.lang === "HI";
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
      setError(hi ? "सेव नहीं हो पाया। इंटरनेट जाँचें और फिर कोशिश करें।" : body?.error ?? "Could not save. Check your connection and try again.");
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
      setError(hi ? "रिज़ल्ट नहीं खुल पाया। इंटरनेट जाँचें और फिर कोशिश करें।" : body?.error ?? "Could not open the result. Check your connection and try again.");
      return;
    }
    router.replace(`/results/${props.attemptId}`);
    router.refresh();
  };

  if (!q) return <p className="muted">{hi ? "इस टेस्ट में कोई प्रश्न नहीं है।" : "This test has no questions."}</p>;
  const right = q.options.find((o) => o.key === q.correctOption);
  const text = (o: { text: string; textHi: string | null } | undefined) => (o ? (hi && o.textHi ? o.textHi : o.text) : "");
  const advice = q.errorType ? inLang(MISTAKE_WORDS[q.errorType], props.lang) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-slate-900">{hi ? "जाँच करें" : "Review"}: {props.title}</h1>
            <p className="muted text-sm">
              {hi
                ? `${correct} सही · ${wrong.length} गलत · ${unanswered} खाली। हर गलत उत्तर के लिए बताएँ कि गलती क्यों हुई, फिर आपका रिज़ल्ट खुलेगा।`
                : `${correct} correct · ${wrong.length} wrong · ${unanswered} unanswered. Mark why each wrong answer went wrong to unlock your result.`}
            </p>
          </div>
          <LanguageToggle lang={props.lang} />
        </div>
        <div className="mt-3 h-2 w-full rounded-full bg-slate-100" role="progressbar" aria-label={hi ? "गलत उत्तर जिनका कारण चुना" : "Wrong answers tagged"} aria-valuenow={tagged} aria-valuemin={0} aria-valuemax={wrong.length}>
          <div className="h-2 rounded-full bg-red-500" style={{ width: `${wrong.length ? (tagged / wrong.length) * 100 : 100}%` }} />
        </div>
        <p className="mt-1 text-xs text-slate-500">{hi ? `कारण चुने: ${wrong.length} में से ${tagged}` : `Error types marked: ${tagged} of ${wrong.length}`}</p>
        <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 py-1 sm:flex-wrap sm:overflow-visible" aria-label={hi ? "प्रश्न" : "Questions"}>
          {items.map((x, i) => (
            <button
              key={x.responseId}
              type="button"
              onClick={() => go(i)}
              disabled={i > firstBlocked}
              aria-current={i === idx}
              title={i > firstBlocked ? (hi ? "पहले पिछले गलत उत्तरों का कारण चुनें" : "Mark the earlier wrong answers first") : undefined}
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
            {q.isCorrect ? (hi ? "सही" : "Correct") : q.isCorrect === false ? (hi ? "गलत" : "Wrong") : hi ? "उत्तर नहीं दिया" : "Not answered"}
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
                <span className="font-semibold">{o.key}.</span> {text(o)}
                {isRight && <span className="ml-2 text-xs font-semibold text-emerald-700">✓ {hi ? "सही उत्तर" : "Correct answer"}</span>}
                {isMine && !isRight && <span className="ml-2 text-xs font-semibold text-red-700">{hi ? "आपका उत्तर" : "Your answer"}</span>}
                {isMine && !isRight && o.rationale && <span className="mt-1 block text-xs text-slate-600">{hi ? "यह गलत क्यों है:" : "Why it is wrong:"} {o.rationale}</span>}
              </li>
            );
          })}
        </ul>
        {q.isCorrect !== true && right && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            <strong>{hi ? "सुधार:" : "Correction:"}</strong>{" "}
            {q.isCorrect === false
              ? hi
                ? `आपने ${q.selectedOption} चुना, पर सही उत्तर ${q.correctOption} (${text(right)}) है।`
                : `you chose ${q.selectedOption}, but the right answer is ${q.correctOption} (${right.text}).`
              : hi
                ? `सही उत्तर ${q.correctOption} (${text(right)}) है। खाली प्रश्न के 0 अंक मिलते हैं, इसलिए अगली बार अंदाज़ा ज़रूर लगाएँ।`
                : `the right answer is ${q.correctOption} (${right.text}). A blank gets 0 marks, so next time always pick your best guess.`}
          </p>
        )}
        {(q.explanation || q.explanationHi) && (
          <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm"><strong>{hi ? "इसे कैसे हल करें:" : "How to solve it:"}</strong> {hi && q.explanationHi ? q.explanationHi : q.explanation ?? q.explanationHi}</p>
        )}

        {q.isCorrect === false && (
          <fieldset className="rounded-lg border-2 border-red-200 p-3">
            <legend className="px-1 text-sm font-semibold text-red-800">
              {hi ? "यह गलत क्यों हुआ?" : "Why did you get this wrong?"} {needsTag && <span className="font-normal">{hi ? "(ज़रूरी)" : "(required)"}</span>}
            </legend>
            <p className="mb-2 text-xs text-slate-600">
              {hi ? "सच-सच चुनें। आपका जवाब ही तय करता है कि ऐप आपको क्या सिखाएगा और अगले टेस्ट में क्या पूछेगा।" : "Choose honestly. Your answer decides what the app teaches you and what your next test asks."}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {STUDENT_ERROR_TYPES.map((t) => {
                const info = STUDENT_ERROR_INFO[t];
                const on = q.errorType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    disabled={busy}
                    onClick={() => tag(t)}
                    aria-pressed={on}
                    className={clsx("min-h-12 rounded-lg border p-2.5 text-left text-sm transition", on ? "border-red-500 bg-red-50 ring-1 ring-red-500" : "border-slate-200 hover:border-slate-400")}
                  >
                    <span className="block font-medium">{hi ? info.labelHi : info.label}</span>
                    <span className="block text-xs text-slate-500">{hi ? info.hintHi : info.hint}</span>
                  </button>
                );
              })}
            </div>
            <label className="mt-3 block text-xs text-slate-600">
              {hi ? "अपने लिए नोट (चाहें तो)" : "Note for yourself (optional)"}
              <input
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-base sm:text-sm"
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onBlur={() => q.errorType && note.trim() !== (q.note ?? "") && tag(q.errorType)}
                placeholder={hi ? "जैसे: मिनट को घंटे में बदलना भूल गया" : "e.g. forgot to convert minutes to hours"}
              />
            </label>
            {advice && (
              <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-950" data-testid="mistake-advice">
                <p className="font-semibold">{hi ? "अगली बार यह गलती कैसे न हो:" : "How to avoid this next time:"}</p>
                <p className="mt-1 text-slate-700">{advice.why}</p>
                <ol className="mt-1 list-decimal space-y-0.5 pl-5">{advice.fix.map((f) => <li key={f}>{f}</li>)}</ol>
              </div>
            )}
          </fieldset>
        )}

        {q.isCorrect !== true && <TutorPanel key={q.questionId} questionId={q.questionId} selectedOption={q.selectedOption} lang={props.lang} />}

        {error && <p role="alert" className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-white pt-3 max-sm:sticky max-sm:bottom-0 max-sm:-mx-4 max-sm:px-4 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" className="btn-secondary" onClick={() => go(idx - 1)} disabled={idx === 0 || busy}>{hi ? "पिछला" : "Previous"}</button>
          {isLast ? (
            <button type="button" className="btn-primary" onClick={finish} disabled={busy || firstBlocked < items.length}>
              {busy ? (hi ? "खुल रहा है…" : "Opening…") : hi ? "मेरा रिज़ल्ट देखें" : "See my result"}
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => go(idx + 1)} disabled={needsTag || busy}>
              {needsTag ? (hi ? "आगे बढ़ने के लिए कारण चुनें" : "Mark the error type to continue") : hi ? "अगला प्रश्न" : "Next question"}
            </button>
          )}
        </div>
        {!isLast && firstBlocked >= items.length && !props.completed && (
          <p className="text-right text-xs text-slate-500">
            {hi ? "सभी गलत उत्तरों के कारण चुन लिए। " : "All wrong answers are marked. "}
            <button type="button" className="underline" onClick={finish} disabled={busy}>{hi ? "अभी रिज़ल्ट देखें" : "See my result now"}</button>
          </p>
        )}
      </div>
    </div>
  );
}
