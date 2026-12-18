import Link from "next/link";
import { errorLog, isAutoTagged } from "@/lib/server/review";
import { topicCatalog } from "@/lib/server/queries";
import { Card, Empty } from "@/components/ui";
import { STUDENT_ERROR_INFO, STUDENT_ERROR_TYPES, countByType, type StudentErrorTypeT } from "@/lib/engine/student-errors";
import { dateText, pick, tr, type Lang } from "@/lib/i18n";

/** The student's own error log: counts by type, by subject and by topic, and the latest tagged mistakes. */
export async function ErrorLogView({ userId, linkResults = true, lang = "EN" }: { userId: string; linkResults?: boolean; lang?: Lang }) {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const label = (k: StudentErrorTypeT) => (lang === "HI" ? STUDENT_ERROR_INFO[k].labelHi : STUDENT_ERROR_INFO[k].label);
  const [rows, cat] = await Promise.all([errorLog(userId), topicCatalog()]);
  if (!rows.length)
    return <Empty title={t("No mistakes marked yet", "अभी कोई गलती दर्ज नहीं")}>{t("After each test, tag why a wrong answer went wrong (or let the app guess). They are collected here.", "हर टेस्ट के बाद गलत उत्तर का कारण चुनें (या ऐप को अनुमान लगाने दें)। वे सब यहाँ जमा होते हैं।")}</Empty>;
  const totals = countByType(rows);
  const types = STUDENT_ERROR_TYPES.filter((t) => totals[t] > 0).sort((a, b) => totals[b] - totals[a]);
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
        <Card title={t("Mistakes by type", "गलतियाँ, कारण के हिसाब से")} subtitle={t(`${rows.length} marked mistakes in total`, `कुल ${rows.length} दर्ज गलतियाँ`)}>
          <ul className="space-y-2 text-sm">
            {types.map((k) => (
              <li key={k}>
                <div className="flex justify-between"><span>{label(k)}</span><span className="font-semibold">{totals[k]}</span></div>
                <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-red-400" style={{ width: `${(totals[k] / max) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={t("Topics with the most mistakes", "सबसे ज़्यादा गलतियों वाले टॉपिक")} subtitle={t("And the reason you mark most often there", "और वहाँ आप सबसे ज़्यादा कौन-सा कारण चुनते हैं")}>
          <ul className="space-y-1.5 text-sm">
            {topTopics.map(([tid, v]) => {
              const main = STUDENT_ERROR_TYPES.reduce((a, b) => (v.types[b] > v.types[a] ? b : a));
              return (
                <li key={tid} className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-1.5">
                  <Link className="hover:underline" href={`/syllabus/${tid}`}>{cat.topicLabel(tid, lang)}</Link>
                  <span className="text-slate-500">{v.n} · {t(`mostly ${STUDENT_ERROR_INFO[main].label.toLowerCase()}`, `ज़्यादातर: ${STUDENT_ERROR_INFO[main].labelHi}`)}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      <Card title={t("By subject", "विषय के हिसाब से")}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500"><tr><th className="py-1 pr-3">{t("Subject", "विषय")}</th>{types.map((k) => <th key={k} className="pr-3">{label(k)}</th>)}</tr></thead>
            <tbody>
              {[...bySubject.entries()].map(([sid, c]) => (
                <tr key={sid} className="border-t border-slate-100"><td className="py-1.5 pr-3">{cat.subjectLabel(sid, lang)}</td>{types.map((k) => <td key={k} className="pr-3">{c[k] || "–"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title={t("Latest marked mistakes", "हाल की दर्ज गलतियाँ")}>
        <ul className="divide-y divide-slate-100 text-sm">
          {rows.slice(0, 40).map((r) => (
            <li key={r.id} className="py-2">
              <p className="line-clamp-2">{pick(lang, r.question.stem, r.question.stemHi)}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                <span className="font-medium text-red-700">{label(r.studentErrorType as StudentErrorTypeT)}</span>
                {isAutoTagged(r.errorEvidence) && <span className="ml-1 rounded bg-violet-100 px-1 text-[10px] font-semibold text-violet-700">{t("AI guess", "AI अनुमान")}</span>}
                {" · "}{cat.topicLabel(r.topicId, lang)}{" · "}{dateText(lang, r.studentTaggedAt, { day: "numeric", month: "short" })}
                {r.studentErrorNote ? ` · "${r.studentErrorNote}"` : ""}
                {linkResults && <> · <Link className="underline" href={`/results/${r.attemptId}`}>{t("test", "टेस्ट")}</Link></>}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
