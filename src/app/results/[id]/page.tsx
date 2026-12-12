import { testTitle } from "@/lib/labels";
import Link from "next/link";
import { Badge } from "@/components/ui";
import { StartMockButton } from "@/components/StartMockButton";
import { Bar, SectionButtons } from "@/components/ResultParts";
import { loadResult } from "@/lib/server/result-data";
import { MISTAKE_WORDS, SPEED_WORDS, scoreVerdict, strengthWord } from "@/lib/result-words";
import { STUDENT_ERROR_INFO } from "@/lib/engine/student-errors";

export const metadata = { title: "My result · ExamMentor AI" };

export default async function Results({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadResult(id);
  const { attempt } = d;
  const verdict = scoreVerdict(d.percentage);
  const usedMin = Math.floor((attempt.timeSpentSec ?? 0) / 60);
  const totalMin = Math.round(attempt.mockTest.durationSec / 60);
  const prevScore = d.sameType ? d.sameType.score ?? 0 : null;
  const diff = prevScore === null ? null : (attempt.score ?? 0) - prevScore;
  const top = d.mistakeOrder[0];
  const blanks = attempt.unansweredCount ?? 0;
  // Blank answers are the bigger problem when there are more of them than wrong answers.
  const blanksFirst = blanks >= 3 && blanks > d.taggedTotal;
  const subjects = Object.entries(d.summary.bySubject ?? {}).map(([sid, b]) => {
    const n = b.correct + b.incorrect + b.unanswered;
    return { sid, name: d.cat.subjects.find((x) => x.id === sid)?.name ?? sid, b, share: n ? b.correct / n : null };
  });
  const ranked = subjects.filter((x) => x.share !== null).sort((a, b) => (b.share ?? 0) - (a.share ?? 0));
  const best = ranked.length > 1 ? ranked[0] : null;
  const worst = ranked.length > 1 ? ranked[ranked.length - 1] : null;
  const speedIssue = (["fastWrong", "slowRight", "slowWrong"] as const).filter((k) => d.speed[k] > 0).sort((a, b) => d.speed[b] - d.speed[a])[0];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <p className="text-sm font-medium text-slate-500">Your result</p>
        <h1 className="h1">{testTitle(attempt.mockTest)}</h1>
        <p className="muted mt-1">
          {attempt.submittedAt?.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
          {attempt.status === "AUTO_SUBMITTED" && " · Time finished, so the test was submitted for you"}
        </p>
      </div>

      {/* 1. The score, in one look. */}
      <section className="card space-y-4" aria-label="Your score">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-500">Your marks</p>
            <p className="text-5xl font-extrabold text-slate-900">
              {attempt.score}<span className="text-2xl font-semibold text-slate-400"> / {attempt.maxScore}</span>
            </p>
          </div>
          <Badge tone={verdict.tone}>{d.percentage}%</Badge>
        </div>
        <Bar value={d.percentage} tone={verdict.tone} />
        <div>
          <p className="text-lg font-semibold text-slate-900">{verdict.title}</p>
          <p className="text-slate-700">{verdict.line}</p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-emerald-50 p-3"><p className="text-2xl font-bold text-emerald-800">{attempt.correctCount}</p><p className="text-sm text-emerald-900">✓ Right</p></div>
          <div className="rounded-lg bg-red-50 p-3"><p className="text-2xl font-bold text-red-700">{attempt.incorrectCount}</p><p className="text-sm text-red-900">✗ Wrong</p></div>
          <div className="rounded-lg bg-slate-100 p-3"><p className="text-2xl font-bold text-slate-700">{attempt.unansweredCount}</p><p className="text-sm text-slate-700">Left blank</p></div>
        </div>
        <p className="text-sm text-slate-600">⏱️ You used {usedMin < 1 ? "less than 1" : usedMin} of {totalMin} minutes.</p>
        {diff !== null && (
          <p className="text-sm text-slate-700">
            {diff > 0 ? `📈 ${diff} more marks than your last test like this. Well done!` : diff === 0 ? "Same marks as your last test like this." : `📉 ${-diff} fewer marks than your last test like this. Don't worry, look at "Why did I lose marks?" below.`}
          </p>
        )}
        <p className="text-xs text-slate-500">These are practice levels to guide you, not the official cut-off.</p>
      </section>

      {/* 2. The one thing to fix. */}
      <section className="card space-y-2" aria-label="Your biggest problem">
        {blanksFirst ? (
          <>
            <p className="text-sm font-medium text-slate-500">Your biggest problem in this test</p>
            <p className="text-lg font-semibold text-slate-900">You left {blanks} questions blank <span className="font-normal text-slate-500">(प्रश्न छोड़ दिए)</span></p>
            <p className="text-slate-700">
              A blank question always gets 0 marks.{" "}
              {d.negativeMarking ? "Answer the ones you are fairly sure about." : "In this exam no marks are cut for a wrong answer, so a guess can only help you."}
            </p>
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              <strong>Try this:</strong> {d.negativeMarking ? "Don't get stuck on one question. Move on, and come back to it at the end." : "Never leave a question blank. If you don't know, cut out the answers you know are wrong and pick from the rest."}
            </p>
            {top && <p className="text-sm text-slate-700">Also: {d.mistakes[top]} of your wrong answers were &quot;{MISTAKE_WORDS[top].name.toLowerCase()}&quot;.</p>}
            <Link href={`/results/${attempt.id}/mistakes`} className="inline-block font-semibold text-brand-700 underline">Understand all my mistakes →</Link>
          </>
        ) : top ? (
          <>
            <p className="text-sm font-medium text-slate-500">Your biggest problem in this test</p>
            <p className="text-lg font-semibold text-slate-900">
              {MISTAKE_WORDS[top].name} <span className="font-normal text-slate-500">({STUDENT_ERROR_INFO[top].labelHi})</span>
            </p>
            <p className="text-slate-700">
              {d.mistakes[top]} of your {d.taggedTotal} wrong answers were like this. {MISTAKE_WORDS[top].means}
            </p>
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><strong>Try this:</strong> {MISTAKE_WORDS[top].fix[0]}</p>
            <Link href={`/results/${attempt.id}/mistakes`} className="inline-block font-semibold text-brand-700 underline">Understand all my mistakes →</Link>
          </>
        ) : blanks > 0 ? (
          <>
            <p className="text-lg font-semibold text-slate-900">No wrong answers, but {blanks} left blank</p>
            <p className="text-slate-700">
              {d.negativeMarking
                ? "Blank questions get no marks. Try to answer the ones you are fairly sure about."
                : "No marks are cut for a wrong answer in this exam, so never leave a question blank. If you don't know, make your best guess."}
            </p>
          </>
        ) : (
          <>
            <p className="text-lg font-semibold text-slate-900">No mistakes in this test. Excellent!</p>
            <p className="text-slate-700">Try a longer or harder test next to keep improving.</p>
          </>
        )}
      </section>

      {/* 3. A short look at subjects and speed, with the full detail one tap away. */}
      {subjects.length > 0 && (
        <section className="card space-y-4" aria-label="At a glance">
          <div>
            <h2 className="h2">At a glance</h2>
            <p className="muted">How you did in each subject.</p>
          </div>
          <ul className="space-y-3">
            {subjects.map((x) => {
              const w = strengthWord(x.share);
              return (
                <li key={x.sid} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-800">{x.name}</span>
                    <span className="flex items-center gap-2"><span className="text-slate-600">{x.b.correct} of {x.b.correct + x.b.incorrect + x.b.unanswered} right</span><Badge tone={w.tone}>{w.text}</Badge></span>
                  </div>
                  <Bar value={(x.share ?? 0) * 100} tone={w.tone} />
                </li>
              );
            })}
          </ul>
          <div className="grid gap-2 sm:grid-cols-2">
            {best && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"><strong>👍 Good news:</strong> {best.name} is your best subject in this test.</p>}
            {worst && worst.sid !== best?.sid && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-900"><strong>📌 Needs most work:</strong> {worst.name}. Spend more of your study time here.</p>}
            {speedIssue && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 sm:col-span-2"><strong>⏱️ Speed:</strong> {d.speed[speedIssue]} {d.speed[speedIssue] === 1 ? "answer was" : "answers were"} &quot;{SPEED_WORDS[speedIssue].name.toLowerCase()}&quot;. {SPEED_WORDS[speedIssue].fix}</p>}
          </div>
          <Link href={`/results/${attempt.id}/subjects`} className="inline-block font-semibold text-brand-700 underline">See every topic →</Link>
        </section>
      )}

      {/* 4. One clear next step. */}
      <section className="card space-y-3 border-brand-200 bg-brand-50" aria-label="Next step">
        <p className="text-lg font-semibold text-slate-900">Ready for your next step?</p>
        <p className="text-slate-700">Your next practice test is made from the mistakes in this test, so you practise exactly what you need.</p>
        <StartMockButton type="ADAPTIVE_WEAKNESS" label="Start my next practice test" className="btn-primary px-5 py-3 text-base" />
      </section>

      {/* 5. Everything else lives behind buttons. */}
      <section aria-label="More about this test">
        <h2 className="h2 mb-1">Want to know more?</h2>
        <p className="muted mb-3">Tap a button to open that page.</p>
        <SectionButtons attemptId={attempt.id} />
      </section>
    </div>
  );
}
