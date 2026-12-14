import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";

/** The detail pages behind the buttons on the result summary. */
export const RESULT_SECTIONS = [
  { slug: "mistakes", color: "bg-red-100", icon: "🔍", title: "Why did I lose marks?", titleHi: "मेरे अंक क्यों कटे?", line: "Your mistakes, why they happen and how to fix them", lineHi: "आपकी गलतियाँ, वे क्यों होती हैं और कैसे ठीक करें" },
  { slug: "subjects", color: "bg-sky-100", icon: "📚", title: "Marks in each subject", titleHi: "हर विषय में अंक", line: "Which subjects and topics are strong or weak", lineHi: "कौन-से विषय और टॉपिक मज़बूत हैं, कौन-से कमज़ोर" },
  { slug: "speed", color: "bg-amber-100", icon: "⏱️", title: "Am I fast enough?", titleHi: "क्या मेरी गति ठीक है?", line: "Where you were quick, where you were slow", lineHi: "कहाँ आप तेज़ थे, कहाँ धीमे" },
  { slug: "questions", color: "bg-violet-100", icon: "📝", title: "See all questions and answers", titleHi: "सभी प्रश्न और उत्तर देखें", line: "Every question with the right answer and explanation", lineHi: "हर प्रश्न, उसका सही उत्तर और हल" },
  { slug: "progress", color: "bg-emerald-100", icon: "📈", title: "Am I improving?", titleHi: "क्या मैं सुधार कर रहा/रही हूँ?", line: "This test compared with your old tests", lineHi: "यह टेस्ट आपके पुराने टेस्ट से तुलना में" },
  { slug: "next", color: "bg-brand-100", icon: "🎯", title: "What should I do next?", titleHi: "अब मुझे क्या करना चाहिए?", line: "Your next steps, and how your next test is made", lineHi: "आपके अगले कदम, और अगला टेस्ट कैसे बनता है" },
] as const;

export type ResultSectionSlug = (typeof RESULT_SECTIONS)[number]["slug"];

export function SectionButtons({ attemptId, except, lang = "EN" }: { attemptId: string; except?: ResultSectionSlug; lang?: Lang }) {
  const hi = lang === "HI";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {RESULT_SECTIONS.filter((s) => s.slug !== except).map((s) => (
        <Link
          key={s.slug}
          href={`/results/${attemptId}/${s.slug}`}
          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift focus-visible:border-brand-500"
        >
          <span className={clsx("flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl", s.color)} aria-hidden>{s.icon}</span>
          <span className="flex-1">
            <span className="block font-semibold text-slate-900">{hi ? s.titleHi : s.title}</span>
            <span className="block text-sm text-slate-600">{hi ? s.lineHi : s.line}</span>
          </span>
          <span className="text-xl text-slate-400" aria-hidden>›</span>
        </Link>
      ))}
    </div>
  );
}

/** Frame for a detail page: a big back button, a title and a one-line explanation of the page. */
export function ResultSubpage({ attemptId, slug, lang = "EN", children }: { attemptId: string; slug: ResultSectionSlug; lang?: Lang; children: ReactNode }) {
  const s = RESULT_SECTIONS.find((x) => x.slug === slug)!;
  const hi = lang === "HI";
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={`/results/${attemptId}`} className="btn-secondary">← {hi ? "मेरे रिज़ल्ट पर वापस" : "Back to my result"}</Link>
      <div>
        <h1 className="h1"><span aria-hidden>{s.icon}</span> {hi ? s.titleHi : s.title}</h1>
        <p className="muted mt-1 text-base">{hi ? `${s.lineHi}।` : `${s.line}.`}</p>
      </div>
      {children}
      <div className="border-t border-slate-200 pt-5">
        <p className="mb-3 font-semibold text-slate-700">{hi ? "कुछ और देखें" : "See something else"}</p>
        <SectionButtons attemptId={attemptId} except={slug} lang={lang} />
      </div>
    </div>
  );
}

/** A "what it means / example / why / what to do" block, used for every pattern. */
export function ExplainBox({ means, example, why, fix, tone = "slate", lang = "EN" }: { means: string; example?: string; why: string; fix: string | readonly string[]; tone?: "slate" | "red" | "amber" | "green"; lang?: Lang }) {
  const steps = typeof fix === "string" ? [fix] : fix;
  const hi = lang === "HI";
  return (
    <dl className={clsx("space-y-2 rounded-xl p-3 text-sm", { slate: "bg-slate-50", red: "bg-red-50", amber: "bg-amber-50", green: "bg-emerald-50" }[tone])}>
      <div><dt className="font-semibold text-slate-900">{hi ? "इसका मतलब" : "What it means"}</dt><dd className="text-slate-700">{means}</dd></div>
      {example && <div><dt className="font-semibold text-slate-900">{hi ? "उदाहरण" : "For example"}</dt><dd className="text-slate-700">{example}</dd></div>}
      <div><dt className="font-semibold text-slate-900">{hi ? "ऐसा क्यों होता है" : "Why it happens"}</dt><dd className="text-slate-700">{why}</dd></div>
      <div>
        <dt className="font-semibold text-slate-900">{hi ? "क्या करें" : "What to do"}</dt>
        <dd className="text-slate-700">
          {steps.length === 1 ? steps[0] : <ol className="list-decimal space-y-0.5 pl-5">{steps.map((f) => <li key={f}>{f}</li>)}</ol>}
        </dd>
      </div>
    </dl>
  );
}

export function Bar({ value, tone }: { value: number; tone: "green" | "blue" | "amber" | "red" | "gray" }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="h-3 w-full rounded-full bg-slate-100" aria-hidden>
      <div className={clsx("h-3 rounded-full", { green: "bg-emerald-500", blue: "bg-brand-500", amber: "bg-amber-500", red: "bg-red-500", gray: "bg-slate-400" }[tone])} style={{ width: `${v}%` }} />
    </div>
  );
}
