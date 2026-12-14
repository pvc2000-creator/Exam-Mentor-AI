import Link from "next/link";
import clsx from "clsx";
import { CalendarDays, ExternalLink, Pin } from "lucide-react";
import { latestNews, NEWS_CATEGORIES, NEWS_LABEL, NEWS_LABEL_HI } from "@/lib/server/news";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";
import { Empty, PageHeader } from "@/components/ui";
import { RefreshButton } from "@/components/DashboardParts";

export const metadata = { title: "Government updates · ExamMentor AI" };
export const dynamic = "force-dynamic";

type Cat = (typeof NEWS_CATEGORIES)[number];

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const [all, lang] = await Promise.all([latestNews(100), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const hi = lang === "HI";
  const LABEL = hi ? NEWS_LABEL_HI : NEWS_LABEL;
  const cat = NEWS_CATEGORIES.includes(type as Cat) ? (type as Cat) : null;
  const items = cat ? all.filter((n) => n.category === cat) : all;
  const present = NEWS_CATEGORIES.filter((c) => all.some((n) => n.category === c));
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Government updates", "सरकारी अपडेट")}
        subtitle={t(
          "Vacancies, application dates, admit cards, answer keys and results for MP Police Constable. Always confirm on the official website before acting.",
          "MP पुलिस कांस्टेबल की भर्ती, आवेदन की तारीखें, एडमिट कार्ड, आंसर की और रिज़ल्ट। कुछ भी करने से पहले आधिकारिक वेबसाइट पर ज़रूर जाँचें।",
        )}
        action={<RefreshButton lang={lang} />}
      />
      {present.length > 1 && (
        <nav aria-label={t("Filter updates", "अपडेट छाँटें")} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip href="/news" on={!cat}>{t("All", "सभी")}</Chip>
          {present.map((c) => <Chip key={c} href={`/news?type=${c}`} on={cat === c}>{LABEL[c]}</Chip>)}
        </nav>
      )}
      {items.length === 0 ? (
        <Empty title={t("No updates posted yet", "अभी कोई अपडेट नहीं")}>{t("New notices will show here. You can also check esb.mp.gov.in.", "नई सूचनाएँ यहाँ दिखेंगी। आप esb.mp.gov.in भी देख सकते हैं।")}</Empty>
      ) : (
        <ul className="space-y-3">
          {items.map((n) => (
            <li key={n.id} className={clsx("card relative animate-rise overflow-hidden p-4 pl-5 sm:p-5 sm:pl-6", n.isPinned && "border-accent-300 bg-gradient-to-br from-accent-50 to-white")}>
              <span aria-hidden className={clsx("absolute inset-y-0 left-0 w-1.5", n.isPinned ? "bg-gradient-to-b from-accent-400 to-accent-600" : "bg-gradient-to-b from-brand-400 to-brand-700")} />
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-night-900 px-2.5 py-1 font-bold text-white">{LABEL[n.category]}</span>
                {n.isPinned && <span className="inline-flex items-center gap-1 rounded-full bg-accent-100 px-2.5 py-1 font-bold text-accent-600"><Pin aria-hidden className="h-3 w-3" />{t("Important", "ज़रूरी")}</span>}
                <time className="inline-flex items-center gap-1 text-slate-500" dateTime={n.publishedOn.toISOString().slice(0, 10)}>
                  <CalendarDays aria-hidden className="h-3.5 w-3.5" />
                  {n.publishedOn.toLocaleDateString(hi ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
                </time>
              </div>
              <h2 className="mt-2.5 text-lg font-extrabold leading-snug text-slate-900">{hi && n.titleHi ? n.titleHi : n.title}</h2>
              {n.titleHi && <p className="text-slate-700">{hi ? n.title : n.titleHi}</p>}
              {n.summary && <p className="mt-1.5 text-sm text-slate-600">{n.summary}</p>}
              <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer" className="btn-primary mt-3 px-4 py-2">
                {t("Open official notice", "आधिकारिक सूचना खोलें")} <ExternalLink aria-hidden className="h-4 w-4" />
              </a>
              <p className="mt-1.5 text-xs text-slate-500">{t("Source:", "स्रोत:")} {n.sourceName ?? new URL(n.sourceUrl).hostname}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Chip({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className={clsx("chip", on ? "bg-night-900 text-white shadow-lg" : "border border-slate-200 bg-white text-slate-700 hover:border-brand-200 hover:text-brand-700")}>
      {children}
    </Link>
  );
}
