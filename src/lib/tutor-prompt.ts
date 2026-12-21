/**
 * The AI tutor's instructions and request text. Kept free of database code so scripts
 * (scripts/tutor-sample.ts) can send exactly what the app sends.
 */
import type { QuestionOption } from "./questions/types";
import type { StudentErrorTypeT } from "./engine/student-errors";
import { MISTAKE_WORDS } from "./result-words";

/** Bump when TUTOR_SYSTEM or tutorPrompt changes, so saved explanations are made again. */
export const TUTOR_PROMPT_VERSION = 1;

export type TutorPromptQuestion = {
  stem: string;
  options: QuestionOption[];
  correctOption: string;
  explanation: string | null;
  topicName: string;
  studentErrorType?: StudentErrorTypeT | null;
};

export const TUTOR_SYSTEM = `You are a patient tutor for students preparing for government exams in India (first: MP Police Constable).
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

export function tutorPrompt(q: TutorPromptQuestion, selected: string | null, lang: "EN" | "HI") {
  const optionLines = q.options.map((o) => `${o.key}. ${o.text}${o.rationale ? ` [stored rationale: ${o.rationale}]` : ""}`).join("\n");
  return `Question: ${q.stem}
Options:
${optionLines}
Verified correct option: ${q.correctOption}
Stored explanation: ${q.explanation ?? "(none)"}
Topic: ${q.topicName}
Student's answer: ${selected ?? "left unanswered"}
${q.studentErrorType ? `The student says they got it wrong because: ${MISTAKE_WORDS[q.studentErrorType].name}\n` : ""}Language for your reply: ${lang === "HI" ? "Hindi" : "English"}

Explain why ${q.correctOption} is correct${selected && selected !== q.correctOption ? ` and what probably led to choosing ${selected}` : ""}. Keep it under 220 words.`;
}
