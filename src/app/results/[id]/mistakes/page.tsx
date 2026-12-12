import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { Bar, ExplainBox, ResultSubpage } from "@/components/ResultParts";
import { loadResult } from "@/lib/server/result-data";
import { MISTAKE_WORDS, PATTERN_WORDS, patternStrength } from "@/lib/result-words";
import { STUDENT_ERROR_INFO } from "@/lib/engine/student-errors";

export const metadata = { title: "Why did I lose marks? · ExamMentor AI" };

export default async function Mistakes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadResult(id);
  const blanks = d.attempt.unansweredCount ?? 0;
  // The app's own reading, for patterns the student's tags do not already cover (mainly blank answers).
  const appPatterns = (d.summary.errorPatterns ?? []).filter((p) => p.category !== "UNCLASSIFIED");

  return (
    <ResultSubpage attemptId={id} slug="mistakes">
      {d.taggedTotal === 0 && blanks === 0 ? (
        <Card><p className="text-lg font-semibold">You made no mistakes in this test. Excellent!</p></Card>
      ) : null}

      {d.mistakeOrder.length > 1 && (
        <Card title="Your mistakes" subtitle="This comes from what you chose when you checked each wrong answer. Biggest problem first.">
          <ul className="space-y-1.5">
            {d.mistakeOrder.map((t) => (
              <li key={t} className="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm">
                <span className="font-medium">{MISTAKE_WORDS[t].name}</span>
                <span className="text-slate-600">{d.mistakes[t]} {d.mistakes[t] === 1 ? "question" : "questions"}</span>
                <span className="col-span-2"><Bar value={(d.mistakes[t] / d.taggedTotal) * 100} tone="red" /></span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {d.mistakeOrder.map((t, i) => (
        <Card
          key={t}
          title={<>{i === 0 && <Badge tone="red">Fix this first</Badge>} {MISTAKE_WORDS[t].name}</>}
          subtitle={`${STUDENT_ERROR_INFO[t].labelHi} · ${d.mistakes[t]} of your ${d.taggedTotal} wrong answers`}
        >
          <ExplainBox {...MISTAKE_WORDS[t]} tone={i === 0 ? "amber" : "slate"} />
        </Card>
      ))}

      {blanks > 0 && (
        <Card title={`Left blank: ${blanks} ${blanks === 1 ? "question" : "questions"}`}>
          <ExplainBox
            means="You did not choose any answer for these questions, so they got 0 marks."
            why="Usually time ran out, or the question looked too hard and you moved on."
            fix={
              d.negativeMarking
                ? ["Answer the questions you are fairly sure about.", "Don't get stuck on one question. Move on and come back at the end."]
                : ["No marks are cut for a wrong answer in this exam, so never leave a question blank.", "If you don't know, remove the answers you know are wrong and guess from the rest.", "Keep the last 5 minutes to fill in any blanks."]
            }
          />
        </Card>
      )}

      {appPatterns.length > 0 && (
        <Card title="What the app noticed" subtitle="The app also looks at your time and your chosen answer to guess the reason. This is a second opinion; your own choice above matters more.">
          <ul className="space-y-3">
            {appPatterns.map((p) => {
              const w = PATTERN_WORDS[p.category];
              const s = patternStrength(p.status);
              return (
                <li key={p.category} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{w.name}</span>
                    <span className="flex items-center gap-2"><span className="text-slate-500">{p.count} {p.count === 1 ? "time" : "times"}</span><Badge tone={s.tone}>{s.text}</Badge></span>
                  </div>
                  <p className="mt-1 text-slate-700">{w.means} <span className="text-slate-500">Why the app thinks so: {w.why}</span></p>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-slate-500">&quot;Seen a little, not sure yet&quot; means it happened only once or twice, so it may not be a real habit yet.</p>
        </Card>
      )}

      <div className="flex flex-wrap gap-3">
        <Link href="/errors" className="btn-secondary">See mistakes from all my tests</Link>
      </div>
    </ResultSubpage>
  );
}
