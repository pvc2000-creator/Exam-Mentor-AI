"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  House,
  LayoutGrid,
  LogOut,
  Megaphone,
  PlayCircle,
  RotateCcw,
  Shield,
  Sparkles,
  Target,
  UserRound,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { LangSwitch, useT } from "@/components/Lang";
import type { T } from "@/lib/i18n/core";

type Item = { href: string; label: string; icon: LucideIcon; hint?: string; tint: string };
type Group = { title: string; items: Item[] };

/** The one menu for the whole app: a dark sidebar on large screens, a bottom bar plus a sheet on phones. */
function menu(isAdmin: boolean, t: T): Group[] {
  return [
    { title: t("Home"), items: [{ href: "/dashboard", label: t("Dashboard"), icon: House, tint: "bg-brand-500" }] },
    { title: t("Updates"), items: [{ href: "/news", label: t("Government updates"), icon: Megaphone, hint: t("Vacancy, admit card, result and notices"), tint: "bg-sky-500" }] },
    {
      title: t("Mock tests"),
      items: [
        { href: "/mocks", label: t("Take a mock test"), icon: PlayCircle, hint: t("Full, subject-wise and topic-wise mocks"), tint: "bg-accent-500" },
        { href: "/results", label: t("My mock results"), icon: ClipboardList, hint: t("Every test you took, with details"), tint: "bg-violet-500" },
      ],
    },
    {
      title: t("Study"),
      items: [
        { href: "/plan", label: t("My study plan"), icon: CalendarCheck, hint: t("What to study next and why"), tint: "bg-emerald-500" },
        { href: "/practice", label: t("Topic practice"), icon: Target, hint: t("Practise one topic with answers shown"), tint: "bg-pink-500" },
        { href: "/syllabus", label: t("Subjects & syllabus"), icon: BookOpen, hint: t("All subjects and topics"), tint: "bg-teal-500" },
      ],
    },
    {
      title: t("My mistakes"),
      items: [
        { href: "/errors", label: t("Error log"), icon: AlertTriangle, hint: t("Why your answers went wrong"), tint: "bg-red-500" },
        { href: "/review", label: t("Practise old mistakes"), icon: RotateCcw, hint: t("Questions due for another try"), tint: "bg-amber-500" },
      ],
    },
    {
      title: t("Me"),
      items: [
        { href: "/exams", label: t("My exam"), icon: GraduationCap, hint: t("Change the exam you are preparing for"), tint: "bg-accent-600" },
        { href: "/account", label: t("My account"), icon: UserRound, tint: "bg-slate-500" },
        ...(isAdmin ? [{ href: "/admin", label: t("Admin"), icon: Shield, tint: "bg-night-700" }] : []),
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

function Logo({ href, dark = false, compact = false }: { href: string; dark?: boolean; compact?: boolean }) {
  const t = useT();
  return (
    <Link href={href} className={clsx("flex shrink-0 items-center gap-2.5 font-extrabold", dark ? "text-white" : "text-night-900")}>
      <span aria-hidden className="relative grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/30">
        <Zap className="h-5 w-5" fill="currentColor" />
        <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-accent-500" />
      </span>
      <span className="leading-tight">
        ExamMentor <span className={dark ? "text-accent-400" : "text-brand-600"}>AI</span>
        <span className={clsx("block text-[11px] font-semibold", compact && "max-[379px]:hidden", dark ? "text-white/50" : "text-slate-500")}>{t("Your personal exam mentor")}</span>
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
function SheetGrid({ groups, active, onPick }: { groups: Group[]; active?: string; onPick: () => void }) {
  const items = groups.flatMap((g) => g.items);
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

function SignOut({ name, dark = false }: { name: string; dark?: boolean }) {
  const t = useT();
  return (
    <div className={clsx("flex items-center gap-2.5 rounded-2xl p-2", dark ? "bg-white/[0.06]" : "bg-slate-100")}>
      <Avatar name={name} />
      <span className={clsx("min-w-0 flex-1 truncate text-sm font-semibold", dark ? "text-white" : "text-slate-800")}>{name}</span>
      <form action={logoutAction}>
        <button type="submit" className={clsx("inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold", dark ? "text-white/70 hover:bg-white/10 hover:text-white" : "text-slate-600 hover:bg-white hover:text-red-600")}>
          <LogOut aria-hidden className="h-4 w-4" /> {t("Sign out")}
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

function Footer({ withBar }: { withBar: boolean }) {
  const t = useT();
  return (
    <footer className={clsx("mx-auto max-w-5xl px-4 pt-4 text-xs text-slate-500 sm:px-6", withBar ? "pb-28 lg:pb-10" : "pb-10")}>
      {t("ExamMentor AI is an independent study tool, not affiliated with any exam board or government body. Practice questions are labelled with where they come from. Always confirm exam rules on the official website.")}
    </footer>
  );
}

/** Phone bottom bar: four tabs and a raised "start a test" button in the middle, where the thumb is. */
function BottomBar({ active, onMenu, menuOpen }: { active?: string; onMenu: () => void; menuOpen: boolean }) {
  const t = useT();
  const tab = (href: string, label: string, Icon: LucideIcon) => {
    const on = active === href;
    return (
      <Link href={href} aria-current={on ? "page" : undefined} className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-bold">
        <span className={clsx("grid h-8 w-12 place-items-center rounded-full transition", on ? "bg-brand-100 text-brand-700" : "text-slate-500")}>
          <Icon aria-hidden className="h-[22px] w-[22px]" strokeWidth={on ? 2.4 : 2} />
        </span>
        <span className={on ? "text-brand-700" : "text-slate-500"}>{label}</span>
      </Link>
    );
  };
  return (
    <nav aria-label={t("Quick links")} className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
      <div className="mx-auto max-w-md px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        <div className="relative flex items-stretch rounded-[26px] border border-slate-200/80 bg-white/95 px-1 shadow-[0_10px_40px_-10px_rgba(13,19,48,0.35)] backdrop-blur">
          {tab("/dashboard", t("Home"), House)}
          {tab("/results", t("Results"), ClipboardList)}
          <div className="flex flex-1 justify-center">
            <Link
              href="/mocks"
              aria-label={t("Start a test")}
              className={clsx(
                "-mt-5 grid h-16 w-16 place-items-center rounded-full border-4 border-[#f4f6fc] bg-gradient-to-br from-accent-400 to-accent-500 text-night-900 shadow-glow transition active:scale-95",
                active === "/mocks" && "ring-4 ring-accent-100",
              )}
            >
              <PlayCircle aria-hidden className="h-8 w-8" strokeWidth={2.2} />
            </Link>
          </div>
          {tab("/news", t("Updates"), Bell)}
          <button
            type="button"
            onClick={onMenu}
            aria-expanded={menuOpen}
            aria-controls="menu-panel"
            className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-bold text-slate-500"
          >
            <span className="grid h-8 w-12 place-items-center rounded-full"><LayoutGrid aria-hidden className="h-[22px] w-[22px]" /></span>
            {t("Menu")}
          </button>
        </div>
      </div>
    </nav>
  );
}

export function AppShell({ user, children }: { user: { name: string; role: string } | null; children: ReactNode }) {
  const t = useT();
  const groups = menu(user?.role === "ADMIN", t);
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
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
            <Logo href="/" dark={landing} compact />
            <div className="flex items-center gap-1.5 text-sm sm:gap-2">
              <LangSwitch dark={landing} className="px-2.5 sm:px-3" />
              <Link href="/login" className={clsx(landing ? "btn-ghost-light" : "btn-secondary", "px-3 py-2 sm:px-3.5")}>{t("Sign in")}</Link>
              <Link href="/register" className="btn-accent hidden px-3.5 py-2 sm:inline-flex">{t("Create account")}</Link>
            </div>
          </div>
        </header>
        <main id="main" className={clsx(landing ? "" : "mx-auto max-w-6xl px-4 py-6 sm:py-10")}>{children}</main>
        <Footer withBar={false} />
      </>
    );
  }

  // While taking a test (and while marking mistakes) the menus are hidden, so the questions get the whole screen.
  const focus = pathname.startsWith("/attempt/") || /^\/results\/[^/]+\/review/.test(pathname);
  const home = "/dashboard";

  return (
    <div className={clsx(!focus && "lg:pl-72")}>
      {!focus && (
        <aside aria-label={t("Menu")} className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col bg-night-900 lg:flex">
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -left-20 -top-24 h-64 w-64 rounded-full bg-brand-600/30 blur-3xl" />
            <div className="absolute -bottom-24 -right-16 h-56 w-56 rounded-full bg-accent-500/15 blur-3xl" />
          </div>
          <div className="relative flex items-center justify-between gap-2 px-5 pb-4 pt-5"><Logo href={home} dark /><LangSwitch dark className="px-2.5" /></div>
          <nav aria-label={t("Main menu")} className="no-scrollbar relative flex-1 overflow-y-auto px-3 pb-4">
            <Link href="/mocks" className="btn-accent mb-5 w-full py-3 text-[15px]">
              <Sparkles aria-hidden className="h-4 w-4" /> {t("Start a test")}
            </Link>
            <SideList groups={groups} active={active} />
          </nav>
          <div className="relative border-t border-white/10 p-3"><SignOut name={user.name} dark /></div>
        </aside>
      )}

      <header className={clsx("sticky top-0 z-40 border-b border-slate-200/60 bg-white/80 backdrop-blur-md", !focus && "lg:hidden")}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <Logo href={home} />
          {!focus && (
            <div className="flex items-center gap-1.5">
              <LangSwitch />
              <Link href="/news" aria-label={t("Government updates")} className="relative grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm active:scale-95">
                <Bell aria-hidden className="h-5 w-5" />
                <span aria-hidden className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent-500 ring-2 ring-white" />
              </Link>
              <Link href="/account" aria-label={t("My account")} className="rounded-full active:scale-95">
                <Avatar name={user.name} className="h-10 w-10" />
              </Link>
            </div>
          )}
          {focus && (
            <div className="flex items-center gap-1.5">
              <LangSwitch />
              <Link href={home} className="btn-secondary px-3 py-2 text-xs">{t("Dashboard")}</Link>
            </div>
          )}
        </div>
      </header>

      {!focus && <BottomBar active={active} onMenu={() => setOpen(true)} menuOpen={open} />}

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label={t("Close menu")} className="absolute inset-0 animate-[fade_0.2s_ease-out] cursor-default bg-night-950/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <nav
            id="menu-panel"
            aria-label={t("Main menu")}
            className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] animate-[slideup_0.28s_cubic-bezier(0.2,0.8,0.2,1)] flex-col rounded-t-[28px] bg-[#f4f6fc] shadow-2xl"
          >
            <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-slate-300" aria-hidden />
            <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3">
              <span className="text-lg font-extrabold text-slate-900">{t("Everything in one place")}</span>
              <button type="button" onClick={() => setOpen(false)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-slate-600 shadow-sm">
                <X aria-hidden className="h-4 w-4" /> {t("Close")}
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-4">
              <SheetGrid groups={groups} active={active} onPick={() => setOpen(false)} />
            </div>
            <div className="border-t border-slate-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"><SignOut name={user.name} /></div>
          </nav>
        </div>
      )}

      <main id="main" className={clsx("mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-8", !focus && "pb-6")}>{children}</main>
      <Footer withBar={!focus} />
    </div>
  );
}
