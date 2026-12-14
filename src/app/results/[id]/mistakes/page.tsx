import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { Bar, ExplainBox, ResultSubpage } from "@/components/ResultParts";
import { loadResult } from "@/lib/server/result-data";
import { MISTAKE_WORDS, PATTERN_WORDS, patternStrength } from "@/lib/result-words";
import { STUDENT_ERROR_INFO } from "@/lib/engine/student-errors";
import { getT } from "@/lib/i18n/server";
import { tx } from "@/lib/i18n/core";

export const metadata = { title: "Why did I lose marks? · ExamMentor AI" };

export default async function Mistakes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [d, t] = await Promise.all([loadResult(id), getT()]);
  const blanks = d.attempt.unansweredCount ?? 0;
  // The app's own reading, for patterns the student's tags do not already cover (mainly blank answers).
  const appPatterns = (d.summary.errorPatterns ?? []).filter((p) => p.category !== "UNCLASSIFIED");

  return (
    <ResultSubpage attemptId={id} slug="mistakes">
      {d.taggedTotal === 0 && blanks === 0 ? (
        <Card><p className="text-lg font-semibold">{t("You made no mistakes in this test. Excellent!")}</p></Card>
      ) : null}

      {d.mistakeOrder.length > 1 && (
        <Card title={t("Your mistakes")} subtitle={t("This comes from what you chose when you checked each wrong answer. Biggest problem first.")}>
          <ul className="space-y-1.5">
            {d.mistakeOrder.map((k) => (
              <li key={k} className="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm">
                <span className="font-medium">{t(MISTAKE_WORDS[k].name)}</span>
                <span className="text-slate-600">{t.n(d.mistakes[k], "{n} question", "{n} questions")}</span>
                <span className="col-span-2"><Bar value={(d.mistakes[k] / d.taggedTotal) * 100} tone="red" /></span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {d.mistakeOrder.map((k, i) => (
        <Card
          key={k}
          title={<>{i === 0 && <Badge tone="red">{t("Fix this first")}</Badge>} {t(MISTAKE_WORDS[k].name)}</>}
          subtitle={`${t.lang === "EN" ? `${STUDENT_ERROR_INFO[k].labelHi} · ` : ""}${t("{n} of your {total} wrong answers", { n: d.mistakes[k], total: d.taggedTotal })}`}
        >
          <ExplainBox {...MISTAKE_WORDS[k]} tone={i === 0 ? "amber" : "slate"} />
        </Card>
      ))}

      {blanks > 0 && (
        <Card title={t.n(blanks, "Left blank: {n} question", "Left blank: {n} questions")}>
          <ExplainBox
            means={tx("You did not choose any answer for these questions, so they got 0 marks.")}
            why={tx("Usually time ran out, or the question looked too hard and you moved on.")}
            fix={
              d.negativeMarking
                ? [tx("Answer the questions you are fairly sure about."), tx("Don't get stuck on one question. Move on and come back at the end.")]
                : [tx("No marks are cut for a wrong answer in this exam, so never leave a question blank."), tx("If you don't know, remove the answers you know are wrong and guess from the rest."), tx("Keep the last 5 minutes to fill in any blanks.")]
            }
          />
        </Card>
      )}

      {appPatterns.length > 0 && (
        <Card title={t("What the app noticed")} subtitle={t("The app also looks at your time and your chosen answer to guess the reason. This is a second opinion; your own choice above matters more.")}>
          <ul className="space-y-3">
            {appPatterns.map((p) => {
              const w = PATTERN_WORDS[p.category];
              const s = patternStrength(p.status);
              return (
                <li key={p.category} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{t(w.name)}</span>
                    <span className="flex items-center gap-2"><span className="text-slate-500">{t.n(p.count, "{n} time", "{n} times")}</span><Badge tone={s.tone}>{t(s.text)}</Badge></span>
                  </div>
                  <p className="mt-1 text-slate-700">{t(w.means)} <span className="text-slate-500">{t("Why the app thinks so:")} {t(w.why)}</span></p>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-slate-500">{t("\"Seen a little, not sure yet\" means it happened only once or twice, so it may not be a real habit yet.")}</p>
        </Card>
      )}

      <div className="flex flex-wrap gap-3">
        <Link href="/errors" className="btn-secondary">{t("See mistakes from all my tests")}</Link>
      </div>
    </ResultSubpage>
  );
}
