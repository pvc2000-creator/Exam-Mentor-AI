import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { topicErrorPatterns } from "@/lib/server/profile";
import { Badge, Card, PageHeader, Stat } from "@/components/ui";
import { GateList } from "@/components/GateList";
import { MasteryHistory } from "@/components/Charts";
import { StartMockButton } from "@/components/StartMockButton";
import { STATE_HELP, STATE_LABEL, STATE_TONE, pct, secs } from "@/lib/labels";
import { ERROR_LABEL } from "@/lib/engine/errors";
import type { GateProgress, MasteryStateT } from "@/lib/engine/mastery";
import { patternStrength } from "@/lib/result-words";
import { getT } from "@/lib/i18n/server";
import { nameIn } from "@/lib/i18n/core";

export const metadata = { title: "Topic · ExamMentor AI" };

export default async function TopicPage({ params }: { params: Promise<{ topicId: string }> }) {
  const user = await requirePageUser();
  const { topicId } = await params;
  const topic = await prisma.topic.findUnique({ where: { id: topicId }, include: { subject: true, subtopics: { orderBy: { sortOrder: "asc" }, include: { objectives: true } } } });
  if (!topic) notFound();
  const [t, state, subStates, snapshots, patterns, milestones] = await Promise.all([
    getT(),
    prisma.studentSkillState.findUnique({ where: { userId_level_nodeId: { userId: user.id, level: "TOPIC", nodeId: topicId } } }),
    prisma.studentSkillState.findMany({ where: { userId: user.id, level: "SUBTOPIC", nodeId: { in: topic.subtopics.map((s) => s.id) } } }),
    prisma.masterySnapshot.findMany({ where: { userId: user.id, level: "TOPIC", nodeId: topicId }, orderBy: { createdAt: "asc" }, take: 50 }),
    topicErrorPatterns(user.id, new Date(Date.now() - 60 * 86_400_000)),
    prisma.masteryMilestone.findMany({ where: { userId: user.id, nodeId: topicId }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  const s = (state?.state ?? "NOT_STARTED") as MasteryStateT;
  const subMap = new Map(subStates.map((x) => [x.nodeId, x]));
  const errs = patterns.get(topicId) ?? [];
  return (
    <div className="space-y-6">
      <PageHeader
        title={nameIn(t.lang, topic)}
        subtitle={<><Link className="underline" href="/syllabus">{nameIn(t.lang, topic.subject)}</Link>{topic.nameHi ? ` · ${t.lang === "HI" ? topic.name : topic.nameHi}` : ""}</>}
        action={
          <div className="flex flex-wrap gap-2">
            <StartMockButton type="TOPIC_PRACTICE" topicId={topicId} feedbackMode="IMMEDIATE" label={t("Practise with instant feedback")} />
            <StartMockButton type="TOPIC_PRACTICE" topicId={topicId} feedbackMode="END_OF_SET" questionCount={10} className="btn-secondary" label={t("Timed topic test")} />
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label={t("Where you are")} value={<Badge tone={STATE_TONE[s]}>{t(STATE_LABEL[s])}</Badge>} hint={t(STATE_HELP[s])} />
        <Stat label={t("How well you know it")} value={pct(state?.masteryScore)} hint={state ? t("The app is {n} sure of this. It gets surer as you answer more different questions.", { n: pct(state.confidence) }) : t("No answers yet")} />
        <Stat label={t("Accuracy")} value={pct(state?.accuracy)} hint={state ? t("{right} right of {total}; lately {recent}", { right: state.correct, total: state.attempts, recent: pct(state.recentAccuracy) }) : undefined} />
        <Stat label={t("Usual time")} value={secs(state?.medianTimeMs)} hint={state ? t("{n} of answers were slow", { n: pct(state.slowShare) }) : undefined} />
      </div>
      {t.lang === "EN" && state?.stateReason && <p className="text-sm text-slate-700"><strong>Why this state:</strong> {state.stateReason}{state.nextAction ? ` Next: ${state.nextAction}` : ""}</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("What you need to master this topic")} subtitle={t("Not one score, but a few steps. Each step must be done, and then checked again after some days.")}>
          <GateList gate={(state?.gateProgress as unknown as GateProgress) ?? null} />
        </Card>
        <Card title={t("Your progress over time")} subtitle={t("How well you knew this topic after each test that had it")}>
          {snapshots.length < 2 ? <p className="muted">{t("The chart appears after two tests on this topic.")}</p> : <MasteryHistory data={snapshots.map((x, i) => ({ label: `#${i + 1}`, mastery: Math.round(x.masteryScore * 100) }))} />}
        </Card>
      </div>
      {topic.conceptNote && <Card title={t("Concept note")}><p className="text-sm text-slate-700">{topic.conceptNote}</p></Card>}
      <Card title={t("Subtopics")}>
        <ul className="divide-y divide-slate-100 text-sm">
          {topic.subtopics.map((st) => {
            const x = subMap.get(st.id);
            const xs = (x?.state ?? "NOT_STARTED") as MasteryStateT;
            return (
              <li key={st.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <p className="font-medium">{nameIn(t.lang, st)}</p>
                  {t.lang === "EN" && st.objectives.length > 0 && <p className="text-xs text-slate-500">{st.objectives.map((o) => o.description).join("; ")}</p>}
                </div>
                <span className="flex items-center gap-2"><Badge tone={STATE_TONE[xs]}>{t(STATE_LABEL[xs])}</Badge><span className="text-slate-500">{x ? t("{right}/{total} right", { right: x.correct, total: x.attempts }) : ""}</span></span>
              </li>
            );
          })}
        </ul>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("Mistake patterns (last 60 days)")} subtitle={t("A pattern is called \"happens again and again\" only after the app sees it clearly at least twice.")}>
          {errs.length === 0 ? <p className="muted">{t("No mistakes found on this topic yet.")}</p> : (
            <ul className="space-y-1 text-sm">
              {errs.map((e) => <li key={e.category} className="flex justify-between"><span>{t(ERROR_LABEL[e.category])}</span><span className="text-slate-500">{e.count}× · {t(patternStrength(e.status).text)}</span></li>)}
            </ul>
          )}
        </Card>
        <Card title={t("Milestones")}>
          {milestones.length === 0 ? <p className="muted">{t("None yet.")}</p> : (
            <ul className="space-y-1 text-sm">{milestones.map((m) => <li key={m.id}><span className="text-slate-500">{m.createdAt.toISOString().slice(0, 10)}</span> {t(m.kind.replace(/_/g, " ").toLowerCase())}{t.lang === "EN" ? `: ${m.detail}` : ""}</li>)}</ul>
          )}
        </Card>
      </div>
    </div>
  );
}
