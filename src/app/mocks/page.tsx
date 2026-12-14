import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { expireOverdue } from "@/lib/server/mocks";
import { topicCatalog } from "@/lib/server/queries";
import { Card, PageHeader } from "@/components/ui";
import { MockPicker } from "@/components/MockPicker";
import { testTitle } from "@/lib/labels";
import { getHindiNames, getT } from "@/lib/i18n/server";
import { nameIn } from "@/lib/i18n/core";

export const metadata = { title: "Take a mock test · ExamMentor AI" };

const KNOWN = ["ADAPTIVE_WEAKNESS", "FULL_LENGTH", "SUBJECT", "TOPIC_PRACTICE", "SPEED_DRILL", "REVISION", "MIXED", "DIAGNOSTIC"] as const;

export default async function MocksPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const initialType = (KNOWN as readonly string[]).includes(type ?? "") ? (type as (typeof KNOWN)[number]) : undefined;
  const user = await requirePageUser();
  await expireOverdue(user.id);
  const [t, names, catalog, total, open] = await Promise.all([
    getT(),
    getHindiNames(),
    topicCatalog(),
    prisma.attempt.count({ where: { userId: user.id } }),
    prisma.attempt.findFirst({ where: { userId: user.id, status: "IN_PROGRESS" }, orderBy: { startedAt: "desc" }, include: { mockTest: { select: { type: true, title: true } } } }),
  ]);
  const subjects = catalog.subjects.map((s) => ({ id: s.id, name: nameIn(t.lang, s), topics: s.topics.map((tp) => ({ id: tp.id, name: nameIn(t.lang, tp) })) }));
  return (
    <div className="space-y-6">
      <PageHeader title={t("Take a mock test")} subtitle={t("Pick the kind of test you want: full exam, one subject, one topic, or a test made just for you.")} />
      {open && (
        <Link href={`/attempt/${open.id}`} className="card-link flex items-center justify-between gap-3 border-brand-200 bg-brand-50/80">
          <span><span className="block font-semibold">{t("You have an unfinished test:")} {testTitle(open.mockTest, t, names)}</span><span className="muted">{t("Your answers are saved.")}</span></span>
          <span className="btn-primary shrink-0">{t("Resume")}</span>
        </Link>
      )}
      <Card><MockPicker key={initialType ?? "default"} subjects={subjects} initialType={initialType} /></Card>
      {total > 0 && (
        <Link href="/results" className="card-link group flex items-center gap-3">
          <span aria-hidden className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><ClipboardList className="h-5 w-5" /></span>
          <span className="flex-1"><span className="block font-semibold text-slate-900">{t("My mock results")}</span><span className="muted">{t.n(total, "{n} test taken. See the result of each one.", "{n} tests taken. See the result of each one.")}</span></span>
          <ArrowRight aria-hidden className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
        </Link>
      )}
    </div>
  );
}
