import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { requirePageUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { expireOverdue } from "@/lib/server/mocks";
import { topicCatalog } from "@/lib/server/queries";
import { Card, PageHeader } from "@/components/ui";
import { MockPicker } from "@/components/MockPicker";
import { testTitle } from "@/lib/labels";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Take a mock test · ExamMentor AI" };

const KNOWN = ["ADAPTIVE_WEAKNESS", "FULL_LENGTH", "SUBJECT", "TOPIC_PRACTICE", "SPEED_DRILL", "REVISION", "MIXED", "DIAGNOSTIC"] as const;

export default async function MocksPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const initialType = (KNOWN as readonly string[]).includes(type ?? "") ? (type as (typeof KNOWN)[number]) : undefined;
  const user = await requirePageUser();
  await expireOverdue(user.id);
  const lang = await getLang();
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const [catalog, total, open] = await Promise.all([
    topicCatalog(),
    prisma.attempt.count({ where: { userId: user.id } }),
    prisma.attempt.findFirst({ where: { userId: user.id, status: "IN_PROGRESS" }, orderBy: { startedAt: "desc" }, include: { mockTest: { select: { type: true, title: true } } } }),
  ]);
  const subjects = catalog.subjects.map((s) => ({ id: s.id, name: catalog.subjectLabel(s.id, lang), topics: s.topics.map((x) => ({ id: x.id, name: catalog.topicLabel(x.id, lang) })) }));
  return (
    <div className="space-y-6">
      <PageHeader title={t("Take a mock test", "मॉक टेस्ट दें")} subtitle={t("Pick the kind of test you want: full exam, one subject, one topic, or a test made just for you.", "जैसा टेस्ट चाहिए वैसा चुनें: पूरी परीक्षा, एक विषय, एक टॉपिक, या केवल आपके लिए बना टेस्ट।")} />
      {open && (
        <Link href={`/attempt/${open.id}`} className="card-link flex items-center justify-between gap-3 border-brand-200 bg-brand-50/80">
          <span><span className="block font-semibold">{t("You have an unfinished test:", "आपका एक टेस्ट अधूरा है:")} {testTitle(open.mockTest, lang)}</span><span className="muted">{t("Your answers are saved.", "आपके उत्तर सेव हैं।")}</span></span>
          <span className="btn-primary shrink-0">{t("Resume", "जारी रखें")}</span>
        </Link>
      )}
      <Card><MockPicker key={initialType ?? "default"} subjects={subjects} initialType={initialType} lang={lang} /></Card>
      {total > 0 && (
        <Link href="/results" className="card-link group flex items-center gap-3">
          <span aria-hidden className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><ClipboardList className="h-5 w-5" /></span>
          <span className="flex-1"><span className="block font-semibold text-slate-900">{t("My mock results", "मेरे मॉक रिज़ल्ट")}</span><span className="muted">{t(`${total} ${total === 1 ? "test" : "tests"} taken. See the result of each one.`, `${total} टेस्ट दिए। हर एक का रिज़ल्ट देखें।`)}</span></span>
          <ArrowRight aria-hidden className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
        </Link>
      )}
    </div>
  );
}
