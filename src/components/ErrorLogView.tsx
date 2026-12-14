import Link from "next/link";
import { errorLog } from "@/lib/server/review";
import { topicCatalog } from "@/lib/server/queries";
import { Card, Empty } from "@/components/ui";
import { getT } from "@/lib/i18n/server";
import { inLang, locale, nameIn } from "@/lib/i18n/core";
import { STUDENT_ERROR_INFO, STUDENT_ERROR_TYPES, countByType, type StudentErrorTypeT } from "@/lib/engine/student-errors";

/** The student's own error log: counts by type, by subject and by topic, and the latest tagged mistakes. */
export async function ErrorLogView({ userId, linkResults = true }: { userId: string; linkResults?: boolean }) {
  const [rows, cat, t] = await Promise.all([errorLog(userId), topicCatalog(), getT()]);
  if (!rows.length) return <Empty title={t("No mistakes marked yet")}>{t("After each mock you mark why every wrong answer went wrong. They are collected here.")}</Empty>;
  const totals = countByType(rows);
  const types = STUDENT_ERROR_TYPES.filter((k) => totals[k] > 0).sort((a, b) => totals[b] - totals[a]);
  const subjectName = new Map(cat.subjects.map((s) => [s.id, nameIn(t.lang, s)]));
  const bySubject = new Map<string, Record<StudentErrorTypeT, number>>();
  const byTopic = new Map<string, { n: number; types: Record<StudentErrorTypeT, number> }>();
  for (const r of rows) {
    const k = r.studentErrorType as StudentErrorTypeT;
    const sid = r.question.subjectId;
    const s = bySubject.get(sid) ?? countByType([]);
    s[k]++;
    bySubject.set(sid, s);
    const tp = byTopic.get(r.topicId) ?? { n: 0, types: countByType([]) };
    tp.n++;
    tp.types[k]++;
    byTopic.set(r.topicId, tp);
  }
  const topTopics = [...byTopic.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 10);
  const max = Math.max(...types.map((k) => totals[k]));
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("Mistakes by type")} subtitle={t("{n} marked mistakes in total", { n: rows.length })}>
          <ul className="space-y-2 text-sm">
            {types.map((k) => (
              <li key={k}>
                <div className="flex justify-between"><span>{t(STUDENT_ERROR_INFO[k].label)}</span><span className="font-semibold">{totals[k]}</span></div>
                <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-red-400" style={{ width: `${(totals[k] / max) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={t("Topics with the most mistakes")} subtitle={t("And the reason you mark most often there")}>
          <ul className="space-y-1.5 text-sm">
            {topTopics.map(([tid, v]) => {
              const main = STUDENT_ERROR_TYPES.reduce((a, b) => (v.types[b] > v.types[a] ? b : a));
              return (
                <li key={tid} className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-1.5">
                  <Link className="hover:underline" href={`/syllabus/${tid}`}>{cat.topicIn(tid, t.lang)}</Link>
                  <span className="text-slate-500">{v.n} · {t("mostly: {kind}", { kind: t(STUDENT_ERROR_INFO[main].label).toLowerCase() })}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      <Card title={t("By subject")}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500"><tr><th className="py-1 pr-3">{t("Subject")}</th>{types.map((k) => <th key={k} className="pr-3">{t(STUDENT_ERROR_INFO[k].label)}</th>)}</tr></thead>
            <tbody>
              {[...bySubject.entries()].map(([sid, c]) => (
                <tr key={sid} className="border-t border-slate-100"><td className="py-1.5 pr-3">{subjectName.get(sid) ?? sid}</td>{types.map((k) => <td key={k} className="pr-3">{c[k] || "–"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title={t("Latest marked mistakes")}>
        <ul className="divide-y divide-slate-100 text-sm">
          {rows.slice(0, 40).map((r) => (
            <li key={r.id} className="py-2">
              <p className="line-clamp-2">{inLang(t.lang, r.question.stem, r.question.stemHi)}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                <span className="font-medium text-red-700">{t(STUDENT_ERROR_INFO[r.studentErrorType as StudentErrorTypeT].label)}</span>
                {" · "}{cat.topicIn(r.topicId, t.lang)}{" · "}{r.studentTaggedAt?.toLocaleDateString(locale(t.lang))}
                {r.studentErrorNote ? ` · "${r.studentErrorNote}"` : ""}
                {linkResults && <> · <Link className="underline" href={`/results/${r.attemptId}`}>{t("test")}</Link></>}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
