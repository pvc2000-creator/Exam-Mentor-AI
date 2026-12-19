"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Bell,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  House,
  LayoutGrid,
  LogOut,
  Megaphone,
  PlayCircle,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
  X,
  Zap,
  type LucideIcon,
  Compass,
  SearchCheck,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { LanguageToggle } from "./LanguageToggle";
import { tr, type Lang } from "@/lib/i18n";

type Item = { href: string; label: string; icon: LucideIcon; hint?: string; tint: string };
type Group = { title: string; items: Item[] };

/**
 * The one menu for the whole app: a dark sidebar on large screens, a bottom bar plus a "More" sheet on phones.
 * Kept short on purpose: students should find a mock, their results and their mistakes without thinking.
 */
function menu(isAdmin: boolean, lang: Lang): Group[] {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  return [
    {
      title: t("Main", "मुख्य"),
      items: [
        { href: "/dashboard", label: t("Home", "होम"), icon: House, tint: "bg-brand-500" },
        { href: "/mocks", label: t("Mocks", "मॉक टेस्ट"), icon: PlayCircle, hint: t("Full mock, topic practice, old mistakes", "पूरा मॉक, टॉपिक प्रैक्टिस, पुरानी गलतियाँ"), tint: "bg-accent-500" },
        { href: "/results", label: t("Results", "रिज़ल्ट"), icon: ClipboardList, hint: t("Every test you took", "आपके सभी टेस्ट"), tint: "bg-violet-500" },
        { href: "/news", label: t("Government updates", "सरकारी अपडेट"), icon: Megaphone, hint: t("Vacancy, admit card, result", "भर्ती, एडमिट कार्ड, रिज़ल्ट"), tint: "bg-sky-500" },
        { href: "/plan", label: t("My plan", "मेरा प्लान"), icon: CalendarCheck, hint: t("Day by day to your exam", "परीक्षा तक दिन-ब-दिन"), tint: "bg-emerald-500" },
        { href: "/strategy", label: t("Exam strategy", "परीक्षा रणनीति"), icon: Compass, hint: t("Time plan and when to skip", "समय का प्लान और कब छोड़ें"), tint: "bg-cyan-500" },
      ],
    },
    {
      title: t("My progress", "मेरी प्रगति"),
      items: [
        { href: "/progress", label: t("My overall progress", "मेरी कुल प्रगति"), icon: TrendingUp, hint: t("Average marks, time and more", "औसत अंक, समय और बहुत कुछ"), tint: "bg-brand-700" },
        { href: "/syllabus", label: t("Strong & weak areas", "मज़बूत और कमज़ोर हिस्से"), icon: Target, hint: t("Where you are strong or weak", "आप कहाँ मज़बूत हैं, कहाँ कमज़ोर"), tint: "bg-teal-500" },
        { href: "/errors", label: t("Error log", "गलतियों की सूची"), icon: AlertTriangle, hint: t("Why your answers went wrong", "आपके उत्तर क्यों गलत हुए"), tint: "bg-red-500" },
        { href: "/patterns", label: t("Where my marks go", "मेरे अंक कहाँ जाते हैं"), icon: SearchCheck, hint: t("Your #1 pattern and how to fix it", "आपका #1 पैटर्न और उसका हल"), tint: "bg-fuchsia-500" },
      ],
    },
    {
      title: t("Me", "मैं"),
      items: [
        { href: "/exams", label: t("My exam", "मेरी परीक्षा"), icon: GraduationCap, hint: t("Change your exam", "परीक्षा बदलें"), tint: "bg-accent-600" },
        { href: "/account", label: t("My account", "मेरा खाता"), icon: UserRound, tint: "bg-slate-500" },
        ...(isAdmin ? [{ href: "/admin", label: "Admin", icon: Shield, tint: "bg-night-700" }] : []),
      ],
    },
  ];
}

function useActive(groups: Group[]) {
  const pathname = usePathname() ?? "/";
  // Longest matching link wins, so /results/abc marks "My mock results".
  const all = [...groups.flatMap((g) => g.items.map((i) => i.href))];
  const match = all.filter((h) => pathname === h || pathname.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0];
  return { pathname, active: match };
}

