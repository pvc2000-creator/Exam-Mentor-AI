/**
 * The student's own error log. After every mock the student tags each wrong answer with the reason they
 * think it went wrong. The tag is stored on the response and mapped to the engine's error categories, so
 * the student's own judgement drives error patterns, personalised mocks and recommendations.
 */
import type { ErrorCategoryT } from "./errors";

export const STUDENT_ERROR_TYPES = ["CONCEPT", "UNDERSTANDING", "CONFUSED", "READING", "RUSHED", "CALCULATION", "FORGOT", "GUESSED"] as const;
export type StudentErrorTypeT = (typeof STUDENT_ERROR_TYPES)[number];

export const STUDENT_ERROR_INFO: Record<StudentErrorTypeT, { label: string; labelHi: string; hint: string; hintHi: string; category: ErrorCategoryT }> = {
  CONCEPT: { label: "Didn't know how to solve it", labelHi: "हल करने का तरीका नहीं आता था", hint: "I didn't know the topic or the method.", hintHi: "मुझे यह टॉपिक या हल करने का तरीका नहीं पता था।", category: "CONCEPTUAL" },
  UNDERSTANDING: { label: "Didn't understand the question", labelHi: "प्रश्न समझ नहीं आया", hint: "I couldn't tell what the question was asking.", hintHi: "प्रश्न क्या पूछ रहा है, यह समझ नहीं आया।", category: "CONCEPTUAL" },
  CONFUSED: { label: "Confused between two answers", labelHi: "दो विकल्पों में उलझ गए", hint: "I came close but picked the wrong one of two.", hintHi: "दो उत्तरों में से गलत वाला चुन लिया।", category: "KNOWLEDGE_GAP" },
  READING: { label: "Read the question wrong", labelHi: "प्रश्न गलत पढ़ लिया", hint: "I read a word, number or answer wrongly.", hintHi: "कोई शब्द, संख्या या विकल्प गलत पढ़ लिया।", category: "MISREAD" },
  RUSHED: { label: "Answered too fast", labelHi: "जल्दबाज़ी में उत्तर दिया", hint: "I knew it but clicked without checking.", hintHi: "उत्तर आता था, पर बिना जाँचे क्लिक कर दिया।", category: "RUSHED" },
  CALCULATION: { label: "Mistake in calculation", labelHi: "गणना (हिसाब) में गलती", hint: "My method was right but the working went wrong.", hintHi: "तरीका सही था, पर हिसाब लगाने में गलती हो गई।", category: "CALCULATION" },
  FORGOT: { label: "Forgot the fact or formula", labelHi: "तथ्य या सूत्र भूल गए", hint: "I learned it before but couldn't remember it.", hintHi: "पहले पढ़ा था, पर परीक्षा में याद नहीं आया।", category: "KNOWLEDGE_GAP" },
  GUESSED: { label: "Guessed the answer", labelHi: "अंदाज़े से उत्तर दिया", hint: "I didn't know, so I guessed.", hintHi: "उत्तर नहीं पता था, इसलिए अंदाज़ा लगाया।", category: "GUESSING" },
};

/**
 * The five big one-tap answers on the "What happened here?" sheet (Aqua, 2026-12-19). Each maps to one of
 * the stored error types; "Rushed or calculation slip" is saved as CALCULATION on maths-style questions
 * and as RUSHED otherwise, so the rest of the engine keeps its finer types.
 */
export const REVIEW_CHOICES = [
  { id: "DIDNT_KNOW", emoji: "📘", label: "I didn't know it", labelHi: "मुझे यह नहीं आता था", hint: "The concept or fact was new to me", hintHi: "यह कॉन्सेप्ट या तथ्य मेरे लिए नया था" },
  { id: "MISREAD", emoji: "👀", label: "I misread the question", labelHi: "प्रश्न गलत पढ़ लिया", hint: "Missed a word like NOT, ONLY or EXCEPT, or a number", hintHi: "\"नहीं\", \"केवल\", \"को छोड़कर\" जैसा शब्द या कोई संख्या छूट गई" },
  { id: "TWO_OPTIONS", emoji: "⚖️", label: "Stuck between two options", labelHi: "दो विकल्पों में उलझ गया", hint: "I was close but picked the wrong one", hintHi: "करीब था, पर गलत वाला चुन लिया" },
  { id: "SLIP", emoji: "⚡", label: "Rushed or calculation slip", labelHi: "जल्दबाज़ी या हिसाब में चूक", hint: "I knew it but went too fast", hintHi: "आता था, पर बहुत जल्दी कर दिया" },
  { id: "GUESSED", emoji: "🎲", label: "I guessed", labelHi: "अंदाज़ा लगाया", hint: "No idea, so I took a chance", hintHi: "पता नहीं था, इसलिए अंदाज़ा लगाया" },
] as const;
export type ReviewChoiceId = (typeof REVIEW_CHOICES)[number]["id"];

