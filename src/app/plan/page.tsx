import Link from "next/link";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { topicCatalog } from "@/lib/server/queries";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { GateList } from "@/components/GateList";
import { StartMockButton, type StartMockOptions } from "@/components/StartMockButton";
import { STATE_LABEL, STATE_TONE } from "@/lib/labels";
import type { GateProgress, MasteryStateT } from "@/lib/engine/mastery";
import { getT } from "@/lib/i18n/server";
import { inLang, tx } from "@/lib/i18n/core";

export const metadata = { title: "My plan · ExamMentor AI" };

function actionFor(kind: string, topicId: string | null): (StartMockOptions & { label: string }) | null {
  switch (kind) {
    case "DIAGNOSTIC": return { type: "DIAGNOSTIC", label: tx("Start the starting test") };
    case "REVIEW_CONCEPT":
    case "TARGETED_PRACTICE": return topicId ? { type: "TOPIC_PRACTICE", topicId, feedbackMode: "IMMEDIATE", label: tx("Practise now") } : null;
    case "RETRY_SIMILAR":
    case "REASSESS": return topicId ? { type: "TOPIC_PRACTICE", topicId, feedbackMode: "END_OF_SET", label: tx("Start") } : null;
    case "TIMED_DRILL": return { type: "SPEED_DRILL", label: tx("Start drill") };
    case "REVISE": return { type: "REVISION", label: tx("Start revision") };
    case "MIXED_ASSESSMENT": return { type: "MIXED", label: tx("Start mixed mock") };
    case "FIX_ERROR_TYPE":
    case "RETEST_MISTAKES": return { type: "ADAPTIVE_WEAKNESS", label: tx("Start personalised mock") };
    default: return null;
  }
}

export default async function PlanPage() {
  const user = await requirePageUser();
  const [t, recs, catalog, states] = await Promise.all([
    getT(),
    prisma.recommendation.findMany({ where: { userId: user.id, status: "ACTIVE" }, orderBy: { priority: "desc" }, take: 12 }),
    topicCatalog(),
    prisma.studentSkillState.findMany({ where: { userId: user.id, level: "TOPIC" } }),
  ]);
  const sMap = new Map(states.map((s) => [s.nodeId, s]));
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("My study plan")}
        subtitle={t("Made from your own answers after every test. Each step says why it is here and what you need to do to move on.")}
        action={<StartMockButton type="ADAPTIVE_WEAKNESS" label={t("Next personalised mock")} />}
      />
      {recs.length === 0 ? (
        <Empty title={t("No plan yet")}>{t("Take the starting test and your plan will appear here.")} <Link className="underline" href="/mocks">{t("Start a test")}</Link></Empty>
      ) : (
        <ol className="space-y-4">
          {recs.map((r, i) => {
            const st = r.nodeId ? sMap.get(r.nodeId) : undefined;
            const state = (st?.state ?? "NOT_STARTED") as MasteryStateT;
            const act = actionFor(r.kind, r.nodeId);
            // For "most common mistake" steps the node is a mistake type, not a topic.
            const isTopic = !!r.nodeId && catalog.topicName.has(r.nodeId);
            return (
              <li key={r.id}>
                <Card
                  title={<span><span className="mr-2 text-slate-400">{i + 1}.</span>{inLang(t.lang, r.title, r.titleHi)}</span>}
                  subtitle={isTopic ? <><Link className="underline" href={`/syllabus/${r.nodeId}`}>{catalog.topicIn(r.nodeId!, t.lang)}</Link> <Badge tone={STATE_TONE[state]}>{t(STATE_LABEL[state])}</Badge></> : undefined}
                  action={act ? <StartMockButton {...act} label={t(act.label)} /> : undefined}
                >
                  <p className="text-sm text-slate-700"><strong>{t("Why:")}</strong> {inLang(t.lang, r.reason, r.reasonHi)}</p>
                  {st && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm text-brand-700">{t("What you need to do to move on")}</summary>
                      <div className="mt-2"><GateList gate={st.gateProgress as unknown as GateProgress} /></div>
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
