/**
 * Plain-language text for the test result pages. Written for students who find long or technical
 * English hard: short sentences, everyday words, and for every pattern what it means, why it happens
 * and what to do about it.
 */
import type { ErrorCategoryT } from "./engine/errors";
import type { StudentErrorTypeT } from "./engine/student-errors";

export interface Explained {
  /** Short name a student understands at a glance. */
  name: string;
  /** What it means, in one sentence. */
  means: string;
  /** Why it usually happens. */
  why: string;
  /** What to do, as small steps. */
  fix: string[];
}

/** The reasons a student picks for each wrong answer during the review. */
export const MISTAKE_WORDS: Record<StudentErrorTypeT, Explained> = {
  CONCEPT: {
    name: "Didn't know how to solve it",
    means: "You did not know the topic or the method for this question.",
    why: "This happens when a topic was never studied properly, or was read once and never practised.",
    fix: ["Open the topic and read the notes again, slowly.", "Solve 5 to 10 easy questions on it and check the answer after each one.", "After that, try it again in a timed test."],
  },
  UNDERSTANDING: {
    name: "Didn't understand the question",
    means: "You could not tell what the question was asking you to find.",
    why: "The language of the question was hard, or this kind of question was new to you.",
    fix: ["Before solving, say in one short line what the question wants.", "Practise the same kind of question slowly and read the explanation every time.", "If English is hard, use the हिन्दी button when you check your answers."],
  },
  CONFUSED: {
    name: "Confused between two answers",
    means: "You came close, but picked the wrong one out of two answers.",
    why: "You know the topic a little, but not the small differences. Exams use look-alike answers on purpose to catch this.",
    fix: ["For each such question, write why the right answer is right and why the other one is wrong.", "Make a short list of look-alike facts (similar names, dates, places) and revise it."],
  },
  READING: {
    name: "Read the question wrong",
    means: "You could have got it right, but you read a word, number or answer wrongly.",
    why: "It happens when you read too fast, or miss small words like NOT, EXCEPT or ONLY.",
    fix: ["Move your pen under each word while you read.", "Circle words like NOT, EXCEPT and ONLY.", "Read every number twice before you start working."],
  },
  RUSHED: {
    name: "Answered too fast",
    means: "You knew the answer, but you clicked without checking.",
    why: "Fear of running out of time makes us hurry. But a quick wrong answer still gets 0 marks.",
    fix: ["Take 5 more seconds to check before you click.", "Speed comes from practice, not from skipping the check."],
  },
  CALCULATION: {
    name: "Mistake in calculation",
    means: "Your method was right, but a small mistake in the working gave the wrong answer.",
    why: "Doing steps in your head or skipping steps causes small slips.",
    fix: ["Write every step on rough paper.", "Check if your answer makes sense and matches an option.", "Practise tables, squares and percentages for 10 minutes every day."],
  },
  FORGOT: {
    name: "Forgot the fact or formula",
    means: "You had learned it before, but could not remember it in the test.",
    why: "We forget what we do not revise. Most facts fade in a few days if we don't look at them again.",
    fix: ["Write these facts and formulas on one page.", "Read that page every 2 to 3 days.", "Your next practice test will ask you these again."],
  },
  GUESSED: {
    name: "Guessed the answer",
    means: "You did not know the answer and picked one by luck.",
    why: "These topics are new to you or not studied yet.",
    fix: ["Study these topics from the beginning first.", "In the real exam a guess is better than leaving it blank, but in practice, learn them."],
  },
};

/** The app's own reading of mistakes (used for blank answers and as a second opinion). */
export const PATTERN_WORDS: Record<ErrorCategoryT, Explained> = {
  CONCEPTUAL: { name: "Topic not clear yet", means: "The way you answered shows the basic idea of the topic is not clear.", why: "Your answer matched a common wrong method, the kind people use when the idea is not fully understood.", fix: ["Go back to the topic notes and learn the method step by step."] },
  KNOWLEDGE_GAP: { name: "Fact not known or forgotten", means: "You did not know or did not remember a fact.", why: "Facts need regular revision, or they are forgotten.", fix: ["Make a short list of these facts and revise it every few days."] },
  CALCULATION: { name: "Small mistake in working", means: "The method looks right, but the working went wrong.", why: "Your answer was close to the right one, which usually means a small slip.", fix: ["Write all steps on paper and check your answer once."] },
  MISREAD: { name: "Question read wrongly", means: "You may have read the question or a number wrongly.", why: "Your answer fits a different question from the one that was asked.", fix: ["Read slowly and circle what the question asks for."] },
  RULE_MISAPPLICATION: { name: "Rule used the wrong way", means: "You knew the rule, but used it in the wrong way.", why: "Your answer matched a common slip, like forgetting to add 1 or turning left instead of right.", fix: ["Practise a few questions of this type and check each step against the rule."] },
  GUESSING: { name: "Guess", means: "It looks like you guessed.", why: "You answered very quickly on a question that needs more time, or changed the answer many times.", fix: ["Study this topic before the next test."] },
  RUSHED: { name: "Hurried", means: "You may have answered too quickly.", why: "You spent much less time than this question needs.", fix: ["Slow down a little and check before you click."] },
  TIME_MANAGEMENT: { name: "Ran out of time or left it", means: "You did not answer, or spent too long on it.", why: "Too much time was used on other questions, or this one was skipped.", fix: ["Don't get stuck on one question. Mark it, move on, and come back later."] },
  UNCLASSIFIED: { name: "Reason not clear", means: "The app could not tell why this went wrong.", why: "There was not enough information from this one answer.", fix: ["Read the explanation for this question."] },
};

