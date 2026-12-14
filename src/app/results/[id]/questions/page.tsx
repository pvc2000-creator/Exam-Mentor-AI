import Link from "next/link";
import clsx from "clsx";
import { Badge, Card } from "@/components/ui";
import { ResultSubpage } from "@/components/ResultParts";
import { TutorPanel } from "@/components/TutorPanel";
import { loadResult } from "@/lib/server/result-data";
import { MISTAKE_WORDS, PATTERN_WORDS } from "@/lib/result-words";
import { originLabel } from "@/lib/labels";
import type { ErrorCategoryT } from "@/lib/engine/errors";
import type { StudentErrorTypeT } from "@/lib/engine/student-errors";
import type { QuestionOption } from "@/lib/questions/types";
import { getT } from "@/lib/i18n/server";
import { inLang, tx } from "@/lib/i18n/core";

export const metadata = { title: "All questions and answers · ExamMentor AI" };

const FILTERS = [
  { key: "wrong", label: tx("✗ Wrong") },
  { key: "blank", label: tx("Left blank") },
  { key: "right", label: tx("✓ Right") },
  { key: "all", label: tx("All") },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

export default async function Questions({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ show?: string }> }) {
  const { id } = await params;
  const { show } = await searchParams;
  const [d, t] = await Promise.all([loadResult(id), getT()]);
  const hi = t.lang === "HI";
  const counts: Record<FilterKey, number> = {
    wrong: d.responses.filter((r) => r.isCorrect === false).length,
    blank: d.responses.filter((r) => r.isCorrect === null).length,
    right: d.responses.filter((r) => r.isCorrect === true).length,
    all: d.responses.length,
  };
  const filter: FilterKey = FILTERS.some((f) => f.key === show) ? (show as FilterKey) : counts.wrong ? "wrong" : "all";
  const list = d.responses.filter((r) => filter === "all" || (filter === "wrong" ? r.isCorrect === false : filter === "blank" ? r.isCorrect === null : r.isCorrect === true));

  return (
    <ResultSubpage attemptId={id} slug="questions">
      <nav className="flex flex-wrap gap-2" aria-label={t("Show questions")}>
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/results/${id}/questions?show=${f.key}`}
            aria-current={filter === f.key ? "page" : undefined}
            className={clsx("rounded-full border-2 px-4 py-2 text-sm font-semibold", filter === f.key ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-800 hover:border-slate-400")}
          >
            {t(f.label)} ({counts[f.key]})
          </Link>
        ))}
      </nav>
      <p className="muted">{t("Tap a question to see the right answer and why.")}</p>

      {list.length === 0 ? (
        <Card><p className="muted">{t("No questions here.")}</p></Card>
      ) : (
        <ol className="space-y-3">
          {list.map((r) => {
            const opts = r.question.options as unknown as QuestionOption[];
            const correctKey = r.mockTestQuestion.correctOptionSnapshot;
            const lab = originLabel(r.question.origin, r.question.verificationStatus);
            const mine = r.studentErrorType ? MISTAKE_WORDS[r.studentErrorType as StudentErrorTypeT] : null;
            const app = r.errorCategory && !r.studentErrorType ? PATTERN_WORDS[r.errorCategory as ErrorCategoryT] : null;
            return (
              <li key={r.id} className="card p-0">
                <details>
                  <summary className="flex cursor-pointer list-none items-start gap-3 p-4">
                    <span className="font-semibold text-slate-500">Q{r.mockTestQuestion.position}</span>
                    <span className="line-clamp-2 flex-1 text-sm">{inLang(t.lang, r.question.stem, r.question.stemHi)}</span>
                    <Badge tone={r.isCorrect ? "green" : r.isCorrect === false ? "red" : "gray"}>{r.isCorrect ? t("Right") : r.isCorrect === false ? t("Wrong") : t("Blank")}</Badge>
                  </summary>
                  <div className="space-y-3 border-t border-slate-100 p-4 text-sm">
                    <p className="whitespace-pre-line text-base">{inLang(t.lang, r.question.stem, r.question.stemHi)}</p>
                    {r.question.stemHi && <p className="whitespace-pre-line text-slate-600">{hi ? r.question.stem : r.question.stemHi}</p>}
                    <ul className="space-y-2">
                      {opts.map((o) => {
                        const isRight = o.key === correctKey;
                        const isMine = o.key === r.selectedOption;
                        return (
                          <li key={o.key} className={clsx("rounded-lg border p-2.5", isRight ? "border-emerald-400 bg-emerald-50" : isMine ? "border-red-400 bg-red-50" : "border-slate-200")}>
                            <span className="font-semibold">{o.key}.</span> {inLang(t.lang, o.text, o.textHi)}
                            {isRight && <span className="ml-2 text-xs font-semibold text-emerald-700">{t("✓ Right answer")}</span>}
                            {isMine && !isRight && <span className="ml-2 text-xs font-semibold text-red-700">{t("Your answer")}</span>}
                            {isMine && !isRight && o.rationale && <span className="mt-1 block text-xs text-slate-600">{t("Why this is wrong:")} {o.rationale}</span>}
                          </li>
                        );
                      })}
                    </ul>
                    {(r.question.explanation || r.question.explanationHi) && <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3"><strong>{t("How to solve it:")}</strong> {inLang(t.lang, r.question.explanation ?? "", r.question.explanationHi) || r.question.explanationHi}</p>}
                    {mine && (
                      <p className="rounded-lg bg-red-50 p-3 text-red-900">
                        <strong>{t("You said:")}</strong> {t(mine.name)}{r.studentErrorNote ? ` · "${r.studentErrorNote}"` : ""}. <span className="block mt-1"><strong>{t("Tip:")}</strong> {t(mine.fix[0])}</span>
                      </p>
                    )}
                    {app && (
                      <p className="rounded-lg bg-amber-50 p-3 text-amber-900">
                        <strong>{r.errorIsTentative ? t("Maybe") : t("Likely")}:</strong> {t(app.name)}. {t(app.fix[0])}
                      </p>
                    )}
                    <p className="text-xs text-slate-500">
                      {d.cat.topicIn(r.topicId, t.lang)} · {t({ EASY: "easy", MEDIUM: "medium", HARD: "hard" }[r.difficulty as string] ?? r.difficulty.toLowerCase())} · {t("you took {n} s (fair time {fair} s)", { n: Math.round(r.timeSpentMs / 1000), fair: r.question.expectedTimeSec })} · <Badge tone={lab.tone}>{t(lab.text)}</Badge>
                    </p>
                    {r.isCorrect !== true && <TutorPanel questionId={r.questionId} selectedOption={r.selectedOption} />}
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
