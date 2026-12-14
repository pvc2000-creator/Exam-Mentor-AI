import { NEWS_LABEL, NEWS_LABEL_HI } from "@/lib/server/news";
import { tr, type Lang } from "@/lib/i18n";

type Item = { id: string; title: string; titleHi: string | null; summary: string | null; category: keyof typeof NEWS_LABEL; sourceUrl: string; sourceName: string | null; publishedOn: Date; isPinned: boolean };

/** Exam news list. Every item links to the official notice. */
export function NewsList({ items, empty, lang = "EN" }: { items: Item[]; empty?: string; lang?: Lang }) {
  empty ??= tr(lang, "No updates posted yet.", "अभी कोई अपडेट नहीं।");
  if (!items.length) return <p className="muted text-sm">{empty}</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((n) => (
        <li key={n.id} className="py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-brand-100 px-2 py-0.5 font-medium text-brand-700">{lang === "HI" ? NEWS_LABEL_HI[n.category] : NEWS_LABEL[n.category]}</span>
            {n.isPinned && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">{tr(lang, "Important", "ज़रूरी")}</span>}
            <time className="text-slate-500" dateTime={n.publishedOn.toISOString().slice(0, 10)}>{n.publishedOn.toLocaleDateString(lang === "HI" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</time>
          </div>
          <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block font-medium text-slate-900 hover:underline">{lang === "HI" && n.titleHi ? n.titleHi : n.title}</a>
          {n.titleHi && <p className="text-sm text-slate-700">{lang === "HI" ? n.title : n.titleHi}</p>}
          {n.summary && <p className="mt-0.5 text-sm text-slate-600">{n.summary}</p>}
          <p className="mt-0.5 text-xs text-slate-500">{tr(lang, "Source", "स्रोत")}: <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">{n.sourceName ?? new URL(n.sourceUrl).hostname}</a></p>
        </li>
      ))}
    </ul>
  );
}
