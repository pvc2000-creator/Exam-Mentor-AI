import { activeExamCode } from "@/lib/exams";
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
import { MY_PLAN, myPlan, planOverview } from "@/lib/server/my-plan";
import { addPlanItemAction, addSuggestionAction, savePlanSetupAction, setPlanItemAction } from "./actions";
import { PlanOverviewCard, PlanSetupForm } from "@/components/PlanOverviewCard";
import { topPatterns } from "@/lib/server/coach";
import { Check, Plus, Trash2, Undo2 } from "lucide-react";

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

export default async function PlanPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const user = await requirePageUser();
  const sp = await searchParams;
  const [recs, mine, catalog, states, lang, overview, pats, me] = await Promise.all([
    prisma.recommendation.findMany({ where: { userId: user.id, status: "ACTIVE", kind: { not: MY_PLAN } }, orderBy: { priority: "desc" }, take: 12 }),
    myPlan(user.id),
    topicCatalog(activeExamCode(user.targetExam)),
    prisma.studentSkillState.findMany({ where: { userId: user.id, level: "TOPIC" } }),
    getLang(),
    planOverview(user.id),
    topPatterns(user.id, 1),
    prisma.user.findUnique({ where: { id: user.id }, select: { examDate: true, dailyHours: true } }),
  ]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const sMap = new Map(states.map((s) => [s.nodeId, s]));
  // The topic today's tasks are about: the #1 mistake pattern, else the weakest topic so far.
  const weakId = pats.patterns[0]?.topicId ?? [...states].filter((x) => x.state === "WEAK" || x.state === "NEEDS_REVIEW").sort((a, b) => a.masteryScore - b.masteryScore)[0]?.nodeId ?? null;
  const weakTopic = weakId && catalog.topicName.has(weakId) ? { id: weakId, name: catalog.topicLabel(weakId, lang) } : null;
  const editing = !overview || sp.edit === "1";
  const isoDate = me?.examDate ? new Date(me.examDate.getTime() + 330 * 60_000).toISOString().slice(0, 10) : undefined;
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("My plan", "मेरा प्लान")}
        subtitle={t(
          "Your day-by-day plan to the exam, your own to-do list, and your mentor's suggestions.",
          "परीक्षा तक का आपका दिन-ब-दिन प्लान, आपकी अपनी सूची और मेंटर के सुझाव।",
        )}
      />

      {editing ? (
        <PlanSetupForm action={savePlanSetupAction} lang={lang} examDate={isoDate} dailyHours={me?.dailyHours ?? undefined} />
      ) : (
        <>
          <PlanOverviewCard o={overview} lang={lang} weakTopic={weakTopic} />
          <p className="-mt-2 text-right text-sm"><Link className="link" href="/plan?edit=1">{t("Change exam date or hours", "परीक्षा की तारीख या घंटे बदलें")}</Link></p>
        </>
      )}

      <Card title={t("My own plan", "मेरा अपना प्लान")} subtitle={mine.length ? t(`${mine.filter((m) => m.status === "COMPLETED").length} of ${mine.length} done`, `${mine.length} में से ${mine.filter((m) => m.status === "COMPLETED").length} पूरे`) : t("Nothing here yet. Add your first step.", "अभी कुछ नहीं। अपना पहला कदम जोड़ें।")}>
        <form action={addPlanItemAction} className="flex gap-2">
          <label htmlFor="plan-title" className="sr-only">{t("New step for my plan", "मेरे प्लान का नया कदम")}</label>
          <input id="plan-title" name="title" required maxLength={200} className="input flex-1" placeholder={t("e.g. Revise percentage for 30 minutes", "जैसे: 30 मिनट प्रतिशत दोहराएँ")} />
          <button type="submit" className="btn-accent shrink-0 px-4"><Plus aria-hidden className="h-4 w-4" /> {t("Add", "जोड़ें")}</button>
        </form>
        {mine.length > 0 && (
          <ul className="mt-3 space-y-2">
            {mine.map((m) => {
              const done = m.status === "COMPLETED";
              return (
                <li key={m.id} className={done ? "flex items-center gap-2 rounded-2xl bg-emerald-50 p-2.5" : "flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2.5"}>
                  <form action={setPlanItemAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="action" value={done ? "undo" : "done"} />
                    <button type="submit" aria-label={done ? t("Mark as not done", "पूरा नहीं हुआ") : t("Mark as done", "पूरा हुआ")} className={done ? "grid h-9 w-9 place-items-center rounded-xl bg-emerald-500 text-white" : "grid h-9 w-9 place-items-center rounded-xl border-2 border-slate-300 text-transparent hover:border-emerald-400 hover:text-emerald-400"}>
                      {done ? <Undo2 aria-hidden className="h-4 w-4" /> : <Check aria-hidden className="h-4 w-4" />}
                    </button>
                  </form>
                  <span className={done ? "min-w-0 flex-1 text-sm text-slate-500 line-through" : "min-w-0 flex-1 text-sm font-semibold text-slate-900"}>{m.title}</span>
                  <form action={setPlanItemAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="action" value="remove" />
                    <button type="submit" aria-label={t("Remove", "हटाएँ")} className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 aria-hidden className="h-4 w-4" /></button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div>
        <h2 className="h2">{t("Suggestions from your mentor", "आपके मेंटर के सुझाव")}</h2>
        <p className="muted">{t("Made from your own answers after every test, most important first.", "हर टेस्ट के बाद आपके अपने उत्तरों से बने, सबसे ज़रूरी पहले।")}</p>
      </div>
      {recs.length === 0 ? (
        <Empty title={t("No suggestions yet", "अभी कोई सुझाव नहीं")}>
          {lang === "HI" ? <><Link className="underline" href="/mocks">शुरुआती टेस्ट</Link> दें, फिर सुझाव यहाँ दिखेंगे।</> : <>Take the <Link className="underline" href="/mocks">starting test</Link> and suggestions will appear here.</>}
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
                  <form action={addSuggestionAction} className="mb-2">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="title" value={text.title} />
                    <button type="submit" className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"><Plus aria-hidden className="h-3.5 w-3.5" /> {t("Add to my plan", "मेरे प्लान में जोड़ें")}</button>
                  </form>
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
