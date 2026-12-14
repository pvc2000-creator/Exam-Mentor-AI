import Link from "next/link";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { topicCatalog } from "@/lib/server/queries";
import { openMistakes } from "@/lib/server/profile";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { StartMockButton } from "@/components/StartMockButton";
import { TutorPanel } from "@/components/TutorPanel";
import { PATTERN_WORDS, MISTAKE_WORDS, inLang } from "@/lib/result-words";
import type { ErrorCategoryT } from "@/lib/engine/errors";
import type { StudentErrorTypeT } from "@/lib/engine/student-errors";
import type { QuestionOption } from "@/lib/questions/types";
import { getLang } from "@/lib/server/lang";
import { dateText, pick, tr } from "@/lib/i18n";

export const metadata = { title: "Practise old mistakes · ExamMentor AI" };
const PAGE = 10;

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ page?: string; topic?: string }> }) {
  const [user, lang] = await Promise.all([requirePageUser(), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const catalog = await topicCatalog();
  const topic = sp.topic && catalog.topicName.has(sp.topic) ? sp.topic : null;
  // Open mistakes: latest answer wrong, and not fixed since by a right answer on the same skill.
  const open = await openMistakes(user.id, { topicId: topic });
  const total = open.length;
  const ids = open.slice((page - 1) * PAGE, page * PAGE).map((r) => r.responseId);
  const rows = await prisma.response.findMany({
    where: { id: { in: ids }, userId: user.id },
    include: { question: { select: { id: true, stem: true, stemHi: true, options: true, correctOption: true, explanation: true, explanationHi: true } } },
  });
  const order = new Map(ids.map((id, i) => [id, i]));
  rows.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (p: number) => `/review?page=${p}${topic ? `&topic=${topic}` : ""}`;
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Practise old mistakes", "पुरानी गलतियों का अभ्यास")}
        subtitle={t(
          "Questions you got wrong and have not fixed yet. A mistake leaves this list when you get the same question, or a new question on the same thing, right.",
          "वे प्रश्न जो गलत हुए और अभी ठीक नहीं हुए। जब आप वही प्रश्न, या उसी चीज़ पर नया प्रश्न सही कर लेते हैं, तो गलती इस सूची से हट जाती है।",
        )}
      />
      <form className="flex items-end gap-2" action="/review">
        <div>
          <label className="label" htmlFor="topic">{t("Filter by topic", "टॉपिक चुनें")}</label>
          <select id="topic" name="topic" defaultValue={topic ?? ""} className="input">
            <option value="">{t("All topics", "सभी टॉपिक")}</option>
            {catalog.subjects.map((s) => <optgroup key={s.id} label={catalog.subjectLabel(s.id, lang)}>{s.topics.map((x) => <option key={x.id} value={x.id}>{catalog.topicLabel(x.id, lang)}</option>)}</optgroup>)}
          </select>
        </div>
        <button className="btn-secondary" type="submit">{t("Apply", "लागू करें")}</button>
      </form>
      {total === 0 ? (
        <Empty title={t("Nothing to practise", "अभ्यास के लिए कुछ नहीं")}>{t("Questions you get wrong will appear here until you get them right.", "जो प्रश्न गलत होंगे, वे तब तक यहाँ दिखेंगे जब तक आप उन्हें सही नहीं कर लेते।")}</Empty>
      ) : (
        <>
          <p className="muted">{t(`${total} ${total === 1 ? "question" : "questions"} to practise.`, `अभ्यास के लिए ${total} प्रश्न।`)}</p>
          {rows.map((r) => {
            const opts = r.question.options as unknown as QuestionOption[];
            const chosen = opts.find((o) => o.key === r.selectedOption);
            const right = opts.find((o) => o.key === r.question.correctOption);
            const mine = r.studentErrorType ? inLang(MISTAKE_WORDS[r.studentErrorType as StudentErrorTypeT], lang) : null;
            const app = !mine && r.errorCategory ? inLang(PATTERN_WORDS[r.errorCategory as ErrorCategoryT], lang) : null;
            const explanation = pick(lang, r.question.explanation ?? "", r.question.explanationHi);
            return (
              <Card key={r.id}>
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                  <Link className="underline" href={`/syllabus/${r.topicId}`}>{catalog.topicLabel(r.topicId, lang)}</Link>
                  {mine && <Badge tone="red">{t("You said:", "आपने बताया:")} {mine.name}</Badge>}
                  {app && <Badge tone="gray">{t("App's guess:", "ऐप का अंदाज़ा:")} {app.name}</Badge>}
                  <span className="text-slate-400">{dateText(lang, r.answeredAt, { day: "numeric", month: "short" })}</span>
                </div>
                <p className="font-medium">{pick(lang, r.question.stem, r.question.stemHi)}</p>
                <p className="mt-2 text-sm">
                  <span className="text-red-700">{t("Your answer:", "आपका उत्तर:")} {r.selectedOption}. {pick(lang, chosen?.text ?? "", chosen?.textHi)}</span> ·{" "}
                  <span className="text-emerald-700">{t("Right answer:", "सही उत्तर:")} {r.question.correctOption}. {pick(lang, right?.text ?? "", right?.textHi)}</span>
                </p>
                {chosen?.rationale && <p className="mt-1 text-sm text-slate-600">{t("Why yours is wrong:", "आपका उत्तर गलत क्यों:")} {chosen.rationale}</p>}
                {explanation && <p className="mt-1 whitespace-pre-line text-sm text-slate-700"><strong>{t("How to solve it:", "इसे कैसे हल करें:")}</strong> {explanation}</p>}
                {mine && (
                  <div className="mt-2 rounded-lg bg-amber-50 p-2.5 text-sm text-amber-950">
                    <strong>{t("So next time:", "अगली बार:")}</strong>
                    <ol className="mt-0.5 list-decimal space-y-0.5 pl-5">{mine.fix.map((f) => <li key={f}>{f}</li>)}</ol>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap items-start gap-3">
                  <StartMockButton type="TOPIC_PRACTICE" topicId={r.topicId} questionCount={5} feedbackMode="IMMEDIATE" className="btn-secondary text-xs" label={t("Try 5 questions on this topic", "इस टॉपिक के 5 प्रश्न हल करें")} lang={lang} />
                </div>
                <TutorPanel questionId={r.question.id} selectedOption={r.selectedOption} lang={lang} />
              </Card>
            );
          })}
          {pages > 1 && (
            <nav className="flex gap-3 text-sm" aria-label={t("Pages", "पेज")}>
              {page > 1 && <Link className="underline" href={qs(page - 1)}>{t("Previous", "पिछला")}</Link>}
              <span className="text-slate-500">{t(`Page ${page} of ${pages}`, `पेज ${page} / ${pages}`)}</span>
              {page < pages && <Link className="underline" href={qs(page + 1)}>{t("Next", "अगला")}</Link>}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
