import Link from "next/link";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { topicCatalog } from "@/lib/server/queries";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { GateList } from "@/components/GateList";
import { StartMockButton, type StartMockOptions } from "@/components/StartMockButton";
import { STATE_LABEL, STATE_LABEL_HI, STATE_TONE } from "@/lib/labels";
import type { GateProgress, MasteryStateT } from "@/lib/engine/mastery";
import { howSteps, recText } from "@/lib/result-words";
import { getLang } from "@/lib/server/lang";
import { tr, type Lang } from "@/lib/i18n";

export const metadata = { title: "My plan · ExamMentor AI" };

/** The button for each to-do item. `topicId` is set only when the item is about a real topic. */
function actionFor(kind: string, topicId: string | null, lang: Lang): (StartMockOptions & { label: string }) | null {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  switch (kind) {
    case "DIAGNOSTIC": return { type: "DIAGNOSTIC", label: t("Start the starting test", "शुरुआती टेस्ट शुरू करें") };
    case "REVIEW_CONCEPT":
    case "TARGETED_PRACTICE": return topicId ? { type: "TOPIC_PRACTICE", topicId, feedbackMode: "IMMEDIATE", label: t("Practise now", "अभी अभ्यास करें") } : null;
    case "RETRY_SIMILAR":
    case "REASSESS": return topicId ? { type: "TOPIC_PRACTICE", topicId, feedbackMode: "END_OF_SET", label: t("Start", "शुरू करें") } : null;
    // A speed drill on the same topic, with less time than usual (10 questions in 8 minutes).
    case "TIMED_DRILL": return topicId ? { type: "TOPIC_PRACTICE", topicId, questionCount: 10, durationMinutes: 8, feedbackMode: "END_OF_SET", label: t("Start timed practice", "समय वाला अभ्यास शुरू करें") } : { type: "SPEED_DRILL", label: t("Start speed practice", "गति अभ्यास शुरू करें") };
    case "REVISE": return topicId ? { type: "TOPIC_PRACTICE", topicId, feedbackMode: "END_OF_SET", label: t("Start revision", "रिवीज़न शुरू करें") } : { type: "REVISION", label: t("Start revision", "रिवीज़न शुरू करें") };
    case "MIXED_ASSESSMENT": return { type: "MIXED", label: t("Start a test on all subjects", "सभी विषयों का टेस्ट शुरू करें") };
    case "FIX_ERROR_TYPE":
    case "RETEST_MISTAKES": return { type: "ADAPTIVE_WEAKNESS", label: t("Start my practice test", "मेरा प्रैक्टिस टेस्ट शुरू करें") };
    default: return null;
  }
}

export default async function PlanPage() {
  const user = await requirePageUser();
  const [recs, catalog, states, lang] = await Promise.all([
    prisma.recommendation.findMany({ where: { userId: user.id, status: "ACTIVE" }, orderBy: { priority: "desc" }, take: 12 }),
    topicCatalog(),
    prisma.studentSkillState.findMany({ where: { userId: user.id, level: "TOPIC" } }),
    getLang(),
  ]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const sMap = new Map(states.map((s) => [s.nodeId, s]));
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("My study plan", "मेरा स्टडी प्लान")}
        subtitle={t(
          "Made from your own answers after every test. Each step says why it is here, how to do it, and what you need to show to turn a weak topic into a strong one.",
          "हर टेस्ट के बाद आपके अपने उत्तरों से बनता है। हर कदम बताता है कि वह क्यों है, कैसे करना है, और कमज़ोर टॉपिक को मज़बूत बनाने के लिए क्या करके दिखाना है।",
        )}
        action={<StartMockButton type="ADAPTIVE_WEAKNESS" label={t("Next practice test made for me", "मेरे लिए बना अगला टेस्ट")} lang={lang} />}
      />
      {recs.length === 0 ? (
        <Empty title={t("No plan yet", "अभी कोई प्लान नहीं")}>
          {lang === "HI" ? <><Link className="underline" href="/mocks">शुरुआती टेस्ट</Link> दें, फिर आपका प्लान यहाँ दिखेगा।</> : <>Take the <Link className="underline" href="/mocks">starting test</Link> and your plan will appear here.</>}
        </Empty>
      ) : (
        <ol className="space-y-4">
          {recs.map((r, i) => {
            // FIX_ERROR_TYPE items carry a mistake type in nodeId, not a topic.
            const topicId = r.nodeId && catalog.topicName.has(r.nodeId) ? r.nodeId : null;
            const st = topicId ? sMap.get(topicId) : undefined;
            const state = (st?.state ?? "NOT_STARTED") as MasteryStateT;
            const act = actionFor(r.kind, topicId, lang);
            const text = recText(r, lang);
            const how = howSteps(r.kind, r.nodeId, lang);
            return (
              <li key={r.id}>
                <Card
                  title={<span><span className="mr-2 text-slate-400">{i + 1}.</span>{text.title}</span>}
                  subtitle={topicId ? <><Link className="underline" href={`/syllabus/${topicId}`}>{catalog.topicLabel(topicId, lang)}</Link> <Badge tone={STATE_TONE[state]}>{lang === "HI" ? STATE_LABEL_HI[state] : STATE_LABEL[state]}</Badge></> : undefined}
                  action={act ? <StartMockButton {...act} lang={lang} /> : undefined}
                >
                  <p className="text-sm text-slate-700"><strong>{t("Why:", "क्यों:")}</strong> {text.reason}</p>
                  {how.length > 0 && (
                    <details className="mt-2 text-sm">
                      <summary className="cursor-pointer font-semibold text-brand-700">{t("How to do it", "कैसे करें")}</summary>
                      <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-slate-700">{how.map((h) => <li key={h}>{h}</li>)}</ol>
                    </details>
                  )}
                  {st && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm text-brand-700">{t("What turns this topic strong", "यह टॉपिक मज़बूत कैसे बनेगा")}</summary>
                      <div className="mt-2"><GateList gate={st.gateProgress as unknown as GateProgress} lang={lang} /></div>
                    </details>
                  )}
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