export function choiceToType(id: ReviewChoiceId, isNumerical: boolean): StudentErrorTypeT {
  switch (id) {
    case "DIDNT_KNOW": return "CONCEPT";
    case "MISREAD": return "READING";
    case "TWO_OPTIONS": return "CONFUSED";
    case "SLIP": return isNumerical ? "CALCULATION" : "RUSHED";
    case "GUESSED": return "GUESSED";
  }
}

/** Which big button shows as chosen for a stored type (older tags used eight finer types). */
export function typeToChoice(t: StudentErrorTypeT | null): ReviewChoiceId | null {
  switch (t) {
    case "CONCEPT": case "UNDERSTANDING": case "FORGOT": return "DIDNT_KNOW";
    case "READING": return "MISREAD";
    case "CONFUSED": return "TWO_OPTIONS";
    case "RUSHED": case "CALCULATION": return "SLIP";
    case "GUESSED": return "GUESSED";
    default: return null;
  }
}

/** Short advice per error type, used in the to-do list once the type keeps coming back. */
export const STUDENT_ERROR_ADVICE: Record<StudentErrorTypeT, { en: string; hi: string }> = {
  CONCEPT: {
    en: "Read the topic notes again slowly. Then solve a few easy questions and check the answer after each one, before you try a timed test.",
    hi: "टॉपिक के नोट्स दोबारा धीरे-धीरे पढ़ें। फिर कुछ आसान प्रश्न हल करें और हर प्रश्न के बाद उत्तर मिलाएँ। उसके बाद ही समय वाला टेस्ट दें।",
  },
  UNDERSTANDING: {
    en: "Before solving, say in one short line what the question wants. Practise the same kind of question slowly and read the explanation every time.",
    hi: "हल करने से पहले एक छोटी लाइन में बोलें कि प्रश्न क्या पूछ रहा है। इसी तरह के प्रश्न धीरे-धीरे हल करें और हर बार हल (explanation) पढ़ें।",
  },
  CONFUSED: {
    en: "For each such question, write why the right answer is right and why the other one is wrong. Make a short list of look-alike facts and revise it.",
    hi: "ऐसे हर प्रश्न के लिए लिखें कि सही उत्तर सही क्यों है और दूसरा गलत क्यों है। मिलते-जुलते तथ्यों की एक छोटी सूची बनाकर दोहराते रहें।",
  },
  READING: {
    en: "Circle words like NOT, EXCEPT and ONLY, and read every number twice before you choose an answer.",
    hi: "\"नहीं\", \"को छोड़कर\", \"केवल\" जैसे शब्दों पर गोला बनाएँ, और उत्तर चुनने से पहले हर संख्या दो बार पढ़ें।",
  },
  RUSHED: {
    en: "You knew these. Take 5 more seconds to check before you click. Speed comes from practice, not from skipping the check.",
    hi: "ये उत्तर आपको आते थे। क्लिक करने से पहले 5 सेकंड रुककर जाँच लें। तेज़ी अभ्यास से आती है, जाँच छोड़ने से नहीं।",
  },
  CALCULATION: {
    en: "Write every step on rough paper. Then check that your answer makes sense and matches one of the options.",
    hi: "हर स्टेप रफ़ पेपर पर लिखें। फिर देखें कि उत्तर सही लगता है और किसी विकल्प से मिलता है।",
  },
  FORGOT: {
    en: "Write these facts and formulas on one page and read it every 2 to 3 days.",
    hi: "ये तथ्य और सूत्र एक पेज पर लिख लें और हर 2-3 दिन में उसे पढ़ें।",
  },
  GUESSED: {
    en: "Study these topics from the beginning. In the real exam a guess is better than a blank, but in practice, learn them first.",
    hi: "ये टॉपिक शुरू से पढ़ें। असली परीक्षा में खाली छोड़ने से अंदाज़ा लगाना बेहतर है, पर अभ्यास में पहले इन्हें सीखें।",
  },
};

