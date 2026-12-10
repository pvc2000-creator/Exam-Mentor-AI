/**
 * The student's own error log. After every mock the student tags each wrong answer with the reason they
 * think it went wrong. The tag is stored on the response and mapped to the engine's error categories, so
 * the student's own judgement drives error patterns, personalised mocks and recommendations.
 */
import type { ErrorCategoryT } from "./errors";

export const STUDENT_ERROR_TYPES = ["CONCEPT", "UNDERSTANDING", "CONFUSED", "READING", "RUSHED", "CALCULATION", "FORGOT", "GUESSED"] as const;
export type StudentErrorTypeT = (typeof STUDENT_ERROR_TYPES)[number];

export const STUDENT_ERROR_INFO: Record<StudentErrorTypeT, { label: string; labelHi: string; hint: string; category: ErrorCategoryT }> = {
  CONCEPT: { label: "Didn't know how to solve it", labelHi: "हल करना नहीं आता था", hint: "I didn't know the topic or the method.", category: "CONCEPTUAL" },
  UNDERSTANDING: { label: "Didn't understand the question", labelHi: "प्रश्न समझ नहीं आया", hint: "I couldn't tell what the question was asking.", category: "CONCEPTUAL" },
  CONFUSED: { label: "Confused between two answers", labelHi: "विकल्पों में भ्रम", hint: "I came close but picked the wrong one of two.", category: "KNOWLEDGE_GAP" },
  READING: { label: "Read the question wrong", labelHi: "पढ़ने में गलती", hint: "I read a word, number or answer wrongly.", category: "MISREAD" },
  RUSHED: { label: "Answered too fast", labelHi: "जल्दबाज़ी / लापरवाही", hint: "I knew it but clicked without checking.", category: "RUSHED" },
  CALCULATION: { label: "Mistake in calculation", labelHi: "गणना की गलती", hint: "My method was right but the working went wrong.", category: "CALCULATION" },
  FORGOT: { label: "Forgot the fact or formula", labelHi: "तथ्य / सूत्र भूल गए", hint: "I learned it before but couldn't remember it.", category: "KNOWLEDGE_GAP" },
  GUESSED: { label: "Guessed the answer", labelHi: "अनुमान लगाया", hint: "I didn't know, so I guessed.", category: "GUESSING" },
};

/** Concrete advice per error type, used in recommendations once the type recurs. */
export const STUDENT_ERROR_ADVICE: Record<StudentErrorTypeT, string> = {
  CONCEPT: "Read the topic notes again slowly. Then solve a few easy questions and check the answer after each one, before you try a timed test.",
  UNDERSTANDING: "Before solving, say in one short line what the question wants. Practise the same kind of question slowly and read the explanation every time.",
  CONFUSED: "For each such question, write why the right answer is right and why the other one is wrong. Make a short list of look-alike facts and revise it.",
  READING: "Circle words like NOT, EXCEPT and ONLY, and read every number twice before you choose an answer.",
  RUSHED: "You knew these. Take 5 more seconds to check before you click. Speed comes from practice, not from skipping the check.",
  CALCULATION: "Write every step on rough paper. Then check that your answer makes sense and matches one of the options.",
  FORGOT: "Write these facts and formulas on one page and read it every 2 to 3 days.",
  GUESSED: "Study these topics from the beginning. In the real exam a guess is better than a blank, but in practice, learn them first.",
};

/** Error types that point to a gap in knowledge (re-test with a different question on the same skill). */
export const KNOWLEDGE_TYPES: ReadonlySet<StudentErrorTypeT> = new Set(["CONCEPT", "UNDERSTANDING", "FORGOT", "GUESSED", "CONFUSED"]);

export function countByType(rows: Array<{ studentErrorType: string | null }>) {
  const out = Object.fromEntries(STUDENT_ERROR_TYPES.map((t) => [t, 0])) as Record<StudentErrorTypeT, number>;
  for (const r of rows) if (r.studentErrorType && r.studentErrorType in out) out[r.studentErrorType as StudentErrorTypeT]++;
  return out;
}

