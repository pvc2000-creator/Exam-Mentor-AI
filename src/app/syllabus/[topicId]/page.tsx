import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { topicErrorPatterns } from "@/lib/server/profile";
import { Badge, Card, PageHeader, Stat } from "@/components/ui";
import { GateList } from "@/components/GateList";
import { MasteryHistory } from "@/components/Charts";
import { StartMockButton } from "@/components/StartMockButton";
import { STATE_HELP, STATE_LABEL, STATE_LABEL_HI, STATE_TONE, pct, secs } from "@/lib/labels";
import { PATTERN_WORDS, inLang, patternStrength } from "@/lib/result-words";
import { getLang } from "@/lib/server/lang";
import { dateText, tr } from "@/lib/i18n";

/** Plain help for each state, in Hindi. */
const STATE_HELP_HI: Record<MasteryStateT, string> = {
  NOT_STARTED: "आपने अभी इस पर प्रश्न हल नहीं किए हैं।",
  INSUFFICIENT_DATA: "3 से कम उत्तर हैं, इसलिए ऐप अभी फ़ैसला नहीं करेगा।",
  WEAK: "नए प्रश्न के सही होने की संभावना 50% से कम है, या हाल के उत्तरों में 50% से कम सही हैं।",
  DEVELOPING: "सुधार हो रहा है, पर अलग-अलग प्रश्नों में अभी एक जैसा सही नहीं।",
  PROFICIENT: "सभी ज़रूरी स्टेप पूरे हैं। कुछ दिन बाद एक जाँच पास करने पर यह पक्का माना जाएगा।",
  MASTERED: "पक्का हो गया और कुछ दिन बाद भी सही रहा। कम बार पूछा जाएगा, पर दोहराया जाता रहेगा।",
  NEEDS_REVIEW: "पहले पक्का था, पर हाल में गलत होने लगा या काफ़ी दिनों से अभ्यास नहीं हुआ।",
};
const MILESTONE_WORDS: Record<string, { en: string; hi: string }> = {
  MASTERY_ACHIEVED: { en: "Topic learned", hi: "टॉपिक पक्का हुआ" },
  RETENTION_CONFIRMED: { en: "Still right some days later", hi: "कुछ दिन बाद भी सही" },
  MASTERY_LOST: { en: "Started slipping, needs revision", hi: "फिर से कमज़ोर होने लगा, दोहराना है" },
  BECAME_WEAK: { en: "Became weak", hi: "कमज़ोर हुआ" },
};
import type { GateProgress, MasteryStateT } from "@/lib/engine/mastery";

export const metadata = { title: "Topic · ExamMentor AI" };

