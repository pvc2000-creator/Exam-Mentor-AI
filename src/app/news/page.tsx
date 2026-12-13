import Link from "next/link";
import clsx from "clsx";
import { CalendarDays, ExternalLink, Pin } from "lucide-react";
import { latestNews, NEWS_CATEGORIES, NEWS_LABEL } from "@/lib/server/news";
import { Empty, PageHeader } from "@/components/ui";
import { RefreshButton } from "@/components/DashboardParts";

export const metadata = { title: "Government updates · ExamMentor AI" };
export const dynamic = "force-dynamic";

type Cat = (typeof NEWS_CATEGORIES)[number];

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const all = await latestNews(100);
  const cat = NEWS_CATEGORIES.includes(type as Cat) ? (type as Cat) : null;
  const items = cat ? all.filter((n) => n.category === cat) : all;
  const present = NEWS_CATEGORIES.filter((c) => all.some((n) => n.category === c));
  return (
    <div className="space-y-6">
      <PageHeader
        title="Government updates"
        subtitle="Vacancies, application dates, admit cards, answer keys and results for MP Police Constable. Always confirm on the official website before acting."
        action={<RefreshButton />}
      />
      {present.length > 1 && (
        <nav aria-label="Filter updates" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip href="/news" on={!cat}>All</Chip>
          {present.map((c) => <Chip key={c} href={`/news?type=${c}`} on={cat === c}>{NEWS_LABEL[c]}</Chip>)}
        </nav>
      )}
      {items.length === 0 ? (
        <Empty title="No updates posted yet">New notices will show here. You can also check esb.mp.gov.in.</Empty>
      ) : (
        <ul className="space-y-3">
          {items.map((n) => (
            <li key={n.id} className={clsx("card relative animate-rise overflow-hidden p-4 pl-5 sm:p-5 sm:pl-6", n.isPinned && "border-accent-300 bg-gradient-to-br from-accent-50 to-white")}>
              <span aria-hidden className={clsx("absolute inset-y-0 left-0 w-1.5", n.isPinned ? "bg-gradient-to-b from-accent-400 to-accent-600" : "bg-gradient-to-b from-brand-400 to-brand-700")} />
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-night-900 px-2.5 py-1 font-bold text-white">{NEWS_LABEL[n.category]}</span>
                {n.isPinned && <span className="inline-flex items-center gap-1 rounded-full bg-accent-100 px-2.5 py-1 font-bold text-accent-600"><Pin aria-hidden className="h-3 w-3" />Important</span>}
                <time className="inline-flex items-center gap-1 text-slate-500" dateTime={n.publishedOn.toISOString().slice(0, 10)}>
                  <CalendarDays aria-hidden className="h-3.5 w-3.5" />
                  {n.publishedOn.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
                </time>
              </div>
              <h2 className="mt-2.5 text-lg font-extrabold leading-snug text-slate-900">{n.title}</h2>
              {n.titleHi && <p className="text-slate-700">{n.titleHi}</p>}
              {n.summary && <p className="mt-1.5 text-sm text-slate-600">{n.summary}</p>}
              <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer" className="btn-primary mt-3 px-4 py-2">
                Open official notice <ExternalLink aria-hidden className="h-4 w-4" />
              </a>
              <p className="mt-1.5 text-xs text-slate-500">Source: {n.sourceName ?? new URL(n.sourceUrl).hostname}</p>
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
