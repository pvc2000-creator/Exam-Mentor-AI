"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ExternalLink, Pin, RefreshCw } from "lucide-react";
import { GrowBar } from "./Motion";
import { tr, type Lang } from "@/lib/i18n";

/** `label` is the English category (it also picks the colour); `labelShown` is what the student reads. */
export type RailNews = { id: string; title: string; titleHi: string | null; label: string; labelShown?: string; date: string; dateIso: string; url: string; pinned: boolean };

const NEWS_TINT: Record<string, string> = {
  Vacancy: "from-sky-500 to-brand-600",
  Application: "from-emerald-500 to-teal-600",
  "Admit card": "from-accent-400 to-accent-600",
  "Exam date": "from-pink-500 to-rose-600",
  "Answer key": "from-violet-500 to-brand-600",
  Result: "from-emerald-500 to-green-700",
  Syllabus: "from-teal-500 to-sky-600",
  Update: "from-slate-500 to-slate-700",
};

/** "Check for new updates": reloads the page data from the server without leaving the page. */
export function RefreshButton({ className, lang = "EN" }: { className?: string; lang?: Lang }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => start(() => { router.refresh(); setDone(true); })}
      className={clsx("chip border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-brand-200 hover:text-brand-700", className)}
      aria-live="polite"
    >
      <RefreshCw aria-hidden className={clsx("h-4 w-4", pending && "animate-spin")} />
      {pending ? tr(lang, "Checking…", "जाँच रहे हैं…") : done ? tr(lang, "Up to date", "सब नया है") : tr(lang, "Check for new", "नया देखें")}
    </button>
  );
}

/** Latest government notices as swipeable cards on phones, a grid on large screens. */
export function NewsRail({ items, lang = "EN" }: { items: RailNews[]; lang?: Lang }) {
  const hi = lang === "HI";
  return (
    <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:[&>li:nth-child(n+4)]:hidden">
      {items.map((n) => (
        <li key={n.id} className="w-[78%] shrink-0 snap-start md:w-auto">
          <a href={n.url} target="_blank" rel="noopener noreferrer" className="group flex h-full flex-col rounded-3xl border border-slate-200/70 bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.98]">
            <span className="flex items-center gap-2">
              <span className={clsx("rounded-full bg-gradient-to-r px-2.5 py-1 text-[11px] font-bold text-white", NEWS_TINT[n.label] ?? NEWS_TINT.Update)}>{n.labelShown ?? n.label}</span>
              {n.pinned && <span className="inline-flex items-center gap-1 rounded-full bg-accent-100 px-2 py-1 text-[11px] font-bold text-accent-600"><Pin aria-hidden className="h-3 w-3" />{hi ? "ज़रूरी" : "Important"}</span>}
            </span>
            <span className="mt-3 line-clamp-3 block font-bold leading-snug text-slate-900 group-hover:text-brand-700">{hi && n.titleHi ? n.titleHi : n.title}</span>
            {n.titleHi && <span className="mt-1 line-clamp-1 block text-sm text-slate-600">{hi ? n.title : n.titleHi}</span>}
            <span className="mt-auto flex items-center justify-between pt-3 text-xs font-semibold text-slate-500">
              <time dateTime={n.dateIso}>{n.date}</time>
              <span className="inline-flex items-center gap-1 text-brand-600">{hi ? "खोलें" : "Open"} <ExternalLink aria-hidden className="h-3.5 w-3.5" /></span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export type TrendPoint = { id: string; pct: number; title: string; date: string };
export type SubjectRow = { id: string; name: string; correct: number; total: number };

/** Two views of performance behind tabs: marks in recent tests, and how each subject is going. */
export function PerfTabs({ trend, subjects, lang = "EN" }: { trend: TrendPoint[]; subjects: SubjectRow[]; lang?: Lang }) {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const [tab, setTab] = useState<"marks" | "subjects">("marks");
  const shown = subjects.filter((s) => s.total > 0);
  return (
    <div className="rounded-3xl border border-slate-200/70 bg-slate-50/60 p-3 sm:p-4">
      <div role="tablist" aria-label={t("Performance view", "प्रदर्शन")} className="mb-3 inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-slate-200">
        {([["marks", t("Recent tests", "हाल के टेस्ट")], ["subjects", t("By subject", "विषय के हिसाब से")]] as const).map(([k, l]) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={clsx("rounded-full px-4 py-1.5 text-sm font-bold transition", tab === k ? "bg-night-900 text-white shadow" : "text-slate-500 hover:text-slate-800")}
          >
            {l}
          </button>
        ))}
      </div>
      {tab === "marks" ? (
        <div className="flex h-40 items-end gap-2" role="img" aria-label={`${t("Recent marks", "हाल के अंक")}: ${trend.map((x) => `${x.pct}%`).join(", ")}`}>
          {trend.map((p, i) => {
            const last = i === trend.length - 1;
            return (
              <Link key={p.id} href={`/results/${p.id}`} title={`${p.title}: ${p.pct}%`} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                <span className={clsx("text-[11px] font-extrabold", last ? "text-accent-600" : "text-slate-500")}>{p.pct}%</span>
                <span
                  className={clsx("block w-full max-w-12 origin-bottom animate-[pop_0.6s_ease-out_both] rounded-xl transition group-hover:brightness-110", last ? "bg-gradient-to-t from-accent-500 to-accent-300 shadow-glow" : "bg-gradient-to-t from-brand-500 to-brand-300")}
                  style={{ height: `${Math.max(6, p.pct)}%`, animationDelay: `${i * 70}ms` }}
                />
                <span className="truncate text-[10px] font-semibold text-slate-400">{p.date}</span>
              </Link>
            );
          })}
        </div>
      ) : shown.length ? (
        <ul className="space-y-3">
          {shown.map((s) => {
            const p = Math.round((s.correct / s.total) * 100);
            return (
              <li key={s.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-bold text-slate-800">{s.name}</span>
                  <span className="shrink-0 font-extrabold text-slate-900">{p}%</span>
                </div>
                <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-white ring-1 ring-slate-200">
                  <GrowBar value={p} className={clsx("h-3 rounded-full bg-gradient-to-r", p >= 70 ? "from-emerald-400 to-emerald-600" : p >= 45 ? "from-brand-300 to-brand-600" : "from-accent-300 to-accent-600")} />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{t(`${s.correct} right out of ${s.total} questions`, `${s.total} प्रश्नों में से ${s.correct} सही`)}</p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted">{t("Shows after your first test.", "आपके पहले टेस्ट के बाद दिखेगा।")}</p>
      )}
    </div>
  );
}
