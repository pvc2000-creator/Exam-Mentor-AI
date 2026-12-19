/**
 * The mentor's coaching maths, kept pure so it can be unit-tested: study-day streaks, fixed mistakes,
 * badges, the student's top mistake patterns and the "My plan" phases. All words shown to students are
 * warm and plain (Aqua, 2026-12-19: praise every small win; no harsh words).
 */
import type { StudentErrorTypeT } from "./student-errors";

const DAY = 86_400_000;
/** India time (UTC+5:30), so a "day" matches the student's own calendar. */
const IST = 330 * 60_000;
export const istDay = (d: Date) => Math.floor((d.getTime() + IST) / DAY);

/** Consecutive study days ending today or yesterday (a day counts when a test was submitted). */
export function dayStreak(dates: Date[], now: Date) {
  const days = new Set(dates.map(istDay));
  const today = istDay(now);
  let d = days.has(today) ? today : days.has(today - 1) ? today - 1 : null;
  if (d === null) return 0;
  let n = 0;
  while (days.has(d)) {
    n++;
    d--;
  }
  return n;
}

export interface AnswerRow {
  skillKey: string;
  isCorrect: boolean | null;
  at: Date;
  attemptId: string;
}

/**
 * Answers that fixed an earlier mistake: a right answer on a skill whose previous answer was wrong.
 * Returns the attempt id of each fix, so a result page can count "fixed in this test".
 */
export function mistakeFixes(rows: AnswerRow[]) {
  const sorted = [...rows].filter((r) => r.isCorrect !== null).sort((a, b) => a.at.getTime() - b.at.getTime());
  const lastWrong = new Map<string, boolean>();
  const fixes: string[] = [];
  for (const r of sorted) {
    if (r.isCorrect) {
      if (lastWrong.get(r.skillKey)) fixes.push(r.attemptId);
      lastWrong.set(r.skillKey, false);
    } else lastWrong.set(r.skillKey, true);
  }
  return fixes;
}

export interface BadgeFacts {
  mocks: number;
  bestBeaten: boolean; // some test beat every earlier test's percentage
  fixes: number;
  streak: number;
  carefulRight: number;
  selfChecks: number;
  ownTags: number;
}

export type BadgeId = "FIRST_STEP" | "FIVE_MOCKS" | "TEN_MOCKS" | "SCORE_CLIMBER" | "MISTAKE_FIXER" | "STREAK_3" | "STREAK_7" | "CAREFUL_READER" | "CALM_FINISHER" | "HONEST_REVIEWER";

export const BADGES: Array<{ id: BadgeId; emoji: string; name: string; nameHi: string; how: string; howHi: string; earned: (f: BadgeFacts) => boolean }> = [
  { id: "FIRST_STEP", emoji: "🚀", name: "First step", nameHi: "पहला कदम", how: "Finish your first test", howHi: "अपना पहला टेस्ट पूरा करें", earned: (f) => f.mocks >= 1 },
  { id: "SCORE_CLIMBER", emoji: "📈", name: "Score climber", nameHi: "स्कोर बढ़ाने वाले", how: "Beat your best score", howHi: "अपना सबसे अच्छा स्कोर पार करें", earned: (f) => f.bestBeaten },
  { id: "MISTAKE_FIXER", emoji: "🔧", name: "Mistake fixer", nameHi: "गलती सुधारक", how: "Fix 5 old mistakes", howHi: "5 पुरानी गलतियाँ सुधारें", earned: (f) => f.fixes >= 5 },
  { id: "STREAK_3", emoji: "🔥", name: "3-day streak", nameHi: "3 दिन लगातार", how: "Study 3 days in a row", howHi: "3 दिन लगातार पढ़ें", earned: (f) => f.streak >= 3 },
  { id: "STREAK_7", emoji: "🏆", name: "7-day streak", nameHi: "7 दिन लगातार", how: "Study 7 days in a row", howHi: "7 दिन लगातार पढ़ें", earned: (f) => f.streak >= 7 },
  { id: "CAREFUL_READER", emoji: "👀", name: "Sharp eyes", nameHi: "तेज़ नज़र", how: "Get 10 tricky NOT / EXCEPT questions right", howHi: "\"नहीं / को छोड़कर\" वाले 10 पेचीदा प्रश्न सही करें", earned: (f) => f.carefulRight >= 10 },
  { id: "CALM_FINISHER", emoji: "✅", name: "Calm finisher", nameHi: "शांत फ़िनिशर", how: "Re-check your answers before submitting", howHi: "जमा करने से पहले उत्तर दोबारा जाँचें", earned: (f) => f.selfChecks >= 1 },
  { id: "HONEST_REVIEWER", emoji: "💬", name: "Honest reviewer", nameHi: "ईमानदार समीक्षक", how: "Say what happened on 25 mistakes", howHi: "25 गलतियों पर बताएँ कि क्या हुआ", earned: (f) => f.ownTags >= 25 },
  { id: "FIVE_MOCKS", emoji: "⭐", name: "5 tests done", nameHi: "5 टेस्ट पूरे", how: "Finish 5 tests", howHi: "5 टेस्ट पूरे करें", earned: (f) => f.mocks >= 5 },
  { id: "TEN_MOCKS", emoji: "🌟", name: "10 tests done", nameHi: "10 टेस्ट पूरे", how: "Finish 10 tests", howHi: "10 टेस्ट पूरे करें", earned: (f) => f.mocks >= 10 },
];

