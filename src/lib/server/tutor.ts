/**
 * Tutor: explains a question the student has already answered.
 *
 * Two providers share one output shape:
 *  - "offline" (always available): built only from stored, reviewed data — the question's explanation,
 *    each option's rationale, the topic's concept note, and a fresh variant generated from the same
 *    deterministic template (answer computed in code), with its worked solution.
 *  - "anthropic" (optional): enabled when AI_PROVIDER=anthropic and ANTHROPIC_API_KEY is set. The model
 *    is given the verified answer and told to explain it, never to re-decide it. Any reply that names a
 *    different option as correct, refuses, or fails is discarded and the offline tutor answers instead.
 *
 * Cost: the default model is the small, low-cost Claude Haiku 5.5, and every good AI explanation is saved
 * (TutorExplanation) and reused for the next student with the same question, chosen option, mistake
 * reason and language, so each combination is paid for only once.
 *
 * The API key is read here only; this module is server-only and nothing from it reaches the browser.
 */
import { createHash } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "./db";
import { HttpError } from "./http";
import { mulberry32 } from "../rng";
import { TEMPLATES, generateFromTemplate } from "../questions/templates";
import type { QuestionOption } from "../questions/types";
import type { StudentErrorTypeT } from "../engine/student-errors";
import { MISTAKE_WORDS } from "../result-words";

export interface TutorResult {
  provider: "offline" | "anthropic";
  /** True when an AI explanation was reused from an earlier request instead of asking the AI again. */
  cached?: boolean;
  /** Why the offline tutor was used when an AI provider is configured. */
  fallbackReason?: string;
  correctOption: string;
  selectedOption: string | null;
  explanation: string;
  whyYourAnswer: string | null;
  /** Steps to avoid the same mistake next time, from the reason the student marked. */
  nextTime: string[] | null;
  conceptNote: string | null;
  practice: null | { stem: string; options: Array<{ key: string; text: string }>; correctOption: string; solution: string; note: string };
}

type TutorQuestion = {
  id: string;
  stem: string;
  stemHi: string | null;
  options: QuestionOption[];
  correctOption: string;
  explanation: string | null;
  explanationHi: string | null;
  generator: string | null;
  topicName: string;
  conceptNote: string | null;
  /** The reason the student marked for this question after the test, if any. */
  studentErrorType?: StudentErrorTypeT | null;
};

/** Loads a question only if this student has a scored response to it (so answers never leak early). */
export async function loadTutorQuestion(userId: string, questionId: string) {
  const resp = await prisma.response.findFirst({
    where: { userId, questionId, OR: [{ scored: true }, { feedbackShown: true }] },
    select: { id: true, studentErrorType: true },
    orderBy: { createdAt: "desc" },
  });
  if (!resp) throw new HttpError(404, "Question not found");
  const q = await prisma.question.findUnique({
    where: { id: questionId },
    select: {
      id: true, stem: true, stemHi: true, options: true, correctOption: true, explanation: true, explanationHi: true, generator: true,
      topic: { select: { name: true, conceptNote: true } },
    },
  });
  if (!q) throw new HttpError(404, "Question not found");
  return {
    id: q.id, stem: q.stem, stemHi: q.stemHi, options: q.options as unknown as QuestionOption[], correctOption: q.correctOption,
    explanation: q.explanation, explanationHi: q.explanationHi, generator: q.generator, topicName: q.topic.name, conceptNote: q.topic.conceptNote,
    studentErrorType: resp.studentErrorType as StudentErrorTypeT | null,
  } satisfies TutorQuestion;
}

/** A fresh, never-stored variant of the same template, so the student can try the method again. */
export function practiceVariant(generator: string | null, seed: number): TutorResult["practice"] {
  const m = generator?.match(/^template:([^@]+)@seed(\d+)$/);
  if (!m) return null;
  const t = TEMPLATES.find((x) => x.id === m[1]);
  if (!t) return null;
  const [v] = generateFromTemplate(t, mulberry32, seed, 1);
  if (!v || v.stem === undefined) return null;
  return {
    stem: v.stem,
    options: v.options.map((o) => ({ key: o.key, text: o.text })),
    correctOption: v.correctOption,
    solution: v.explanation ?? "",
    note: "Generated from the same template with new numbers; the answer is computed in code. Not an official question.",
  };
}

