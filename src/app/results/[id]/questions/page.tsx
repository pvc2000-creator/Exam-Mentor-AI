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

export const metadata = { title: "All questions and answers · ExamMentor AI" };

const FILTERS = [
  { key: "wrong", label: "✗ Wrong" },
  { key: "blank", label: "Left blank" },
  { key: "right", label: "✓ Right" },
  { key: "all", label: "All" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

export default async function Questions({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ show?: string }> }) {
  const { id } = await params;
  const { show } = await searchParams;
  const d = await loadResult(id);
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
      <nav className="flex flex-wrap gap-2" aria-label="Show questions">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/results/${id}/questions?show=${f.key}`}
            aria-current={filter === f.key ? "page" : undefined}
            className={clsx("rounded-full border-2 px-4 py-2 text-sm font-semibold", filter === f.key ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-800 hover:border-slate-400")}
          >
            {f.label} ({counts[f.key]})
          </Link>
        ))}
      </nav>
      <p className="muted">Tap a question to see the right answer and why.</p>

      {list.length === 0 ? (
        <Card><p className="muted">No questions here.</p></Card>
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
                    <span className="line-clamp-2 flex-1 text-sm">{r.question.stem}</span>
                    <Badge tone={r.isCorrect ? "green" : r.isCorrect === false ? "red" : "gray"}>{r.isCorrect ? "Right" : r.isCorrect === false ? "Wrong" : "Blank"}</Badge>
                  </summary>
                  <div className="space-y-3 border-t border-slate-100 p-4 text-sm">
                    <p className="whitespace-pre-line text-base">{r.question.stem}</p>
                    {r.question.stemHi && <p className="text-slate-600">{r.question.stemHi}</p>}
                    <ul className="space-y-2">
                      {opts.map((o) => {
                        const isRight = o.key === correctKey;
                        const isMine = o.key === r.selectedOption;
                        return (
                          <li key={o.key} className={clsx("rounded-lg border p-2.5", isRight ? "border-emerald-400 bg-emerald-50" : isMine ? "border-red-400 bg-red-50" : "border-slate-200")}>
                            <span className="font-semibold">{o.key}.</span> {o.text}
                            {isRight && <span className="ml-2 text-xs font-semibold text-emerald-700">✓ Right answer</span>}
                            {isMine && !isRight && <span className="ml-2 text-xs font-semibold text-red-700">Your answer</span>}
                            {isMine && !isRight && o.rationale && <span className="mt-1 block text-xs text-slate-600">Why this is wrong: {o.rationale}</span>}
                          </li>
                        );
                      })}
                    </ul>
                    {r.question.explanation && <p className="rounded-lg bg-slate-50 p-3"><strong>How to solve it:</strong> {r.question.explanation}</p>}
                    {mine && (
                      <p className="rounded-lg bg-red-50 p-3 text-red-900">
                        <strong>You said:</strong> {mine.name}{r.studentErrorNote ? ` · "${r.studentErrorNote}"` : ""}. <span className="block mt-1"><strong>Tip:</strong> {mine.fix[0]}</span>
                      </p>
                    )}
                    {app && (
                      <p className="rounded-lg bg-amber-50 p-3 text-amber-900">
                        <strong>{r.errorIsTentative ? "Maybe" : "Likely"}:</strong> {app.name}. {app.fix[0]}
                      </p>
                    )}
                    <p className="text-xs text-slate-500">
                      {d.cat.topicName.get(r.topicId)} · {{ EASY: "easy", MEDIUM: "medium", HARD: "hard" }[r.difficulty as string] ?? r.difficulty.toLowerCase()} · you took {Math.round(r.timeSpentMs / 1000)} s (fair time {r.question.expectedTimeSec} s) · <Badge tone={lab.tone}>{lab.text}</Badge>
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
