import type { GateProgress } from "@/lib/engine/mastery";
import { pct } from "@/lib/labels";
import { tr, type Lang } from "@/lib/i18n";

/**
 * The steps a weak topic must pass to count as "learned", in plain words: what the student has done and
 * what is still needed. This is how a weak point becomes a strong point.
 */
export function GateList({ gate, lang = "EN" }: { gate: GateProgress | null; lang?: Lang }) {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  if (!gate) return <p className="muted">{t("No answers yet. A topic counts as learned only after you get several different questions on it right.", "अभी कोई उत्तर नहीं। टॉपिक तभी पक्का माना जाता है जब इसके कई अलग-अलग प्रश्न सही हों।")}</p>;
  const of = (have: number, need: number) => t(`${have} of ${need}`, `${need} में से ${have}`);
  const rows: Array<[string, boolean, string]> = [
    [t("Questions answered on this topic", "इस टॉपिक पर हल किए प्रश्न"), gate.attempts.ok, of(gate.attempts.have, gate.attempts.need)],
    [t("Different questions seen", "अलग-अलग प्रश्न देखे"), gate.distinctQuestions.ok, of(gate.distinctQuestions.have, gate.distinctQuestions.need)],
    [t("Different questions answered right", "अलग-अलग प्रश्न सही किए"), gate.distinctCorrect.ok, of(gate.distinctCorrect.have, gate.distinctCorrect.need)],
    [t("Right in your last few answers", "आपके पिछले कुछ उत्तरों में सही"), gate.recentAccuracy.ok, t(`${pct(gate.recentAccuracy.have)} (need ${pct(gate.recentAccuracy.need)})`, `${pct(gate.recentAccuracy.have)} (चाहिए ${pct(gate.recentAccuracy.need)})`)],
    [t("Right on medium or hard questions", "मध्यम या कठिन प्रश्नों में सही"), gate.correctAtMediumOrHard.ok, of(gate.correctAtMediumOrHard.have, gate.correctAtMediumOrHard.need)],
    [t("Overall score on this topic", "इस टॉपिक पर कुल स्कोर"), gate.masteryScore.ok, t(`${pct(gate.masteryScore.have)} (need ${pct(gate.masteryScore.need)})`, `${pct(gate.masteryScore.have)} (चाहिए ${pct(gate.masteryScore.need)})`)],
    [t("Answered in fair time", "सही समय में हल किए"), gate.speed.ok, t(`${pct(1 - gate.speed.slowShare)} on time (need ${pct(1 - gate.speed.max)})`, `${pct(1 - gate.speed.slowShare)} समय पर (चाहिए ${pct(1 - gate.speed.max)})`)],
    [
      t("Still right some days later", "कुछ दिन बाद भी सही"),
      gate.retention.ok,
      gate.retention.passedAt
        ? t(`Passed ${gate.retention.passedAt.slice(0, 10)}`, `${gate.retention.passedAt.slice(0, 10)} को पास`)
        : gate.retention.dueAt
          ? t(`Check from ${gate.retention.dueAt.slice(0, 10)}`, `${gate.retention.dueAt.slice(0, 10)} से जाँच`)
          : t("After all the steps above", "ऊपर के सभी स्टेप के बाद"),
    ],
  ];
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {rows.map(([label, ok, detail]) => (
        <li key={label} className="flex items-center justify-between gap-3 py-1.5">
          <span className="flex items-center gap-2">
            <span aria-hidden className={ok ? "text-emerald-600" : "text-slate-400"}>{ok ? "✓" : "○"}</span>
            {label}
            <span className="sr-only">{ok ? t("done", "पूरा") : t("not yet", "अभी नहीं")}</span>
          </span>
          <span className="text-slate-600">{detail}</span>
        </li>
      ))}
    </ul>
  );
}
