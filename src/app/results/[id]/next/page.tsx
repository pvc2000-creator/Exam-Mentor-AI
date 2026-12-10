import Link from "next/link";
import { Card } from "@/components/ui";
import { ResultSubpage } from "@/components/ResultParts";
import { StartMockButton } from "@/components/StartMockButton";
import { loadResult } from "@/lib/server/result-data";
import { prisma } from "@/lib/server/db";
import { MISTAKE_WORDS, SLOT_WORDS, TODO_HOW } from "@/lib/result-words";
import type { StudentErrorTypeT } from "@/lib/engine/student-errors";

export const metadata = { title: "What should I do next? · ExamMentor AI" };

export default async function Next({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadResult(id);
  // Recommendations are refreshed after the test and again after the review; show only the latest set, once each.
  const latest = await prisma.recommendation.findFirst({ where: { userId: d.user.id, attemptId: id }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  const all = latest ? await prisma.recommendation.findMany({ where: { userId: d.user.id, attemptId: id, createdAt: latest.createdAt }, orderBy: { priority: "desc" } }) : [];
  const seen = new Set<string>();
  const recs = all.filter((r) => (seen.has(r.title) ? false : (seen.add(r.title), true))).slice(0, 4);
  const howFor = (r: (typeof recs)[number]) =>
    r.kind === "FIX_ERROR_TYPE" && r.nodeId && r.nodeId in MISTAKE_WORDS ? MISTAKE_WORDS[r.nodeId as StudentErrorTypeT].fix : TODO_HOW[r.kind] ?? [];
  const topicLink = (r: (typeof recs)[number]) => (r.nodeId && d.cat.topicName.has(r.nodeId) ? `/syllabus/${r.nodeId}` : null);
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
                <span className="flex-1 space-y-2">
                  <span className="block font-semibold">{r.title}</span>
                  <span className="block text-sm text-slate-700"><strong>Why:</strong> {r.reason}</span>
                  {howFor(r).length > 0 && (
                    <span className="block rounded-lg bg-slate-50 p-2.5 text-sm text-slate-700">
                      <strong>How to do it:</strong>
                      <ol className="mt-1 list-decimal space-y-0.5 pl-5">{howFor(r).map((h) => <li key={h}>{h}</li>)}</ol>
                    </span>
                  )}
                  {topicLink(r) && <Link href={topicLink(r)!} className="btn-secondary px-3 py-1.5">Open this topic</Link>}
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
