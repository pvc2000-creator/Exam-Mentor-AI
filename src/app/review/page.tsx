import Link from "next/link";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { topicCatalog } from "@/lib/server/queries";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { StartMockButton } from "@/components/StartMockButton";
import { TutorPanel } from "@/components/TutorPanel";
import { ERROR_LABEL, type ErrorCategoryT } from "@/lib/engine/errors";
import type { QuestionOption } from "@/lib/questions/types";
import { getT } from "@/lib/i18n/server";
import { inLang, nameIn } from "@/lib/i18n/core";

export const metadata = { title: "Review · ExamMentor AI" };
const PAGE = 10;

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ page?: string; topic?: string }> }) {
  const user = await requirePageUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const [catalog, t] = await Promise.all([topicCatalog(), getT()]);
  const topic = sp.topic && catalog.topicName.has(sp.topic) ? sp.topic : null;
  // Latest response per question; keep only those still wrong.
  const latest = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM (
      SELECT DISTINCT ON ("questionId") id, "isCorrect", "answeredAt", "topicId"
      FROM "Response" WHERE "userId" = ${user.id} AND scored = true AND "selectedOption" IS NOT NULL
      ORDER BY "questionId", "answeredAt" DESC NULLS LAST
    ) t WHERE t."isCorrect" = false AND (${topic}::text IS NULL OR t."topicId" = ${topic}::text)
    ORDER BY t."answeredAt" DESC NULLS LAST`;
  const total = latest.length;
  const ids = latest.slice((page - 1) * PAGE, page * PAGE).map((r) => r.id);
  const rows = await prisma.response.findMany({
    where: { id: { in: ids }, userId: user.id },
    include: { question: { select: { id: true, stem: true, stemHi: true, options: true, correctOption: true, explanation: true, explanationHi: true } } },
  });
  const order = new Map(ids.map((id, i) => [id, i]));
  rows.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  const byTopic = new Map<string, number>();
  const pages = Math.max(1, Math.ceil(total / PAGE));
  for (const r of rows) byTopic.set(r.topicId, (byTopic.get(r.topicId) ?? 0) + 1);
  const qs = (p: number) => `/review?page=${p}${topic ? `&topic=${topic}` : ""}`;
  return (
    <div className="space-y-6">
      <PageHeader title={t("Practise old mistakes")} subtitle={t("Questions you got wrong the last time you answered them. When you retry, you get new questions on the same thing, so a right answer shows you really understood it.")} />
      <form className="flex items-end gap-2" action="/review">
        <div>
          <label className="label" htmlFor="topic">{t("Filter by topic")}</label>
          <select id="topic" name="topic" defaultValue={topic ?? ""} className="input">
            <option value="">{t("All topics")}</option>
            {catalog.subjects.map((s) => <optgroup key={s.id} label={nameIn(t.lang, s)}>{s.topics.map((tp) => <option key={tp.id} value={tp.id}>{nameIn(t.lang, tp)}</option>)}</optgroup>)}
          </select>
        </div>
        <button className="btn-secondary" type="submit">{t("Apply")}</button>
      </form>
      {total === 0 ? (
        <Empty title={t("Nothing to review")}>{t("Questions you get wrong will appear here until you answer them correctly.")}</Empty>
      ) : (
        <>
          <p className="muted">{t.n(total, "{n} question to review.", "{n} questions to review.")}</p>
          {rows.map((r) => {
            const opts = r.question.options as unknown as QuestionOption[];
            const chosen = opts.find((o) => o.key === r.selectedOption);
            const right = opts.find((o) => o.key === r.question.correctOption);
            return (
              <Card key={r.id}>
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                  <Link className="underline" href={`/syllabus/${r.topicId}`}>{catalog.topicIn(r.topicId, t.lang)}</Link>
                  {r.errorCategory && <Badge tone={r.errorIsTentative ? "gray" : "amber"} title={r.errorIsTentative ? t("Not sure yet: only a little information") : undefined}>{t(ERROR_LABEL[r.errorCategory as ErrorCategoryT])}{r.errorIsTentative ? ` ${t("(not sure)")}` : ""}</Badge>}
                  <span className="text-slate-400">{r.answeredAt?.toISOString().slice(0, 10)}</span>
                </div>
                <p className="whitespace-pre-line font-medium">{inLang(t.lang, r.question.stem, r.question.stemHi)}</p>
                <p className="mt-2 text-sm"><span className="text-red-700">{t("Your answer:")} {r.selectedOption}. {chosen && inLang(t.lang, chosen.text, chosen.textHi)}</span> · <span className="text-emerald-700">{t("Correct:")} {r.question.correctOption}. {right && inLang(t.lang, right.text, right.textHi)}</span></p>
                {chosen?.rationale && <p className="mt-1 text-sm text-slate-600">{chosen.rationale}</p>}
                {(r.question.explanation || r.question.explanationHi) && <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{inLang(t.lang, r.question.explanation ?? "", r.question.explanationHi) || r.question.explanationHi}</p>}
                <div className="mt-3 flex flex-wrap items-start gap-3">
                  <StartMockButton type="TOPIC_PRACTICE" topicId={r.topicId} questionCount={5} feedbackMode="IMMEDIATE" className="btn-secondary text-xs" label={t("Retry similar questions")} />
                </div>
                <TutorPanel questionId={r.question.id} selectedOption={r.selectedOption} />
              </Card>
            );
          })}
          {pages > 1 && (
            <nav className="flex gap-3 text-sm" aria-label={t("Pages")}>
              {page > 1 && <Link className="underline" href={qs(page - 1)}>{t("Previous")}</Link>}
              <span className="text-slate-500">{t("Page {n} of {total}", { n: page, total: pages })}</span>
              {page < pages && <Link className="underline" href={qs(page + 1)}>{t("Next")}</Link>}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
