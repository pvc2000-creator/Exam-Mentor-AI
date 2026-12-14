import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { Bar, ResultSubpage } from "@/components/ResultParts";
import { loadResult } from "@/lib/server/result-data";
import { strengthWord } from "@/lib/result-words";
import type { Breakdown } from "@/lib/engine/scoring";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Marks in each subject · ExamMentor AI" };

const total = (b: Breakdown) => b.correct + b.incorrect + b.unanswered;
const share = (b: Breakdown) => (total(b) ? b.correct / total(b) : null);

export default async function Subjects({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [d, lang] = await Promise.all([loadResult(id), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const subjects = Object.entries(d.summary.bySubject ?? {});
  const topics = Object.entries(d.summary.byTopic ?? {});

  return (
    <ResultSubpage attemptId={id} slug="subjects" lang={lang}>
      <Card>
        <p className="text-sm text-slate-700">
          <strong>{t("How to read this:", "इसे कैसे पढ़ें:")}</strong>{" "}
          {t("each bar shows how many questions you got right in that subject.", "हर पट्टी दिखाती है कि उस विषय में आपके कितने प्रश्न सही हुए।")}
          <span className="ml-1">
            {t(
              "Strong = 75% or more right. Okay = 50% to 74%. Needs work = 30% to 49%. Weak = below 30%.",
              "मज़बूत = 75% या ज़्यादा सही। ठीक-ठाक = 50% से 74%। मेहनत चाहिए = 30% से 49%। कमज़ोर = 30% से कम।",
            )}
          </span>
        </p>
      </Card>

      {subjects.map(([sid, b]) => {
        const s = strengthWord(share(b), lang);
        const subjectTopics = topics
          .filter(([tid]) => d.cat.topicSubject.get(tid) === sid)
          .sort((x, y) => (share(x[1]) ?? -1) - (share(y[1]) ?? -1));
        return (
          <Card key={sid} title={d.cat.subjectLabel(sid, lang)} action={<Badge tone={s.tone}>{s.text}</Badge>}>
            <div className="space-y-1">
              <p className="text-sm text-slate-700">
                <strong className="text-lg text-slate-900">{b.score} / {b.maxScore}</strong>{" "}
                {t(
                  `marks · ${b.correct} right, ${b.incorrect} wrong${b.unanswered ? `, ${b.unanswered} left blank` : ""}`,
                  `अंक · ${b.correct} सही, ${b.incorrect} गलत${b.unanswered ? `, ${b.unanswered} खाली` : ""}`,
                )}
              </p>
              <Bar value={(share(b) ?? 0) * 100} tone={s.tone} />
            </div>
            {subjectTopics.length > 0 && (
              <details className="mt-4 rounded-lg border border-slate-200" open={subjectTopics.some(([, x]) => (share(x) ?? 0) < 0.5)}>
                <summary className="cursor-pointer p-3 text-sm font-semibold text-brand-700">
                  {t(`Show topics (${subjectTopics.length}), weakest first`, `टॉपिक देखें (${subjectTopics.length}), सबसे कमज़ोर पहले`)}
                </summary>
                <ul className="divide-y divide-slate-100 border-t border-slate-100">
                  {subjectTopics.map(([tid, x]) => {
                    const ts = strengthWord(share(x), lang);
                    const n = total(x);
                    return (
                      <li key={tid} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                        <span className="flex-1">
                          <span className="block font-medium">{d.cat.topicLabel(tid, lang)}</span>
                          <span className="text-slate-500">
                            {t(`${x.correct} of ${n} right`, `${n} में से ${x.correct} सही`)}
                            {n < 3 && t(` · only ${n} ${n === 1 ? "question" : "questions"}, so this is just a first look`, ` · केवल ${n} प्रश्न, इसलिए यह अभी शुरुआती झलक है`)}
                          </span>
                        </span>
                        <Badge tone={ts.tone}>{ts.text}</Badge>
                        {(share(x) ?? 0) < 0.75 && <Link className="btn-secondary px-3 py-1.5" href={`/syllabus/${tid}`}>{t("Study this topic", "यह टॉपिक पढ़ें")}</Link>}
                      </li>
                    );
                  })}
                </ul>
              </details>
            )}
          </Card>
        );
      })}
      {subjects.length === 0 && <Card><p className="muted">{t("No subject marks for this test.", "इस टेस्ट के विषय-वार अंक नहीं हैं।")}</p></Card>}
    </ResultSubpage>
  );
}
