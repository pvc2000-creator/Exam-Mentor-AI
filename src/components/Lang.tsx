"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useTransition, type ReactNode } from "react";
import { Languages } from "lucide-react";
import { makeT, type Lang, type T } from "@/lib/i18n/core";
import { setLanguageAction } from "@/app/actions/language";

const Ctx = createContext<T>(makeT("EN"));

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const t = useMemo(() => makeT(lang), [lang]);
  return <Ctx.Provider value={t}>{children}</Ctx.Provider>;
}

/** Text in the picked language, for client components. */
export const useT = () => useContext(Ctx);

/**
 * The English / हिन्दी button. Saves the choice (cookie, and the student's account when signed in)
 * and redraws the page, so every screen, question and explanation switches at once.
 */
export function LangSwitch({ dark = false, className }: { dark?: boolean; className?: string }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const next: Lang = t.lang === "HI" ? "EN" : "HI";
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setLanguageAction(next);
          router.refresh();
        })
      }
      aria-label={next === "HI" ? "हिन्दी में देखें (Switch to Hindi)" : "Switch to English (अंग्रेज़ी में देखें)"}
      lang={next === "HI" ? "hi" : "en"}
      className={clsx(
        "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-bold shadow-sm transition active:scale-95 disabled:opacity-60",
        dark ? "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/15" : "border border-slate-200 bg-white text-slate-800 hover:border-brand-300",
        className,
      )}
    >
      <Languages aria-hidden className={clsx("h-4 w-4", dark ? "text-accent-300" : "text-brand-600")} />
      {next === "HI" ? "हिन्दी" : "English"}
    </button>
  );
}
