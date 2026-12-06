import { notFound } from "next/navigation";
import { prisma } from "@/lib/server/db";
import { Card, PageHeader } from "@/components/ui";
import { ErrorLogView } from "@/components/ErrorLogView";
import { MOCK_TYPE_LABEL } from "@/lib/labels";

export const metadata = { title: "Student · Admin · ExamMentor AI" };

export default async function AdminStudent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await prisma.user.findFirst({
    where: { id, role: "STUDENT" },
    select: { name: true, attempts: { where: { status: { not: "IN_PROGRESS" } }, orderBy: { submittedAt: "desc" }, take: 30, select: { id: true, score: true, maxScore: true, correctCount: true, incorrectCount: true, unansweredCount: true, submittedAt: true, reviewCompletedAt: true, mockTest: { select: { type: true, title: true } } } } },
  });
  if (!s) notFound();
  return (
    <div className="space-y-6">
      <PageHeader title={s.name} subtitle="Test history and the error types this student marked." />
      <Card title="Tests">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500"><tr><th className="py-1">Date</th><th>Test</th><th>Score</th><th>Correct / wrong / blank</th><th>Review</th></tr></thead>
            <tbody>
              {s.attempts.map((a) => (
                <tr key={a.id} className="border-t border-slate-100">
                  <td className="py-1.5">{a.submittedAt?.toLocaleString("en-IN")}</td>
                  <td>{MOCK_TYPE_LABEL[a.mockTest.type]}</td>
                  <td>{a.score}/{a.maxScore}</td>
                  <td>{a.correctCount} / {a.incorrectCount} / {a.unansweredCount}</td>
                  <td>{a.reviewCompletedAt ? "done" : "pending"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <ErrorLogView userId={id} linkResults={false} />
    </div>
  );
}
