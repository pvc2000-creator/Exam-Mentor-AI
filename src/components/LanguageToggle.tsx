"use client";

import clsx from "clsx";
import { Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLanguageAction } from "@/app/actions/lang";
import type { Lang } from "@/lib/i18n";

/** One button that switches every page between English and Hindi. It shows the language you will switch to. */
/** `compact` shows a short label ("हिं" / "EN") on screens under 400px, where the header is tight. */
export function LanguageToggle({ lang, dark = false, compact = false, className }: { lang: Lang; dark?: boolean; compact?: boolean; className?: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const next: Lang = lang === "HI" ? "EN" : "HI";
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => start(async () => { await setLanguageAction(next); router.refresh(); })}
      aria-label={next === "HI" ? "हिन्दी में देखें (Switch to Hindi)" : "Switch to English (अंग्रेज़ी में देखें)"}
      lang={next === "HI" ? "hi" : "en"}
      data-testid="language-toggle"
      className={clsx(
        "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold shadow-sm transition active:scale-95 disabled:opacity-60",
        dark ? "bg-white/10 text-white hover:bg-white/15" : "border border-slate-200 bg-white text-slate-800",
        className,
      )}
    >
      <Languages aria-hidden className="h-4 w-4" />
      {compact ? (
        <>
          <span className="min-[400px]:hidden">{next === "HI" ? "हिं" : "EN"}</span>
          <span className="hidden min-[400px]:inline">{next === "HI" ? "हिन्दी" : "English"}</span>
        </>
      ) : next === "HI" ? "हिन्दी" : "English"}
    </button>
  );
}
