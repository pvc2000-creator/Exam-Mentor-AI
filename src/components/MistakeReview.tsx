"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Clock, HelpCircle, Lightbulb, RotateCcw } from "lucide-react";
import { TutorPanel } from "./TutorPanel";
import { LanguageToggle } from "./LanguageToggle";
import { CONCEPT_EXTRA, CONCEPT_TYPES, REVIEW_CHOICES, choiceToType, typeToChoice, type ReviewChoiceId, type StudentErrorTypeT } from "@/lib/engine/student-errors";
import { carefulWords, hasCarefulWord, splitCareful } from "@/lib/coach";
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
  isNumerical: boolean;
  /** Facts from the test, shown as hints on the sheet (never as a label). */
  timeSpentMs: number;
  answerChanges: number;
  notSure: boolean;
}

interface Props {
  attemptId: string;
  title: string;
  items: ReviewItem[];
  completed: boolean;
  lang: Lang;
  /** How many questions with words like NOT/EXCEPT/ONLY the student answered right in this test. */
  carefulRight: number;
}

/**
 * Review after a mock. The student reads each question with the right answer and the explanation. On a
 * wrong answer, tapping Next opens the "What happened here?" sheet: five big one-tap reasons, a few facts
 * from the test as hints (time spent, answer changed, marked not sure) and an optional line in their own
 * words. Saving it opens the next question. The reason always comes from the student; the app never
 * guesses it. The result opens once every wrong answer has a reason.
 */
