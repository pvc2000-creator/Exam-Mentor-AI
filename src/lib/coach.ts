/**
 * Small, pure helpers for the mentor's coaching: spotting "careful" words in a question, and the exam
 * strategy numbers (time plan and when to skip under negative marking). Safe to use on the client.
 *
 * Wording rule (Aqua, 2026-12-19): never tell students a question is a "trap". Only while explaining a
 * wrong answer do we gently say "be careful with questions like this", and we praise students when they
 * handle such questions well.
 */

// Words that flip or narrow what a question asks. English is matched as whole words, any case.
const EN_WORDS = ["not", "except", "only", "incorrect", "false", "never", "least", "untrue", "wrong"];
const HI_WORDS = ["नहीं", "असत्य", "गलत", "ग़लत", "केवल", "सिवाय", "छोड़कर", "को छोड़कर", "सबसे कम"];
const EN_RE = new RegExp(`\\b(${EN_WORDS.join("|")})\\b`, "i");
const EN_RE_G = new RegExp(`\\b(${EN_WORDS.join("|")})\\b`, "gi");
const HI_RE_G = new RegExp(`(${HI_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");

/** True when the question has a word like NOT, EXCEPT or ONLY that is easy to miss. */
export function hasCarefulWord(stem: string | null | undefined, stemHi?: string | null) {
  if (stem && EN_RE.test(stem)) return true;
  if (stemHi && new RegExp(HI_RE_G.source).test(stemHi)) return true;
  return false;
}

/** The careful words found in a question, in the order they appear (for "watch the word NOT"). */
export function carefulWords(text: string | null | undefined): string[] {
  if (!text) return [];
  const out = new Set<string>();
  for (const m of text.matchAll(EN_RE_G)) out.add(m[0].toUpperCase());
  for (const m of text.matchAll(HI_RE_G)) out.add(m[0]);
  return [...out];
}

/** Splits text into plain and highlighted parts, so the review can mark the careful words. */
export function splitCareful(text: string): Array<{ text: string; mark: boolean }> {
  const re = new RegExp(`${EN_RE_G.source}|${HI_RE_G.source}`, "gi");
  const parts: Array<{ text: string; mark: boolean }> = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) parts.push({ text: text.slice(last, i), mark: false });
    parts.push({ text: m[0], mark: true });
    last = i + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), mark: false });
  return parts;
}

/**
 * Expected marks from a guess among `left` options, when a right answer gives `correct` marks and a
 * wrong one `incorrect` (zero or negative). Positive means guessing pays on average.
 */
export function guessValue(left: number, correct: number, incorrect: number) {
  const p = 1 / left;
  return p * correct + (1 - p) * incorrect;
}

export type SkipAdvice = "ATTEMPT" | "YOUR_CALL" | "SKIP";

/** Attempt / your call / skip for a guess among `left` options under this marking. */
export function skipAdvice(left: number, correct: number, incorrect: number): SkipAdvice {
  if (incorrect >= 0) return "ATTEMPT";
  const v = guessValue(left, correct, incorrect) / correct;
  if (v >= 0.2) return "ATTEMPT";
  if (v > 0.001) return "YOUR_CALL";
  return "SKIP";
}

export type StrategySection = { name: string; nameHi: string; questions: number };
export type ExamStrategy = {
  code: string;
  paper: string;
  paperHi: string;
  questions: number;
  minutes: number;
  options: number;
  marking: { correct: number; incorrect: number };
  sections: StrategySection[];
  /** Fixed time per section, when the exam itself sets one (banking). */
  sectionalMinutes?: number;
  note?: string;
  noteHi?: string;
};

/**
 * Exam patterns used by the strategy coach. MP Constable comes from the exam config; the others are
 * the usually published patterns and are shown with "check the official notice". Students always see
 * that line, so a change in a notice never misleads them silently.
 */
export const STRATEGIES: ExamStrategy[] = [
  {
    code: "MP_POLICE_CONSTABLE", paper: "Written exam", paperHi: "लिखित परीक्षा", questions: 100, minutes: 120, options: 4, marking: { correct: 1, incorrect: 0 },
    sections: [
      { name: "GK & Reasoning", nameHi: "सामान्य ज्ञान और तर्कशक्ति", questions: 40 },
      { name: "Intelligence & Mental Aptitude", nameHi: "बुद्धि और मानसिक क्षमता", questions: 30 },
      { name: "Science & Simple Arithmetic", nameHi: "विज्ञान और सरल अंकगणित", questions: 30 },
    ],
  },
  {
    code: "RAILWAYS", paper: "RRB NTPC, first test (CBT 1)", paperHi: "आरआरबी एनटीपीसी, पहला टेस्ट (CBT 1)", questions: 100, minutes: 90, options: 4, marking: { correct: 1, incorrect: -1 / 3 },
    sections: [
      { name: "Maths", nameHi: "गणित", questions: 30 },
      { name: "Reasoning", nameHi: "तर्कशक्ति", questions: 30 },
      { name: "General Awareness", nameHi: "सामान्य जागरूकता", questions: 40 },
    ],
  },
  {
    code: "UPSC_CSE", paper: "Prelims, General Studies paper", paperHi: "प्रारंभिक, सामान्य अध्ययन पेपर", questions: 100, minutes: 120, options: 4, marking: { correct: 2, incorrect: -2 / 3 },
    sections: [{ name: "General Studies", nameHi: "सामान्य अध्ययन", questions: 100 }],
    note: "CSAT is a qualifying paper; this plan is for the General Studies paper.", noteHi: "CSAT केवल क्वालीफ़ाइंग है; यह प्लान सामान्य अध्ययन पेपर के लिए है।",
  },
  {
    code: "UPPSC", paper: "PCS Prelims, General Studies 1", paperHi: "पीसीएस प्रारंभिक, सामान्य अध्ययन 1", questions: 150, minutes: 120, options: 4, marking: { correct: 1, incorrect: -1 / 3 },
    sections: [{ name: "General Studies", nameHi: "सामान्य अध्ययन", questions: 150 }],
  },
  {
    code: "MPPSC", paper: "Prelims, General Studies", paperHi: "प्रारंभिक, सामान्य अध्ययन", questions: 100, minutes: 120, options: 4, marking: { correct: 3, incorrect: -1 },
    sections: [{ name: "General Studies", nameHi: "सामान्य अध्ययन", questions: 100 }],
    note: "From the 2026 paper MPPSC gives 3 marks per right answer and cuts 1 per wrong answer (300 marks).", noteHi: "2026 के पेपर से एमपीपीएससी हर सही उत्तर पर 3 अंक देता है और हर गलत उत्तर पर 1 अंक काटता है (300 अंक)।",
  },
  {
    code: "BANKING", paper: "IBPS PO Prelims", paperHi: "आईबीपीएस पीओ प्रारंभिक", questions: 100, minutes: 60, options: 5, marking: { correct: 1, incorrect: -0.25 }, sectionalMinutes: 20,
    sections: [
      { name: "English", nameHi: "अंग्रेज़ी", questions: 30 },
      { name: "Quant (Maths)", nameHi: "क्वांट (गणित)", questions: 35 },
      { name: "Reasoning", nameHi: "तर्कशक्ति", questions: 35 },
    ],
  },
];

export const strategyFor = (code: string | null | undefined) => STRATEGIES.find((s) => s.code === code) ?? STRATEGIES[0];

/**
 * Minutes per section: the exam time minus about 10% kept for the final check, shared by the number of
 * questions. Exams with fixed sectional time keep it (the check happens inside each section).
 */
export function timePlan(s: ExamStrategy) {
  if (s.sectionalMinutes) return { check: 0, sections: s.sections.map((x) => ({ ...x, minutes: s.sectionalMinutes! })) };
  const check = Math.max(5, Math.round(s.minutes * 0.1 / 5) * 5);
  const usable = s.minutes - check;
  const raw = s.sections.map((x) => (usable * x.questions) / s.questions);
  const minutes = raw.map((m) => Math.round(m));
  // Keep the total exact after rounding.
  const diff = usable - minutes.reduce((a, b) => a + b, 0);
  if (minutes.length) minutes[0] += diff;
  return { check, sections: s.sections.map((x, i) => ({ ...x, minutes: minutes[i] })) };
}

/** "−1/3" style text for a mark value. */
export function markText(v: number) {
  if (v === 0) return "0";
  const sign = v < 0 ? "−" : "+";
  const a = Math.abs(v);
  for (const d of [1, 2, 3, 4]) {
    const n = Math.round(a * d);
    if (Math.abs(n / d - a) < 1e-6) return d === 1 ? `${sign}${n}` : `${sign}${n}/${d}`;
  }
  return `${sign}${a.toFixed(2)}`;
}
