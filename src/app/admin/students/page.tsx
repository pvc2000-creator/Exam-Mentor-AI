import Link from "next/link";
import { prisma } from "@/lib/server/db";
import { Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Students · Admin · ExamMentor AI" };

export default async function AdminStudents() {
  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { id: true, name: true, createdAt: true, attempts: { where: { status: { not: "IN_PROGRESS" } }, orderBy: { submittedAt: "desc" }, select: { score: true, maxScore: true, submittedAt: true, reviewCompletedAt: true } } },
  });
  const tagged = await prisma.response.groupBy({ by: ["userId"], where: { studentErrorType: { not: null } }, _count: { _all: true } });
  const tagMap = new Map(tagged.map((t) => [t.userId, t._count._all]));
  return (
    <div className="space-y-6">
      <PageHeader title="Students" subtitle="Progress and error logs. Names only; email addresses are not shown here." />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500"><tr><th className="py-1">Student</th><th>Tests</th><th>Last score</th><th>Last test</th><th>Marked mistakes</th><th>Review pending</th></tr></thead>
            <tbody>
              {students.map((s) => {
                const last = s.attempts[0];
                const pending = s.attempts.filter((a) => !a.reviewCompletedAt).length;
                return (
                  <tr key={s.id} className="border-t border-slate-100">
                    <td className="py-1.5"><Link className="font-medium hover:underline" href={`/admin/students/${s.id}`}>{s.name}</Link></td>
                    <td>{s.attempts.length}</td>
                    <td>{last?.maxScore ? `${last.score}/${last.maxScore} (${Math.round(((last.score ?? 0) / last.maxScore) * 100)}%)` : "–"}</td>
                    <td>{last?.submittedAt?.toLocaleDateString("en-IN") ?? "–"}</td>
                    <td>{tagMap.get(s.id) ?? 0}</td>
                    <td>{pending || "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
