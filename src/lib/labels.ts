import type { MasteryStateT } from "./engine/mastery";
import type { T } from "./i18n/core";

export const STATE_LABEL: Record<MasteryStateT, string> = {
  NOT_STARTED: "Not started",
  INSUFFICIENT_DATA: "Too little data",
  WEAK: "Weak",
  DEVELOPING: "Developing",
  PROFICIENT: "Proficient",
  MASTERED: "Mastered",
  NEEDS_REVIEW: "Needs review",
};

export const STATE_TONE: Record<MasteryStateT, "gray" | "red" | "amber" | "blue" | "green" | "purple"> = {
  NOT_STARTED: "gray",
  INSUFFICIENT_DATA: "gray",
  WEAK: "red",
  DEVELOPING: "amber",
  PROFICIENT: "blue",
  MASTERED: "green",
  NEEDS_REVIEW: "purple",
};

export const STATE_HELP: Record<MasteryStateT, string> = {
  NOT_STARTED: "You have not answered questions on this yet.",
  INSUFFICIENT_DATA: "Fewer than 3 answers, so the app will not judge it yet.",
  WEAK: "You are likely to get fewer than half of new questions on this right, or fewer than half of your recent answers were right.",
  DEVELOPING: "Getting better, but not yet right on many different kinds of questions.",
  PROFICIENT: "You have done all the steps. It counts as mastered once you get it right again after some days.",
  MASTERED: "Done all the steps and still right after some days. It will come less often, but still now and then.",
  NEEDS_REVIEW: "You knew this well, but lately your answers went wrong or you have not practised it for a long time.",
};

export const MOCK_TYPE_LABEL: Record<string, string> = {
  FULL_LENGTH: "Full exam practice",
  SUBJECT: "Subject test",
  TOPIC_PRACTICE: "Topic practice",
  ADAPTIVE_WEAKNESS: "Practice test made for you",
  SPEED_DRILL: "Speed practice",
  REVISION: "Revision test",
  MIXED: "Test on all subjects",
  DIAGNOSTIC: "Starting test",
};

export const SLOT_LABEL: Record<string, string> = {
  REMEDIATION: "Weak topic",
  REPEATED_ERRORS: "Repeated errors",
  SPEED_ACCURACY: "Speed / accuracy",
  CONFIRMATION: "Confirm improvement",
  SPACED_REVISION: "Spaced revision",
  MAINTENANCE: "Maintenance",
  COVERAGE: "Syllabus coverage",
  FALLBACK: "Filler (bank shortage)",
  MISTAKE_RETEST: "Re-test of your mistake",
};

export function originLabel(origin: string, status: string) {
  if (origin === "OFFICIAL_PREVIOUS_YEAR") return { text: "Past exam question", tone: "green" as const };
  if (origin === "SYNTHETIC_TEMPLATE") return { text: "Synthetic · computed answer", tone: "blue" as const };
  if (origin === "AI_AUTHORED") return { text: status === "VERIFIED" ? "AI-authored · reviewed" : "AI-authored · provisional", tone: status === "VERIFIED" ? ("blue" as const) : ("amber" as const) };
  if (origin === "SOURCE_MATERIAL") return { text: "Past exam question (unofficial copy)", tone: "gray" as const };
  return { text: "Human-authored", tone: "gray" as const };
}

export const pct = (x: number | null | undefined, digits = 0) => (x === null || x === undefined ? "–" : `${(x * 100).toFixed(digits)}%`);
export const secs = (ms: number | null | undefined) => (ms === null || ms === undefined ? "–" : `${Math.round(ms / 1000)} s`);

/** Old stored test names, shown with today's plain names (titles are saved when a test is built). */
const OLD_TEST_TITLES: Record<string, string[]> = {
  FULL_LENGTH: ["Full-length exam simulation"],
  SUBJECT: ["Subject mock"],
  ADAPTIVE_WEAKNESS: ["Personalised weakness mock"],
  SPEED_DRILL: ["Speed and accuracy drill"],
  REVISION: ["Revision mock"],
  MIXED: ["Mixed-syllabus mock"],
  DIAGNOSTIC: ["Diagnostic baseline test", "Diagnostic baseline"],
};

function englishTitle(m: { type?: string; title: string }) {
  for (const [type, olds] of Object.entries(OLD_TEST_TITLES)) {
    if (m.type && m.type !== type) continue;
    for (const old of olds) if (m.title.startsWith(old)) return MOCK_TYPE_LABEL[type] + m.title.slice(old.length);
  }
  return m.title;
}

/**
 * A test's name, e.g. "Subject test: Science and Simple Arithmetic". With Hindi on (`t`), the kind of
 * test and the subject or topic name (from `names`, English name to Hindi name) are shown in Hindi.
 */
export function testTitle(m: { type?: string; title: string }, t?: T, names?: ReadonlyMap<string, string>) {
  const en = englishTitle(m);
  if (!t || t.lang !== "HI") return en;
  const i = en.indexOf(": ");
  if (i < 0) return t(en);
  const tail = en.slice(i + 2);
  return `${t(en.slice(0, i))}: ${names?.get(tail) ?? tail}`;
}

/** "1 question", "3 questions". */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
