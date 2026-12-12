/**
 * Builds the large maths and reasoning practice bank from the computed templates (old and new).
 * Every answer is computed in code; every question still starts PENDING_REVIEW so the reviewer approves it
 * through the review sheet before it reaches mock tests.
 */
import { mulberry32, hashString } from "../rng";
import { TEMPLATES, type TemplateDef } from "./templates";
import { MATHS_TEMPLATES, RetryDraw } from "./templates-maths";
import { REASONING_TEMPLATES, ord } from "./templates-reasoning";
import { questionFingerprint } from "./fingerprint";
import { SYNTHETIC_SOURCE_ID } from "./bank";
import type { QuestionInput } from "./types";

export const MATHS_TOPICS = ["ar-percentage", "ar-profit-loss", "ar-ratio", "ar-average", "ar-interest", "ar-time-work", "ar-speed", "ar-mensuration", "ar-probability", "ar-data", "ar-trigonometry", "ma-number-system", "ma-simplification"];
export const REASONING_TOPICS = ["rsn-coding", "rsn-series", "rsn-blood", "rsn-direction", "rsn-analogy", "rsn-venn", "rsn-syllogism", "rsn-alphabet", "rsn-inequality", "rsn-puzzle", "ma-number-series", "ma-ranking", "ma-calendar-clock", "ma-ages", "ma-signs"];