/** Error types that point to a gap in knowledge (re-test with a different question on the same skill). */
export const KNOWLEDGE_TYPES: ReadonlySet<StudentErrorTypeT> = new Set(["CONCEPT", "UNDERSTANDING", "FORGOT", "GUESSED", "CONFUSED"]);

/**
 * Error types that mean the idea itself is not clear yet (the student did not know the method, or did not
 * understand what the question asked). These mistakes are recorded and the next mock brings back
 * CONCEPT_EXTRA more questions of the same kind, until the student gets one right.
 */
export const CONCEPT_TYPES: ReadonlySet<StudentErrorTypeT> = new Set(["CONCEPT", "UNDERSTANDING"]);
export const CONCEPT_EXTRA = 3;

/**
 * The app's own guess of why a wrong answer went wrong, used when the student does not pick a reason.
 * It starts from the automatic diagnosis made on submit (classifyError: the chosen wrong option, time
 * taken, self-rated confidence, answer changes, past results) and turns it into one of the student's
 * error types.
 */
export function predictErrorType(input: { category: ErrorCategoryT | null | undefined; isNumerical: boolean; previouslyCorrect?: boolean }): StudentErrorTypeT {
  switch (input.category) {
    case "CONCEPTUAL":
      return "CONCEPT";
    case "RULE_MISAPPLICATION":
      return "UNDERSTANDING";
    case "CALCULATION":
      return "CALCULATION";
    case "MISREAD":
      return "READING";
    case "RUSHED":
      return "RUSHED";
    case "GUESSING":
      return "GUESSED";
    case "KNOWLEDGE_GAP":
      return input.previouslyCorrect ? "FORGOT" : input.isNumerical ? "CONCEPT" : "FORGOT";
    case "TIME_MANAGEMENT":
      // Spent a long time and still got it wrong: most often the method was not clear.
      return "CONCEPT";
    default:
      return input.isNumerical ? "CONCEPT" : "FORGOT";
  }
}

export function countByType(rows: Array<{ studentErrorType: string | null }>) {
  const out = Object.fromEntries(STUDENT_ERROR_TYPES.map((t) => [t, 0])) as Record<StudentErrorTypeT, number>;
  for (const r of rows) if (r.studentErrorType && r.studentErrorType in out) out[r.studentErrorType as StudentErrorTypeT]++;
  return out;
}

export interface MistakeRow {
  questionId: string;
  skillKey: string;
  topicId: string;
  subtopicId?: string | null;
  studentErrorType: StudentErrorTypeT;
  lastSeenAt: Date;
}

export interface RetestCandidate {
  id: string;
  skillKey: string;
  topicId: string;
  subtopicId?: string | null;
}

export interface RetestPick {
  questionId: string;
  topicId: string;
  reason: string;
  previouslySeen: boolean;
}

const DAY = 86_400_000;

/**
 * Picks questions for the "mistake re-test" share of a personalised mock, from the student's open tagged
 * mistakes (see openMistakes in profile.ts: a mistake closes once that question, or another question on
 * the same skill, is answered correctly later).
 *
 * - Concept / understanding mistakes (CONCEPT_TYPES) bring back up to CONCEPT_EXTRA new questions of the
 *   same kind: same skill first, then the same sub-topic, then the same topic.
 * - Other knowledge-type mistakes (forgot, guessed, confused) are re-tested with a
 *   different question on the same skill, so the student cannot pass from memory of the answer. With no
 *   such question left, the same question comes back once `minGapDays` have passed.
 * - Slip-type mistakes (reading, rushed, calculation) bring back the same question once `minGapDays` have
 *   passed (the student knew the method, so the same question is a fair check). Before that, a different
 *   question on the same skill is used, so the slip is still practised in this mock.
 * Most recent mistakes first; one mistake per skill.
 */
