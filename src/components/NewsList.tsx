import { NEWS_LABEL } from "@/lib/server/news";
import { getT } from "@/lib/i18n/server";
import { locale } from "@/lib/i18n/core";

type Item = { id: string; title: string; titleHi: string | null; summary: string | null; category: keyof typeof NEWS_LABEL; sourceUrl: string; sourceName: string | null; publishedOn: Date; isPinned: boolean };

/** Exam news list. Every item links to the official notice. */
export async function NewsList({ items, empty }: { items: Item[]; empty?: string }) {
  const t = await getT();
  const hi = t.lang === "HI";
  if (!items.length) return <p className="muted text-sm">{empty ?? t("No updates posted yet.")}</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((n) => (
        <li key={n.id} className="py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-brand-100 px-2 py-0.5 font-medium text-brand-700">{t(NEWS_LABEL[n.category])}</span>
            {n.isPinned && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">{t("Important")}</span>}
            <time className="text-slate-500" dateTime={n.publishedOn.toISOString().slice(0, 10)}>{n.publishedOn.toLocaleDateString(locale(t.lang), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</time>
          </div>
          <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block font-medium text-slate-900 hover:underline">{hi && n.titleHi ? n.titleHi : n.title}</a>
          {n.titleHi && <p className="text-sm text-slate-700">{hi ? n.title : n.titleHi}</p>}
          {n.summary && <p className="mt-0.5 text-sm text-slate-600">{n.summary}</p>}
          <p className="mt-0.5 text-xs text-slate-500">{t("Source:")} <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">{n.sourceName ?? new URL(n.sourceUrl).hostname}</a></p>
        </li>
      ))}
    </ul>
  );
}
