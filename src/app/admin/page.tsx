import Link from "next/link";
import { prisma } from "@/lib/server/db";
import { newReviewCount, reviewSummary } from "@/lib/server/app-reviews";
import { dataQuality } from "@/lib/server/admin";
import { Card, PageHeader, Stat } from "@/components/ui";

export const metadata = { title: "Admin · ExamMentor AI" };

export default async function AdminHome() {
  const [q, students, attempts, audit, newReviews, reviews] = await Promise.all([
    dataQuality(),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.attempt.count({ where: { status: { not: "IN_PROGRESS" } } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 15, include: { user: { select: { name: true } } } }),
    newReviewCount(),
    reviewSummary(),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader title="Administration" subtitle={`Active syllabus configuration ${q.version} (${q.verification.replace(/_/g, " ").toLowerCase()}). Student answers are not shown here; only aggregate counts.`} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Stat label="Verified" value={q.totals.VERIFIED ?? 0} />
        <Stat label="Provisional" value={q.totals.PROVISIONAL ?? 0} />
        <Stat label="Pending review" value={q.totals.PENDING_REVIEW ?? 0} />
        <Stat label="Student accounts" value={students} />
        <Stat label="Completed tests" value={attempts} />
      </div>
      <Link href="/admin/reviews" className={`flex flex-wrap items-center gap-3 rounded-2xl p-4 font-semibold ${newReviews ? "bg-pink-50 text-pink-800" : "bg-slate-50 text-slate-700"}`}>
        <span aria-hidden>{newReviews ? "🔔" : "⭐"}</span>
        {newReviews ? `${newReviews} new student ${newReviews === 1 ? "review" : "reviews"}. Open them →` : `Student reviews: ${reviews.total}${reviews.total ? `, average ${reviews.average.toFixed(1)} / 5 stars` : ""}. Open →`}
      </Link>
      <Card title="Recent admin activity">
        <ul className="divide-y divide-slate-100 text-sm">
          {audit.map((a) => <li key={a.id} className="py-1.5"><span className="text-slate-500">{a.createdAt.toISOString().replace("T", " ").slice(0, 16)}</span> · {a.user?.name ?? "system"} · {a.action.replace(/_/g, " ").toLowerCase()} {a.target ? <code className="text-xs">{a.target}</code> : null}</li>)}
          {audit.length === 0 && <li className="muted py-1.5">No activity yet.</li>}
        </ul>
      </Card>
    </div>
  );
}
