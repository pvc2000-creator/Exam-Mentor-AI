"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Sparkles, Tag } from "lucide-react";
import { TutorPanel } from "./TutorPanel";
import { LanguageToggle } from "./LanguageToggle";
import { CONCEPT_EXTRA, CONCEPT_TYPES, STUDENT_ERROR_INFO, STUDENT_ERROR_TYPES, type StudentErrorTypeT } from "@/lib/engine/student-errors";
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
  /** The app's own guess of the reason (wrong answers only). Used if the student picks none. */
  guess: StudentErrorTypeT | null;
  /** True when errorType is the app's guess, not the student's pick. */
  autoTagged: boolean;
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
 * Review after a mock. Every question is shown with the correct answer. On a wrong answer, a one-line
 * "Error log" button sits right after the question number: it opens a short list of reasons, one tap
 * tags the mistake. Tagging is optional: untagged mistakes get the app's own guess when the result opens.
 */
export function MistakeReview(props: Props) {
  const router = useRouter();
  const [items, setItems] = useState(props.items);
  const [idx, setIdx] = useState(0);
  const hi = props.lang === "HI";
  const t = (en: string, hiText: string) => (hi ? hiText : en);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<StudentErrorTypeT | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const wrong = items.filter((i) => i.isCorrect === false);
  const tagged = wrong.filter((i) => i.errorType && !i.autoTagged).length;
  const correct = items.filter((i) => i.isCorrect === true).length;
  const unanswered = items.filter((i) => i.isCorrect === null).length;
  const q = items[idx];
  const isLast = idx === items.length - 1;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = (i: number) => {
    if (i < 0 || i >= items.length) return;
    setIdx(i);
    setOpen(false);
    setSaved(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const tag = async (type: StudentErrorTypeT) => {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/attempts/${props.attemptId}/error-tag`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ responseId: q.responseId, errorType: type }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const body = await res?.json().catch(() => ({}));
      setError(hi ? "सेव नहीं हो पाया। इंटरनेट जाँचें और फिर कोशिश करें।" : body?.error ?? "Could not save. Check your connection and try again.");
      return;
    }
    setItems((list) => list.map((x, i) => (i === idx ? { ...x, errorType: type, autoTagged: false } : x)));
    setOpen(false);
    setSaved(type);
  };

  const finish = async () => {
    if (props.completed) {
      router.push(`/results/${props.attemptId}`);
      return;
    }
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

  if (!q) return <p className="muted">{t("This test has no questions.", "इस टेस्ट में कोई प्रश्न नहीं है।")}</p>;
  const right = q.options.find((o) => o.key === q.correctOption);
  const text = (o: { text: string; textHi: string | null } | undefined) => (o ? (hi && o.textHi ? o.textHi : o.text) : "");
  const label = (k: StudentErrorTypeT) => (hi ? STUDENT_ERROR_INFO[k].labelHi : STUDENT_ERROR_INFO[k].label);
  const mine = q.errorType && !q.autoTagged ? q.errorType : null;
  const guess = q.guess ?? (q.autoTagged ? q.errorType : null);
  const conceptNote = (k: StudentErrorTypeT | null) =>
    k && CONCEPT_TYPES.has(k) ? t(`Your next mock will bring ${CONCEPT_EXTRA} more questions like this.`, `आपके अगले मॉक में ऐसे ${CONCEPT_EXTRA} और प्रश्न आएँगे।`) : null;

  const errorLog = q.isCorrect === false && (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        data-testid="error-log-button"
        className={clsx(
          "inline-flex min-h-9 max-w-[16rem] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition active:scale-95",
          mine ? "border-red-500 bg-red-500 text-white" : "border-red-300 bg-red-50 text-red-700 hover:border-red-500",
        )}
      >
        <Tag aria-hidden className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{mine ? label(mine) : t("Error log", "गलती का कारण")}</span>
        <ChevronDown aria-hidden className={clsx("h-3.5 w-3.5 shrink-0 transition", open && "rotate-180")} />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={t("Why did you get this wrong?", "यह गलत क्यों हुआ?")}
          className="absolute left-0 top-full z-30 mt-1.5 w-[min(20rem,calc(100vw-2.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-lift ring-1 ring-black/5"
        >
          {STUDENT_ERROR_TYPES.map((k) => {
            const on = mine === k;
            return (
              <li key={k} role="option" aria-selected={on}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => tag(k)}
                  className={clsx("flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-slate-50", on && "bg-red-50 font-semibold text-red-800")}
                >
                  <span className="min-w-0 flex-1 truncate">{label(k)}</span>
                  {guess === k && !on && <span className="shrink-0 rounded bg-violet-100 px-1.5 text-[10px] font-semibold text-violet-700">{t("AI guess", "AI अनुमान")}</span>}
                  {on && <Check aria-hidden className="h-4 w-4 shrink-0 text-red-600" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4 max-sm:pb-20">
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900">{t("Review", "जाँच करें")}: {props.title}</h1>
            <p className="muted text-sm">
              {t(`${correct} correct · ${wrong.length} wrong · ${unanswered} unanswered`, `${correct} सही · ${wrong.length} गलत · ${unanswered} खाली`)}
              {wrong.length > 0 && <> · {t(`${tagged} of ${wrong.length} tagged`, `${wrong.length} में से ${tagged} के कारण चुने`)}</>}
            </p>
          </div>
          <LanguageToggle lang={props.lang} />
        </div>
        {wrong.length > 0 && !props.completed && (
          <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
            <Sparkles aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-600" />
            {t("Tap “Error log” on a wrong answer to tag why. Skipped ones get an AI guess.", "गलत उत्तर पर “गलती का कारण” दबाकर कारण चुनें। जो छोड़ देंगे, उनका कारण AI अनुमान से भरेगा।")}
          </p>
        )}
        <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 py-1 sm:flex-wrap sm:overflow-visible" aria-label={t("Questions", "प्रश्न")}>
          {items.map((x, i) => (
            <button
              key={x.responseId}
              type="button"
              onClick={() => go(i)}
              aria-current={i === idx}
              className={clsx(
                "h-10 w-10 shrink-0 rounded text-sm font-semibold sm:h-8 sm:w-8 sm:text-xs",
                x.isCorrect === true && "bg-emerald-100 text-emerald-800",
                x.isCorrect === false && (x.errorType && !x.autoTagged ? "bg-red-200 text-red-900" : "bg-red-500 text-white"),
                x.isCorrect === null && "bg-slate-100 text-slate-600",
                i === idx && "ring-2 ring-brand-600 ring-offset-1",
              )}
            >
              {x.position}
            </button>
          ))}
        </div>
      </div>

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-night-900 px-2.5 py-1 text-xs font-bold text-white">Q{q.position}</span>
          {errorLog}
          <span className={clsx("rounded-full px-2 py-0.5 text-xs font-medium", q.isCorrect ? "bg-emerald-100 text-emerald-800" : q.isCorrect === false ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-700")}>
            {q.isCorrect ? t("Correct", "सही") : q.isCorrect === false ? t("Wrong", "गलत") : t("Not answered", "उत्तर नहीं दिया")}
          </span>
          <span className="text-xs text-slate-500">{q.topic}</span>
        </div>
        {q.isCorrect === false && (saved || (!mine && guess)) && (
          <p className="-mt-2 text-xs" aria-live="polite">
            {saved ? (
              <span className="font-semibold text-emerald-700">✓ {t("Saved", "सेव हुआ")}: {label(saved)}. {conceptNote(saved)}</span>
            ) : guess ? (
              <span className="text-violet-700">{t("AI guess", "AI अनुमान")}: {label(guess)}. {t("Change it with Error log if it is wrong.", "गलत हो तो ऊपर से बदलें।")}</span>
            ) : null}
          </p>
        )}

        <p className="whitespace-pre-line text-base text-slate-900">{hi && q.stemHi ? q.stemHi : q.stem}</p>
        <ul className="space-y-2">
          {q.options.map((o) => {
            const isRight = o.key === q.correctOption;
            const isMine = o.key === q.selectedOption;
            return (
              <li key={o.key} className={clsx("rounded-lg border p-3 text-sm", isRight ? "border-emerald-400 bg-emerald-50" : isMine ? "border-red-400 bg-red-50" : "border-slate-200")}>
                <span className="font-semibold">{o.key}.</span> {text(o)}
                {isRight && <span className="ml-2 text-xs font-semibold text-emerald-700">✓ {t("Correct answer", "सही उत्तर")}</span>}
                {isMine && !isRight && <span className="ml-2 text-xs font-semibold text-red-700">{t("Your answer", "आपका उत्तर")}</span>}
                {isMine && !isRight && o.rationale && !hi && <span className="mt-1 block text-xs text-slate-600">Why it is wrong: {o.rationale}</span>}
              </li>
            );
          })}
        </ul>
        {q.isCorrect !== true && right && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            <strong>{t("Correction:", "सुधार:")}</strong>{" "}
            {q.isCorrect === false
              ? t(`you chose ${q.selectedOption}, but the right answer is ${q.correctOption} (${right.text}).`, `आपने ${q.selectedOption} चुना, पर सही उत्तर ${q.correctOption} (${text(right)}) है।`)
              : t(`the right answer is ${q.correctOption} (${right.text}). A blank gets 0 marks, so next time always pick your best guess.`, `सही उत्तर ${q.correctOption} (${text(right)}) है। खाली प्रश्न के 0 अंक मिलते हैं, इसलिए अगली बार अंदाज़ा ज़रूर लगाएँ।`)}
          </p>
        )}
        {(q.explanation || q.explanationHi) && (
          <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm"><strong>{t("How to solve it:", "इसे कैसे हल करें:")}</strong> {hi && q.explanationHi ? q.explanationHi : q.explanation ?? q.explanationHi}</p>
        )}

        {q.isCorrect !== true && <TutorPanel key={q.questionId} questionId={q.questionId} selectedOption={q.selectedOption} lang={props.lang} />}

        {error && <p role="alert" className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-white pt-3 max-sm:sticky max-sm:bottom-0 max-sm:-mx-4 max-sm:px-4 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" className="btn-secondary" onClick={() => go(idx - 1)} disabled={idx === 0 || busy}>{t("Previous", "पिछला")}</button>
          {isLast ? (
            <button type="button" className="btn-primary" onClick={finish} disabled={busy}>
              {busy ? t("Opening…", "खुल रहा है…") : t("See my result", "मेरा रिज़ल्ट देखें")}
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => go(idx + 1)} disabled={busy}>{t("Next question", "अगला प्रश्न")}</button>
          )}
        </div>
        {!isLast && (
          <p className="text-right text-xs text-slate-500">
            <button type="button" className="underline" onClick={finish} disabled={busy}>{t("Skip to my result", "सीधे रिज़ल्ट देखें")}</button>
          </p>
        )}
      </div>
    </div>
  );
}
