import { testTitle } from "@/lib/labels";
import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { Bar, ResultSubpage } from "@/components/ResultParts";
import { loadResult } from "@/lib/server/result-data";
import { getLang } from "@/lib/server/lang";
import { dateText, tr } from "@/lib/i18n";

export const metadata = { title: "Am I improving? · ExamMentor AI" };

export default async function Progress({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [d, lang] = await Promise.all([loadResult(id), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const pctOf = (score: number | null, max: number | null) => (max ? Math.round(((score ?? 0) / max) * 100) : 0);
  const rows = [
    { id: d.attempt.id, title: testTitle(d.attempt.mockTest, lang), date: d.attempt.submittedAt, p: d.percentage, now: true },
    ...d.previous.map((p) => ({ id: p.id, title: testTitle(p.mockTest, lang), date: p.submittedAt, p: pctOf(p.score, p.maxScore), now: false })),
  ];
  const prev = d.prevPct === null ? null : Math.round(d.prevPct * 100);
  const change = prev === null ? null : d.percentage - prev;

  return (
    <ResultSubpage attemptId={id} slug="progress" lang={lang}>
      <Card>
        {change === null ? (
          <>
            <p className="text-lg font-semibold">{d.previous.length ? t("This is your first test of this kind.", "इस तरह का यह आपका पहला टेस्ट है।") : t("This is your first test.", "यह आपका पहला टेस्ट है।")}</p>
            <p className="text-slate-700">{t("Take a few more tests and this page will show if you are getting better.", "कुछ और टेस्ट दें, फिर यह पेज बताएगा कि आप सुधर रहे हैं या नहीं।")}</p>
          </>
        ) : (
          <>
            <p className="text-lg font-semibold">
              {change > 0
                ? t(`Your score went up from ${prev}% to ${d.percentage}%. Well done!`, `आपके अंक ${prev}% से बढ़कर ${d.percentage}% हो गए। शाबाश!`)
                : change === 0
                  ? t(`Your score stayed the same (${d.percentage}%).`, `आपके अंक पहले जितने ही रहे (${d.percentage}%)।`)
                  : t(`Your score went down from ${prev}% to ${d.percentage}%.`, `आपके अंक ${prev}% से घटकर ${d.percentage}% हो गए।`)}
            </p>
            <p className="text-slate-700">
              {change < 0
                ? t("One bad test is normal. Check \"Why did I lose marks?\" and keep practising.", "एक खराब टेस्ट होना आम बात है। \"मेरे अंक क्यों कटे?\" देखें और अभ्यास जारी रखें।")
                : t("This compares with your last test of the same kind.", "यह आपके पिछले इसी तरह के टेस्ट से तुलना है।")}
            </p>
          </>
        )}
        <p className="mt-2 text-xs text-slate-500">{t("You are only compared with your own old tests, never with other students.", "आपकी तुलना केवल आपके अपने पुराने टेस्ट से होती है, दूसरे छात्रों से नहीं।")}</p>
      </Card>

      <Card title={t("Your recent tests", "आपके हाल के टेस्ट")} subtitle={t("Newest first", "सबसे नया पहले")}>
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  {r.now ? <span className="font-semibold">{r.title}</span> : <Link className="underline" href={`/results/${r.id}`}>{r.title}</Link>}{" "}
                  <span className="text-slate-500">({dateText(lang, r.date, { day: "numeric", month: "short", year: "numeric" })})</span> {r.now && <Badge tone="blue">{t("This test", "यह टेस्ट")}</Badge>}
                </span>
                <span className="font-semibold">{r.p}%</span>
              </div>
              <Bar value={r.p} tone={r.now ? "blue" : "gray"} />
            </li>
          ))}
        </ul>
      </Card>
    </ResultSubpage>
  );
}