export interface MistakeRow {
  questionId: string;
  skillKey: string;
  topicId: string;
  studentErrorType: StudentErrorTypeT;
  lastSeenAt: Date;
}

export interface RetestCandidate {
  id: string;
  skillKey: string;
  topicId: string;
}

export interface RetestPick {
  questionId: string;
  topicId: string;
  reason: string;
  previouslySeen: boolean;
}

const DAY = 86_400_000;

/**
 * Picks questions for the "mistake re-test" share of a personalised mock, from questions the student
 * got wrong and tagged (latest answer still wrong).
 *
 * - Knowledge-type mistakes (concept, understanding, forgot, guessed, confused) are re-tested with a
 *   different question on the same skill when one is available, so the student cannot pass from memory.
 * - Slip-type mistakes (reading, rushed, calculation) and any mistake without an unseen sibling re-use the
 *   same question, but only after `minGapDays` so it is not answered from short-term memory.
 * Most recent mistakes first; at most one pick per skill.
 */
export function pickMistakeRetests(input: {
  mistakes: MistakeRow[];
  pool: RetestCandidate[];
  seenIds: Set<string>;
  max: number;
  now: Date;
  minGapDays?: number;
}): RetestPick[] {
  const gap = (input.minGapDays ?? 2) * DAY;
  const poolIds = new Set(input.pool.map((q) => q.id));
  const bySkill = new Map<string, RetestCandidate[]>();
  for (const q of input.pool) (bySkill.get(q.skillKey) ?? bySkill.set(q.skillKey, []).get(q.skillKey)!).push(q);
  const picks: RetestPick[] = [];
  const usedSkills = new Set<string>();
  const usedIds = new Set<string>();
  const ordered = [...input.mistakes].sort((a, b) => b.lastSeenAt.getTime() - a.lastSeenAt.getTime());
  for (const m of ordered) {
    if (picks.length >= input.max) break;
    if (usedSkills.has(m.skillKey)) continue;
    const label = STUDENT_ERROR_INFO[m.studentErrorType].label.toLowerCase();
    const when = m.lastSeenAt.toISOString().slice(0, 10);
    const sibling = KNOWLEDGE_TYPES.has(m.studentErrorType)
      ? (bySkill.get(m.skillKey) ?? []).find((q) => q.id !== m.questionId && !input.seenIds.has(q.id) && !usedIds.has(q.id))
      : undefined;
    if (sibling) {
      picks.push({ questionId: sibling.id, topicId: sibling.topicId, previouslySeen: false, reason: `Mistake re-test: a new question on the same skill you got wrong on ${when} (you marked it "${label}").` });
      usedIds.add(sibling.id);
      usedSkills.add(m.skillKey);
      continue;
    }
    if (poolIds.has(m.questionId) && !usedIds.has(m.questionId) && input.now.getTime() - m.lastSeenAt.getTime() >= gap) {
      picks.push({ questionId: m.questionId, topicId: m.topicId, previouslySeen: true, reason: `Mistake re-test: the question you got wrong on ${when} (you marked it "${label}"). Get it right this time.` });
      usedIds.add(m.questionId);
      usedSkills.add(m.skillKey);
    }
  }
  return picks;
}

/** Score-band advice after a mock. Bands are study guidance, not official cut-offs. */
export function scoreBandAdvice(percentage: number): { band: string; title: string; reason: string } {
  if (percentage < 40)
    return { band: "foundation", title: "Build the foundation first", reason: `You scored ${percentage}%. Focus on short topic practice with instant feedback in your weakest topics before the next full mock.` };
  if (percentage < 60)
    return { band: "building", title: "Fix the most common mistakes", reason: `You scored ${percentage}%. Most marks are being lost in a few topics; one personalised mock and a re-test of your tagged mistakes will lift this fastest.` };
  if (percentage < 75)
    return { band: "competitive", title: "Push accuracy and speed", reason: `You scored ${percentage}%. Keep alternating personalised mocks with full-length papers, and cut careless and reading errors.` };
  return { band: "strong", title: "Maintain and simulate the exam", reason: `You scored ${percentage}%. Take full-length mocks under exam timing and revise mastered topics so they stay strong.` };
}
