import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { Bar, ResultSubpage } from "@/components/ResultParts";
import { loadResult } from "@/lib/server/result-data";
import { strengthWord } from "@/lib/result-words";
import type { Breakdown } from "@/lib/engine/scoring";

export const metadata = { title: "Marks in each subject · ExamMentor AI" };

const total = (b: Breakdown) => b.correct + b.incorrect + b.unanswered;
const share = (b: Breakdown) => (total(b) ? b.correct / total(b) : null);

export default async function Subjects({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadResult(id);
  const subjects = Object.entries(d.summary.bySubject ?? {});
  const topics = Object.entries(d.summary.byTopic ?? {});

  return (
    <ResultSubpage attemptId={id} slug="subjects">
      <Card>
        <p className="text-sm text-slate-700">
          <strong>How to read this:</strong> each bar shows how many questions you got right in that subject.
          <span className="ml-1">Strong = 75% or more right. Okay = 50% to 74%. Needs work = 30% to 49%. Weak = below 30%.</span>
        </p>
      </Card>

      {subjects.map(([sid, b]) => {
        const s = strengthWord(share(b));
        const subjectTopics = topics
          .filter(([tid]) => d.cat.topicSubject.get(tid) === sid)
          .sort((x, y) => (share(x[1]) ?? -1) - (share(y[1]) ?? -1));
        return (
          <Card
            key={sid}
            title={d.cat.subjects.find((x) => x.id === sid)?.name ?? sid}
            action={<Badge tone={s.tone}>{s.text}</Badge>}
          >
            <div className="space-y-1">
              <p className="text-sm text-slate-700">
                <strong className="text-lg text-slate-900">{b.score} / {b.maxScore}</strong> marks · {b.correct} right, {b.incorrect} wrong{b.unanswered ? `, ${b.unanswered} left blank` : ""}
              </p>
              <Bar value={(share(b) ?? 0) * 100} tone={s.tone} />
            </div>
            {subjectTopics.length > 0 && (
              <details className="mt-4 rounded-lg border border-slate-200" open={subjectTopics.some(([, t]) => (share(t) ?? 0) < 0.5)}>
                <summary className="cursor-pointer p-3 text-sm font-semibold text-brand-700">Show topics ({subjectTopics.length}), weakest first</summary>
                <ul className="divide-y divide-slate-100 border-t border-slate-100">
                  {subjectTopics.map(([tid, t]) => {
                    const ts = strengthWord(share(t));
                    return (
                      <li key={tid} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                        <span className="flex-1">
                          <span className="block font-medium">{d.cat.topicName.get(tid) ?? tid}</span>
                          <span className="text-slate-500">{t.correct} of {total(t)} right{total(t) < 3 && <> · only {total(t)} {total(t) === 1 ? "question" : "questions"}, so this is just a first look</>}</span>
                        </span>
                        <Badge tone={ts.tone}>{ts.text}</Badge>
                        {(share(t) ?? 0) < 0.75 && <Link className="btn-secondary px-3 py-1.5" href={`/syllabus/${tid}`}>Study this topic</Link>}
                      </li>
                    );
                  })}
                </ul>
              </details>
            )}
          </Card>
        );
      })}
      {subjects.length === 0 && <Card><p className="muted">No subject marks for this test.</p></Card>}
    </ResultSubpage>
  );
}