export const earnedBadges = (f: BadgeFacts) => BADGES.filter((b) => b.earned(f)).map((b) => b.id);

/** True when some test beat every earlier test's percentage (needs at least two tests). */
export function beatBest(percentages: number[]) {
  for (let i = 1; i < percentages.length; i++) if (percentages[i] > Math.max(...percentages.slice(0, i))) return true;
  return false;
}

/** Longest run of right answers, in question order. */
export function longestRun(rows: Array<{ position: number; isCorrect: boolean | null }>) {
  let best = 0, cur = 0, from = 0, bestFrom = 0;
  for (const r of [...rows].sort((a, b) => a.position - b.position)) {
    if (r.isCorrect) {
      if (cur === 0) from = r.position;
      cur++;
      if (cur > best) {
        best = cur;
        bestFrom = from;
      }
    } else cur = 0;
  }
  return { length: best, from: bestFrom, to: bestFrom + best - 1 };
}

export type PatternKind = "CONCEPT" | "MISREAD" | "CLOSE_OPTIONS" | "SLIP";

export const KIND_OF: Record<StudentErrorTypeT, PatternKind> = {
  CONCEPT: "CONCEPT", UNDERSTANDING: "CONCEPT", FORGOT: "CONCEPT", GUESSED: "CONCEPT",
  READING: "MISREAD", CONFUSED: "CLOSE_OPTIONS", RUSHED: "SLIP", CALCULATION: "SLIP",
};

export interface MistakeForPattern {
  topicId: string;
  attemptId: string;
  studentErrorType: StudentErrorTypeT | null;
  timeSpentMs: number;
}

export interface Pattern {
  topicId: string;
  wrong: number;
  attempts: number; // tests in the window
  kind: PatternKind;
  kindCount: number;
  avgSec: number;
  /** About how many marks a test this pattern costs. */
  perTest: number;
}

/**
 * The student's biggest mistake patterns over their last tests (Aqua: after 2 to 4 mocks): topics with
 * at least two wrong answers, biggest first, each with the reason the student gave most often.
 */
export function findPatterns(rows: MistakeForPattern[], attemptCount: number, max = 3): Pattern[] {
  if (attemptCount < 2) return [];
  const byTopic = new Map<string, MistakeForPattern[]>();
  for (const r of rows) byTopic.set(r.topicId, [...(byTopic.get(r.topicId) ?? []), r]);
  const out: Pattern[] = [];
  for (const [topicId, list] of byTopic) {
    if (list.length < 2) continue;
    const kinds = new Map<PatternKind, number>();
    for (const r of list) {
      const k = r.studentErrorType ? KIND_OF[r.studentErrorType] : "CONCEPT";
      kinds.set(k, (kinds.get(k) ?? 0) + 1);
    }
    const [kind, kindCount] = [...kinds.entries()].sort((a, b) => b[1] - a[1])[0];
    out.push({
      topicId, wrong: list.length, attempts: attemptCount, kind, kindCount,
      avgSec: Math.round(list.reduce((s, r) => s + r.timeSpentMs, 0) / list.length / 1000),
      perTest: Math.round((list.length / attemptCount) * 10) / 10,
    });
  }
  return out.sort((a, b) => b.wrong - a.wrong || b.kindCount - a.kindCount).slice(0, max);
}

