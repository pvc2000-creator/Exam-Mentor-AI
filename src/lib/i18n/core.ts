/**
 * English / Hindi switch. The English text in the code is the key: `t("Start a test")` shows the
 * Hindi line from `hi.ts` when Hindi is on, and the English text otherwise (also when a line has no
 * Hindi yet, so nothing ever shows blank). `{name}` in a line is filled from `vars`.
 */
import { HI } from "./hi";

export type Lang = "EN" | "HI";
export const LANG_COOKIE = "em_lang";

export const isLang = (x: unknown): x is Lang => x === "EN" || x === "HI";

type Vars = Record<string, string | number>;

function fill(text: string, vars?: Vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export interface T {
  (text: string, vars?: Vars): string;
  /** "{n} test" / "{n} tests": picks by n (Hindi lines usually read the same for both). */
  n: (count: number, one: string, many: string, vars?: Vars) => string;
  lang: Lang;
}

export function makeT(lang: Lang): T {
  const t = ((text: string, vars?: Vars) => fill(lang === "HI" ? HI[text] ?? text : text, vars)) as T;
  t.n = (count, one, many, vars) => t(count === 1 ? one : many, { n: count, ...vars });
  t.lang = lang;
  return t;
}

/** Hindi name of a subject or topic when Hindi is on and one exists. */
export const nameIn = (lang: Lang, x: { name: string; nameHi?: string | null }) => (lang === "HI" && x.nameHi ? x.nameHi : x.name);

/** Locale for dates and numbers. */
export const locale = (lang: Lang) => (lang === "HI" ? "hi-IN" : "en-IN");

/** Marks English text kept in a list or table so the Hindi check finds it; show it later with `t(text)`. */
export const tx = (text: string) => text;

/** The Hindi copy when Hindi is on and one exists, else the English. */
export const inLang = (lang: Lang, en: string, hi: string | null | undefined) => (lang === "HI" && hi ? hi : en);
