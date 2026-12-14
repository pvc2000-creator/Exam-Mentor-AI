/**
 * English / Hindi switch. The student picks a language with the button in the top bar; the choice is kept
 * in a cookie (and on the account), so every page, the review and the result read the same setting.
 * Text is written next to where it is used as tr(lang, "English", "हिन्दी"), so a missing Hindi line is
 * easy to spot and English is always the fallback.
 */
export type Lang = "EN" | "HI";
export const LANG_COOKIE = "lang";

export const isLang = (v: unknown): v is Lang => v === "EN" || v === "HI";

/** Pick the text for the current language. */
export const tr = (lang: Lang, en: string, hi: string) => (lang === "HI" ? hi : en);

/** Hindi when asked for and present, otherwise the English text. */
export const pick = (lang: Lang, en: string, hi: string | null | undefined) => (lang === "HI" && hi ? hi : en);

/** "1 question" / "3 questions" in either language. */
export function count(lang: Lang, n: number, en: string, enMany: string, hi: string) {
  return lang === "HI" ? `${n} ${hi}` : `${n} ${n === 1 ? en : enMany}`;
}

/** A date written the way students in India read it, in the chosen language. */
export function dateText(lang: Lang, d: Date | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) {
  if (!d) return "";
  return d.toLocaleDateString(lang === "HI" ? "hi-IN" : "en-IN", { timeZone: "Asia/Kolkata", ...opts });
}
