import Link from "next/link";
import clsx from "clsx";
import { Badge, Card } from "@/components/ui";
import { ResultSubpage } from "@/components/ResultParts";
import { TutorPanel } from "@/components/TutorPanel";
import { loadResult } from "@/lib/server/result-data";
import { MISTAKE_WORDS, PATTERN_WORDS, inLang } from "@/lib/result-words";
import { originLabel } from "@/lib/labels";
import type { ErrorCategoryT } from "@/lib/engine/errors";
import type { StudentErrorTypeT } from "@/lib/engine/student-errors";
import type { QuestionOption } from "@/lib/questions/types";
import { getLang } from "@/lib/server/lang";
import { pick, tr } from "@/lib/i18n";

export const metadata = { title: "All questions and answers · ExamMentor AI" };

const FILTERS = [
  { key: "wrong", label: "✗ Wrong", labelHi: "✗ गलत" },
  { key: "blank", label: "Left blank", labelHi: "खाली छोड़े" },
  { key: "right", label: "✓ Right", labelHi: "✓ सही" },
  { key: "all", label: "All", labelHi: "सभी" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

export default async function Questions({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ show?: string }> }) {
  const { id } = await params;
  const { show } = await searchParams;
  const [d, lang] = await Promise.all([loadResult(id), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const counts: Record<FilterKey, number> = {
    wrong: d.responses.filter((r) => r.isCorrect === false).length,
    blank: d.responses.filter((r) => r.isCorrect === null).length,
    right: d.responses.filter((r) => r.isCorrect === true).length,
    all: d.responses.length,
  };
  const filter: FilterKey = FILTERS.some((f) => f.key === show) ? (show as FilterKey) : counts.wrong ? "wrong" : "all";
  const list = d.responses.filter((r) => filter === "all" || (filter === "wrong" ? r.isCorrect === false : filter === "blank" ? r.isCorrect === null : r.isCorrect === true));
  const level = (x: string) => ({ EASY: t("easy", "आसान"), MEDIUM: t("medium", "मध्यम"), HARD: t("hard", "कठिन") })[x] ?? x.toLowerCase();

  return (
    <ResultSubpage attemptId={id} slug="questions" lang={lang}>
      <nav className="flex flex-wrap gap-2" aria-label={t("Show questions", "प्रश्न दिखाएँ")}>
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/results/${id}/questions?show=${f.key}`}
            aria-current={filter === f.key ? "page" : undefined}
            className={clsx("rounded-full border-2 px-4 py-2 text-sm font-semibold", filter === f.key ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-800 hover:border-slate-400")}
          >
            {lang === "HI" ? f.labelHi : f.label} ({counts[f.key]})
          </Link>
        ))}
      </nav>
      <p className="muted">{t("Tap a question to see the right answer and why.", "सही उत्तर और उसका कारण देखने के लिए प्रश्न पर टैप करें।")}</p>

      {list.length === 0 ? (
        <Card><p className="muted">{t("No questions here.", "यहाँ कोई प्रश्न नहीं है।")}</p></Card>
      ) : (
        <ol className="space-y-3">
          {list.map((r) => {
            const opts = r.question.options as unknown as QuestionOption[];
            const correctKey = r.mockTestQuestion.correctOptionSnapshot;
            const right = opts.find((o) => o.key === correctKey);
            const lab = originLabel(r.question.origin, r.question.verificationStatus, lang);
            const mine = r.studentErrorType ? inLang(MISTAKE_WORDS[r.studentErrorType as StudentErrorTypeT], lang) : null;
            const app = r.errorCategory && !r.studentErrorType ? inLang(PATTERN_WORDS[r.errorCategory as ErrorCategoryT], lang) : null;
            const stem = pick(lang, r.question.stem, r.question.stemHi);
            const explanation = pick(lang, r.question.explanation ?? "", r.question.explanationHi);
            return (
              <li key={r.id} className="card p-0">
                <details>
                  <summary className="flex cursor-pointer list-none items-start gap-3 p-4">
                    <span className="font-semibold text-slate-500">Q{r.mockTestQuestion.position}</span>
                    <span className="line-clamp-2 flex-1 text-sm">{stem}</span>
                    <Badge tone={r.isCorrect ? "green" : r.isCorrect === false ? "red" : "gray"}>{r.isCorrect ? t("Right", "सही") : r.isCorrect === false ? t("Wrong", "गलत") : t("Blank", "खाली")}</Badge>
                  </summary>
                  <div className="space-y-3 border-t border-slate-100 p-4 text-sm">
                    <p className="whitespace-pre-line text-base">{stem}</p>
                    {lang === "EN" && r.question.stemHi && <p className="text-slate-600">{r.question.stemHi}</p>}
                    {lang === "HI" && r.question.stemHi && <p className="text-xs text-slate-500">{r.question.stem}</p>}
                    <ul className="space-y-2">
                      {opts.map((o) => {
                        const isRight = o.key === correctKey;
                        const isMine = o.key === r.selectedOption;
                        return (
                          <li key={o.key} className={clsx("rounded-lg border p-2.5", isRight ? "border-emerald-400 bg-emerald-50" : isMine ? "border-red-400 bg-red-50" : "border-slate-200")}>
                            <span className="font-semibold">{o.key}.</span> {pick(lang, o.text, o.textHi)}
                            {isRight && <span className="ml-2 text-xs font-semibold text-emerald-700">✓ {t("Right answer", "सही उत्तर")}</span>}
                            {isMine && !isRight && <span className="ml-2 text-xs font-semibold text-red-700">{t("Your answer", "आपका उत्तर")}</span>}
                            {isMine && !isRight && o.rationale && <span className="mt-1 block text-xs text-slate-600">{t("Why this is wrong:", "यह गलत क्यों है:")} {o.rationale}</span>}
                          </li>
                        );
                      })}
                    </ul>
                    {r.isCorrect === false && right && (
                      <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                        <strong>{t("Correction:", "सुधार:")}</strong>{" "}
                        {t(
                          `you chose ${r.selectedOption}, but the right answer is ${correctKey} (${right.text}).`,
                          `आपने ${r.selectedOption} चुना, पर सही उत्तर ${correctKey} (${pick(lang, right.text, right.textHi)}) है।`,
                        )}
                      </p>
                    )}
                    {r.isCorrect === null && right && (
                      <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                        <strong>{t("Right answer:", "सही उत्तर:")}</strong> {correctKey} ({pick(lang, right.text, right.textHi)}). {t("A blank gets 0 marks; next time, choose your best guess.", "खाली प्रश्न के 0 अंक मिलते हैं; अगली बार अपना सबसे अच्छा अंदाज़ा चुनें।")}
                      </p>
                    )}
                    {explanation && <p className="rounded-lg bg-slate-50 p-3"><strong>{t("How to solve it:", "इसे कैसे हल करें:")}</strong> <span className="whitespace-pre-line">{explanation}</span></p>}
                    {mine && (
                      <div className="rounded-lg bg-red-50 p-3 text-red-900">
                        <p><strong>{t("You said:", "आपने बताया:")}</strong> {mine.name}{r.studentErrorNote ? ` · "${r.studentErrorNote}"` : ""}</p>
                        <p className="mt-1 font-semibold">{t("So next time:", "अगली बार:")}</p>
                        <ol className="list-decimal space-y-0.5 pl-5">{mine.fix.map((f) => <li key={f}>{f}</li>)}</ol>
                      </div>
                    )}
                    {app && (
                      <p className="rounded-lg bg-amber-50 p-3 text-amber-900">
                        <strong>{r.errorIsTentative ? t("Maybe", "शायद") : t("Likely", "संभवतः")}:</strong> {app.name}. {app.fix[0]}
                      </p>
                    )}
                    <p className="text-xs text-slate-500">
                      {d.cat.topicLabel(r.topicId, lang)} · {level(r.difficulty as string)} ·{" "}
                      {t(`you took ${Math.round(r.timeSpentMs / 1000)} s (fair time ${r.question.expectedTimeSec} s)`, `आपने ${Math.round(r.timeSpentMs / 1000)} सेकंड लिए (सही समय ${r.question.expectedTimeSec} सेकंड)`)} ·{" "}
                      <Badge tone={lab.tone}>{lab.text}</Badge>
                    </p>
                    {r.isCorrect !== true && <TutorPanel questionId={r.questionId} selectedOption={r.selectedOption} lang={lang} />}
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      )}
    </ResultSubpage>
  );
}
