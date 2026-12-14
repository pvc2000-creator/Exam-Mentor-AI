import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { Bar, ResultSubpage } from "@/components/ResultParts";
import { loadResult } from "@/lib/server/result-data";
import { strengthWord } from "@/lib/result-words";
import type { Breakdown } from "@/lib/engine/scoring";
import { getT } from "@/lib/i18n/server";
import { nameIn } from "@/lib/i18n/core";

export const metadata = { title: "Marks in each subject · ExamMentor AI" };

const total = (b: Breakdown) => b.correct + b.incorrect + b.unanswered;
const share = (b: Breakdown) => (total(b) ? b.correct / total(b) : null);

export default async function Subjects({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [d, t] = await Promise.all([loadResult(id), getT()]);
  const subjects = Object.entries(d.summary.bySubject ?? {});
  const topics = Object.entries(d.summary.byTopic ?? {});

  return (
    <ResultSubpage attemptId={id} slug="subjects">
      <Card>
        <p className="text-sm text-slate-700">
          <strong>{t("How to read this:")}</strong> {t("each bar shows how many questions you got right in that subject.")}
          <span className="ml-1">{t("Strong = 75% or more right. Okay = 50% to 74%. Needs work = 30% to 49%. Weak = below 30%.")}</span>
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
            title={(() => { const s = d.cat.subjects.find((x) => x.id === sid); return s ? nameIn(t.lang, s) : sid; })()}
            action={<Badge tone={s.tone}>{t(s.text)}</Badge>}
          >
            <div className="space-y-1">
              <p className="text-sm text-slate-700">
                <strong className="text-lg text-slate-900">{b.score} / {b.maxScore}</strong> {t("marks")} · {t("{right} right, {wrong} wrong", { right: b.correct, wrong: b.incorrect })}{b.unanswered ? `, ${t("{n} left blank", { n: b.unanswered })}` : ""}
              </p>
              <Bar value={(share(b) ?? 0) * 100} tone={s.tone} />
            </div>
            {subjectTopics.length > 0 && (
              <details className="mt-4 rounded-lg border border-slate-200" open={subjectTopics.some(([, x]) => (share(x) ?? 0) < 0.5)}>
                <summary className="cursor-pointer p-3 text-sm font-semibold text-brand-700">{t("Show topics ({n}), weakest first", { n: subjectTopics.length })}</summary>
                <ul className="divide-y divide-slate-100 border-t border-slate-100">
                  {subjectTopics.map(([tid, x]) => {
                    const ts = strengthWord(share(x));
                    return (
                      <li key={tid} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                        <span className="flex-1">
                          <span className="block font-medium">{d.cat.topicIn(tid, t.lang)}</span>
                          <span className="text-slate-500">{t("{right} of {total} right", { right: x.correct, total: total(x) })}{total(x) < 3 && <> · {t.n(total(x), "only {n} question, so this is just a first look", "only {n} questions, so this is just a first look")}</>}</span>
                        </span>
                        <Badge tone={ts.tone}>{t(ts.text)}</Badge>
                        {(share(x) ?? 0) < 0.75 && <Link className="btn-secondary px-3 py-1.5" href={`/syllabus/${tid}`}>{t("Study this topic")}</Link>}
                      </li>
                    );
                  })}
                </ul>
              </details>
            )}
          </Card>
        );
      })}
      {subjects.length === 0 && <Card><p className="muted">{t("No subject marks for this test.")}</p></Card>}
    </ResultSubpage>
  );
}