export function offlineTutor(q: TutorQuestion, selected: string | null, lang: "EN" | "HI", seed: number): TutorResult {
  const hi = lang === "HI";
  const opt = (k: string | null) => (k ? q.options.find((o) => o.key === k) : undefined);
  const text = (o: QuestionOption | undefined) => (o ? (hi && o.textHi ? o.textHi : o.text) : "?");
  const chosen = opt(selected);
  const correct = opt(q.correctOption);
  const explanation =
    (hi ? q.explanationHi ?? q.explanation : q.explanation) ??
    (hi ? `सही उत्तर ${q.correctOption} है${correct ? ` (${text(correct)})` : ""}।` : `The correct answer is ${q.correctOption}${correct ? ` (${correct.text})` : ""}.`);
  let why: string | null = null;
  if (selected && selected !== q.correctOption) {
    // Option rationales are stored in English only.
    const rationale = chosen?.rationale ? ` ${chosen.rationale}` : "";
    why = hi
      ? `आपने ${selected} (${text(chosen)}) चुना, पर सही उत्तर ${q.correctOption} (${text(correct)}) है।${rationale}`
      : `You chose ${selected} (${chosen?.text ?? "?"}), but the right answer is ${q.correctOption} (${correct?.text ?? "?"}).${rationale}`;
  } else if (!selected) {
    why = hi ? "आपने यह प्रश्न खाली छोड़ा, इसलिए इसके 0 अंक मिले।" : "You left this question blank, so it got 0 marks.";
  }
  const words = q.studentErrorType ? MISTAKE_WORDS[q.studentErrorType] : null;
  return {
    provider: "offline",
    correctOption: q.correctOption,
    selectedOption: selected,
    explanation,
    whyYourAnswer: why,
    nextTime: words ? (hi ? words.fixHi : words.fix) : null,
    conceptNote: q.conceptNote,
    practice: practiceVariant(q.generator, seed),
  };
}

export function aiConfigured() {
  return process.env.AI_PROVIDER === "anthropic" && !!process.env.ANTHROPIC_API_KEY;
}

/** Small, low-cost model: about 40x cheaper than claude-opus-5-5 and plenty for short explanations. */
export const DEFAULT_TUTOR_MODEL = "claude-haiku-5-5";
export function tutorModel() {
  return process.env.ANTHROPIC_MODEL || DEFAULT_TUTOR_MODEL;
}
/** Bump when SYSTEM or the request prompt changes, so saved explanations are made again. */
export const TUTOR_PROMPT_VERSION = 1;

let client: Anthropic | null = null;
function getClient() {
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 60_000, maxRetries: 2 });
  return client;
}

const SYSTEM = `You are a patient tutor for students preparing for government exams in India (first: MP Police Constable).
Many students are average or below average and find long or technical language hard.
You explain one multiple-choice question the student has already answered.
Rules:
- The verified correct option is given to you. Never dispute it, never say another option is correct.
- Write for a student in class 10: short sentences, everyday words, no jargon. Explain any hard word you must use.
- Use this order, with these short headings:
  1. What the question asks (one line).
  2. How to solve it (numbered steps; show every calculation; give a short trick if there is one).
  3. Why your answer was wrong (only if the student chose a wrong option: the exact slip behind that choice).
  4. Remember (one line to remember next time).
- If the student said why they got it wrong, use that, and give advice that fits that reason.
- Do not invent exam facts (marks, dates, cut-offs) or claim anything about the official exam.
- Reply in the language requested. For Hindi, use simple everyday Hindi in Devanagari; keep numbers as digits.`;

/** Returns true if the text plainly claims an option other than the verified one is correct. */
export function contradictsAnswer(text: string, correct: string) {
  const re = /(?:correct|right)\s+(?:answer|option)\s+(?:is|=|:)\s*\(?([A-F])\)?\b/gi;
  for (const m of text.matchAll(re)) if (m[1].toUpperCase() !== correct.toUpperCase()) return true;
  return false;
}

/** Changes whenever the question's wording, options, answer or stored explanation is edited. */
export function questionHash(q: Pick<TutorQuestion, "stem" | "options" | "correctOption" | "explanation">) {
  const opts = q.options.map((o) => [o.key, o.text, o.rationale ?? ""]);
  return createHash("sha256").update(JSON.stringify([q.stem, opts, q.correctOption, q.explanation ?? ""])).digest("hex").slice(0, 16);
}

