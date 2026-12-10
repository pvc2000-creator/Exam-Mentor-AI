import Link from "next/link";
import { Card } from "@/components/ui";
import { ResultSubpage } from "@/components/ResultParts";
import { StartMockButton } from "@/components/StartMockButton";
import { loadResult } from "@/lib/server/result-data";
import { prisma } from "@/lib/server/db";
import { SLOT_WORDS } from "@/lib/result-words";

export const metadata = { title: "What should I do next? · ExamMentor AI" };

export default async function Next({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadResult(id);
  const recs = await prisma.recommendation.findMany({ where: { userId: d.user.id, attemptId: id }, orderBy: { priority: "desc" }, take: 4 });
  const slotCounts = new Map<string, number>();
  for (const q of d.attempt.mockTest.questions) slotCounts.set(q.slotCategory, (slotCounts.get(q.slotCategory) ?? 0) + 1);
  const shortages = (d.attempt.mockTest.shortages ?? []) as Array<{ topicId: string; note: string }>;

  return (
    <ResultSubpage attemptId={id} slug="next">
      <Card className="border-brand-200 bg-brand-50">
        <p className="text-lg font-semibold">Best next step: take your next practice test</p>
        <p className="mb-3 text-slate-700">It is made from this test: more questions from your weak topics, your old mistakes asked again, and a few from strong topics so you don&apos;t forget them.</p>
        <StartMockButton type="ADAPTIVE_WEAKNESS" label="Start my next practice test" className="btn-primary px-5 py-3 text-base" />
      </Card>

      {recs.length > 0 && (
        <Card title="Your to-do list" subtitle="Most important first">
          <ol className="space-y-3">
            {recs.map((r, i) => (
              <li key={r.id} className="flex gap-3 rounded-lg border border-slate-200 p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">{i + 1}</span>
                <span>
                  <span className="block font-semibold">{r.title}</span>
                  <span className="block text-sm text-slate-600">{r.reason}</span>
                </span>
              </li>
            ))}
          </ol>
          <Link href="/plan" className="mt-3 inline-block font-semibold text-brand-700 underline">See my full study plan →</Link>
        </Card>
      )}

      <Card title="How was this test made?" subtitle="The app does not pick questions at random. This is why each group of questions was in your test.">
        <ul className="space-y-1.5 text-sm">
          {[...slotCounts.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => (
            <li key={k} className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span>{SLOT_WORDS[k] ?? k}</span>
              <span className="font-semibold">{v} {v === 1 ? "question" : "questions"}</span>
            </li>
          ))}
        </ul>
        {shortages.length > 0 && (
          <p className="mt-3 text-xs text-amber-800">
            Our question bank had too few questions for: {shortages.map((s) => d.cat.topicName.get(s.topicId) ?? s.topicId).join(", ")}. Other questions were used instead.
          </p>
        )}
      </Card>
    </ResultSubpage>
  );
}
