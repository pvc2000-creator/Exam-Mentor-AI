import type { GateProgress } from "@/lib/engine/mastery";
import { pct } from "@/lib/labels";
import { getT } from "@/lib/i18n/server";

/** Shows each mastery gate with what the student has and what they still need to demonstrate. */
export async function GateList({ gate }: { gate: GateProgress | null }) {
  const t = await getT();
  if (!gate) return <p className="muted">{t("No answers yet. To master a topic you need right answers on several different questions.")}</p>;
  const of = (have: number, need: number) => t("{have} of {need}", { have, need });
  const rows: Array<[string, boolean, string]> = [
    [t("Answers on this topic"), gate.attempts.ok, of(gate.attempts.have, gate.attempts.need)],
    [t("Different questions seen"), gate.distinctQuestions.ok, of(gate.distinctQuestions.have, gate.distinctQuestions.need)],
    [t("Different questions answered right"), gate.distinctCorrect.ok, of(gate.distinctCorrect.have, gate.distinctCorrect.need)],
    [t("Right answers lately"), gate.recentAccuracy.ok, t("{have} (need {need})", { have: pct(gate.recentAccuracy.have), need: pct(gate.recentAccuracy.need) })],
    [t("Right on medium or hard questions"), gate.correctAtMediumOrHard.ok, of(gate.correctAtMediumOrHard.have, gate.correctAtMediumOrHard.need)],
    [t("How sure the app is that you know it"), gate.masteryScore.ok, t("{have} (need {need})", { have: pct(gate.masteryScore.have), need: pct(gate.masteryScore.need) })],
    [t("Answered in fair time"), gate.speed.ok, t("{have} on time (need {need})", { have: pct(1 - gate.speed.slowShare), need: pct(1 - gate.speed.max) })],
    [
      t("Remembered after some days"),
      gate.retention.ok,
      gate.retention.passedAt ? t("Passed {date}", { date: gate.retention.passedAt.slice(0, 10) }) : gate.retention.dueAt ? t("Due from {date}", { date: gate.retention.dueAt.slice(0, 10) }) : t("After all the steps above are done"),
    ],
  ];
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {rows.map(([label, ok, detail]) => (
        <li key={label} className="flex items-center justify-between gap-3 py-1.5">
          <span className="flex items-center gap-2">
            <span aria-hidden className={ok ? "text-emerald-600" : "text-slate-400"}>{ok ? "✓" : "○"}</span>
            {label}
            <span className="sr-only">{ok ? t("done") : t("not done yet")}</span>
          </span>
          <span className="text-slate-600">{detail}</span>
        </li>
      ))}
    </ul>
  );
}