function cacheKey(q: TutorQuestion, selected: string | null, lang: "EN" | "HI") {
  return {
    questionId: q.id,
    questionHash: questionHash(q),
    selectedOption: selected ?? "",
    studentErrorType: q.studentErrorType ?? "",
    language: lang,
    model: tutorModel(),
    promptVersion: TUTOR_PROMPT_VERSION,
  } as const;
}

async function savedExplanation(key: ReturnType<typeof cacheKey>) {
  try {
    const row = await prisma.tutorExplanation.findUnique({ where: { lookup: key }, select: { id: true, text: true } });
    if (!row) return null;
    await prisma.tutorExplanation.update({ where: { id: row.id }, data: { hits: { increment: 1 } } }).catch(() => {});
    return row.text;
  } catch (e) {
    console.error("[tutor] could not read saved explanation:", e instanceof Error ? e.name : "unknown");
    return null;
  }
}

async function saveExplanation(key: ReturnType<typeof cacheKey>, text: string) {
  try {
    await prisma.tutorExplanation.upsert({ where: { lookup: key }, create: { ...key, text }, update: {} });
  } catch (e) {
    console.error("[tutor] could not save explanation:", e instanceof Error ? e.name : "unknown");
  }
}

async function anthropicTutor(q: TutorQuestion, selected: string | null, lang: "EN" | "HI", base: TutorResult): Promise<TutorResult> {
  const optionLines = q.options.map((o) => `${o.key}. ${o.text}${o.rationale ? ` [stored rationale: ${o.rationale}]` : ""}`).join("\n");
  const prompt = `Question: ${q.stem}
Options:
${optionLines}
Verified correct option: ${q.correctOption}
Stored explanation: ${q.explanation ?? "(none)"}
Topic: ${q.topicName}
Student's answer: ${selected ?? "left unanswered"}
${q.studentErrorType ? `The student says they got it wrong because: ${MISTAKE_WORDS[q.studentErrorType].name}\n` : ""}Language for your reply: ${lang === "HI" ? "Hindi" : "English"}

Explain why ${q.correctOption} is correct${selected && selected !== q.correctOption ? ` and what probably led to choosing ${selected}` : ""}. Keep it under 220 words.`;

  // Low effort keeps hidden thinking short; max_tokens is only a ceiling (thinking + a ~220-word reply).
  const res = await getClient().messages.create({
    model: tutorModel(),
    max_tokens: 4000,
    output_config: { effort: "low" },
    system: SYSTEM,
    messages: [{ role: "user", content: prompt }],
  });
  if (res.stop_reason === "refusal") return { ...base, fallbackReason: "The AI provider declined this request." };
  if (res.stop_reason === "max_tokens") return { ...base, fallbackReason: "The AI explanation was cut off." };
  const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
  if (!text) return { ...base, fallbackReason: "The AI provider returned no text." };
  if (contradictsAnswer(text, q.correctOption)) return { ...base, fallbackReason: "The AI explanation disagreed with the verified answer, so it was discarded." };
  return { ...base, provider: "anthropic", explanation: text };
}

export async function explainQuestion(userId: string, questionId: string, selected: string | null, lang: "EN" | "HI") {
  const q = await loadTutorQuestion(userId, questionId);
  if (selected && !q.options.some((o) => o.key === selected)) selected = null;
  const seed = (Date.now() ^ questionId.length * 2654435761) >>> 0;
  const base = offlineTutor(q, selected, lang, seed);
  if (!aiConfigured()) return base;
  const key = cacheKey(q, selected, lang);
  const saved = await savedExplanation(key);
  if (saved) return { ...base, provider: "anthropic", cached: true, explanation: saved } satisfies TutorResult;
  try {
    const result = await anthropicTutor(q, selected, lang, base);
    if (result.provider === "anthropic") await saveExplanation(key, result.explanation);
    return result;
  } catch (e) {
    console.error("[tutor] AI provider error:", e instanceof Error ? e.name : "unknown");
    return { ...base, fallbackReason: "The AI provider was unavailable." };
  }
}