/** "recurring" = seen again and again; "possible" = seen a little, not sure yet. */
export function patternStrength(status: string) {
  return status === "recurring"
    ? { text: "Happens again and again", tone: "red" as const }
    : { text: "Seen a little, not sure yet", tone: "gray" as const };
}

/** Simple verdict for a score. These are study bands, not official cut-offs. */
export function scoreVerdict(percentage: number): { title: string; line: string; tone: "red" | "amber" | "blue" | "green" } {
  if (percentage < 40) return { title: "Let's build your base", line: "Many questions were hard for you. That is okay, everyone starts somewhere. Practise your weak topics in small steps and you will improve.", tone: "red" };
  if (percentage < 60) return { title: "You are on the way", line: "You know many things. Most of your marks are lost in only a few topics. Fix those first and your score will go up quickly.", tone: "amber" };
  if (percentage < 75) return { title: "Good work, keep going", line: "You are doing well. Now cut down silly mistakes and work on speed.", tone: "blue" };
  return { title: "Very good score", line: "You are strong. Keep taking full tests on time so you stay ready for the exam.", tone: "green" };
}

/** Plain words for the speed boxes. */
export const SPEED_WORDS = {
  fastRight: { name: "Fast and right", means: "You know these well.", why: "These topics are strong for you.", fix: "Keep revising them now and then so they stay strong." },
  slowRight: { name: "Right, but slow", means: "You got them right, but took more time than needed.", why: "You may be using a long method, or you are not fully sure yet.", fix: "Learn short methods and practise these with a timer. Time saved here can be used for other questions." },
  fastWrong: { name: "Fast, but wrong", means: "You answered quickly, but got them wrong.", why: "Hurrying, or reading the question too quickly.", fix: "Slow down a little. Read the question again before you click." },
  slowWrong: { name: "Slow and wrong", means: "You took a long time and still got them wrong.", why: "The topic is not clear to you yet, so you were stuck.", fix: "Study these topics again first. Work on speed only after you understand them." },
} as const;

export type SpeedKey = keyof typeof SPEED_WORDS;

/** How strong a subject or topic is, from its accuracy (0–1). */
export function strengthWord(accuracy: number | null | undefined): { text: string; tone: "green" | "blue" | "amber" | "red" | "gray" } {
  if (accuracy === null || accuracy === undefined) return { text: "Not answered", tone: "gray" };
  if (accuracy >= 0.75) return { text: "Strong", tone: "green" };
  if (accuracy >= 0.5) return { text: "Okay", tone: "blue" };
  if (accuracy >= 0.3) return { text: "Needs work", tone: "amber" };
  return { text: "Weak", tone: "red" };
}

/** Why the app picked the questions in a test, in plain words. */
export const SLOT_WORDS: Record<string, string> = {
  REMEDIATION: "From your weak topics",
  REPEATED_ERRORS: "Mistakes you keep making",
  SPEED_ACCURACY: "To improve your speed",
  CONFIRMATION: "To check if you have improved",
  SPACED_REVISION: "Revision, so you don't forget",
  MAINTENANCE: "To keep strong topics strong",
  COVERAGE: "To cover the whole syllabus",
  FALLBACK: "Extra questions (not enough in the question bank)",
  MISTAKE_RETEST: "Questions you got wrong before",
};

/** "How to do it" steps for each kind of to-do item, so a student knows exactly what to do. */
export const TODO_HOW: Record<string, string[]> = {
  REVIEW_CONCEPT: ["Open the topic and read the notes slowly.", "Write the main rule or formula in your notebook.", "Then do 5 easy practice questions on it."],
  TARGETED_PRACTICE: ["Open topic practice for this topic.", "Answer one question at a time and read the explanation after each one.", "Move to harder questions only when most easy ones are right."],
  REASSESS: ["Do a short practice on this topic.", "If you get many wrong, read the notes again."],
  RETRY_SIMILAR: ["Open \"See all questions and answers\" and read the explanations of your wrong answers.", "Then try new questions on the same things and see if you get them right now."],
  TIMED_DRILL: ["Practise this topic with a timer.", "Learn the short method from the explanations.", "Try to finish each question within its fair time."],
  REVISE: ["Answer a few questions on this topic without looking at notes.", "If you get them right, it means you have really learned it."],
  MIXED_ASSESSMENT: ["Start the test when you have 30 to 40 quiet minutes.", "Answer every question; don't leave any blank."],
  DIAGNOSTIC: ["Start the starting test when you have about an hour of quiet time.", "Answer every question you can."],
  RETEST_MISTAKES: ["Start your next practice test.", "Your old wrong questions will come again. Try to get them right this time."],
  FIX_ERROR_TYPE: [],
};
