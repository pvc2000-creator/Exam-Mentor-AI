import Link from "next/link";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { getActiveConfig } from "@/lib/server/syllabus";
import { topicCatalog } from "@/lib/server/queries";
import { Badge, Card, PageHeader, Progress } from "@/components/ui";
import { STATE_LABEL, STATE_TONE, pct } from "@/lib/labels";
import type { MasteryStateT } from "@/lib/engine/mastery";
import { getT } from "@/lib/i18n/server";
import { nameIn } from "@/lib/i18n/core";

export const metadata = { title: "Syllabus · ExamMentor AI" };

export default async function SyllabusPage() {
  const user = await requirePageUser();
  const [t, { config }, catalog, states, counts] = await Promise.all([
    getT(),
    getActiveConfig(),
    topicCatalog(),
    prisma.studentSkillState.findMany({ where: { userId: user.id, level: "TOPIC" } }),
    prisma.question.groupBy({ by: ["topicId", "verificationStatus"], _count: true }),
  ]);
  const sMap = new Map(states.map((s) => [s.nodeId, s]));
  const bank = new Map<string, { eligible: number; pending: number }>();
  for (const c of counts) {
    const b = bank.get(c.topicId) ?? { eligible: 0, pending: 0 };
    if (c.verificationStatus === "VERIFIED" || c.verificationStatus === "PROVISIONAL") b.eligible += c._count;
    else if (c.verificationStatus === "PENDING_REVIEW") b.pending += c._count;
    bank.set(c.topicId, b);
  }
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Subjects & syllabus")}
        subtitle={t("Every subject and topic in the exam, how strong you are in each, and how many practice questions there are. Tap a topic to study it.")}
      />
      {catalog.subjects.map((s) => {
        const section = config.sections.find((x) => x.subjectId === s.id);
        return (
          <Card key={s.id} title={nameIn(t.lang, s)} subtitle={section ? t("{n} questions in the full paper", { n: section.questions }) : undefined}>
            <ul className="divide-y divide-slate-100">
              {s.topics.map((tp) => {
                const st = sMap.get(tp.id);
                const state = (st?.state ?? "NOT_STARTED") as MasteryStateT;
                const b = bank.get(tp.id) ?? { eligible: 0, pending: 0 };
                return (
                  <li key={tp.id} className="grid items-center gap-2 py-2.5 sm:grid-cols-[1fr_8rem_10rem_7rem]">
                    <div>
                      <Link className="font-medium text-slate-900 hover:underline" href={`/syllabus/${tp.id}`}>{nameIn(t.lang, tp)}</Link>
                      {tp.nameHi && <span className="ml-2 text-sm text-slate-500">{t.lang === "HI" ? tp.name : tp.nameHi}</span>}
                      <p className="text-xs text-slate-500">{tp.subtopics.map((x) => nameIn(t.lang, x)).join(" · ")}</p>
                    </div>
                    <Badge tone={STATE_TONE[state]}>{t(STATE_LABEL[state])}</Badge>
                    <div className="flex items-center gap-2 text-xs text-slate-600"><Progress value={(st?.masteryScore ?? 0) * 100} label={t("How well you know {topic}", { topic: nameIn(t.lang, tp) })} /> {st ? pct(st.masteryScore) : "–"}</div>
                    <span className="text-xs text-slate-500">{t.n(b.eligible, "{n} question", "{n} questions")}{b.pending ? ` ${t("(+{n} waiting for review)", { n: b.pending })}` : ""}</span>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
