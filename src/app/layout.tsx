import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { getCurrentUser } from "@/lib/server/auth";
import { logoutAction } from "./actions/auth";
import { MobileNav } from "@/components/MobileNav";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2453e0",
};

export const metadata: Metadata = {
  title: "ExamMentor AI",
  description: "An adaptive, personalised mentor for the Madhya Pradesh Police Constable examination.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const links: Array<[string, string]> = user
    ? [
        ["/dashboard", "Dashboard"],
        ["/plan", "My plan"],
        ["/mocks", "Mocks"],
        ["/practice", "Practice"],
        ["/syllabus", "Syllabus"],
        ["/review", "Review"],
        ["/errors", "Error log"],
        ["/news", "News"],
        ...(user.role === "ADMIN" ? [["/admin", "Admin"] as [string, string]] : []),
      ]
    : [];
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
          Skip to content
        </a>
        <header className="relative z-40 border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-x-6 gap-y-2 px-4 py-3 md:flex-wrap md:justify-start">
            <Link href={user ? "/dashboard" : "/"} className="flex shrink-0 items-center gap-2 font-bold text-slate-900">
              <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-sm text-white">EM</span>
              ExamMentor AI
            </Link>
            <nav aria-label="Main" className="hidden flex-1 flex-wrap gap-1 text-sm md:flex">
              {links.map(([href, label]) => (
                <Link key={href} href={href} className="rounded-md px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                  {label}
                </Link>
              ))}
            </nav>
            {user ? (
              <>
                <div className="hidden items-center gap-2 text-sm md:flex">
                  <Link href="/account" className="text-slate-600 hover:text-slate-900">{user.name}</Link>
                  <form action={logoutAction}>
                    <button className="btn-secondary px-3 py-1.5" type="submit">Sign out</button>
                  </form>
                </div>
                <MobileNav
                  links={links}
                  account={
                    <>
                      <Link href="/account" className="flex min-h-11 items-center font-medium text-slate-700 underline">My account ({user.name})</Link>
                      <form action={logoutAction}>
                        <button className="btn-secondary min-h-11" type="submit">Sign out</button>
                      </form>
                    </>
                  }
                />
              </>
            ) : (
              <div className="flex items-center gap-2 text-sm">
                <Link href="/login" className="btn-secondary px-3 py-1.5">Sign in</Link>
                <Link href="/register" className="btn-primary hidden px-3 py-1.5 sm:inline-flex">Create account</Link>
              </div>
            )}
          </div>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 py-5 sm:py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-xs text-slate-500">
          ExamMentor AI is an independent study tool, not affiliated with MPESB or MP Police. The current question bank is synthetic practice
          material and is labelled as such. Always confirm exam rules in the official rule book.
        </footer>
      </body>
    </html>
  );
}
