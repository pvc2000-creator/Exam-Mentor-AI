import Link from "next/link";
import { errorLog } from "@/lib/server/review";
import { topicCatalog } from "@/lib/server/queries";
import { Card, Empty } from "@/components/ui";
import { STUDENT_ERROR_INFO, STUDENT_ERROR_TYPES, countByType, type StudentErrorTypeT } from "@/lib/engine/student-errors";

/** The student's own error log: counts by type, by subject and by topic, and the latest tagged mistakes. */
export async function ErrorLogView({ userId, linkResults = true }: { userId: string; linkResults?: boolean }) {
  const [rows, cat] = await Promise.all([errorLog(userId), topicCatalog()]);
  if (!rows.length) return <Empty title="No mistakes marked yet">After each mock you mark why every wrong answer went wrong. They are collected here.</Empty>;
  const totals = countByType(rows);
  const types = STUDENT_ERROR_TYPES.filter((t) => totals[t] > 0).sort((a, b) => totals[b] - totals[a]);
  const subjectName = new Map(cat.subjects.map((s) => [s.id, s.name]));
  const bySubject = new Map<string, Record<StudentErrorTypeT, number>>();
  const byTopic = new Map<string, { n: number; types: Record<StudentErrorTypeT, number> }>();
  for (const r of rows) {
    const t = r.studentErrorType as StudentErrorTypeT;
    const sid = r.question.subjectId;
    const s = bySubject.get(sid) ?? countByType([]);
    s[t]++;
    bySubject.set(sid, s);
    const tp = byTopic.get(r.topicId) ?? { n: 0, types: countByType([]) };
    tp.n++;
    tp.types[t]++;
    byTopic.set(r.topicId, tp);
  }
  const topTopics = [...byTopic.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 10);
  const max = Math.max(...types.map((t) => totals[t]));
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Mistakes by type" subtitle={`${rows.length} marked mistakes in total`}>
          <ul className="space-y-2 text-sm">
            {types.map((t) => (
              <li key={t}>
                <div className="flex justify-between"><span>{STUDENT_ERROR_INFO[t].label}</span><span className="font-semibold">{totals[t]}</span></div>
                <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-red-400" style={{ width: `${(totals[t] / max) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Topics with the most mistakes" subtitle="And the type you mark most often there">
          <ul className="space-y-1.5 text-sm">
            {topTopics.map(([tid, v]) => {
              const main = STUDENT_ERROR_TYPES.reduce((a, b) => (v.types[b] > v.types[a] ? b : a));
              return (
                <li key={tid} className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-1.5">
                  <Link className="hover:underline" href={`/syllabus/${tid}`}>{cat.topicName.get(tid) ?? tid}</Link>
                  <span className="text-slate-500">{v.n} · mostly {STUDENT_ERROR_INFO[main].label.toLowerCase()}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      <Card title="By subject">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500"><tr><th className="py-1 pr-3">Subject</th>{types.map((t) => <th key={t} className="pr-3">{STUDENT_ERROR_INFO[t].label}</th>)}</tr></thead>
            <tbody>
              {[...bySubject.entries()].map(([sid, c]) => (
                <tr key={sid} className="border-t border-slate-100"><td className="py-1.5 pr-3">{subjectName.get(sid) ?? sid}</td>{types.map((t) => <td key={t} className="pr-3">{c[t] || "–"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Latest marked mistakes">
        <ul className="divide-y divide-slate-100 text-sm">
          {rows.slice(0, 40).map((r) => (
            <li key={r.id} className="py-2">
              <p className="line-clamp-2">{r.question.stem}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                <span className="font-medium text-red-700">{STUDENT_ERROR_INFO[r.studentErrorType as StudentErrorTypeT].label}</span>
                {" · "}{cat.topicName.get(r.topicId) ?? r.topicId}{" · "}{r.studentTaggedAt?.toLocaleDateString("en-IN")}
                {r.studentErrorNote ? ` · "${r.studentErrorNote}"` : ""}
                {linkResults && <> · <Link className="underline" href={`/results/${r.attemptId}`}>test</Link></>}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
