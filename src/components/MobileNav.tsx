"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

/**
 * Phone menu: one "Menu" button instead of eight links that wrap into a tall block.
 * Closes itself when the page changes or Escape is pressed. Hidden from medium screens up.
 */
export function MobileNav({ links, account }: { links: Array<[string, string]>; account: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800"
      >
        <span aria-hidden className="flex w-4 flex-col gap-[3px]">
          <span className="h-0.5 rounded bg-current" />
          <span className="h-0.5 rounded bg-current" />
          <span className="h-0.5 rounded bg-current" />
        </span>
        {open ? "Close" : "Menu"}
      </button>
      {open && (
        <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 -z-10 cursor-default bg-slate-900/30" onClick={() => setOpen(false)} />
          <nav id="mobile-menu" aria-label="Main" className="absolute inset-x-0 top-full z-40 max-h-[80dvh] overflow-y-auto border-b border-slate-200 bg-white px-4 pb-4 pt-2 shadow-lg">
            <ul className="grid grid-cols-2 gap-2">
              {links.map(([href, label]) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={clsx(
                        "flex min-h-12 items-center rounded-lg px-3 text-base font-medium",
                        active ? "bg-brand-50 text-brand-700" : "bg-slate-50 text-slate-800 active:bg-slate-100",
                      )}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm">{account}</div>
          </nav>
        </>
      )}
    </div>
  );
}
