import Link from "next/link";
import clsx from "clsx";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { topicCatalog } from "@/lib/server/queries";
import { PageHeader } from "@/components/ui";
import type { MasteryStateT } from "@/lib/engine/mastery";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Strong & weak areas · ExamMentor AI" };

type Group = "STRONG" | "BETTER" | "WEAK" | "NEW";
const GROUP_OF: Record<MasteryStateT, Group> = {
  MASTERED: "STRONG",
  PROFICIENT: "STRONG",
  DEVELOPING: "BETTER",
  WEAK: "WEAK",
  NEEDS_REVIEW: "WEAK",
  NOT_STARTED: "NEW",
  INSUFFICIENT_DATA: "NEW",
};

/** Every topic of the exam syllabus, sorted into strong, getting better, weak and not tested yet. */
export default async function StrongWeakPage() {
  const user = await requirePageUser();
  const [catalog, states, lang] = await Promise.all([topicCatalog(), prisma.studentSkillState.findMany({ where: { userId: user.id, level: "TOPIC" } }), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const sMap = new Map(states.map((s) => [s.nodeId, s]));
  const groups: Record<Group, Array<{ id: string; name: string; subject: string; score: number }>> = { STRONG: [], BETTER: [], WEAK: [], NEW: [] };
  for (const s of catalog.subjects)
    for (const x of s.topics) {
      const st = sMap.get(x.id);
      groups[GROUP_OF[(st?.state ?? "NOT_STARTED") as MasteryStateT]].push({ id: x.id, name: catalog.topicLabel(x.id, lang), subject: catalog.subjectLabel(s.id, lang), score: st?.masteryScore ?? 0 });
    }
  groups.STRONG.sort((a, b) => b.score - a.score);
  groups.WEAK.sort((a, b) => a.score - b.score);

  const sections: Array<{ key: Group; title: string; line: string; tone: string; dot: string; action: string }> = [
    { key: "WEAK", title: t("Weak areas", "कमज़ोर हिस्से"), line: t("Practise these first. They cost you the most marks.", "इनका अभ्यास पहले करें। इनमें सबसे ज़्यादा अंक कटते हैं।"), tone: "bg-red-50 ring-red-100", dot: "bg-red-500", action: t("Practise", "अभ्यास करें") },
    { key: "BETTER", title: t("Getting better", "सुधर रहे हैं"), line: t("You are improving here. A little more practice makes them strong.", "यहाँ आप सुधर रहे हैं। थोड़ा और अभ्यास इन्हें मज़बूत बना देगा।"), tone: "bg-amber-50 ring-amber-100", dot: "bg-amber-500", action: t("Practise", "अभ्यास करें") },
    { key: "STRONG", title: t("Strong areas", "मज़बूत हिस्से"), line: t("Well done. Revise these now and then so you don't forget.", "शाबाश। इन्हें बीच-बीच में दोहराते रहें ताकि भूलें नहीं।"), tone: "bg-emerald-50 ring-emerald-100", dot: "bg-emerald-500", action: t("Revise", "दोहराएँ") },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Strong & weak areas", "मज़बूत और कमज़ोर हिस्से")}
        subtitle={t(
          "For your exam, your strong and weak areas are shown here by the exam syllabus. They update after every test.",
          "आपकी परीक्षा के सिलेबस के हिसाब से आपके मज़बूत और कमज़ोर हिस्से यहाँ दिखाए गए हैं। हर टेस्ट के बाद ये अपडेट होते हैं।",
        )}
      />
      {sections.map((s) =>
        groups[s.key].length ? (
          <section key={s.key} className={clsx("rounded-3xl p-4 ring-1 sm:p-5", s.tone)} aria-labelledby={`g-${s.key}`}>
            <h2 id={`g-${s.key}`} className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <span aria-hidden className={clsx("h-3 w-3 rounded-full", s.dot)} /> {s.title} <span className="text-sm font-bold text-slate-500">({groups[s.key].length})</span>
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">{s.line}</p>
            <ul className="mt-3 space-y-2">
              {groups[s.key].map((x) => (
                <li key={x.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
                  <span className="min-w-0 flex-1">
                    <Link href={`/syllabus/${x.id}`} className="block font-semibold text-slate-900 hover:text-brand-700">{x.name}</Link>
                    <span className="block text-xs text-slate-500">{x.subject}</span>
                  </span>
                  <Link href={`/practice?topic=${x.id}`} className="shrink-0 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-brand-50 hover:text-brand-700">{s.action}</Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
      {groups.NEW.length > 0 && (
        <details className="rounded-3xl bg-white p-4 ring-1 ring-slate-200 sm:p-5">
          <summary className="cursor-pointer text-lg font-extrabold text-slate-900">
            {t("Not tested yet", "अभी टेस्ट नहीं हुआ")} <span className="text-sm font-bold text-slate-500">({groups.NEW.length})</span>
            <span className="block text-sm font-normal text-slate-600">{t("Too few answers on these topics to tell. Tap to see them.", "इन टॉपिक पर अभी बहुत कम उत्तर हैं। देखने के लिए टैप करें।")}</span>
          </summary>
          <ul className="mt-3 flex flex-wrap gap-2">
            {groups.NEW.map((x) => (
              <li key={x.id}><Link href={`/practice?topic=${x.id}`} className="inline-block rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700">{x.name}</Link></li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
