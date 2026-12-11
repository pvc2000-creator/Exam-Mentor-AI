"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu as MenuIcon,
  PlayCircle,
  RotateCcw,
  Shield,
  Target,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";

type Item = { href: string; label: string; icon: LucideIcon; hint?: string };
type Group = { title: string; items: Item[] };

/** The one menu for the whole app: a sidebar on large screens and a slide-in panel on phones. */
function menu(isAdmin: boolean): Group[] {
  return [
    { title: "Home", items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
    { title: "Updates", items: [{ href: "/news", label: "Government updates", icon: Megaphone, hint: "Vacancy, admit card, result and notices" }] },
    {
      title: "Mock tests",
      items: [
        { href: "/mocks", label: "Take a mock test", icon: PlayCircle, hint: "Full, subject-wise and topic-wise mocks" },
        { href: "/results", label: "My mock results", icon: ClipboardList, hint: "Every test you took, with details" },
      ],
    },
    {
      title: "Study",
      items: [
        { href: "/plan", label: "My study plan", icon: CalendarCheck, hint: "What to study next and why" },
        { href: "/practice", label: "Topic practice", icon: Target, hint: "Practise one topic with answers shown" },
        { href: "/syllabus", label: "Subjects & syllabus", icon: BookOpen, hint: "All subjects and topics" },
      ],
    },
    {
      title: "My mistakes",
      items: [
        { href: "/errors", label: "Error log", icon: AlertTriangle, hint: "Why your answers went wrong" },
        { href: "/review", label: "Practise old mistakes", icon: RotateCcw, hint: "Questions due for another try" },
      ],
    },
    {
      title: "Me",
      items: [
        { href: "/account", label: "My account", icon: UserRound },
        ...(isAdmin ? [{ href: "/admin", label: "Admin", icon: Shield }] : []),
      ],
    },
  ];
}

function useActive(groups: Group[]) {
  const pathname = usePathname() ?? "/";
  // Longest matching link wins, so /results/abc marks "My mock results".
  const all = groups.flatMap((g) => g.items.map((i) => i.href));
  const match = all.filter((h) => pathname === h || pathname.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0];
  return { pathname, active: match };
}

function Logo({ href }: { href: string }) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-2.5 font-bold text-slate-900">
      <span aria-hidden className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-fuchsia-500 text-sm font-extrabold text-white shadow-md shadow-brand-600/30">EM</span>
      <span className="leading-tight">
        ExamMentor <span className="text-brand-600">AI</span>
        <span className="block text-[11px] font-medium text-slate-500">MP Police Constable</span>
      </span>
    </Link>
  );
}

function MenuList({ groups, active, onPick }: { groups: Group[]; active?: string; onPick?: () => void }) {
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{g.title}</p>
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const on = it.href === active;
              const Icon = it.icon;
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    onClick={onPick}
                    aria-current={on ? "page" : undefined}
                    className={clsx(
                      "group flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[15px] font-medium transition",
                      on ? "bg-gradient-to-r from-brand-600 to-violet-600 text-white shadow-md shadow-brand-600/25" : "text-slate-700 hover:bg-brand-50 hover:text-brand-800",
                    )}
                  >
                    <Icon aria-hidden className={clsx("h-5 w-5 shrink-0", on ? "text-white" : "text-slate-400 group-hover:text-brand-600")} />
                    <span className="min-w-0">
                      <span className="block">{it.label}</span>
                      {it.hint && <span className={clsx("block text-xs font-normal", on ? "text-white/80" : "text-slate-500")}>{it.hint}</span>}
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

function SignOut({ name }: { name: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2 pl-3">
      <span className="truncate text-sm font-medium text-slate-700">{name}</span>
      <form action={logoutAction}>
        <button type="submit" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-white hover:text-red-600">
          <LogOut aria-hidden className="h-4 w-4" /> Sign out
        </button>
      </form>
    </div>
  );
}

function Footer() {
  return (
    <footer className="mx-auto max-w-5xl px-4 pb-10 pt-4 text-xs text-slate-500 sm:px-6">
      ExamMentor AI is an independent study tool, not affiliated with MPESB or MP Police. The current question bank is synthetic practice material
      and is labelled as such. Always confirm exam rules in the official rule book.
    </footer>
  );
}

export function AppShell({ user, children }: { user: { name: string; role: string } | null; children: ReactNode }) {
  const groups = menu(user?.role === "ADMIN");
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
    return (
      <>
        <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <Logo href="/" />
            <div className="flex items-center gap-2 text-sm">
              <Link href="/login" className="btn-secondary px-3 py-1.5">Sign in</Link>
              <Link href="/register" className="btn-primary hidden px-3 py-1.5 sm:inline-flex">Create account</Link>
            </div>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 py-6 sm:py-10">{children}</main>
        <Footer />
      </>
    );
  }

  // While taking a test the sidebar is hidden on every screen, so the questions get the full width.
  const focus = pathname.startsWith("/attempt/");
  const home = "/dashboard";

  return (
    <div className={clsx(!focus && "lg:pl-72")}>
      {!focus && (
        <aside aria-label="Menu" className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-slate-200/70 bg-white/85 backdrop-blur lg:flex">
          <div className="px-5 pb-4 pt-5"><Logo href={home} /></div>
          <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">
            <MenuList groups={groups} active={active} />
          </nav>
          <div className="border-t border-slate-100 p-3"><SignOut name={user.name} /></div>
        </aside>
      )}

      <header className={clsx("sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur", !focus && "lg:hidden")}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <Logo href={home} />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="menu-panel"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-800 shadow-sm active:scale-95"
          >
            <MenuIcon aria-hidden className="h-5 w-5" /> Menu
          </button>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50">
          <button type="button" aria-label="Close menu" className="absolute inset-0 animate-[fade_0.2s_ease-out] cursor-default bg-slate-900/40 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <nav
            id="menu-panel"
            aria-label="Main"
            className="absolute inset-y-0 right-0 flex w-[min(22rem,88vw)] animate-[slidein_0.25s_ease-out] flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <span className="font-semibold text-slate-900">Menu</span>
              <button type="button" onClick={() => setOpen(false)} className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100">
                <X aria-hidden className="h-5 w-5" /> Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <MenuList groups={groups} active={active} onPick={() => setOpen(false)} />
            </div>
            <div className="border-t border-slate-100 p-3"><SignOut name={user.name} /></div>
          </nav>
        </div>
      )}

      <main id="main" className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-8">{children}</main>
      <Footer />
    </div>
  );
}