export function pickMistakeRetests(input: {
  mistakes: MistakeRow[];
  pool: RetestCandidate[];
  seenIds: Set<string>;
  max: number;
  now: Date;
  minGapDays?: number;
  /** Only these error types are re-tested (other mock types bring back concept mistakes only). */
  onlyTypes?: ReadonlySet<StudentErrorTypeT>;
  /** Questions of the same kind to add for each concept / understanding mistake (default CONCEPT_EXTRA). */
  conceptExtra?: number;
}): RetestPick[] {
  const gap = (input.minGapDays ?? 2) * DAY;
  const extra = input.conceptExtra ?? CONCEPT_EXTRA;
  const poolIds = new Set(input.pool.map((q) => q.id));
  const group = (key: (q: RetestCandidate) => string | null | undefined) => {
    const m = new Map<string, RetestCandidate[]>();
    for (const q of input.pool) {
      const k = key(q);
      if (k) (m.get(k) ?? m.set(k, []).get(k)!).push(q);
    }
    return m;
  };
  const bySkill = group((q) => q.skillKey);
  const bySubtopic = group((q) => q.subtopicId);
  const byTopic = group((q) => q.topicId);
  const picks: RetestPick[] = [];
  const usedSkills = new Set<string>();
  const usedIds = new Set<string>();
  const fresh = (q: RetestCandidate, m: MistakeRow) => q.id !== m.questionId && !input.seenIds.has(q.id) && !usedIds.has(q.id);
  const ordered = [...input.mistakes].filter((m) => !input.onlyTypes || input.onlyTypes.has(m.studentErrorType)).sort((a, b) => b.lastSeenAt.getTime() - a.lastSeenAt.getTime());
  for (const m of ordered) {
    if (picks.length >= input.max) break;
    if (usedSkills.has(m.skillKey)) continue;
    const label = STUDENT_ERROR_INFO[m.studentErrorType].label.toLowerCase();
    const when = m.lastSeenAt.toISOString().slice(0, 10);
    const same = () => poolIds.has(m.questionId) && !usedIds.has(m.questionId) && input.now.getTime() - m.lastSeenAt.getTime() >= gap;

    if (CONCEPT_TYPES.has(m.studentErrorType)) {
      // The idea is not clear yet: bring back several questions of the same kind (same skill first, then
      // the same sub-topic, then the same topic), so the student practises it until it sticks.
      const want = Math.max(1, Math.min(extra, input.max - picks.length));
      const kind: RetestCandidate[] = [];
      for (const list of [bySkill.get(m.skillKey), m.subtopicId ? bySubtopic.get(m.subtopicId) : undefined, byTopic.get(m.topicId)]) {
        for (const q of list ?? []) if (kind.length < want && fresh(q, m) && !kind.includes(q)) kind.push(q);
      }
      for (const q of kind) {
        picks.push({ questionId: q.id, topicId: q.topicId, previouslySeen: false, reason: `Extra practice: a question of the same kind as the one you got wrong on ${when} (marked "${label}").` });
        usedIds.add(q.id);
      }
      if (!kind.length && same()) {
        picks.push({ questionId: m.questionId, topicId: m.topicId, previouslySeen: true, reason: `Mistake re-test: the question you got wrong on ${when} (marked "${label}"). Get it right this time.` });
        usedIds.add(m.questionId);
      }
      if (kind.length || usedIds.has(m.questionId)) usedSkills.add(m.skillKey);
      continue;
    }

    const sibling = () => (bySkill.get(m.skillKey) ?? []).find((q) => fresh(q, m));
    const knowledge = KNOWLEDGE_TYPES.has(m.studentErrorType);
    const order: Array<"sibling" | "same"> = knowledge ? ["sibling", "same"] : ["same", "sibling"];
    for (const way of order) {
      if (way === "sibling") {
        const q = sibling();
        if (!q) continue;
        picks.push({ questionId: q.id, topicId: q.topicId, previouslySeen: false, reason: `Mistake re-test: a new question on the same skill you got wrong on ${when} (you marked it "${label}").` });
        usedIds.add(q.id);
      } else {
        if (!same()) continue;
        picks.push({ questionId: m.questionId, topicId: m.topicId, previouslySeen: true, reason: `Mistake re-test: the question you got wrong on ${when} (you marked it "${label}"). Get it right this time.` });
        usedIds.add(m.questionId);
      }
      usedSkills.add(m.skillKey);
      break;
    }
  }
  return picks.slice(0, input.max);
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