export const KIND_WORDS: Record<PatternKind, { tag: string; tagHi: string; revise: string; reviseHi: string }> = {
  CONCEPT: {
    tag: "Concept gap", tagHi: "कॉन्सेप्ट की कमी",
    revise: "Read the topic notes and the short tricks slowly, then solve 3 easy examples with the answer open.",
    reviseHi: "टॉपिक के नोट्स और शॉर्ट ट्रिक्स धीरे-धीरे पढ़ें, फिर उत्तर देखते हुए 3 आसान उदाहरण हल करें।",
  },
  MISREAD: {
    tag: "Reading slips", tagHi: "पढ़ने में चूक",
    revise: "Read each question twice and say in one line what it asks. Watch for NOT, EXCEPT, ONLY and every number.",
    reviseHi: "हर प्रश्न दो बार पढ़ें और एक लाइन में बोलें कि वह क्या पूछ रहा है। \"नहीं\", \"को छोड़कर\", \"केवल\" और हर संख्या पर ध्यान दें।",
  },
  CLOSE_OPTIONS: {
    tag: "Close options", tagHi: "मिलते-जुलते विकल्प",
    revise: "Make a short list of look-alike facts for this topic (who, when, which article) and say why each differs.",
    reviseHi: "इस टॉपिक के मिलते-जुलते तथ्यों (कौन, कब, कौन-सा अनुच्छेद) की छोटी सूची बनाएँ और बताएँ कि हर एक अलग क्यों है।",
  },
  SLIP: {
    tag: "Speed slips", tagHi: "जल्दबाज़ी की चूक",
    revise: "You know this. Practise slowly: write every step on rough paper and check your answer against the options.",
    reviseHi: "यह आपको आता है। धीरे अभ्यास करें: हर स्टेप रफ़ पेपर पर लिखें और उत्तर को विकल्पों से मिलाएँ।",
  },
};

export type PlanPhase = { id: 1 | 2 | 3 | 4; name: string; nameHi: string; what: string; whatHi: string; startDay: number; endDay: number };

/**
 * "My plan" phases from the day the plan starts to the exam (Aqua, 2026-12-19): basics and reading,
 * topic-wise practice, previous-year papers, new full-length mocks. Phases 1 and 2 overlap a little so
 * practice starts while reading is still going on.
 */
export function planPhases(totalDays: number): PlanPhase[] {
  const n = Math.max(4, totalDays);
  const d = (f: number) => Math.max(1, Math.round(n * f));
  const p1 = d(0.25), p2 = d(0.55), p3 = d(0.78);
  return [
    { id: 1, name: "Basics & reading", nameHi: "बुनियाद और पढ़ाई", what: "Notes, NCERT and short tricks for every topic", whatHi: "हर टॉपिक के नोट्स, NCERT और शॉर्ट ट्रिक्स", startDay: 1, endDay: p1 },
    { id: 2, name: "Topic-wise practice", nameHi: "टॉपिक-वार अभ्यास", what: "20 questions a topic, easy to hard", whatHi: "हर टॉपिक के 20 प्रश्न, आसान से कठिन", startDay: Math.max(1, p1 - d(0.05)), endDay: p2 },
    { id: 3, name: "Previous-year papers", nameHi: "पिछले वर्षों के पेपर", what: "Real past papers as timed mocks", whatHi: "असली पुराने पेपर, समय के साथ मॉक की तरह", startDay: p2 + 1, endDay: p3 },
    { id: 4, name: "New full-length mocks", nameHi: "नए फ़ुल-लेंथ मॉक", what: "Exam-level timed mocks and final revision", whatHi: "परीक्षा-स्तर के समय वाले मॉक और अंतिम रिवीज़न", startDay: p3 + 1, endDay: n },
  ];
}

/** Full mocks the plan expects by a given day (about one every 3 days in phase 3, every 2 in phase 4). */
export function expectedMocks(phases: PlanPhase[], day: number) {
  let n = 0;
  for (const p of phases.filter((x) => x.id >= 3)) {
    const every = p.id === 3 ? 3 : 2;
    const upto = Math.min(day, p.endDay);
    if (upto >= p.startDay) n += Math.floor((upto - p.startDay + 1) / every);
  }
  return n;
}

/** Topic practice sets the plan expects by a given day (about one a day through phase 2). */
export function expectedPractice(phases: PlanPhase[], day: number) {
  const p = phases[1];
  const upto = Math.min(day, p.endDay);
  return upto >= p.startDay ? upto - p.startDay + 1 : 0;
}

export type PlanStatus = "AHEAD" | "ON_TRACK" | "BEHIND";

/** On track when done work is at least 80% of what the plan expected by now (with a small grace). */
export function planStatus(done: { practice: number; mocks: number }, expected: { practice: number; mocks: number }): PlanStatus {
  const need = expected.practice + expected.mocks * 2;
  const have = done.practice + done.mocks * 2;
  if (need <= 2) return have > need ? "AHEAD" : "ON_TRACK";
  if (have >= need * 1.2) return "AHEAD";
  if (have >= need * 0.8 - 1) return "ON_TRACK";
  return "BEHIND";
}