export function MistakeReview(props: Props) {
  const router = useRouter();
  const [items, setItems] = useState(props.items);
  const [idx, setIdx] = useState(0);
  const hi = props.lang === "HI";
  const t = (en: string, hiText: string) => (hi ? hiText : en);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [choice, setChoice] = useState<ReviewChoiceId | null>(null);
  const [note, setNote] = useState("");
  const [praise, setPraise] = useState<string | null>(null);
  const enteredAt = useRef(Date.now());

  const wrong = items.filter((i) => i.isCorrect === false);
  const tagged = wrong.filter((i) => i.errorType).length;
  const correct = items.filter((i) => i.isCorrect === true).length;
  const unanswered = items.filter((i) => i.isCorrect === null).length;
  const q = items[idx];
  const isLast = idx === items.length - 1;
  const needsTag = q?.isCorrect === false && !q.errorType;

  useEffect(() => {
    enteredAt.current = Date.now();
  }, [idx]);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sheet]);

  const go = (i: number) => {
    if (i < 0 || i >= items.length) return;
    setIdx(i);
    setSheet(false);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openSheet = () => {
    setChoice(typeToChoice(q.errorType));
    setNote(q.note ?? "");
    setError(null);
    setSheet(true);
  };

  const finish = async () => {
    if (props.completed) {
      router.push(`/results/${props.attemptId}`);
      return;
    }
    const first = items.findIndex((x) => x.isCorrect === false && !x.errorType);
    if (first >= 0) {
      go(first);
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

  /** Next: on a wrong answer the sheet comes first; everywhere else it moves on. */
  const next = () => {
    if (q.isCorrect === false && !q.errorType) return openSheet();
    if (isLast) return void finish();
    go(idx + 1);
  };

  const save = async () => {
    if (!choice) return;
    const type = choiceToType(choice, q.isNumerical);
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/attempts/${props.attemptId}/error-tag`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ responseId: q.responseId, errorType: type, note: note.trim() || undefined, reviewMs: Math.min(3_600_000, Date.now() - enteredAt.current) }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const body = await res?.json().catch(() => ({}));
      setError(hi ? "सेव नहीं हो पाया। इंटरनेट जाँचें और फिर कोशिश करें।" : body?.error ?? "Could not save. Check your connection and try again.");
      return;
    }
    const list = items.map((x, i) => (i === idx ? { ...x, errorType: type, note: note.trim() || null } : x));
    setItems(list);
    setSheet(false);
    const done = list.filter((x) => x.isCorrect === false && x.errorType).length;
    setPraise(
      done === wrong.length
        ? t("Every mistake looked at. That honesty is how toppers improve!", "हर गलती देख ली। यही ईमानदारी टॉपर्स को आगे ले जाती है!")
        : CONCEPT_TYPES.has(type)
          ? t(`Saved. Your next mock will bring ${CONCEPT_EXTRA} more questions like this to practise.`, `सेव हुआ। आपके अगले मॉक में ऐसे ${CONCEPT_EXTRA} और प्रश्न आएँगे।`)
          : t("Saved. Nice honest answer!", "सेव हुआ। ईमानदार जवाब, बढ़िया!"),
    );
    setTimeout(() => setPraise(null), 2600);
    if (idx === items.length - 1) {
      if (props.completed) router.refresh();
      else if (done === wrong.length) void finish();
      else go(list.findIndex((x) => x.isCorrect === false && !x.errorType));
    } else go(idx + 1);
  };

  if (!q) return <p className="muted">{t("This test has no questions.", "इस टेस्ट में कोई प्रश्न नहीं है।")}</p>;
  const right = q.options.find((o) => o.key === q.correctOption);
  const text = (o: { text: string; textHi: string | null } | undefined) => (o ? (hi && o.textHi ? o.textHi : o.text) : "");
  const stem = hi && q.stemHi ? q.stemHi : q.stem;
  const careful = q.isCorrect === false && hasCarefulWord(q.stem, q.stemHi);
  const words = carefulWords(stem);
  const secs = Math.round(q.timeSpentMs / 1000);
  const hints = [
    secs > 0 && { icon: <Clock aria-hidden className="h-3.5 w-3.5" />, text: secs < 60 ? t(`You spent ${secs} s`, `आपने ${secs} सेकंड लगाए`) : t(`You spent ${Math.floor(secs / 60)} min ${secs % 60} s`, `आपने ${Math.floor(secs / 60)} मिनट ${secs % 60} सेकंड लगाए`) },
    q.answerChanges > 0 && { icon: <RotateCcw aria-hidden className="h-3.5 w-3.5" />, text: q.answerChanges === 1 ? t("Changed answer once", "उत्तर एक बार बदला") : t(`Changed answer ${q.answerChanges} times`, `उत्तर ${q.answerChanges} बार बदला`) },
    q.notSure && { icon: <HelpCircle aria-hidden className="h-3.5 w-3.5" />, text: t("Marked not sure", "पक्का नहीं चिह्नित") },
  ].filter(Boolean) as Array<{ icon: React.ReactNode; text: string }>;
  const mineChoice = typeToChoice(q.errorType);
  const mineLabel = mineChoice ? REVIEW_CHOICES.find((c) => c.id === mineChoice) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-4 max-sm:pb-24">
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900">{t("Review", "जाँच करें")}: {props.title}</h1>
            <p className="muted text-sm">
              {t(`${correct} correct · ${wrong.length} wrong · ${unanswered} unanswered`, `${correct} सही · ${wrong.length} गलत · ${unanswered} खाली`)}
              {wrong.length > 0 && <> · {t(`${tagged} of ${wrong.length} mistakes looked at`, `${wrong.length} में से ${tagged} गलतियाँ देखीं`)}</>}
            </p>
          </div>
          <LanguageToggle lang={props.lang} />
        </div>
        {props.carefulRight >= 2 && (
          <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
            👏 {t(`You read ${props.carefulRight} tricky questions (with NOT, EXCEPT or ONLY) correctly. Sharp eyes!`, `आपने ${props.carefulRight} पेचीदा प्रश्न ("नहीं", "को छोड़कर", "केवल" वाले) सही पढ़े। तेज़ नज़र!`)}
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
                x.isCorrect === false && (x.errorType ? "bg-red-200 text-red-900" : "bg-red-500 text-white"),
                x.isCorrect === null && "bg-slate-100 text-slate-600",
                i === idx && "ring-2 ring-brand-600 ring-offset-1",
              )}
            >
              {x.position}
            </button>
          ))}
        </div>
      </div>

      {praise && (
        <p role="status" className="animate-pop rounded-2xl bg-gradient-to-br from-brand-600 to-violet-500 px-4 py-3 text-sm font-semibold text-white shadow-lift">{praise}</p>
      )}

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-night-900 px-2.5 py-1 text-xs font-bold text-white">Q{q.position}</span>
          <span className={clsx("rounded-full px-2 py-0.5 text-xs font-medium", q.isCorrect ? "bg-emerald-100 text-emerald-800" : q.isCorrect === false ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-700")}>
            {q.isCorrect ? t("Correct", "सही") : q.isCorrect === false ? t("Wrong", "गलत") : t("Not answered", "उत्तर नहीं दिया")}
          </span>
          <span className="text-xs text-slate-500">{q.topic}</span>
          {q.isCorrect === false && mineLabel && (
            <button type="button" onClick={openSheet} className="ml-auto inline-flex min-h-8 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200">
              {mineLabel.emoji} {hi ? mineLabel.labelHi : mineLabel.label} · {t("change", "बदलें")}
            </button>
          )}
        </div>

        <p className="whitespace-pre-line text-base text-slate-900">
          {careful ? splitCareful(stem).map((p, i) => (p.mark ? <mark key={i} className="rounded bg-amber-200 px-1 font-bold text-slate-900">{p.text}</mark> : <span key={i}>{p.text}</span>)) : stem}
        </p>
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
        {careful && (
          <div className="flex items-start gap-2 rounded-2xl bg-brand-50 p-3 text-sm text-slate-800">
            <Lightbulb aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
            <p>
              <strong>{t("Be careful with questions like this.", "ऐसे प्रश्नों में सावधान रहें।")}</strong>{" "}
              {t(
                `A small word like ${words[0] ?? "NOT"} changes what is being asked. Read the question once more before you tap your answer.`,
                `"${words[0] ?? "नहीं"}" जैसा छोटा शब्द पूरा प्रश्न बदल देता है। उत्तर चुनने से पहले प्रश्न एक बार और पढ़ें।`,
              )}
            </p>
          </div>
        )}

        {q.isCorrect !== true && <TutorPanel key={q.questionId} questionId={q.questionId} selectedOption={q.selectedOption} lang={props.lang} />}

        {error && !sheet && <p role="alert" className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-white pt-3 max-sm:sticky max-sm:bottom-0 max-sm:-mx-4 max-sm:px-4 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" className="btn-secondary" onClick={() => go(idx - 1)} disabled={idx === 0 || busy}>{t("Previous", "पिछला")}</button>
          <button type="button" className="btn-primary" onClick={next} disabled={busy} data-testid="review-next">
            {busy ? t("Opening…", "खुल रहा है…") : isLast && !needsTag ? t("See my result", "मेरा रिज़ल्ट देखें") : <>{t("Next question", "अगला प्रश्न")} <ArrowRight aria-hidden className="h-4 w-4" /></>}
          </button>
        </div>
      </div>

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-night-900/50 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="wh-title" onClick={() => setSheet(false)}>
          <div className="max-h-[94dvh] w-full max-w-lg animate-[slideup_0.25s_cubic-bezier(0.2,0.8,0.2,1)] overflow-y-auto rounded-t-[28px] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-lift sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
            <div aria-hidden className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-slate-200 sm:hidden" />
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="rounded-full bg-brand-50 px-2.5 py-1 font-bold text-brand-700">{t(`Q ${q.position} reviewed ✓`, `प्रश्न ${q.position} देखा ✓`)}</span>
              <span className="text-slate-500">{t(`Mistake ${wrong.findIndex((x) => x.responseId === q.responseId) + 1} of ${wrong.length}`, `गलती ${wrong.findIndex((x) => x.responseId === q.responseId) + 1} / ${wrong.length}`)}</span>
            </div>
            <h2 id="wh-title" className="mt-2 text-xl font-extrabold tracking-tight text-slate-900">{t("What happened here?", "यहाँ क्या हुआ?")}</h2>
            <p className="text-sm text-slate-500">{t("One tap. You know best, and your answer shapes your next mock.", "बस एक टैप। आप सबसे अच्छा जानते हैं, और आपका जवाब आपका अगला मॉक तय करता है।")}</p>
            {hints.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {hints.map((h) => <span key={h.text} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">{h.icon}{h.text}</span>)}
              </div>
            )}
            <div className="mt-3 space-y-2" role="radiogroup" aria-labelledby="wh-title">
              {REVIEW_CHOICES.map((c) => {
                const on = choice === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    data-testid={`choice-${c.id}`}
                    onClick={() => setChoice(c.id)}
                    className={clsx("flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition active:scale-[0.99]", on ? "border-brand-500 bg-brand-50" : "border-slate-200 bg-white hover:border-brand-200")}
                  >
                    <span aria-hidden className={clsx("grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg", on ? "bg-brand-500" : "bg-slate-100")}>{c.emoji}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold text-slate-900">{hi ? c.labelHi : c.label}</span>
                      <span className="block text-xs text-slate-500">{hi ? c.hintHi : c.hint}</span>
                    </span>
                    {on && <Check aria-hidden className="h-5 w-5 shrink-0 text-brand-600" />}
                  </button>
                );
              })}
            </div>
            <label htmlFor="wh-note" className="mt-3 block text-xs font-semibold text-slate-600">{t("In your words (optional)", "अपने शब्दों में (चाहें तो)")}</label>
            <input id="wh-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className="input mt-1" placeholder={t("e.g. I didn't see the word NOT", "जैसे: मैंने \"नहीं\" शब्द नहीं देखा")} />
            {error && <p role="alert" className="mt-2 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
            <button type="button" className="btn-primary mt-3 w-full py-3 text-base" onClick={save} disabled={!choice || busy} data-testid="save-reason">
              {busy ? t("Saving…", "सेव हो रहा है…") : isLast ? t("Save", "सेव करें") : <>{t("Save & open next question", "सेव करें, अगला प्रश्न खोलें")} <ArrowRight aria-hidden className="h-4 w-4" /></>}
            </button>
            {choice === null && <p className="mt-2 text-center text-xs text-slate-400">{t("Pick one answer to continue.", "आगे बढ़ने के लिए एक जवाब चुनें।")}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