/** Short tricks for the first template set, whose explanations were written before tricks were asked for. */
const OLD_TRICKS: Record<string, [string, string]> = {
  "pct-of": ["10% = move the decimal one place left; build other percents from 10%, 5% and 1%.", "10% = दशमलव एक स्थान बाएँ; बाकी प्रतिशत 10%, 5%, 1% से बनाएँ।"],
  "pct-change": ["% change = change ÷ old value × 100 (always divide by the old value).", "% बदलाव = बदलाव ÷ पुराना मान × 100 (हमेशा पुराने मान से भाग)।"],
  "pct-successive": ["Two changes a% and b% → a + b + ab/100 (use − for a decrease).", "दो बदलाव a% और b% → a + b + ab/100 (कमी के लिए −)।"],
  "pl-sp": ["SP = CP × (100 ± profit/loss %) ÷ 100.", "विक्रय मूल्य = क्रय मूल्य × (100 ± लाभ/हानि %) ÷ 100।"],
  "pl-percent": ["Profit % = profit ÷ CP × 100 (always on cost price).", "लाभ % = लाभ ÷ क्रय मूल्य × 100 (हमेशा क्रय मूल्य पर)।"],
  "pl-discount": ["Discount is always on the marked price: SP = MP × (100 − d)/100.", "छूट हमेशा अंकित मूल्य पर: विक्रय मूल्य = अंकित मूल्य × (100 − d)/100।"],
  "ratio-divide": ["Share = total × own part ÷ sum of parts.", "हिस्सा = कुल × अपना भाग ÷ भागों का योग।"],
  "avg-basic": ["Average = sum ÷ count; for equal gaps it is the middle value.", "औसत = योग ÷ संख्या; समान अंतर में बीच का मान।"],
  "avg-new-item": ["New item = new average + (old count × change in average).", "नई वस्तु = नया औसत + (पुरानी संख्या × औसत में बदलाव)।"],
  "si-basic": ["SI = P × R × T ÷ 100.", "साधारण ब्याज = P × R × T ÷ 100।"],
  "ci-two-year": ["For 2 years, CI = SI + interest on first year's interest (R% of R%).", "2 वर्ष में चक्रवृद्धि = साधारण ब्याज + पहले वर्ष के ब्याज पर ब्याज।"],
  "ci-si-diff": ["2-year difference CI − SI = P × (R/100)².", "2 वर्ष का अंतर CI − SI = P × (R/100)²।"],
  "work-together": ["Together = (a × b) ÷ (a + b) days.", "साथ में = (a × b) ÷ (a + b) दिन।"],
  "speed-distance": ["Distance = speed × time; keep units the same.", "दूरी = चाल × समय; इकाइयाँ एक जैसी रखें।"],
  "speed-train-pole": ["Crossing a pole: distance = train length; km/h × 5/18 = m/s.", "खंभा पार करना: दूरी = ट्रेन की लंबाई; किमी/घंटा × 5/18 = मी/से।"],
  "speed-average": ["Same distance both ways: average speed = 2xy ÷ (x + y).", "समान दूरी आना-जाना: औसत चाल = 2xy ÷ (x + y)।"],
  "mens-rect": ["Area = l × b; perimeter = 2(l + b).", "क्षेत्रफल = l × b; परिमाप = 2(l + b)।"],
  "mens-circle": ["Take r as a multiple of 7 so π = 22/7 cancels; area πr², circumference 2πr.", "r को 7 का गुणज लें ताकि 22/7 कट जाए; क्षेत्रफल πr², परिधि 2πr।"],
  "series-ap": ["Find the gap between two terms and keep adding it.", "दो पदों का अंतर निकालें और जोड़ते जाएँ।"],
  "series-increasing-diff": ["Write the differences under the series; they form their own easy series.", "श्रृंखला के नीचे अंतर लिखें; वे खुद एक आसान श्रृंखला बनाते हैं।"],
  "series-geometric": ["Divide a term by the one before it to find the multiplier.", "किसी पद को पिछले पद से भाग देकर गुणक निकालें।"],
  "series-squares": ["Look for squares or cubes near each term (±1).", "हर पद के पास वर्ग या घन (±1) देखें।"],
  "hcf-lcm": ["HCF × LCM = product of the two numbers.", "HCF × LCM = दोनों संख्याओं का गुणनफल।"],
  "hcf-product": ["Other number = (HCF × LCM) ÷ given number.", "दूसरी संख्या = (HCF × LCM) ÷ दी गई संख्या।"],
  "remainder": ["Remainder of a sum or product = sum or product of the remainders (then divide again).", "योग या गुणनफल का शेष = शेषफलों का योग या गुणनफल (फिर से भाग दें)।"],
  "bodmas-basic": ["BODMAS: brackets, of, ÷, ×, +, −.", "BODMAS: कोष्ठक, का, ÷, ×, +, −।"],
  "bodmas-mixed": ["Solve ÷ and × left to right before + and −.", "+ और − से पहले ÷ और × बाएँ से दाएँ हल करें।"],
  "rank-total": ["Total = left position + right position − 1.", "कुल = बाएँ से स्थान + दाएँ से स्थान − 1।"],
  "rank-other-end": ["Rank from other end = total − rank + 1.", "दूसरे सिरे से रैंक = कुल − रैंक + 1।"],
  "clock-angle": ["Angle = |30H − 5.5M|; if over 180°, take 360° minus it.", "कोण = |30H − 5.5M|; 180° से अधिक हो तो 360° में से घटाएँ।"],
  "calendar-days-later": ["Divide the number of days by 7; move forward by the remainder.", "दिनों को 7 से भाग दें; शेषफल जितने दिन आगे बढ़ें।"],
  "calendar-next-year": ["A normal year moves the day by 1, a leap year by 2.", "साधारण वर्ष में दिन 1 आगे, लीप वर्ष में 2 आगे।"],
  "ages-ratio": ["Test the options against both conditions instead of solving equations.", "समीकरण के बजाय विकल्पों को दोनों शर्तों पर जाँचें।"],
  "ages-sum-diff": ["Bigger = (sum + difference) ÷ 2; smaller = (sum − difference) ÷ 2.", "बड़ा = (योग + अंतर) ÷ 2; छोटा = (योग − अंतर) ÷ 2।"],
  "coding-shift": ["Compare the first letter of the word and its code to find the shift.", "शब्द और कूट के पहले अक्षर की तुलना करके खिसकाव निकालें।"],
  "coding-sum": ["EJOTY: E=5, J=10, O=15, T=20, Y=25 gives letter positions fast.", "EJOTY: E=5, J=10, O=15, T=20, Y=25 से स्थिति जल्दी मिलती है।"],
  "letter-series": ["Write positions (A=1 … Z=26) under the letters and find the gap.", "अक्षरों के नीचे स्थिति (A=1 … Z=26) लिखकर अंतर निकालें।"],
  "direction-distance": ["Cancel opposite moves, then use Pythagoras (3-4-5, 6-8-10, 5-12-13).", "उल्टी चाल घटाएँ, फिर पाइथागोरस (3-4-5, 6-8-10, 5-12-13)।"],
  "direction-facing": ["Right = clockwise 90°, left = anticlockwise 90°.", "दाएँ = घड़ी की दिशा में 90°, बाएँ = उल्टी दिशा में 90°।"],
  "number-analogy": ["Try square, cube and ±1 of the first number.", "पहली संख्या का वर्ग, घन और ±1 आज़माएँ।"],
  "odd-one-out": ["Name the group three of them share; the fourth is the answer.", "तीन का साझा समूह पहचानें; चौथा उत्तर है।"],
  "blood-relation": ["Draw a small family tree: + for male, − for female.", "छोटा परिवार-वृक्ष बनाएँ: पुरुष +, स्त्री −।"],
};

/** English ordinal fix for text written as "21th". */
function fixOrdinals(s: string) {
  return s.replace(/\b(\d+)th\b/g, (_, n) => ord(Number(n)));
}

