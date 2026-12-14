import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";
import { getT } from "@/lib/i18n/server";
import { tx } from "@/lib/i18n/core";

/** The detail pages behind the buttons on the result summary. */
export const RESULT_SECTIONS = [
  { slug: "mistakes", color: "bg-red-100", icon: "🔍", title: tx("Why did I lose marks?"), line: tx("Your mistakes, why they happen and how to fix them") },
  { slug: "subjects", color: "bg-sky-100", icon: "📚", title: tx("Marks in each subject"), line: tx("Which subjects and topics are strong or weak") },
  { slug: "speed", color: "bg-amber-100", icon: "⏱️", title: tx("Am I fast enough?"), line: tx("Where you were quick, where you were slow") },
  { slug: "questions", color: "bg-violet-100", icon: "📝", title: tx("See all questions and answers"), line: tx("Every question with the right answer and explanation") },
  { slug: "progress", color: "bg-emerald-100", icon: "📈", title: tx("Am I improving?"), line: tx("This test compared with your old tests") },
  { slug: "next", color: "bg-brand-100", icon: "🎯", title: tx("What should I do next?"), line: tx("Your next steps, and how your next test is made") },
] as const;

export type ResultSectionSlug = (typeof RESULT_SECTIONS)[number]["slug"];

export async function SectionButtons({ attemptId, except }: { attemptId: string; except?: ResultSectionSlug }) {
  const t = await getT();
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
            <span className="block font-semibold text-slate-900">{t(s.title)}</span>
            <span className="block text-sm text-slate-600">{t(s.line)}</span>
          </span>
          <span className="text-xl text-slate-400" aria-hidden>›</span>
        </Link>
      ))}
    </div>
  );
}

/** Frame for a detail page: a big back button, a title and a one-line explanation of the page. */
export async function ResultSubpage({ attemptId, slug, children }: { attemptId: string; slug: ResultSectionSlug; children: ReactNode }) {
  const s = RESULT_SECTIONS.find((x) => x.slug === slug)!;
  const t = await getT();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={`/results/${attemptId}`} className="btn-secondary">{t("← Back to my result")}</Link>
      <div>
        <h1 className="h1"><span aria-hidden>{s.icon}</span> {t(s.title)}</h1>
        <p className="muted mt-1 text-base">{t(s.line)}{t.lang === "HI" ? "।" : "."}</p>
      </div>
      {children}
      <div className="border-t border-slate-200 pt-5">
        <p className="mb-3 font-semibold text-slate-700">{t("See something else")}</p>
        <SectionButtons attemptId={attemptId} except={slug} />
      </div>
    </div>
  );
}

/** A "what it means / why / what to do" block, used for every pattern. */
/** Takes the English text and shows it in the picked language. */
export async function ExplainBox({ means, why, fix, tone = "slate" }: { means: string; why: string; fix: string | readonly string[]; tone?: "slate" | "red" | "amber" | "green" }) {
  const t = await getT();
  const steps = (typeof fix === "string" ? [fix] : fix).map((x) => t(x));
  return (
    <dl className={clsx("space-y-2 rounded-xl p-3 text-sm", { slate: "bg-slate-50", red: "bg-red-50", amber: "bg-amber-50", green: "bg-emerald-50" }[tone])}>
      <div><dt className="font-semibold text-slate-900">{t("What it means")}</dt><dd className="text-slate-700">{t(means)}</dd></div>
      <div><dt className="font-semibold text-slate-900">{t("Why it happens")}</dt><dd className="text-slate-700">{t(why)}</dd></div>
      <div>
        <dt className="font-semibold text-slate-900">{t("What to do")}</dt>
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
