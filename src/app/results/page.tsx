import Link from "next/link";
import { ChevronRight, Clock, PlayCircle } from "lucide-react";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { expireOverdue } from "@/lib/server/mocks";
import { Badge, Empty, PageHeader, ScoreRing } from "@/components/ui";
import { StartMockButton } from "@/components/StartMockButton";
import { MOCK_TYPE_LABEL, MOCK_TYPE_LABEL_HI, testTitle } from "@/lib/labels";
import { getLang } from "@/lib/server/lang";
import { dateText, tr } from "@/lib/i18n";

export const metadata = { title: "My mock results · ExamMentor AI" };
const PAGE = 20;

export default async function MockResults({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requirePageUser();
  await expireOverdue(user.id);
  const lang = await getLang();
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [total, attempts] = await Promise.all([
    prisma.attempt.count({ where: { userId: user.id } }),
    prisma.attempt.findMany({
      where: { userId: user.id },
      orderBy: { startedAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      include: { mockTest: { select: { type: true, title: true, questionCount: true } } },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const done = attempts.filter((a) => a.status !== "IN_PROGRESS" && a.maxScore);
  const pcts = done.map((a) => Math.round(((a.score ?? 0) / (a.maxScore ?? 1)) * 100));
  const best = pcts.length ? Math.max(...pcts) : null;
  const avg = pcts.length ? Math.round(pcts.reduce((x, y) => x + y, 0) / pcts.length) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("My mock results", "मेरे मॉक रिज़ल्ट")}
        subtitle={t(`${total} ${total === 1 ? "test" : "tests"}. Tap any test to open its full result.`, `${total} टेस्ट। पूरा रिज़ल्ट खोलने के लिए किसी भी टेस्ट पर टैप करें।`)}
        action={<StartMockButton type="ADAPTIVE_WEAKNESS" label={t("Next personalised mock", "मेरे लिए बना अगला मॉक")} lang={lang} />}
      />
      {best !== null && (
        <section aria-label={t("Summary", "सारांश")} className="hero grid animate-rise grid-cols-3 gap-2 p-4 sm:gap-3 sm:p-5">
          {[["tests", t("Tests", "टेस्ट"), String(total)], ["best", t("Best", "सबसे अच्छा"), `${best}%`], ["avg", t("Average", "औसत"), `${avg}%`]].map(([k, l, v]) => (
            <div key={k} className="glass relative p-3 text-center">
              <p className="text-2xl font-extrabold sm:text-3xl">{v}</p>
              <p className="text-xs font-semibold text-white/60">{l}{k !== "tests" && total > PAGE ? t(" (shown)", " (दिखाए गए)") : ""}</p>
            </div>
          ))}
        </section>
      )}
      {attempts.length === 0 ? (
        <Empty title={t("No tests yet", "अभी कोई टेस्ट नहीं")}>
          <Link href="/mocks" className="link">{t("Take your first mock test", "अपना पहला मॉक टेस्ट दें")}</Link>
        </Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {attempts.map((a) => {
            const open = a.status === "IN_PROGRESS";
            const locked = !open && !a.reviewCompletedAt;
            const p = a.maxScore ? Math.round(((a.score ?? 0) / a.maxScore) * 100) : 0;
            const href = open ? `/attempt/${a.id}` : locked ? `/results/${a.id}/review` : `/results/${a.id}`;
            return (
              <li key={a.id}>
                <Link href={href} className="card-link group flex items-center gap-3 p-4 sm:p-4">
                  {open ? (
                    <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600"><PlayCircle className="h-6 w-6" /></span>
                  ) : (
                    <ScoreRing value={p} size={48} />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 block font-semibold text-slate-900">{testTitle(a.mockTest, lang)}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      {testTitle(a.mockTest) !== MOCK_TYPE_LABEL[a.mockTest.type] && <span>{(lang === "HI" ? MOCK_TYPE_LABEL_HI : MOCK_TYPE_LABEL)[a.mockTest.type] ?? a.mockTest.type}</span>}
                      <span className="inline-flex items-center gap-1"><Clock aria-hidden className="h-3 w-3" />{dateText(lang, a.submittedAt ?? a.startedAt, { day: "numeric", month: "short", year: "numeric" })}</span>
                    </span>
                    <span className="mt-1 block">
                      {open ? <Badge tone="amber">{t("Not finished · tap to resume", "अधूरा · जारी रखने के लिए टैप करें")}</Badge> : locked ? <Badge tone="red">{t("Mark your mistakes to see the result", "रिज़ल्ट देखने के लिए गलतियों के कारण चुनें")}</Badge> : a.status === "AUTO_SUBMITTED" ? <Badge tone="purple">{t("Time ran out", "समय खत्म हुआ")}</Badge> : null}
                    </span>
                  </span>
                  {!open && (
                    <span className="shrink-0 text-right">
                      <span className="block text-lg font-bold text-slate-900">{a.score ?? 0}<span className="text-sm font-medium text-slate-400">/{a.maxScore ?? a.mockTest.questionCount}</span></span>
                      <span className="block text-xs text-slate-500">{a.correctCount ?? 0} {t("right", "सही")}</span>
                    </span>
                  )}
                  <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label={t("Pages", "पेज")}>
          {page > 1 && <Link className="btn-secondary" href={`/results?page=${page - 1}`}>← {t("Newer", "नए")}</Link>}
          <span className="text-slate-500">{t(`Page ${page} of ${pages}`, `पेज ${page} / ${pages}`)}</span>
          {page < pages && <Link className="btn-secondary" href={`/results?page=${page + 1}`}>{t("Older", "पुराने")} →</Link>}
        </nav>
      )}
    </div>
  );
}
