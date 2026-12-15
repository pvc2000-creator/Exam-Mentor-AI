"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ChevronUp, ExternalLink, Megaphone, Pin, RefreshCw, X } from "lucide-react";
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

/**
 * Government updates as a slim bar fixed near the bottom of the screen. Swiping it up (or tapping it)
 * pops up a panel with every recent notice, so updates are always one gesture away without filling the page.
 */
export function UpdatesDrawer({ items, lang = "EN" }: { items: RailNews[]; lang?: Lang }) {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const hi = lang === "HI";
  const [open, setOpen] = useState(false);
  const [startY, setStartY] = useState<number | null>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);
  const newest = items[0];
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        onTouchStart={(e) => setStartY(e.touches[0].clientY)}
        onTouchMove={(e) => startY !== null && startY - e.touches[0].clientY > 25 && (setStartY(null), setOpen(true))}
        aria-expanded={open}
        aria-controls="updates-panel"
        className="fixed inset-x-3 bottom-[5.6rem] z-30 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-night-900 px-3.5 py-2.5 text-left text-white shadow-lift ring-1 ring-white/10 transition active:scale-[0.98] lg:bottom-5 lg:left-auto lg:right-6 lg:mx-0 lg:w-96"
      >
        <span aria-hidden className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-500">
          <Megaphone className="h-5 w-5" />
          {items.length > 0 && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-accent-500 ring-2 ring-night-900" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-extrabold">{t("Government updates", "सरकारी अपडेट")}{items.length ? ` · ${items.length}` : ""}</span>
          <span className="block truncate text-xs text-white/60">{newest ? (hi && newest.titleHi ? newest.titleHi : newest.title) : t("No updates yet", "अभी कोई अपडेट नहीं")}</span>
        </span>
        <ChevronUp aria-hidden className="h-5 w-5 shrink-0 animate-bounce text-accent-300" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50">
          <button type="button" aria-label={t("Close updates", "अपडेट बंद करें")} className="absolute inset-0 cursor-default bg-night-950/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <section
            id="updates-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="updates-title"
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[85dvh] max-w-2xl animate-[slideup_0.28s_cubic-bezier(0.2,0.8,0.2,1)] flex-col rounded-t-[28px] bg-[#f4f6fc] shadow-2xl"
          >
            <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-slate-300" aria-hidden />
            <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3">
              <h2 id="updates-title" className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Megaphone aria-hidden className="h-5 w-5 text-sky-500" /> {t("Government updates", "सरकारी अपडेट")}</h2>
              <button type="button" onClick={() => setOpen(false)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-slate-600 shadow-sm">
                <X aria-hidden className="h-4 w-4" /> {t("Close", "बंद करें")}
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-4">
              {items.length ? (
                <ul className="space-y-2.5">
                  {items.map((n) => (
                    <li key={n.id}>
                      <a href={n.url} target="_blank" rel="noopener noreferrer" className="flex flex-col gap-1.5 rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-sm">
                        <span className="flex items-center gap-2">
                          <span className={clsx("rounded-full bg-gradient-to-r px-2.5 py-0.5 text-[11px] font-bold text-white", NEWS_TINT[n.label] ?? NEWS_TINT.Update)}>{n.labelShown ?? n.label}</span>
                          <time dateTime={n.dateIso} className="text-xs font-semibold text-slate-500">{n.date}</time>
                          {n.pinned && <Pin aria-label={hi ? "ज़रूरी" : "Important"} className="h-3.5 w-3.5 text-accent-600" />}
                        </span>
                        <span className="font-bold leading-snug text-slate-900">{hi && n.titleHi ? n.titleHi : n.title}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">{t("Open notice", "सूचना खोलें")} <ExternalLink aria-hidden className="h-3.5 w-3.5" /></span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl bg-white p-4 text-slate-600">{t("No updates posted yet. New notices will show here.", "अभी कोई अपडेट नहीं। नई सूचनाएँ यहाँ दिखेंगी।")}</p>
              )}
            </div>
            <div className="border-t border-slate-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <Link href="/news" className="btn-secondary w-full">{t("See all updates", "सभी अपडेट देखें")}</Link>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
