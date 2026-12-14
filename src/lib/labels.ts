import type { MasteryStateT } from "./engine/mastery";

export const STATE_LABEL: Record<MasteryStateT, string> = {
  NOT_STARTED: "Not started",
  INSUFFICIENT_DATA: "Too little data",
  WEAK: "Weak",
  DEVELOPING: "Developing",
  PROFICIENT: "Proficient",
  MASTERED: "Mastered",
  NEEDS_REVIEW: "Needs review",
};

export const STATE_LABEL_HI: Record<MasteryStateT, string> = {
  NOT_STARTED: "शुरू नहीं किया",
  INSUFFICIENT_DATA: "अभी कम उत्तर",
  WEAK: "कमज़ोर",
  DEVELOPING: "सुधर रहा है",
  PROFICIENT: "अच्छा",
  MASTERED: "पक्का",
  NEEDS_REVIEW: "दोहराना है",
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
  INSUFFICIENT_DATA: "Fewer than 3 answers, so the mentor will not judge it yet.",
  WEAK: "Estimated chance of answering a new question correctly is below 50%, or your recent accuracy is below 50%.",
  DEVELOPING: "Progressing, but not yet consistent across varied questions.",
  PROFICIENT: "All mastery gates are met. A retention check after the revision interval is needed before it counts as mastered.",
  MASTERED: "Mastery gates met and confirmed after a revision interval. Practised less often, but still revised.",
  NEEDS_REVIEW: "Was mastered, but recent performance dropped or it has not been practised for a long time.",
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

export function originLabel(origin: string, status: string, lang: "EN" | "HI" = "EN"): { text: string; tone: "green" | "blue" | "amber" | "gray" } {
  const hi = lang === "HI";
  // Not yet checked by a person: say so on every kind of question.
  if (status === "PROVISIONAL" && origin !== "AI_AUTHORED") {
    const base = originLabel(origin, "VERIFIED", lang).text;
    return { text: `${base} · ${hi ? "जाँच बाकी" : "not yet reviewed"}`, tone: "amber" as const };
  }
  if (origin === "OFFICIAL_PREVIOUS_YEAR") return { text: hi ? "पिछली परीक्षा का प्रश्न" : "Past exam question", tone: "green" as const };
  if (origin === "SYNTHETIC_TEMPLATE") return { text: hi ? "अभ्यास प्रश्न · उत्तर गणना से जाँचा" : "Synthetic · computed answer", tone: "blue" as const };
  if (origin === "AI_AUTHORED")
    return {
      text: status === "VERIFIED" ? (hi ? "AI से बना · जाँचा हुआ" : "AI-authored · reviewed") : hi ? "AI से बना · जाँच बाकी" : "AI-authored · provisional",
      tone: status === "VERIFIED" ? ("blue" as const) : ("amber" as const),
    };
  if (origin === "SOURCE_MATERIAL") return { text: hi ? "पिछली परीक्षा का प्रश्न (अनौपचारिक प्रति)" : "Past exam question (unofficial copy)", tone: "gray" as const };
  return { text: hi ? "शिक्षक द्वारा लिखा" : "Human-authored", tone: "gray" as const };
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

export const MOCK_TYPE_LABEL_HI: Record<string, string> = {
  FULL_LENGTH: "पूरी परीक्षा का अभ्यास",
  SUBJECT: "विषय टेस्ट",
  TOPIC_PRACTICE: "टॉपिक प्रैक्टिस",
  ADAPTIVE_WEAKNESS: "आपके लिए बना प्रैक्टिस टेस्ट",
  SPEED_DRILL: "गति अभ्यास",
  REVISION: "रिवीज़न टेस्ट",
  MIXED: "सभी विषयों का टेस्ट",
  DIAGNOSTIC: "शुरुआती टेस्ट",
};

export function testTitle(m: { type?: string; title: string }, lang: "EN" | "HI" = "EN") {
  let title = m.title;
  for (const [type, olds] of Object.entries(OLD_TEST_TITLES)) {
    if (m.type && m.type !== type) continue;
    for (const old of olds) if (title.startsWith(old)) title = MOCK_TYPE_LABEL[type] + title.slice(old.length);
  }
  // Stored titles start with the English test name; in Hindi, swap that part.
  if (lang === "HI" && m.type && MOCK_TYPE_LABEL[m.type] && title.startsWith(MOCK_TYPE_LABEL[m.type]))
    return MOCK_TYPE_LABEL_HI[m.type] + title.slice(MOCK_TYPE_LABEL[m.type].length);
  return title;
}

/** "1 question", "3 questions". */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