function Logo({ href, dark = false, lang = "EN" }: { href: string; dark?: boolean; lang?: Lang }) {
  return (
    <Link href={href} className={clsx("flex shrink-0 items-center gap-2.5 font-extrabold max-[359px]:gap-1.5", dark ? "text-white" : "text-night-900")}>
      <span aria-hidden className="relative grid h-10 w-10 place-items-center rounded-2xl max-[359px]:h-9 max-[359px]:w-9 bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/30">
        <Zap className="h-5 w-5" fill="currentColor" />
        <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-accent-500" />
      </span>
      <span className="leading-tight">
        ExamMentor <span className={dark ? "text-accent-400" : "text-brand-600"}>AI</span>
        <span className={clsx("block text-[11px] font-semibold max-[359px]:hidden", dark ? "text-white/50" : "text-slate-500")}>{tr(lang, "Your personal exam mentor", "आपका अपना परीक्षा मेंटर")}</span>
      </span>
    </Link>
  );
}

/** Dark sidebar list for large screens. */
function SideList({ groups, active }: { groups: Group[]; active?: string }) {
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-white/35">{g.title}</p>
          <ul className="space-y-1">
            {g.items.map((it) => {
              const on = it.href === active;
              const Icon = it.icon;
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    aria-current={on ? "page" : undefined}
                    className={clsx(
                      "group relative flex min-h-11 items-center gap-3 rounded-2xl px-3 py-2 text-[15px] font-semibold transition",
                      on ? "bg-white text-night-900 shadow-lg" : "text-white/75 hover:bg-white/[0.07] hover:text-white",
                    )}
                  >
                    <span aria-hidden className={clsx("grid h-8 w-8 shrink-0 place-items-center rounded-xl transition", on ? `${it.tint} text-white` : "bg-white/[0.07] text-white/70 group-hover:text-white")}>
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0">
                      <span className="block">{it.label}</span>
                      {it.hint && <span className={clsx("block text-xs font-medium", on ? "text-slate-500" : "text-white/40")}>{it.hint}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Colourful tiles inside the phone menu sheet, like the home screen of a phone. */
const IN_BOTTOM_BAR = new Set(["/dashboard", "/mocks", "/results", "/progress"]);

function SheetGrid({ groups, active, onPick }: { groups: Group[]; active?: string; onPick: () => void }) {
  const items = groups.flatMap((g) => g.items).filter((i) => !IN_BOTTOM_BAR.has(i.href));
  return (
    <ul className="grid grid-cols-3 gap-2.5">
      {items.map((it, i) => {
        const on = it.href === active;
        const Icon = it.icon;
        return (
          <li key={it.href} className="animate-pop" style={{ animationDelay: `${i * 25}ms` }}>
            <Link
              href={it.href}
              onClick={onPick}
              aria-current={on ? "page" : undefined}
              title={it.hint}
              className={clsx(
                "flex h-full min-h-[104px] flex-col items-center gap-2 rounded-3xl border p-3 text-center transition active:scale-95",
                on ? "border-brand-300 bg-brand-50 ring-2 ring-brand-200" : "border-slate-200/70 bg-white",
              )}
            >
              <span aria-hidden className={clsx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white shadow-md", it.tint)}>
                <Icon className="h-6 w-6" />
              </span>
              <span className="text-[13px] font-bold leading-tight text-slate-900">{it.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SignOut({ name, dark = false, lang }: { name: string; dark?: boolean; lang: Lang }) {
  return (
    <div className={clsx("flex items-center gap-2.5 rounded-2xl p-2", dark ? "bg-white/[0.06]" : "bg-slate-100")}>
      <Avatar name={name} />
      <span className={clsx("min-w-0 flex-1 truncate text-sm font-semibold", dark ? "text-white" : "text-slate-800")}>{name}</span>
      <form action={logoutAction}>
        <button type="submit" className={clsx("inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold", dark ? "text-white/70 hover:bg-white/10 hover:text-white" : "text-slate-600 hover:bg-white hover:text-red-600")}>
          <LogOut aria-hidden className="h-4 w-4" /> {tr(lang, "Sign out", "साइन आउट")}
        </button>
      </form>
    </div>
  );
}

function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";
  return (
    <span aria-hidden className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent-400 to-pink-500 text-sm font-extrabold text-white", className)}>
      {initials}
    </span>
  );
}

function Footer({ withBar, lang }: { withBar: boolean; lang: Lang }) {
  return (
    <footer className={clsx("mx-auto max-w-5xl px-4 pt-4 text-xs text-slate-500 sm:px-6", withBar ? "pb-28 lg:pb-10" : "pb-10")}>
      {tr(
        lang,
        "ExamMentor AI is an independent study tool, not affiliated with any exam board or government body. Practice questions are labelled with where they come from. Always confirm exam rules on the official website.",
        "ExamMentor AI एक स्वतंत्र पढ़ाई का साधन है, किसी परीक्षा बोर्ड या सरकारी संस्था से जुड़ा नहीं है। हर प्रश्न पर लिखा है कि वह कहाँ से आया है। परीक्षा के नियम हमेशा आधिकारिक वेबसाइट पर जाँचें।",
      )}
    </footer>
  );
}

/**
 * Phone bottom bar: Home, Mocks, Results, Progress and More. Government updates are not here: they have the
 * bell at the top of every page and the pop-up bar on the dashboard.
 */
function BottomBar({ active, onMenu, menuOpen, lang }: { active?: string; onMenu: () => void; menuOpen: boolean; lang: Lang }) {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const tab = (href: string, label: string, Icon: LucideIcon, accent = false) => {
    const on = active === href;
    return (
      <Link href={href} aria-current={on ? "page" : undefined} className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-bold">
        <span
          className={clsx(
            "grid h-8 w-12 place-items-center rounded-full transition",
            accent ? "bg-gradient-to-br from-accent-400 to-accent-500 text-night-900 shadow-glow" : on ? "bg-brand-100 text-brand-700" : "text-slate-500",
            accent && on && "ring-2 ring-accent-200",
          )}
        >
          <Icon aria-hidden className="h-[22px] w-[22px]" strokeWidth={on || accent ? 2.4 : 2} />
        </span>
        <span className={on ? "text-brand-700" : accent ? "text-accent-600" : "text-slate-500"}>{label}</span>
      </Link>
    );
  };
  return (
    <nav aria-label={t("Quick links", "मुख्य लिंक")} className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
      <div className="mx-auto max-w-md px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        <div className="relative flex items-stretch rounded-[26px] border border-slate-200/80 bg-white/95 px-1 shadow-[0_10px_40px_-10px_rgba(13,19,48,0.35)] backdrop-blur">
          {tab("/dashboard", t("Home", "होम"), House)}
          {tab("/mocks", t("Mocks", "मॉक"), PlayCircle, true)}
          {tab("/results", t("Results", "रिज़ल्ट"), ClipboardList)}
          {tab("/progress", t("Progress", "प्रगति"), TrendingUp)}
          <button
            type="button"
            onClick={onMenu}
            aria-expanded={menuOpen}
            aria-controls="menu-panel"
            className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-bold text-slate-500"
          >
            <span className="grid h-8 w-12 place-items-center rounded-full"><LayoutGrid aria-hidden className="h-[22px] w-[22px]" /></span>
            {t("More", "और")}
          </button>
        </div>
      </div>
    </nav>
  );
}

export function AppShell({ user, lang = "EN", children }: { user: { name: string; role: string } | null; lang?: Lang; children: ReactNode }) {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const groups = menu(user?.role === "ADMIN", lang);
  const { pathname, active } = useActive(groups);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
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

  if (!user) {
    const landing = pathname === "/";
    return (
      <>
        <header className={clsx("sticky top-0 z-40", landing ? "bg-night-900/85 backdrop-blur-md" : "border-b border-slate-200/70 bg-white/80 backdrop-blur")}>
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 max-[359px]:px-3">
            <Logo href="/" dark={landing} lang={lang} />
            <div className="flex shrink-0 items-center gap-1.5 text-sm max-[359px]:gap-1">
              <LanguageToggle lang={lang} dark={landing} compact className="px-2.5 max-[359px]:px-2" />
              <Link href="/login" className={clsx(landing ? "btn-ghost-light" : "btn-secondary", "px-3.5 py-2 max-[359px]:px-2.5")}>{t("Sign in", "साइन इन")}</Link>
              <Link href="/register" className="btn-accent hidden px-3.5 py-2 sm:inline-flex">{t("Create account", "खाता बनाएँ")}</Link>
            </div>
          </div>
        </header>
        <main id="main" className={clsx(landing ? "" : "mx-auto max-w-6xl px-4 py-6 sm:py-10")}>{children}</main>
        <Footer withBar={false} lang={lang} />
      </>
    );
  }

  // While taking a test (and while marking mistakes) the menus are hidden, so the questions get the whole screen.
  const focus = pathname.startsWith("/attempt/") || /^\/results\/[^/]+\/review/.test(pathname);
  const home = "/dashboard";

  return (
    <div className={clsx(!focus && "lg:pl-72")}>
      {!focus && (
        <aside aria-label={t("Menu", "मेनू")} className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col bg-night-900 lg:flex">
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -left-20 -top-24 h-64 w-64 rounded-full bg-brand-600/30 blur-3xl" />
            <div className="absolute -bottom-24 -right-16 h-56 w-56 rounded-full bg-accent-500/15 blur-3xl" />
          </div>
          <div className="relative px-5 pb-4 pt-5"><Logo href={home} dark lang={lang} /></div>
          <nav aria-label={t("Main", "मुख्य")} className="no-scrollbar relative flex-1 overflow-y-auto px-3 pb-4">
            <LanguageToggle lang={lang} dark className="mb-3 w-full justify-center" />
            <Link href="/mocks" className="btn-accent mb-5 w-full py-3 text-[15px]">
              <Sparkles aria-hidden className="h-4 w-4" /> {t("Start a test", "टेस्ट शुरू करें")}
            </Link>
            <SideList groups={groups} active={active} />
          </nav>
          <div className="relative border-t border-white/10 p-3"><SignOut name={user.name} dark lang={lang} /></div>
        </aside>
      )}

      <header className={clsx("sticky top-0 z-40 border-b border-slate-200/60 bg-white/80 backdrop-blur-md", !focus && "lg:hidden")}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <Logo href={home} lang={lang} />
          {!focus && (
            <div className="flex items-center gap-1.5">
              <LanguageToggle lang={lang} compact className="px-2.5" />
              <Link href="/news" aria-label={t("Government updates", "सरकारी अपडेट")} className="relative grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm active:scale-95">
                <Bell aria-hidden className="h-5 w-5" />
                <span aria-hidden className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent-500 ring-2 ring-white" />
              </Link>
              <Link href="/account" aria-label={t("My account", "मेरा खाता")} className="hidden rounded-full active:scale-95 min-[400px]:block">
                <Avatar name={user.name} className="h-10 w-10" />
              </Link>
            </div>
          )}
          {/* During a test there is no way out except Pause or Quit inside the test itself. */}
          {focus && !pathname.startsWith("/attempt/") && (
            <div className="flex items-center gap-1.5">
              {/* The test and review screens have their own language switch inside the page. */}
              <Link href={home} className="btn-secondary px-3 py-2 text-xs">{t("Dashboard", "डैशबोर्ड")}</Link>
            </div>
          )}
        </div>
      </header>

      {!focus && <BottomBar active={active} onMenu={() => setOpen(true)} menuOpen={open} lang={lang} />}

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label={t("Close menu", "मेनू बंद करें")} className="absolute inset-0 animate-[fade_0.2s_ease-out] cursor-default bg-night-950/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <nav
            id="menu-panel"
            aria-label={t("Main", "मुख्य")}
            className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] animate-[slideup_0.28s_cubic-bezier(0.2,0.8,0.2,1)] flex-col rounded-t-[28px] bg-[#f4f6fc] shadow-2xl"
          >
            <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-slate-300" aria-hidden />
            <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3">
              <span className="text-lg font-extrabold text-slate-900">{t("More", "और")}</span>
              <button type="button" onClick={() => setOpen(false)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-slate-600 shadow-sm">
                <X aria-hidden className="h-4 w-4" /> {t("Close", "बंद करें")}
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-4">
              <SheetGrid groups={groups} active={active} onPick={() => setOpen(false)} />
            </div>
            <div className="border-t border-slate-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"><SignOut name={user.name} lang={lang} /></div>
          </nav>
        </div>
      )}

      <main id="main" className={clsx("mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-8", !focus && "pb-6")}>{children}</main>
      <Footer withBar={!focus} lang={lang} />
    </div>
  );
}
