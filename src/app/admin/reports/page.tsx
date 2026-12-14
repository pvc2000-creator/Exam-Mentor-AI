import Link from "next/link";
import { prisma } from "@/lib/server/db";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { HOLD_AFTER_REPORTS, REPORT_LABEL, type ReportReason } from "@/lib/server/reports";
import type { QuestionOption } from "@/lib/questions/types";
import { resolveReportsAction } from "./actions";

export const metadata = { title: "Reported questions · Admin" };
export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const open = await prisma.questionReport.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "desc" },
    take: 500,
    include: { question: { select: { id: true, stem: true, stemHi: true, options: true, correctOption: true, verificationStatus: true, topic: { select: { name: true } } } }, user: { select: { name: true } } },
  });
  const byQ = new Map<string, typeof open>();
  for (const r of open) byQ.set(r.questionId, [...(byQ.get(r.questionId) ?? []), r]);
  const groups = [...byQ.values()].sort((a, b) => b.length - a.length);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Reported questions"
        subtitle={`Questions students reported during a test, most reports first. A question reported by ${HOLD_AFTER_REPORTS} or more students is taken out of mocks until you fix it in the review queue.`}
      />
      {groups.length === 0 ? (
        <Empty title="No open reports" />
      ) : (
        groups.map((rs) => {
          const q = rs[0].question;
          const opts = q.options as unknown as QuestionOption[];
          return (
            <Card key={q.id}>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                <Badge tone="red">{rs.length} {rs.length === 1 ? "report" : "reports"}</Badge>
                <Badge tone={q.verificationStatus === "PENDING_REVIEW" ? "amber" : "gray"}>{q.verificationStatus === "PENDING_REVIEW" ? "Out of mocks" : "Still in mocks"}</Badge>
                <span>{q.topic.name}</span>
                <code className="text-slate-400">{q.id}</code>
              </div>
              <p className="font-medium">{q.stem}</p>
              {q.stemHi && <p className="text-sm text-slate-600">{q.stemHi}</p>}
              <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                {opts.map((o) => <li key={o.key} className={o.key === q.correctOption ? "font-semibold text-emerald-700" : ""}>{o.key}. {o.text}{o.key === q.correctOption ? " ✓" : ""}</li>)}
              </ol>
              <ul className="mt-3 space-y-1.5 rounded-2xl bg-slate-50 p-3 text-sm">
                {rs.map((r) => (
                  <li key={r.id}>
                    <strong>{REPORT_LABEL[r.reason as ReportReason] ?? r.reason}</strong>
                    {r.note && <span className="text-slate-700">: “{r.note}”</span>}
                    <span className="text-xs text-slate-500"> · {r.user?.name ?? "deleted account"} · {r.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/admin/questions?status=${q.verificationStatus}&q=${encodeURIComponent(q.stem.slice(0, 60))}`} className="btn-primary">Fix in review queue</Link>
                <form action={resolveReportsAction}>
                  <input type="hidden" name="questionId" value={q.id} />
                  <input type="hidden" name="status" value="FIXED" />
                  <button className="btn-secondary" type="submit">Mark as fixed</button>
                </form>
                <form action={resolveReportsAction}>
                  <input type="hidden" name="questionId" value={q.id} />
                  <input type="hidden" name="status" value="DISMISSED" />
                  <button className="btn-secondary" type="submit">Question is fine</button>
                </form>
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}
