import Link from "next/link";
import { ChevronRight, Clock, PlayCircle } from "lucide-react";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { expireOverdue } from "@/lib/server/mocks";
import { Badge, Empty, PageHeader, ScoreRing } from "@/components/ui";
import { StartMockButton } from "@/components/StartMockButton";
import { MOCK_TYPE_LABEL, testTitle } from "@/lib/labels";
import { getHindiNames, getT } from "@/lib/i18n/server";
import { locale, tx } from "@/lib/i18n/core";

export const metadata = { title: "My mock results · ExamMentor AI" };
const PAGE = 20;

export default async function MockResults({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requirePageUser();
  await expireOverdue(user.id);
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [t, names, total, attempts] = await Promise.all([
    getT(),
    getHindiNames(),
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
        title={t("My mock results")}
        subtitle={t.n(total, "{n} test. Tap any test to open its full result.", "{n} tests. Tap any test to open its full result.")}
        action={<StartMockButton type="ADAPTIVE_WEAKNESS" label={t("Next personalised mock")} />}
      />
      {best !== null && (
        <section aria-label={t("Summary")} className="hero grid animate-rise grid-cols-3 gap-2 p-4 sm:gap-3 sm:p-5">
          {[[tx("Tests"), String(total)], [tx("Best"), `${best}%`], [tx("Average"), `${avg}%`]].map(([l, v]) => (
            <div key={l} className="glass relative p-3 text-center">
              <p className="text-2xl font-extrabold sm:text-3xl">{v}</p>
              <p className="text-xs font-semibold text-white/60">{t(l)}{l !== "Tests" && total > PAGE ? ` ${t("(shown)")}` : ""}</p>
            </div>
          ))}
        </section>
      )}
      {attempts.length === 0 ? (
        <Empty title={t("No tests yet")}>
          <Link href="/mocks" className="link">{t("Take your first mock test")}</Link>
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
                    <span className="line-clamp-2 block font-semibold text-slate-900">{testTitle(a.mockTest, t, names)}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      {testTitle(a.mockTest) !== MOCK_TYPE_LABEL[a.mockTest.type] && <span>{t(MOCK_TYPE_LABEL[a.mockTest.type] ?? a.mockTest.type)}</span>}
                      <span className="inline-flex items-center gap-1"><Clock aria-hidden className="h-3 w-3" />{(a.submittedAt ?? a.startedAt).toLocaleDateString(locale(t.lang), { day: "numeric", month: "short", year: "numeric" })}</span>
                    </span>
                    <span className="mt-1 block">
                      {open ? <Badge tone="amber">{t("Not finished · tap to resume")}</Badge> : locked ? <Badge tone="red">{t("Mark your mistakes to see the result")}</Badge> : a.status === "AUTO_SUBMITTED" ? <Badge tone="purple">{t("Time ran out")}</Badge> : null}
                    </span>
                  </span>
                  {!open && (
                    <span className="shrink-0 text-right">
                      <span className="block text-lg font-bold text-slate-900">{a.score ?? 0}<span className="text-sm font-medium text-slate-400">/{a.maxScore ?? a.mockTest.questionCount}</span></span>
                      <span className="block text-xs text-slate-500">{t("{n} right", { n: a.correctCount ?? 0 })}</span>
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
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label={t("Pages")}>
          {page > 1 && <Link className="btn-secondary" href={`/results?page=${page - 1}`}>{t("← Newer")}</Link>}
          <span className="text-slate-500">{t("Page {n} of {total}", { n: page, total: pages })}</span>
          {page < pages && <Link className="btn-secondary" href={`/results?page=${page + 1}`}>{t("Older →")}</Link>}
        </nav>
      )}
    </div>
  );
}