export default async function TopicPage({ params }: { params: Promise<{ topicId: string }> }) {
  const [user, lang] = await Promise.all([requirePageUser(), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const hi = lang === "HI";
  const { topicId } = await params;
  const topic = await prisma.topic.findUnique({ where: { id: topicId }, include: { subject: true, subtopics: { orderBy: { sortOrder: "asc" }, include: { objectives: true } } } });
  if (!topic) notFound();
  const [state, subStates, snapshots, patterns, milestones] = await Promise.all([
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
        title={hi && topic.nameHi ? topic.nameHi : topic.name}
        subtitle={<><Link className="underline" href="/syllabus">{hi && topic.subject.nameHi ? topic.subject.nameHi : topic.subject.name}</Link>{topic.nameHi ? ` · ${hi ? topic.name : topic.nameHi}` : ""}</>}
        action={
          <div className="flex flex-wrap gap-2">
            <StartMockButton type="TOPIC_PRACTICE" topicId={topicId} feedbackMode="IMMEDIATE" label={t("Practise with answers after each question", "हर प्रश्न के बाद उत्तर के साथ अभ्यास")} lang={lang} />
            <StartMockButton type="TOPIC_PRACTICE" topicId={topicId} feedbackMode="END_OF_SET" questionCount={10} className="btn-secondary" label={t("Timed topic test", "समय वाला टॉपिक टेस्ट")} lang={lang} />
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label={t("Where you are", "आप कहाँ हैं")} value={<Badge tone={STATE_TONE[s]}>{hi ? STATE_LABEL_HI[s] : STATE_LABEL[s]}</Badge>} hint={hi ? STATE_HELP_HI[s] : STATE_HELP[s]} />
        <Stat label={t("Topic score", "टॉपिक स्कोर")} value={pct(state?.masteryScore)} hint={state ? t(`How sure the app is: ${pct(state.confidence)} (grows with more different questions)`, `ऐप कितना पक्का है: ${pct(state.confidence)} (अलग-अलग प्रश्नों से बढ़ता है)`) : t("No answers yet", "अभी कोई उत्तर नहीं")} />
        <Stat label={t("Right answers", "सही उत्तर")} value={pct(state?.accuracy)} hint={state ? t(`${state.correct} right of ${state.attempts}; lately ${pct(state.recentAccuracy)}`, `${state.attempts} में से ${state.correct} सही; हाल में ${pct(state.recentAccuracy)}`) : undefined} />
        <Stat label={t("Usual time", "आम तौर पर समय")} value={secs(state?.medianTimeMs)} hint={state ? t(`${pct(state.slowShare)} of answers were slow`, `${pct(state.slowShare)} उत्तर धीमे थे`) : undefined} />
      </div>
      {state?.stateReason && !hi && <p className="text-sm text-slate-700"><strong>Why:</strong> {state.stateReason}{state.nextAction ? ` Next: ${state.nextAction}` : ""}</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title={t("How this topic becomes strong", "यह टॉपिक मज़बूत कैसे बनेगा")}
          subtitle={t("Not one score: each step below must be done, and then still be right some days later.", "केवल एक स्कोर नहीं: नीचे का हर स्टेप पूरा करना है, और कुछ दिन बाद भी सही रहना है।")}
        >
          <GateList gate={(state?.gateProgress as unknown as GateProgress) ?? null} lang={lang} />
        </Card>
        <Card title={t("Your score over time", "समय के साथ आपका स्कोर")} subtitle={t("Topic score after each test that had this topic", "हर उस टेस्ट के बाद का स्कोर जिसमें यह टॉपिक था")}>
          {snapshots.length < 2 ? <p className="muted">{t("The chart appears after two tests on this topic.", "इस टॉपिक के दो टेस्ट के बाद चार्ट दिखेगा।")}</p> : <MasteryHistory data={snapshots.map((x, i) => ({ label: `#${i + 1}`, mastery: Math.round(x.masteryScore * 100) }))} />}
        </Card>
      </div>
      {topic.conceptNote && <Card title={t("Main idea", "मूल बात")}><p className="text-sm text-slate-700">{topic.conceptNote}</p></Card>}
      <Card title={t("Subtopics", "उप-टॉपिक")}>
        <ul className="divide-y divide-slate-100 text-sm">
          {topic.subtopics.map((st) => {
            const x = subMap.get(st.id);
            const xs = (x?.state ?? "NOT_STARTED") as MasteryStateT;
            return (
              <li key={st.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <p className="font-medium">{hi && st.nameHi ? st.nameHi : st.name}</p>
                  {st.objectives.length > 0 && <p className="text-xs text-slate-500">{st.objectives.map((o) => o.description).join("; ")}</p>}
                </div>
                <span className="flex items-center gap-2"><Badge tone={STATE_TONE[xs]}>{hi ? STATE_LABEL_HI[xs] : STATE_LABEL[xs]}</Badge><span className="text-slate-500">{x ? t(`${x.correct}/${x.attempts} right`, `${x.correct}/${x.attempts} सही`) : ""}</span></span>
              </li>
            );
          })}
        </ul>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("Why answers go wrong here (last 60 days)", "यहाँ उत्तर क्यों गलत होते हैं (पिछले 60 दिन)")} subtitle={t("\"Happens again and again\" needs at least two clear cases.", "\"बार-बार हो रहा है\" के लिए कम से कम दो साफ़ मामले चाहिए।")}>
          {errs.length === 0 ? <p className="muted">{t("No marked mistakes on this topic.", "इस टॉपिक पर कोई दर्ज गलती नहीं।")}</p> : (
            <ul className="space-y-1 text-sm">
              {errs.map((e) => {
                const st = patternStrength(e.status, lang);
                return <li key={e.category} className="flex justify-between gap-2"><span>{inLang(PATTERN_WORDS[e.category], lang).name}</span><span className="text-slate-500">{t(`${e.count} times`, `${e.count} बार`)} · {st.text}</span></li>;
              })}
            </ul>
          )}
        </Card>
        <Card title={t("Milestones", "उपलब्धियाँ")}>
          {milestones.length === 0 ? <p className="muted">{t("None yet.", "अभी कोई नहीं।")}</p> : (
            <ul className="space-y-1 text-sm">{milestones.map((m) => <li key={m.id}><span className="text-slate-500">{dateText(lang, m.createdAt, { day: "numeric", month: "short", year: "numeric" })}</span> {MILESTONE_WORDS[m.kind] ? t(MILESTONE_WORDS[m.kind].en, MILESTONE_WORDS[m.kind].hi) : m.kind}</li>)}</ul>
          )}
        </Card>
      </div>
    </div>
  );
}
