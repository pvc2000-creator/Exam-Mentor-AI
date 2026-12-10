import { testTitle } from "@/lib/labels";
import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { Bar, ResultSubpage } from "@/components/ResultParts";
import { loadResult } from "@/lib/server/result-data";

export const metadata = { title: "Am I improving? · ExamMentor AI" };

export default async function Progress({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadResult(id);
  const pctOf = (score: number | null, max: number | null) => (max ? Math.round(((score ?? 0) / max) * 100) : 0);
  const rows = [
    { id: d.attempt.id, title: testTitle(d.attempt.mockTest), date: d.attempt.submittedAt, p: d.percentage, now: true },
    ...d.previous.map((p) => ({ id: p.id, title: testTitle(p.mockTest), date: p.submittedAt, p: pctOf(p.score, p.maxScore), now: false })),
  ];
  const prev = d.prevPct === null ? null : Math.round(d.prevPct * 100);
  const change = prev === null ? null : d.percentage - prev;

  return (
    <ResultSubpage attemptId={id} slug="progress">
      <Card>
        {change === null ? (
          <>
            <p className="text-lg font-semibold">{d.previous.length ? "This is your first test of this kind." : "This is your first test."}</p>
            <p className="text-slate-700">Take a few more tests and this page will show if you are getting better.</p>
          </>
        ) : (
          <>
            <p className="text-lg font-semibold">
              {change > 0 ? `Your score went up from ${prev}% to ${d.percentage}%. Well done!` : change === 0 ? `Your score stayed the same (${d.percentage}%).` : `Your score went down from ${prev}% to ${d.percentage}%.`}
            </p>
            <p className="text-slate-700">
              {change < 0 ? "One bad test is normal. Check \"Why did I lose marks?\" and keep practising." : "This compares with your last test of the same kind."}
            </p>
          </>
        )}
        <p className="mt-2 text-xs text-slate-500">You are only compared with your own old tests, never with other students.</p>
      </Card>

      <Card title="Your recent tests" subtitle="Newest first">
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  {r.now ? <span className="font-semibold">{r.title}</span> : <Link className="underline" href={`/results/${r.id}`}>{r.title}</Link>}{" "}
                  <span className="text-slate-500">({r.date?.toLocaleDateString("en-IN")})</span> {r.now && <Badge tone="blue">This test</Badge>}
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