function toQuestion(t: TemplateDef, v: ReturnType<TemplateDef["build"]>, seed: number): QuestionInput {
  const trick = OLD_TRICKS[t.id];
  const explanation = trick && !(v.explanation ?? "").includes("Short trick") ? `${v.explanation} Short trick: ${trick[0]}` : v.explanation;
  const explanationHi = trick && !(v.explanationHi ?? "").includes("शॉर्ट ट्रिक") ? `${v.explanationHi ?? ""} शॉर्ट ट्रिक: ${trick[1]}`.trim() : v.explanationHi;
  return {
    subjectId: t.subjectId,
    topicId: t.topicId,
    subtopicId: t.subtopicId,
    skillKey: t.skillKey,
    language: "EN",
    stem: fixOrdinals(v.stem),
    // Pure-notation questions (e.g. "√49 + √225 = ?") had the same text in both languages; give Hindi its own instruction.
    stemHi: v.stemHi && v.stemHi === v.stem ? `प्रश्न चिह्न (?) के स्थान पर सही विकल्प चुनिए: ${v.stem}` : v.stemHi,
    options: v.options,
    correctOption: v.correctOption,
    explanation: explanation ? fixOrdinals(explanation) : explanation,
    explanationHi,
    difficulty: t.difficulty,
    difficultyBasis: t.difficultyBasis,
    requiredSkill: t.requiredSkill,
    expectedTimeSec: t.expectedTimeSec,
    isNumerical: t.isNumerical,
    origin: "SYNTHETIC_TEMPLATE",
    isSynthetic: true,
    generator: `template:${t.id}@seed${seed}`,
    sourceId: SYNTHETIC_SOURCE_ID,
    verificationStatus: "PENDING_REVIEW",
    verificationMethod: "DETERMINISTIC_COMPUTATION",
    license: "Project-owned synthetic content",
    reviewNotes: "Practice question in the MP Constable pattern. Answer computed by code; short trick included. Reviewer: check the wording reads well.",
  };
}

/** Yields new unique questions from a list of templates, one template at a time in turn. */
class TopicStream {
  private i = 0;
  private tries = new Map<string, number>();
  private dead = new Set<string>();
  constructor(private templates: TemplateDef[], private seen: Set<string>) {}
  get exhausted() {
    return this.dead.size >= this.templates.length;
  }
  next(): QuestionInput | null {
    for (let guard = 0; guard < this.templates.length * 2; guard++) {
      const t = this.templates[this.i++ % this.templates.length];
      if (this.dead.has(t.id)) continue;
      for (let a = 0; a < 60; a++) {
        const n = this.tries.get(t.id) ?? 0;
        this.tries.set(t.id, n + 1);
        if (n > 6000) break;
        const seed = hashString(`practice:${t.id}`) + n * 7919;
        let v: ReturnType<TemplateDef["build"]>;
        try {
          v = t.build(mulberry32(seed));
        } catch (e) {
          if (e instanceof RetryDraw || (e instanceof Error && e.message.includes("distinct distractors"))) continue;
          throw e;
        }
        const q = toQuestion(t, v, seed);
        const fp = questionFingerprint(q);
        // Also skip a question whose wording repeats an earlier one with different options.
        const stemKey = "stem:" + q.stem.trim().toLowerCase().replace(/\s+/g, " ");
        if (this.seen.has(fp) || this.seen.has(stemKey)) continue;
        this.seen.add(fp);
        this.seen.add(stemKey);
        return q;
      }
      this.dead.add(t.id);
    }
    return null;
  }
}

export interface BuildResult {
  questions: QuestionInput[];
  byTopic: Record<string, number>;
  byTemplate: Record<string, number>;
}

/**
 * Builds `target` unique questions over the given topics. Topics get questions in line with their exam weight
 * (with a floor so small topics still get practice); when a topic runs out of new variants the rest goes to others.
 */
export function buildPracticeSet(topics: string[], weights: Record<string, number>, target: number, seen: Set<string>, floor = 60): BuildResult {
  const all = [...TEMPLATES, ...MATHS_TEMPLATES, ...REASONING_TEMPLATES];
  const streams = new Map(topics.map((t) => [t, new TopicStream(all.filter((x) => x.topicId === t), seen)]));
  const wsum = topics.reduce((s, t) => s + (weights[t] ?? 0.5), 0);
  const goal = new Map(topics.map((t) => [t, Math.max(floor, ((weights[t] ?? 0.5) / wsum) * target)]));
  const count = new Map(topics.map((t) => [t, 0]));
  const out: QuestionInput[] = [];
  while (out.length < target) {
    const open = topics.filter((t) => !streams.get(t)!.exhausted);
    if (!open.length) break;
    open.sort((a, b) => count.get(a)! / goal.get(a)! - count.get(b)! / goal.get(b)!);
    const t = open[0];
    const q = streams.get(t)!.next();
    if (!q) continue;
    out.push(q);
    count.set(t, count.get(t)! + 1);
  }
  const byTemplate: Record<string, number> = {};
  for (const q of out) {
    const id = q.generator!.split(":")[1].split("@")[0];
    byTemplate[id] = (byTemplate[id] ?? 0) + 1;
  }
  return { questions: out, byTopic: Object.fromEntries(count), byTemplate };
}
