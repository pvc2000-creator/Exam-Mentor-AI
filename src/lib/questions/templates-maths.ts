/**
 * More maths templates, modelled on real MP Police Constable questions (2016–2025 papers).
 * Every answer is computed in code. Each explanation gives the steps and a short trick, in English and Hindi,
 * written in plain words for students.
 */
import { pick, randInt, shuffle, type Rng } from "../rng";
import type { DifficultyLevel } from "./types";
import { mcq, gcd, lcm, R1, R2, R3, type TemplateDef } from "./templates";

type Build = TemplateDef["build"];
const SUBJECT_OF: Record<string, string> = { ar: "science-arithmetic", ma: "mental-ability" };

export function tpl(id: string, topicId: string, subtopicId: string, difficulty: DifficultyLevel, time: number, skill: string, build: Build, isNumerical = true): TemplateDef {
  const prefix = topicId.split("-")[0];
  const subjectId = topicId === "rsn-puzzle" || topicId === "rsn-nonverbal" || topicId === "rsn-statement" ? "mental-ability" : (SUBJECT_OF[prefix] ?? "gk-reasoning");
  const basis = difficulty === "EASY" ? R1 : difficulty === "MEDIUM" ? R2 : R3;
  return { id, subjectId, topicId, subtopicId, skillKey: skill, difficulty, difficultyBasis: basis, expectedTimeSec: time, isNumerical, requiredSkill: skill, build };
}

/** Steps plus a short trick, in English and Hindi. */
export function ex(stepsEn: string, trickEn: string, stepsHi: string, trickHi: string) {
  return { explanation: `${stepsEn} Short trick: ${trickEn}`, explanationHi: `${stepsHi} शॉर्ट ट्रिक: ${trickHi}` };
}

const r2 = (x: number) => Math.round(x * 100) / 100;
/** Reduced fraction text. */
const frac = (a: number, b: number) => { const g = gcd(a, b) || 1; return `${a / g}/${b / g}`; };
/** Fraction distractors whose value differs from the answer a/b. */
function fracDistractors(a: number, b: number, cands: Array<[number, number]>) {
  return cands.filter(([x, y]) => y > 0 && x > 0 && x < y && x * b !== a * y).map(([x, y]) => ({ v: frac(x, y) }));
}
const rs = (x: number) => `₹${x}`;
const near = (v: number, m = "NEAR_MISS") => ({ v, m, r: "Close value from a calculation slip." });
const isInt = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
const PY_TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25], [20, 21, 29], [15, 20, 25], [10, 24, 26], [12, 35, 37], [9, 40, 41]];

export const MATHS_TEMPLATES: TemplateDef[] = [
  // ───────── Percentage ─────────
  tpl("pct-reverse", "ar-percentage", "ar-percentage-basic", "EASY", 30, "percentage.reverse", (rng) => {
    const x = pick(rng, [4, 5, 8, 10, 12, 15, 20, 25, 30, 40, 60, 75]);
    const n = randInt(rng, 3, 60) * (100 / gcd(100, x));
    const y = (n * x) / 100;
    return {
      stem: `${x}% of a number is ${y}. What is the number?`,
      stemHi: `किसी संख्या का ${x}% ${y} है। संख्या कितनी है?`,
      ...mcq(rng, n, [{ v: (y * x) / 100, m: "WRONG_BASE", r: "Took the percentage of the part instead of dividing." }, { v: y + x, m: "ADDED", r: "Added instead of dividing." }, near(n + 10 * (x % 3 + 1))]),
      ...ex(`Number = ${y} × 100 ÷ ${x} = ${n}.`, `Number = part × 100 ÷ percent.`, `संख्या = ${y} × 100 ÷ ${x} = ${n}।`, `संख्या = भाग × 100 ÷ प्रतिशत।`),
    };
  }),
  tpl("pct-salary-saving", "ar-percentage", "ar-percentage-basic", "MEDIUM", 45, "percentage.remaining-part", (rng) => {
    const a = pick(rng, [20, 25, 30, 35, 40]);
    const b = pick(rng, [10, 15, 20, 25, 30]);
    const c = pick(rng, [5, 10, 15, 20].filter((z) => a + b + z < 90));
    const save = 100 - a - b - c;
    const salary = randInt(rng, 4, 40) * 1000;
    const s = (salary * save) / 100;
    if (!isInt(s)) return pctSalaryFallback(rng);
    return {
      stem: `A man spends ${a}% of his salary on rent, ${b}% on food and ${c}% on travel. He saves ₹${s}. What is his salary?`,
      stemHi: `एक व्यक्ति अपने वेतन का ${a}% किराए पर, ${b}% भोजन पर और ${c}% यात्रा पर खर्च करता है। वह ₹${s} बचाता है। उसका वेतन कितना है?`,
      ...mcq(rng, salary, [{ v: (s * 100) / (a + b + c), m: "WRONG_PART", r: "Used the spent part as the saved part." }, { v: s * 2, m: "GUESS", r: "Doubled the saving." }, near(salary + 1000)], { unit: "", correctHi: undefined }),
      ...ex(`Saving = 100 − ${a} − ${b} − ${c} = ${save}%. Salary = ${s} × 100 ÷ ${save} = ₹${salary}.`, `First find the saving %, then salary = saving × 100 ÷ saving %.`, `बचत = 100 − ${a} − ${b} − ${c} = ${save}%। वेतन = ${s} × 100 ÷ ${save} = ₹${salary}।`, `पहले बचत % निकालें, फिर वेतन = बचत × 100 ÷ बचत %।`),
    };
  }),
  tpl("pct-more-less", "ar-percentage", "ar-percentage-change", "MEDIUM", 40, "percentage.more-than-less-than", (rng) => {
    const x = pick(rng, [10, 20, 25, 50, 60, 100, 40, 30]);
    const ans = r2((x / (100 + x)) * 100);
    const [A, B] = shuffle(rng, ["Ram", "Shyam", "Mohan", "Sohan", "Geeta", "Seema"]).slice(0, 2);
    return {
      stem: `${A}'s income is ${x}% more than ${B}'s income. By what percent is ${B}'s income less than ${A}'s?`,
      stemHi: `${A} की आय ${B} की आय से ${x}% अधिक है। ${B} की आय ${A} की आय से कितने प्रतिशत कम है?`,
      ...mcq(rng, ans, [{ v: x, m: "SAME_PERCENT", r: "The base changes, so the percent is not the same." }, { v: r2((x / (100 - Math.min(x, 90))) * 100), m: "WRONG_BASE", r: "Divided by (100 − x) instead of (100 + x)." }, { v: r2(ans + 5), m: "NEAR_MISS", r: "Calculation slip." }], { unit: "%" }),
      ...ex(`Take ${B} = 100, then ${A} = ${100 + x}. Less = ${x} ÷ ${100 + x} × 100 = ${ans}%.`, `x% more → less % = x ÷ (100 + x) × 100.`, `${B} = 100 मानें, तो ${A} = ${100 + x}। कम = ${x} ÷ ${100 + x} × 100 = ${ans}%।`, `x% अधिक हो तो कम % = x ÷ (100 + x) × 100।`),
    };
  }),
  tpl("pct-pass-marks", "ar-percentage", "ar-percentage-basic", "MEDIUM", 45, "percentage.pass-marks", (rng) => {
    const p = pick(rng, [25, 30, 33, 35, 40, 45, 50]);
    const max = pick(rng, [200, 300, 400, 500, 600, 800, 1000].filter((m) => isInt((m * p) / 100)));
    const pass = (max * p) / 100;
    const f = randInt(rng, 5, Math.max(6, Math.floor(pass / 3)));
    const got = pass - f;
    return {
      stem: `A student needs ${p}% marks to pass. He got ${got} marks and failed by ${f} marks. What are the maximum marks?`,
      stemHi: `पास होने के लिए ${p}% अंक चाहिए। एक छात्र को ${got} अंक मिले और वह ${f} अंकों से फेल हो गया। पूर्णांक कितने हैं?`,
      ...mcq(rng, max, [{ v: Math.round((got * 100) / p), m: "FORGOT_SHORTFALL", r: "Did not add the marks by which he failed." }, { v: got + f, m: "PASS_MARKS_ONLY", r: "This is the pass mark, not the maximum." }, near(max + 100)]),
      ...ex(`Pass marks = ${got} + ${f} = ${pass}. ${p}% = ${pass}, so maximum = ${pass} × 100 ÷ ${p} = ${max}.`, `Pass marks = got + short; maximum = pass marks × 100 ÷ pass %.`, `पास अंक = ${got} + ${f} = ${pass}। ${p}% = ${pass}, इसलिए पूर्णांक = ${pass} × 100 ÷ ${p} = ${max}।`, `पास अंक = मिले अंक + कमी; पूर्णांक = पास अंक × 100 ÷ पास %।`),
    };
  }),
  tpl("pct-population", "ar-percentage", "ar-percentage-change", "MEDIUM", 45, "percentage.growth-two-years", (rng) => {
    const r = pick(rng, [5, 10, 20]);
    const P = randInt(rng, 1, 40) * (r === 5 ? 400 : 100) * 10;
    const after = Math.round(P * (1 + r / 100) ** 2);
    const up = rng() < 0.5;
    const down = Math.round(P * (1 - r / 100) ** 2);
    const ans = up ? after : down;
    return {
      stem: `The population of a town is ${P}. It ${up ? "increases" : "decreases"} by ${r}% every year. What will it be after 2 years?`,
      stemHi: `एक कस्बे की जनसंख्या ${P} है। यह हर साल ${r}% ${up ? "बढ़ती" : "घटती"} है। 2 साल बाद जनसंख्या कितनी होगी?`,
      ...mcq(rng, ans, [{ v: up ? P + (2 * P * r) / 100 : P - (2 * P * r) / 100, m: "SIMPLE_NOT_COMPOUND", r: "Growth is on the new value each year, not on the first value." }, { v: up ? down : after, m: "WRONG_DIRECTION", r: "Used increase for decrease or the other way." }, near(ans + 100)]),
      ...ex(`After 2 years = ${P} × (${up ? 100 + r : 100 - r}/100)² = ${ans}.`, `${up ? "Increase" : "Decrease"} of ${r}% twice = ${up ? "+" : "−"}${up ? 2 * r + (r * r) / 100 : 2 * r - (r * r) / 100}% in total (a + b + ab/100).`, `2 साल बाद = ${P} × (${up ? 100 + r : 100 - r}/100)² = ${ans}।`, `दो बार ${r}% ${up ? "वृद्धि" : "कमी"} = कुल ${up ? 2 * r + (r * r) / 100 : 2 * r - (r * r) / 100}% (a + b + ab/100)।`),
    };
  }),
  tpl("pct-decimal-part", "ar-percentage", "ar-percentage-basic", "EASY", 35, "percentage.decimal-of-number", (rng) => {
    const dec = pick(rng, [0.02, 0.025, 0.04, 0.05, 0.075, 0.08, 0.125, 0.15, 0.2, 0.25]);
    const n = randInt(rng, 2, 30) * 200;
    const y = r2(n * dec);
    const z = pick(rng, [10, 20, 25, 40, 50, 75]);
    const ans = (n * z) / 100;
    return {
      stem: `If ${dec} of a number is ${y}, then what is ${z}% of that number?`,
      stemHi: `यदि किसी संख्या का ${dec} भाग ${y} है, तो उस संख्या का ${z}% कितना है?`,
      ...mcq(rng, ans, [{ v: n, m: "STOPPED_EARLY", r: "This is the number itself." }, { v: r2((y * z) / 100), m: "WRONG_BASE", r: "Took the percent of the part." }, near(ans + z)]),
      ...ex(`Number = ${y} ÷ ${dec} = ${n}. ${z}% of ${n} = ${ans}.`, `First find the number, then take the percent.`, `संख्या = ${y} ÷ ${dec} = ${n}। ${n} का ${z}% = ${ans}।`, `पहले संख्या निकालें, फिर प्रतिशत लें।`),
    };
  }),

  // ───────── Profit and loss ─────────
  tpl("pl-cp-from-sp", "ar-profit-loss", "ar-profit-loss-basic", "MEDIUM", 40, "profit.cost-from-selling", (rng) => {
    const p = pick(rng, [5, 10, 12, 15, 20, 25, 40, 50]);
    const cp = randInt(rng, 2, 60) * (100 / gcd(100, p)) * (p === 12 ? 1 : 1);
    const gain = rng() < 0.65;
    const sp = (cp * (gain ? 100 + p : 100 - p)) / 100;
    return {
      stem: `By selling an article for ₹${sp}, a shopkeeper ${gain ? "gains" : "loses"} ${p}%. What is the cost price?`,
      stemHi: `एक वस्तु को ₹${sp} में बेचने पर दुकानदार को ${p}% ${gain ? "लाभ" : "हानि"} होती है। क्रय मूल्य कितना है?`,
      ...mcq(rng, cp, [{ v: r2(gain ? sp - (sp * p) / 100 : sp + (sp * p) / 100), m: "PERCENT_ON_SP", r: "Profit/loss % is on cost price, not selling price." }, { v: r2((sp * 100) / (gain ? 100 - p : 100 + p)), m: "WRONG_SIGN", r: "Used loss for gain or the other way." }, near(cp + 10)], { unit: "" }),
      ...ex(`CP = SP × 100 ÷ (100 ${gain ? "+" : "−"} ${p}) = ${sp} × 100 ÷ ${gain ? 100 + p : 100 - p} = ₹${cp}.`, `CP = SP × 100 ÷ (100 ± profit/loss %).`, `क्रय मूल्य = ${sp} × 100 ÷ ${gain ? 100 + p : 100 - p} = ₹${cp}।`, `क्रय मूल्य = विक्रय मूल्य × 100 ÷ (100 ± लाभ/हानि %)।`),
    };
  }),
  tpl("pl-repair", "ar-profit-loss", "ar-profit-loss-basic", "MEDIUM", 45, "profit.with-overheads", (rng) => {
    const total = randInt(rng, 5, 60) * 100;
    const rep = randInt(rng, 1, 9) * 50;
    if (rep >= total) return mathsRetry();
    const buy = total - rep;
    const p = pick(rng, [5, 10, 15, 20, 25, 30, -5, -10, -20]);
    const sp = (total * (100 + p)) / 100;
    if (!isInt(sp)) return mathsRetry();
    const item = pick(rng, [["an old scooter", "एक पुराना स्कूटर"], ["an old bike", "एक पुरानी बाइक"], ["a used TV", "एक पुराना टीवी"], ["an old car", "एक पुरानी कार"]]);
    const ans = Math.abs(p);
    return {
      stem: `Rohan buys ${item[0]} for ₹${buy} and spends ₹${rep} on repairs. He sells it for ₹${sp}. What is his ${p >= 0 ? "profit" : "loss"} percent?`,
      stemHi: `रोहन ${item[1]} ₹${buy} में खरीदता है और ₹${rep} मरम्मत पर खर्च करता है। वह उसे ₹${sp} में बेचता है। उसका ${p >= 0 ? "लाभ" : "हानि"} प्रतिशत कितना है?`,
      ...mcq(rng, ans, [{ v: r2((Math.abs(sp - buy) / buy) * 100), m: "IGNORED_REPAIR", r: "Repair cost is part of the cost price." }, { v: r2((Math.abs(sp - total) / sp) * 100), m: "PERCENT_ON_SP", r: "Percent is on cost price." }, near(ans + 2)], { unit: "%" }),
      ...ex(`Total CP = ${buy} + ${rep} = ${total}. ${p >= 0 ? "Profit" : "Loss"} = ${Math.abs(sp - total)}. % = ${Math.abs(sp - total)} ÷ ${total} × 100 = ${ans}%.`, `Add repair cost to the buying price first; % is always on total cost.`, `कुल क्रय मूल्य = ${buy} + ${rep} = ${total}। ${p >= 0 ? "लाभ" : "हानि"} = ${Math.abs(sp - total)}। % = ${Math.abs(sp - total)} ÷ ${total} × 100 = ${ans}%।`, `मरम्मत का खर्च खरीद मूल्य में जोड़ें; % हमेशा कुल लागत पर।`),
    };
  }),
  tpl("pl-successive-discount", "ar-profit-loss", "ar-profit-loss-basic", "MEDIUM", 35, "discount.successive", (rng) => {
    const a = pick(rng, [10, 20, 25, 30, 40, 50]);
    const b = pick(rng, [5, 10, 15, 20, 25]);
    const ans = r2(a + b - (a * b) / 100);
    return {
      stem: `Two successive discounts of ${a}% and ${b}% are equal to a single discount of:`,
      stemHi: `${a}% और ${b}% की दो क्रमागत छूट किस एक छूट के बराबर हैं?`,
      ...mcq(rng, ans, [{ v: a + b, m: "ADDED_DIRECTLY", r: "Discounts cannot be added directly." }, { v: r2(a + b + (a * b) / 100), m: "WRONG_SIGN", r: "For discounts subtract ab/100." }, { v: r2(ans - 2.5), m: "NEAR_MISS", r: "Calculation slip." }], { unit: "%" }),
      ...ex(`Single discount = ${a} + ${b} − (${a} × ${b})/100 = ${ans}%.`, `Two discounts a and b → a + b − ab/100.`, `एक छूट = ${a} + ${b} − (${a} × ${b})/100 = ${ans}%।`, `दो छूट a और b → a + b − ab/100।`),
    };
  }),
  tpl("pl-markup-discount", "ar-profit-loss", "ar-profit-loss-basic", "MEDIUM", 40, "discount.markup-then-discount", (rng) => {
    const m = pick(rng, [20, 25, 30, 40, 50, 60]);
    const d = pick(rng, [10, 20, 25].filter((x) => x < m));
    const ans = r2(m - d - (m * d) / 100);
    return {
      stem: `A shopkeeper marks his goods ${m}% above the cost price and then gives a discount of ${d}%. What is his profit percent?`,
      stemHi: `एक दुकानदार अपने सामान पर क्रय मूल्य से ${m}% अधिक मूल्य अंकित करता है और फिर ${d}% छूट देता है। उसका लाभ प्रतिशत कितना है?`,
      ...mcq(rng, ans, [{ v: m - d, m: "SUBTRACTED_DIRECTLY", r: "Discount is on the marked price, not on cost." }, { v: r2(m - d + (m * d) / 100), m: "WRONG_SIGN", r: "The product term is subtracted." }, near(ans + 3)], { unit: "%" }),
      ...ex(`Take CP = 100. MP = ${100 + m}. SP = ${100 + m} × ${100 - d}/100 = ${r2(((100 + m) * (100 - d)) / 100)}. Profit = ${ans}%.`, `Profit % = m − d − (m × d)/100.`, `क्रय मूल्य = 100 मानें। अंकित मूल्य = ${100 + m}। विक्रय मूल्य = ${r2(((100 + m) * (100 - d)) / 100)}। लाभ = ${ans}%।`, `लाभ % = m − d − (m × d)/100।`),
    };
  }),
  tpl("pl-false-weight", "ar-profit-loss", "ar-profit-loss-basic", "HARD", 45, "profit.false-weight", (rng) => {
    const w = pick(rng, [800, 900, 950, 960, 875, 750, 980, 920]);
    const ans = r2(((1000 - w) / w) * 100);
    return {
      stem: `A dishonest shopkeeper sells at cost price but uses a weight of ${w} g instead of 1 kg. What is his gain percent?`,
      stemHi: `एक बेईमान दुकानदार क्रय मूल्य पर ही सामान बेचता है, पर 1 किलो की जगह ${w} ग्राम तौलता है। उसका लाभ प्रतिशत कितना है?`,
      ...mcq(rng, ans, [{ v: r2((1000 - w) / 10), m: "PERCENT_ON_1000", r: "Gain is on what he actually gives (the false weight)." }, { v: r2(ans + 1), m: "NEAR_MISS", r: "Calculation slip." }, { v: r2(((1000 - w) / 1000) * 100 + 0.5), m: "GUESS", r: "Wrong base." }], { unit: "%" }),
      ...ex(`Gain = ${1000 - w} g on ${w} g. Gain % = ${1000 - w} ÷ ${w} × 100 = ${ans}%.`, `Gain % = (error ÷ false weight) × 100.`, `लाभ = ${w} ग्राम पर ${1000 - w} ग्राम। लाभ % = ${1000 - w} ÷ ${w} × 100 = ${ans}%।`, `लाभ % = (कमी ÷ गलत वजन) × 100।`),
    };
  }),
  tpl("pl-gain-to-loss", "ar-profit-loss", "ar-profit-loss-basic", "HARD", 60, "profit.gain-loss-swing", (rng) => {
    const g = pick(rng, [5, 8, 10, 12, 15, 20]);
    const l = pick(rng, [5, 8, 10, 12, 15]);
    const cp = randInt(rng, 2, 40) * 50;
    const D = (cp * (g + l)) / 100;
    if (!isInt(D)) return mathsRetry();
    return {
      stem: `A trader sells an article at a gain of ${g}%. If he had sold it for ₹${D} less, he would have had a loss of ${l}%. What is the cost price?`,
      stemHi: `एक व्यापारी एक वस्तु ${g}% लाभ पर बेचता है। यदि वह इसे ₹${D} कम में बेचता, तो उसे ${l}% हानि होती। क्रय मूल्य कितना है?`,
      ...mcq(rng, cp, [{ v: r2((D * 100) / Math.abs(g - l || 1)), m: "SUBTRACTED_PERCENTS", r: "Gain to loss means the gap is g + l, not g − l." }, { v: r2((D * (100 + g)) / 100), m: "WRONG_FORMULA", r: "Wrong base." }, near(cp + 50)]),
      ...ex(`The ₹${D} change equals ${g}% + ${l}% = ${g + l}% of CP. CP = ${D} × 100 ÷ ${g + l} = ₹${cp}.`, `Gain to loss: CP = difference × 100 ÷ (gain% + loss%).`, `₹${D} का अंतर = क्रय मूल्य का ${g}% + ${l}% = ${g + l}%। क्रय मूल्य = ${D} × 100 ÷ ${g + l} = ₹${cp}।`, `लाभ से हानि: क्रय मूल्य = अंतर × 100 ÷ (लाभ% + हानि%)।`),
    };
  }),

  // ───────── Ratio ─────────
  tpl("ratio-add-same", "ar-ratio", "ar-ratio-division", "HARD", 60, "ratio.add-same-number", (rng) => {
    const [a, b] = shuffle(rng, [[2, 3], [3, 4], [3, 5], [4, 5], [5, 7], [2, 5], [4, 7]])[0];
    const m = randInt(rng, 2, 12);
    const k = randInt(rng, 2, 20);
    const x = a * m, y = b * m;
    const g = gcd(x + k, y + k);
    const c = (x + k) / g, d = (y + k) / g;
    if (c === a && d === b) return mathsRetry();
    if (c > 30 || d > 30) return mathsRetry();
    return {
      stem: `Two numbers are in the ratio ${a} : ${b}. If ${k} is added to each, the ratio becomes ${c} : ${d}. What is the smaller number?`,
      stemHi: `दो संख्याओं का अनुपात ${a} : ${b} है। यदि प्रत्येक में ${k} जोड़ा जाए, तो अनुपात ${c} : ${d} हो जाता है। छोटी संख्या कितनी है?`,
      ...mcq(rng, x, [{ v: y, m: "LARGER_NUMBER", r: "This is the larger number." }, { v: x + k, m: "AFTER_ADDING", r: "This is after adding." }, near(x + a)]),
      ...ex(`Let numbers be ${a}x and ${b}x. (${a}x + ${k}) ÷ (${b}x + ${k}) = ${c}/${d} gives x = ${m}. Smaller = ${a} × ${m} = ${x}.`, `Check options: the smaller number must be a multiple of ${a}, and the larger (×${b}/${a}) plus ${k} must fit ${c} : ${d}.`, `संख्याएँ ${a}x और ${b}x मानें। (${a}x + ${k}) ÷ (${b}x + ${k}) = ${c}/${d} से x = ${m}। छोटी संख्या = ${x}।`, `विकल्प जाँचें: छोटी संख्या ${a} की गुणज होगी, और दोनों में ${k} जोड़ने पर अनुपात ${c} : ${d} होना चाहिए।`),
    };
  }),
  tpl("ratio-partnership", "ar-ratio", "ar-ratio-division", "MEDIUM", 50, "ratio.partnership", (rng) => {
    const A = randInt(rng, 2, 12) * 5000, B = randInt(rng, 2, 12) * 5000;
    const ta = pick(rng, [6, 8, 9, 10, 12]), tb = pick(rng, [4, 6, 8, 10, 12]);
    const ra = A * ta, rb = B * tb;
    const g = gcd(ra, rb);
    const pa = ra / g, pb = rb / g;
    if (pa + pb > 40) return mathsRetry();
    const P = (pa + pb) * randInt(rng, 2, 20) * 100;
    const share = (P * pa) / (pa + pb);
    return {
      stem: `A invests ₹${A} for ${ta} months and B invests ₹${B} for ${tb} months in a business. Out of a total profit of ₹${P}, what is A's share?`,
      stemHi: `A किसी व्यापार में ₹${A}, ${ta} महीनों के लिए और B ₹${B}, ${tb} महीनों के लिए लगाता है। कुल लाभ ₹${P} में A का हिस्सा कितना है?`,
      ...mcq(rng, share, [{ v: r2((P * A) / (A + B)), m: "IGNORED_TIME", r: "Time also matters: use money × months." }, { v: P - share, m: "OTHER_SHARE", r: "This is B's share." }, near(share + 100)]),
      ...ex(`Ratio = ${A} × ${ta} : ${B} × ${tb} = ${pa} : ${pb}. A's share = ${P} × ${pa}/${pa + pb} = ₹${share}.`, `Profit ratio = money × months; then divide the profit in that ratio.`, `अनुपात = ${A} × ${ta} : ${B} × ${tb} = ${pa} : ${pb}। A का हिस्सा = ${P} × ${pa}/${pa + pb} = ₹${share}।`, `लाभ का अनुपात = पूँजी × महीने; फिर लाभ को उसी अनुपात में बाँटें।`),
    };
  }),
  tpl("ratio-chain", "ar-ratio", "ar-ratio-division", "MEDIUM", 40, "ratio.combine", (rng) => {
    const p = randInt(rng, 1, 9), q = randInt(rng, 1, 9), r = randInt(rng, 1, 9), s = randInt(rng, 1, 9);
    if (p === q || r === s || gcd(p, q) !== 1 || gcd(r, s) !== 1) return mathsRetry();
    const A = p * r, C = q * s;
    const g = gcd(A, C);
    const ans = `${A / g} : ${C / g}`;
    const w1 = `${p * s / gcd(p * s, q * r)} : ${q * r / gcd(p * s, q * r)}`;
    const w2 = `${p} : ${s}`;
    const w3 = `${(A / g) + 1} : ${C / g}`;
    return {
      stem: `If A : B = ${p} : ${q} and B : C = ${r} : ${s}, then A : C = ?`,
      stemHi: `यदि A : B = ${p} : ${q} और B : C = ${r} : ${s} है, तो A : C = ?`,
      ...mcq(rng, ans, [w1, w2, w3, `${A / g} : ${C / g + 1}`, `${C / g} : ${A / g}`].filter((w) => { const [x, y] = w.split(" : ").map(Number); return x * (C / g) !== y * (A / g); }).map((v) => ({ v }))),
      ...ex(`A : C = (${p} × ${r}) : (${q} × ${s}) = ${A} : ${C} = ${ans}.`, `A : C = (first of 1st × first of 2nd) : (second of 1st × second of 2nd).`, `A : C = (${p} × ${r}) : (${q} × ${s}) = ${ans}।`, `A : C = (पहले का पहला × दूसरे का पहला) : (पहले का दूसरा × दूसरे का दूसरा)।`),
    };
  }, false),
  tpl("ratio-fourth-proportional", "ar-ratio", "ar-ratio-division", "EASY", 30, "ratio.fourth-proportional", (rng) => {
    const a = randInt(rng, 2, 12), k = randInt(rng, 2, 9), c = a * randInt(rng, 2, 6);
    const b = a * k;
    const d = (b * c) / a;
    return {
      stem: `What is the fourth proportional to ${a}, ${b} and ${c}?`,
      stemHi: `${a}, ${b} और ${c} का चतुर्थानुपाती क्या है?`,
      ...mcq(rng, d, [{ v: r2((a * c) / b), m: "WRONG_ORDER", r: "Fourth = (second × third) ÷ first." }, { v: a + b + c, m: "ADDED", r: "Added the numbers." }, near(d + k)]),
      ...ex(`${a} : ${b} = ${c} : x, so x = ${b} × ${c} ÷ ${a} = ${d}.`, `Fourth proportional = (b × c) ÷ a.`, `${a} : ${b} = ${c} : x, इसलिए x = ${b} × ${c} ÷ ${a} = ${d}।`, `चतुर्थानुपाती = (b × c) ÷ a।`),
    };
  }),
  tpl("ratio-mean-proportional", "ar-ratio", "ar-ratio-division", "EASY", 30, "ratio.mean-proportional", (rng) => {
    const x = randInt(rng, 2, 15), m = randInt(rng, 2, 6), n = randInt(rng, 1, 6);
    if (m === n) return mathsRetry();
    const a = x * m * m, b = x * n * n;
    const ans = x * m * n;
    return {
      stem: `What is the mean proportional between ${a} and ${b}?`,
      stemHi: `${a} और ${b} का मध्यानुपाती क्या है?`,
      ...mcq(rng, ans, [{ v: (a + b) / 2, m: "AVERAGE", r: "Mean proportional is √(a × b), not the average." }, { v: a * b, m: "NO_ROOT", r: "Take the square root." }, near(ans + x)]),
      ...ex(`Mean proportional = √(${a} × ${b}) = √${a * b} = ${ans}.`, `Mean proportional = √(a × b).`, `मध्यानुपाती = √(${a} × ${b}) = ${ans}।`, `मध्यानुपाती = √(a × b)।`),
    };
  }),

  // ───────── Average ─────────
  tpl("avg-consecutive", "ar-average", "ar-average-basic", "MEDIUM", 40, "average.consecutive-numbers", (rng) => {
    const n = pick(rng, [5, 7, 9, 6, 8]);
    const kind = pick(rng, ["odd", "even", "plain"] as const);
    const step = kind === "plain" ? 1 : 2;
    let first = randInt(rng, 5, 80);
    if (kind === "odd" && first % 2 === 0) first++;
    if (kind === "even" && first % 2 === 1) first++;
    const nums = Array.from({ length: n }, (_, i) => first + i * step);
    const avg = nums.reduce((s, v) => s + v, 0) / n;
    const largest = nums[n - 1];
    const en = kind === "plain" ? "consecutive numbers" : `consecutive ${kind} numbers`;
    const hi = kind === "plain" ? "क्रमागत संख्याओं" : kind === "odd" ? "क्रमागत विषम संख्याओं" : "क्रमागत सम संख्याओं";
    return {
      stem: `The average of ${n} ${en} is ${avg}. What is the largest number?`,
      stemHi: `${n} ${hi} का औसत ${avg} है। सबसे बड़ी संख्या कौन सी है?`,
      ...mcq(rng, largest, [{ v: avg + n - 1, m: "WRONG_STEP", r: "Mixed up the gap between numbers." }, { v: nums[0], m: "SMALLEST", r: "This is the smallest." }, { v: largest + step, m: "OFF_BY_ONE_TERM", r: "Went one term too far." }]),
      ...ex(`The average is the middle value. Largest = ${avg} + ${(n - 1) / 2} × ${step} = ${largest}.`, `In equal-gap numbers, average = middle; largest = average + (n − 1)/2 × gap.`, `औसत बीच की संख्या होता है। सबसे बड़ी = ${avg} + ${(n - 1) / 2} × ${step} = ${largest}।`, `समान अंतर वाली संख्याओं में औसत = बीच का मान; सबसे बड़ी = औसत + (n − 1)/2 × अंतर।`),
    };
  }),
  tpl("avg-replace", "ar-average", "ar-average-basic", "MEDIUM", 45, "average.replacement", (rng) => {
    const n = pick(rng, [5, 6, 8, 10, 12, 15, 20]);
    const d = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]);
    const w = randInt(rng, 40, 75);
    const neu = w + n * d;
    if (!isInt(neu)) return mathsRetry();
    return {
      stem: `The average weight of ${n} persons increases by ${d} kg when a person weighing ${w} kg is replaced by a new person. What is the weight of the new person?`,
      stemHi: `${w} किलो वजन वाले एक व्यक्ति की जगह नया व्यक्ति आने पर ${n} व्यक्तियों का औसत वजन ${d} किलो बढ़ जाता है। नए व्यक्ति का वजन कितना है?`,
      ...mcq(rng, neu, [{ v: w + d, m: "FORGOT_N", r: "The increase is for all n persons." }, { v: w - n * d, m: "WRONG_SIGN", r: "Average went up, so the new person is heavier." }, near(neu + 1)], { unit: "kg", unitHi: "किलो" }),
      ...ex(`Total increase = ${n} × ${d} = ${n * d} kg. New = ${w} + ${n * d} = ${neu} kg.`, `New = old + (number of persons × change in average).`, `कुल वृद्धि = ${n} × ${d} = ${n * d} किलो। नया = ${w} + ${n * d} = ${neu} किलो।`, `नया = पुराना + (व्यक्तियों की संख्या × औसत में बदलाव)।`),
    };
  }),
  tpl("avg-two-groups", "ar-average", "ar-average-basic", "MEDIUM", 45, "average.combined", (rng) => {
    const n1 = randInt(rng, 2, 12) * 5, n2 = randInt(rng, 2, 12) * 5;
    const a1 = randInt(rng, 15, 70), a2 = randInt(rng, 15, 70);
    const ans = r2((n1 * a1 + n2 * a2) / (n1 + n2));
    if (a1 === a2 || !isInt(ans * 10)) return mathsRetry();
    return {
      stem: `The average marks of ${n1} students in section A is ${a1} and of ${n2} students in section B is ${a2}. What is the average of all the students?`,
      stemHi: `सेक्शन A के ${n1} छात्रों के औसत अंक ${a1} और सेक्शन B के ${n2} छात्रों के औसत अंक ${a2} हैं। सभी छात्रों का औसत कितना है?`,
      ...mcq(rng, ans, [{ v: r2((a1 + a2) / 2), m: "SIMPLE_AVERAGE", r: "Groups are of different sizes; weight them." }, { v: r2(ans + 1.5), m: "NEAR_MISS", r: "Slip." }, { v: r2(ans - 2), m: "NEAR_MISS", r: "Slip." }]),
      ...ex(`Total = ${n1} × ${a1} + ${n2} × ${a2} = ${n1 * a1 + n2 * a2}. Average = ${n1 * a1 + n2 * a2} ÷ ${n1 + n2} = ${ans}.`, `Combined average = (n1a1 + n2a2) ÷ (n1 + n2); it always lies between the two averages.`, `कुल = ${n1 * a1 + n2 * a2}। औसत = ${n1 * a1 + n2 * a2} ÷ ${n1 + n2} = ${ans}।`, `संयुक्त औसत = (n1a1 + n2a2) ÷ (n1 + n2); यह हमेशा दोनों औसतों के बीच होता है।`),
    };
  }),
  tpl("avg-first-n", "ar-average", "ar-average-basic", "EASY", 25, "average.first-n", (rng) => {
    const kind = pick(rng, ["natural", "even", "odd"] as const);
    const n = randInt(rng, 10, 99);
    const ans = kind === "natural" ? (n + 1) / 2 : kind === "even" ? n + 1 : n;
    const en = kind === "natural" ? "natural numbers" : `${kind} numbers`;
    const hi = kind === "natural" ? "प्राकृत संख्याओं" : kind === "even" ? "सम संख्याओं" : "विषम संख्याओं";
    return {
      stem: `What is the average of the first ${n} ${en}?`,
      stemHi: `पहली ${n} ${hi} का औसत कितना है?`,
      ...mcq(rng, ans, [{ v: kind === "natural" ? n / 2 : kind === "even" ? n : n + 1, m: "FORMULA_MIX", r: "Mixed up the formulas." }, { v: kind === "natural" ? n + 1 : (n + 1) / 2, m: "FORMULA_MIX", r: "Mixed up the formulas." }, near(ans + 2)]),
      ...ex(`Average of first n ${en} = ${kind === "natural" ? "(n + 1)/2" : kind === "even" ? "n + 1" : "n"} = ${ans}.`, `First n natural → (n+1)/2; first n even → n+1; first n odd → n.`, `पहली n ${hi} का औसत = ${kind === "natural" ? "(n + 1)/2" : kind === "even" ? "n + 1" : "n"} = ${ans}।`, `पहली n प्राकृत → (n+1)/2; पहली n सम → n+1; पहली n विषम → n।`),
    };
  }),
  tpl("avg-innings", "ar-average", "ar-average-basic", "HARD", 50, "average.needed-score", (rng) => {
    const n = randInt(rng, 8, 20), a = randInt(rng, 25, 50), inc = randInt(rng, 1, 4);
    const score = a + (n + 1) * inc;
    return {
      stem: `A batsman has an average of ${a} runs after ${n} innings. How many runs must he score in the next innings to raise his average by ${inc}?`,
      stemHi: `${n} पारियों के बाद एक बल्लेबाज का औसत ${a} रन है। अगली पारी में उसे कितने रन बनाने होंगे कि उसका औसत ${inc} बढ़ जाए?`,
      ...mcq(rng, score, [{ v: a + n * inc, m: "FORGOT_NEW_INNINGS", r: "The new innings also needs the higher average." }, { v: a + inc, m: "NEW_AVERAGE_ONLY", r: "This is just the new average." }, near(score + inc)]),
      ...ex(`Needed = new total − old total = ${n + 1} × ${a + inc} − ${n} × ${a} = ${score}.`, `Needed score = new average + (old innings × increase) = ${a + inc} + ${n} × ${inc} = ${score}.`, `आवश्यक = नया कुल − पुराना कुल = ${n + 1} × ${a + inc} − ${n} × ${a} = ${score}।`, `आवश्यक रन = नया औसत + (पुरानी पारियाँ × वृद्धि) = ${a + inc} + ${n} × ${inc} = ${score}।`),
    };
  }),

  // ───────── Interest ─────────
  tpl("si-principal", "ar-interest", "ar-interest-simple", "EASY", 35, "interest.simple-principal", (rng) => {
    const r = pick(rng, [4, 5, 6, 8, 10, 12, 15]), t = randInt(rng, 2, 6);
    const P = randInt(rng, 5, 80) * 500;
    const si = (P * r * t) / 100;
    if (!isInt(si)) return mathsRetry();
    return {
      stem: `A sum earns a simple interest of ₹${si} in ${t} years at ${r}% per year. What is the sum?`,
      stemHi: `एक राशि पर ${r}% वार्षिक दर से ${t} वर्ष में ₹${si} साधारण ब्याज मिलता है। राशि कितनी है?`,
      ...mcq(rng, P, [{ v: r2((si * 100) / r), m: "FORGOT_TIME", r: "Divide by time as well." }, { v: P + si, m: "AMOUNT", r: "This is the amount, not the sum." }, near(P + 500)]),
      ...ex(`P = SI × 100 ÷ (R × T) = ${si} × 100 ÷ (${r} × ${t}) = ₹${P}.`, `P = SI × 100 ÷ (R × T).`, `मूलधन = ${si} × 100 ÷ (${r} × ${t}) = ₹${P}।`, `मूलधन = ब्याज × 100 ÷ (दर × समय)।`),
    };
  }),
  tpl("si-doubles", "ar-interest", "ar-interest-simple", "MEDIUM", 35, "interest.simple-times", (rng) => {
    const k = pick(rng, [2, 3, 4]);
    const t = pick(rng, [4, 5, 8, 10, 12, 16, 20, 25]);
    const r = r2(((k - 1) * 100) / t);
    const word = k === 2 ? ["double", "दोगुनी"] : k === 3 ? ["three times", "तीन गुनी"] : ["four times", "चार गुनी"];
    return {
      stem: `At simple interest, a sum becomes ${word[0]} itself in ${t} years. What is the rate of interest per year?`,
      stemHi: `साधारण ब्याज पर कोई राशि ${t} वर्ष में ${word[1]} हो जाती है। वार्षिक ब्याज दर कितनी है?`,
      ...mcq(rng, r, [{ v: r2((k * 100) / t), m: "TIMES_NOT_INTEREST", r: "Interest is (k − 1) times the sum, not k times." }, { v: r2(100 / t / (k - 1) * 1), m: "WRONG_FORMULA", r: "Wrong formula." }, { v: r2(r + 2.5), m: "NEAR_MISS", r: "Slip." }], { unit: "%" }),
      ...ex(`Interest = ${k - 1} × sum. Rate = ${k - 1} × 100 ÷ ${t} = ${r}%.`, `Becomes k times in T years → R = (k − 1) × 100 ÷ T.`, `ब्याज = ${k - 1} × राशि। दर = ${k - 1} × 100 ÷ ${t} = ${r}%।`, `T वर्ष में k गुना → दर = (k − 1) × 100 ÷ T।`),
    };
  }),
  tpl("si-months", "ar-interest", "ar-interest-simple", "EASY", 35, "interest.simple-months", (rng) => {
    const m = pick(rng, [3, 4, 6, 8, 9, 10]);
    const r = pick(rng, [6, 8, 9, 10, 12, 15, 18]);
    const P = randInt(rng, 2, 40) * 400;
    const si = r2((P * r * m) / 1200);
    if (!isInt(si)) return mathsRetry();
    return {
      stem: `What is the simple interest on ₹${P} at ${r}% per year for ${m} months?`,
      stemHi: `₹${P} पर ${r}% वार्षिक दर से ${m} महीने का साधारण ब्याज कितना है?`,
      ...mcq(rng, si, [{ v: (P * r * m) / 100, m: "MONTHS_AS_YEARS", r: "Change months to years (÷ 12)." }, { v: r2((P * r) / 100), m: "ONE_YEAR", r: "This is for one full year." }, near(si + 10)]),
      ...ex(`SI = ${P} × ${r} × ${m}/12 ÷ 100 = ₹${si}.`, `For months use T = months ÷ 12.`, `ब्याज = ${P} × ${r} × ${m}/12 ÷ 100 = ₹${si}।`, `महीनों के लिए समय = महीने ÷ 12।`),
    };
  }),
  tpl("ci-rate", "ar-interest", "ar-interest-compound", "HARD", 50, "interest.compound-rate", (rng) => {
    const r = pick(rng, [5, 10, 20, 25, 50, 40]);
    const P = randInt(rng, 1, 30) * (r === 5 ? 400 : 100);
    const A = r2(P * (1 + r / 100) ** 2);
    if (!isInt(A)) return mathsRetry();
    return {
      stem: `At what rate of compound interest per year will ₹${P} become ₹${A} in 2 years?`,
      stemHi: `किस वार्षिक चक्रवृद्धि ब्याज दर से ₹${P}, 2 वर्ष में ₹${A} हो जाएगा?`,
      ...mcq(rng, r, [{ v: r2(((A - P) / P / 2) * 100), m: "SIMPLE_INTEREST", r: "That is the simple-interest rate." }, { v: r + 5, m: "NEAR_MISS", r: "Slip." }, { v: Math.max(1, r - 5 === r ? r + 10 : r - 5 || r + 15), m: "NEAR_MISS", r: "Slip." }], { unit: "%" }),
      ...ex(`A/P = ${A}/${P} = ${r2(A / P)} = (${(100 + r) / 100})². So 1 + R/100 = ${(100 + r) / 100}, R = ${r}%.`, `Find √(A ÷ P); the part after 1 is the rate.`, `A/P = ${A}/${P} = (${(100 + r) / 100})²। इसलिए दर = ${r}%।`, `√(A ÷ P) निकालें; 1 के बाद का भाग दर है।`),
    };
  }),
  tpl("ci-amount", "ar-interest", "ar-interest-compound", "MEDIUM", 45, "interest.compound-amount", (rng) => {
    const r = pick(rng, [5, 10, 20]);
    const P = randInt(rng, 1, 40) * (r === 5 ? 400 : 500);
    const t = r === 5 ? 2 : pick(rng, [2, 3]);
    const A = r2(P * (1 + r / 100) ** t);
    if (!isInt(A * 10)) return mathsRetry();
    const ci = r2(A - P);
    return {
      stem: `What is the compound interest on ₹${P} at ${r}% per year for ${t} years (compounded yearly)?`,
      stemHi: `₹${P} पर ${r}% वार्षिक दर से ${t} वर्ष का चक्रवृद्धि ब्याज (वार्षिक संयोजन) कितना है?`,
      ...mcq(rng, ci, [{ v: (P * r * t) / 100, m: "SIMPLE_INTEREST", r: "That is simple interest." }, { v: A, m: "AMOUNT", r: "This is the amount; subtract the sum." }, near(ci + 10)]),
      ...ex(`Amount = ${P} × (${(100 + r) / 100})^${t} = ${A}. CI = ${A} − ${P} = ₹${ci}.`, `${r}% for ${t} years = ${r2(((1 + r / 100) ** t - 1) * 100)}% in total; CI = ${P} × that ÷ 100.`, `राशि = ${P} × (${(100 + r) / 100})^${t} = ${A}। ब्याज = ${A} − ${P} = ₹${ci}।`, `${t} वर्ष के लिए ${r}% = कुल ${r2(((1 + r / 100) ** t - 1) * 100)}%; ब्याज = ${P} × वह ÷ 100।`),
    };
  }),

  // ───────── Time and work ─────────
  tpl("work-three", "ar-time-work", "ar-time-work-combined", "MEDIUM", 50, "work.three-people", (rng) => {
    const sets = [[10, 15, 30, 5], [12, 15, 20, 5], [20, 30, 60, 10], [90, 30, 45, 15], [24, 36, 72, 12], [8, 12, 24, 4], [18, 36, 12, 6], [6, 12, 4, 2], [15, 30, 10, 5], [40, 60, 120, 20], [30, 45, 90, 15], [12, 24, 8, 4], [60, 30, 20, 10], [16, 48, 24, 8]];
    const [a, b, c, ans0] = pick(rng, sets);
    const ans = r2(ans0);
    const names = shuffle(rng, [["Manu", "मनु"], ["Manju", "मंजू"], ["Maya", "माया"], ["Ravi", "रवि"], ["Raju", "राजू"]]).slice(0, 3);
    const L = lcm(lcm(a, b), c);
    return {
      stem: `${names[0][0]}, ${names[1][0]} and ${names[2][0]} can do a work in ${a}, ${b} and ${c} days respectively. In how many days will they finish it working together?`,
      stemHi: `${names[0][1]}, ${names[1][1]} और ${names[2][1]} एक काम को क्रमशः ${a}, ${b} और ${c} दिनों में कर सकते हैं। तीनों मिलकर काम कितने दिनों में पूरा करेंगे?`,
      ...mcq(rng, ans, [{ v: r2((a + b + c) / 3), m: "AVERAGE_DAYS", r: "Add the work per day, not the days." }, { v: Math.min(a, b, c), m: "FASTEST_ONLY", r: "Together is faster than the fastest one." }, { v: r2(ans + 2), m: "NEAR_MISS", r: "Slip." }], { unit: "days", unitHi: "दिन" }),
      ...ex(`Total work = LCM ${L} units. Per day: ${L / a} + ${L / b} + ${L / c} = ${L / a + L / b + L / c}. Days = ${L} ÷ ${L / a + L / b + L / c} = ${ans}.`, `Take total work = LCM of days; add each person's units per day; divide.`, `कुल काम = LCM ${L} इकाई। प्रतिदिन: ${L / a} + ${L / b} + ${L / c} = ${L / a + L / b + L / c}। दिन = ${L} ÷ ${L / a + L / b + L / c} = ${ans}।`, `कुल काम = दिनों का LCM; हर व्यक्ति की रोज़ की इकाई जोड़ें; भाग दें।`),
    };
  }),
  tpl("work-men-days", "ar-time-work", "ar-time-work-combined", "EASY", 35, "work.men-days", (rng) => {
    const m1 = randInt(rng, 4, 30), d1 = randInt(rng, 6, 40);
    const total = m1 * d1;
    const divs = Array.from({ length: 60 }, (_, i) => i + 2).filter((x) => total % x === 0 && x !== m1 && total / x > 1);
    if (!divs.length) return mathsRetry();
    const m2 = pick(rng, divs);
    const d2 = total / m2;
    return {
      stem: `${m1} men can build a wall in ${d1} days. How many days will ${m2} men take to build the same wall?`,
      stemHi: `${m1} आदमी एक दीवार ${d1} दिनों में बना सकते हैं। ${m2} आदमी वही दीवार कितने दिनों में बनाएँगे?`,
      ...mcq(rng, d2, [{ v: r2((d1 * m2) / m1), m: "DIRECT_NOT_INVERSE", r: "More men means fewer days (inverse)." }, { v: Math.abs(d1 + m1 - m2) || d2 + 3, m: "ADDED", r: "Added/subtracted instead of multiplying." }, near(d2 + 1)], { unit: "days", unitHi: "दिन" }),
      ...ex(`M1 × D1 = M2 × D2 → ${m1} × ${d1} = ${m2} × D2 → D2 = ${d2}.`, `M1D1 = M2D2 (men × days stays the same).`, `${m1} × ${d1} = ${m2} × D2 → D2 = ${d2}।`, `M1D1 = M2D2 (आदमी × दिन बराबर रहता है)।`),
    };
  }),
  tpl("work-pipes", "ar-time-work", "ar-time-work-combined", "MEDIUM", 45, "work.pipes-fill-empty", (rng) => {
    const a = randInt(rng, 2, 15), b = randInt(rng, a + 1, 30);
    const ans = r2((a * b) / (b - a));
    if (!isInt(ans * 2)) return mathsRetry();
    return {
      stem: `Pipe A can fill a tank in ${a} hours and pipe B can empty it in ${b} hours. If both are opened together, in how many hours will the empty tank be full?`,
      stemHi: `नल A एक टंकी को ${a} घंटे में भर सकता है और नल B उसे ${b} घंटे में खाली कर सकता है। दोनों साथ खोलने पर खाली टंकी कितने घंटे में भरेगी?`,
      ...mcq(rng, ans, [{ v: r2((a * b) / (a + b)), m: "BOTH_FILLING", r: "B empties, so subtract its work." }, { v: b - a, m: "SUBTRACTED_TIMES", r: "Subtract work per hour, not hours." }, near(ans + 1)], { unit: "hours", unitHi: "घंटे" }),
      ...ex(`Per hour: 1/${a} − 1/${b} = ${b - a}/${a * b}. Time = ${a * b}/${b - a} = ${ans} hours.`, `Fill and empty together: time = (a × b) ÷ (b − a).`, `प्रति घंटा: 1/${a} − 1/${b} = ${b - a}/${a * b}। समय = ${ans} घंटे।`, `भरना और खाली करना साथ: समय = (a × b) ÷ (b − a)।`),
    };
  }),
  tpl("work-efficiency", "ar-time-work", "ar-time-work-combined", "HARD", 50, "work.efficiency", (rng) => {
    const k = pick(rng, [2, 3, 4]);
    const d = randInt(rng, 2, 20) * (k + 1) / gcd(k + 1, 1);
    const aAlone = r2((d * (k + 1)) / k);
    if (!isInt(aAlone)) return mathsRetry();
    return {
      stem: `A is ${k === 2 ? "twice" : k === 3 ? "three times" : "four times"} as efficient as B. Together they finish a work in ${d} days. How many days will A alone take?`,
      stemHi: `A, B से ${k} गुना कुशल है। दोनों मिलकर एक काम ${d} दिनों में पूरा करते हैं। A अकेला कितने दिनों में करेगा?`,
      ...mcq(rng, aAlone, [{ v: d * (k + 1), m: "B_ALONE", r: "This is B's time." }, { v: d * k, m: "WRONG_RATIO", r: "Total parts are k + 1." }, near(aAlone + 2)], { unit: "days", unitHi: "दिन" }),
      ...ex(`Efficiency A : B = ${k} : 1. Work = (${k} + 1) × ${d} = ${(k + 1) * d} units. A alone = ${(k + 1) * d} ÷ ${k} = ${aAlone} days.`, `Work = (sum of efficiencies) × days; divide by A's efficiency.`, `कुशलता A : B = ${k} : 1। काम = ${(k + 1) * d} इकाई। A अकेला = ${(k + 1) * d} ÷ ${k} = ${aAlone} दिन।`, `काम = (कुशलताओं का योग) × दिन; A की कुशलता से भाग दें।`),
    };
  }),

  // ───────── Speed ─────────
  tpl("speed-train-platform", "ar-speed", "ar-speed-basic", "MEDIUM", 45, "speed.train-platform", (rng) => {
    const v = pick(rng, [36, 54, 72, 90, 108, 45, 63]);
    const ms = (v * 5) / 18;
    const t = randInt(rng, 10, 40);
    const total = ms * t;
    const L1 = randInt(rng, 1, Math.floor(total / 10) - 1) * 10;
    const L2 = total - L1;
    if (L2 <= 0 || !isInt(L2)) return mathsRetry();
    return {
      stem: `A train ${L1} m long runs at ${v} km/h. How long will it take to cross a platform ${L2} m long?`,
      stemHi: `${L1} मीटर लंबी एक ट्रेन ${v} किमी/घंटा की चाल से चल रही है। ${L2} मीटर लंबे प्लेटफॉर्म को पार करने में उसे कितना समय लगेगा?`,
      ...mcq(rng, t, [{ v: r2(L2 / ms), m: "FORGOT_TRAIN_LENGTH", r: "Add the train's own length." }, { v: r2(total / v), m: "NO_UNIT_CHANGE", r: "Change km/h to m/s (× 5/18)." }, near(t + 2)], { unit: "seconds", unitHi: "सेकंड" }),
      ...ex(`Distance = ${L1} + ${L2} = ${total} m. Speed = ${v} × 5/18 = ${ms} m/s. Time = ${total} ÷ ${ms} = ${t} s.`, `Train + platform length; km/h × 5/18 = m/s.`, `दूरी = ${L1} + ${L2} = ${total} मी। चाल = ${v} × 5/18 = ${ms} मी/से। समय = ${t} सेकंड।`, `ट्रेन + प्लेटफॉर्म की लंबाई; किमी/घंटा × 5/18 = मी/से।`),
    };
  }),
  tpl("speed-trains-opposite", "ar-speed", "ar-speed-basic", "HARD", 50, "speed.relative", (rng) => {
    const v1 = pick(rng, [36, 45, 54, 60, 72]), v2 = pick(rng, [18, 27, 36, 48, 54]);
    const opp = rng() < 0.5;
    const rel = opp ? v1 + v2 : Math.abs(v1 - v2);
    if (rel === 0) return mathsRetry();
    const ms = (rel * 5) / 18;
    const t = randInt(rng, 6, 30);
    const total = Math.round(ms * t * 1e6) / 1e6;
    if (!isInt(total)) return mathsRetry();
    const L1 = Math.round((total * randInt(rng, 3, 7)) / 10 / 10) * 10;
    const L2 = total - L1;
    if (L2 <= 20) return mathsRetry();
    return {
      stem: `Two trains of lengths ${L1} m and ${L2} m run on parallel tracks at ${v1} km/h and ${v2} km/h in ${opp ? "opposite directions" : "the same direction"}. In how many seconds will they cross each other?`,
      stemHi: `${L1} मीटर और ${L2} मीटर लंबी दो ट्रेनें समानांतर पटरियों पर ${v1} किमी/घंटा और ${v2} किमी/घंटा की चाल से ${opp ? "विपरीत दिशाओं" : "एक ही दिशा"} में चल रही हैं। वे एक-दूसरे को कितने सेकंड में पार करेंगी?`,
      ...mcq(rng, t, [{ v: r2(total / (((opp ? Math.abs(v1 - v2) || 1 : v1 + v2) * 5) / 18)), m: "WRONG_RELATIVE", r: opp ? "Opposite directions: add speeds." : "Same direction: subtract speeds." }, { v: r2(total / rel), m: "NO_UNIT_CHANGE", r: "Change km/h to m/s." }, near(t + 3)], { unit: "seconds", unitHi: "सेकंड" }),
      ...ex(`Relative speed = ${opp ? `${v1} + ${v2}` : `${Math.max(v1, v2)} − ${Math.min(v1, v2)}`} = ${rel} km/h = ${r2(ms)} m/s. Time = (${L1} + ${L2}) ÷ ${r2(ms)} = ${t} s.`, `Opposite → add speeds; same direction → subtract. Distance = sum of lengths.`, `सापेक्ष चाल = ${rel} किमी/घंटा = ${r2(ms)} मी/से। समय = (${L1} + ${L2}) ÷ ${r2(ms)} = ${t} सेकंड।`, `विपरीत दिशा → चाल जोड़ें; एक दिशा → घटाएँ। दूरी = दोनों लंबाइयों का योग।`),
    };
  }),
  tpl("speed-convert", "ar-speed", "ar-speed-basic", "EASY", 20, "speed.unit-change", (rng) => {
    const toMs = rng() < 0.5;
    const v = toMs ? pick(rng, [18, 36, 54, 72, 90, 108, 126, 144, 162, 180]) : pick(rng, [5, 10, 15, 20, 25, 30, 35, 40, 12.5, 7.5]);
    const ans = r2(toMs ? (v * 5) / 18 : (v * 18) / 5);
    return {
      stem: toMs ? `${v} km/h is equal to how many metres per second?` : `${v} m/s is equal to how many km/h?`,
      stemHi: toMs ? `${v} किमी/घंटा कितने मीटर/सेकंड के बराबर है?` : `${v} मीटर/सेकंड कितने किमी/घंटा के बराबर है?`,
      ...mcq(rng, ans, [{ v: r2(toMs ? (v * 18) / 5 : (v * 5) / 18), m: "WRONG_FACTOR", r: "Used the opposite factor." }, { v: r2(toMs ? v / 3.6 + 2 : v * 3.6 + 4), m: "NEAR_MISS", r: "Slip." }, { v: r2(toMs ? v / 6 : v * 6), m: "WRONG_FACTOR", r: "Wrong factor." }]),
      ...ex(`${toMs ? `${v} × 5/18` : `${v} × 18/5`} = ${ans}.`, `km/h → m/s: × 5/18. m/s → km/h: × 18/5.`, `${toMs ? `${v} × 5/18` : `${v} × 18/5`} = ${ans}।`, `किमी/घंटा → मी/से: × 5/18। मी/से → किमी/घंटा: × 18/5।`),
    };
  }),
  tpl("speed-stoppage", "ar-speed", "ar-speed-basic", "MEDIUM", 40, "speed.stoppage", (rng) => {
    const pairs = [[54, 45], [60, 50], [60, 45], [80, 60], [72, 60], [90, 80], [48, 36], [50, 40], [75, 60], [64, 48], [45, 36], [100, 75]];
    const [a, b] = pick(rng, pairs);
    const ans = r2(((a - b) / a) * 60);
    return {
      stem: `Without stoppages a train runs at ${a} km/h, and with stoppages at ${b} km/h. For how many minutes does the train stop per hour?`,
      stemHi: `बिना रुके एक ट्रेन की चाल ${a} किमी/घंटा है और रुकने सहित ${b} किमी/घंटा। ट्रेन हर घंटे कितने मिनट रुकती है?`,
      ...mcq(rng, ans, [{ v: a - b, m: "DIFFERENCE_ONLY", r: "Divide the difference by the faster speed and × 60." }, { v: r2(((a - b) / b) * 60), m: "WRONG_BASE", r: "Divide by the speed without stoppages." }, near(ans + 2)], { unit: "minutes", unitHi: "मिनट" }),
      ...ex(`Stop time = (${a} − ${b}) ÷ ${a} × 60 = ${ans} minutes.`, `Stop minutes per hour = (difference ÷ speed without stops) × 60.`, `रुकने का समय = (${a} − ${b}) ÷ ${a} × 60 = ${ans} मिनट।`, `प्रति घंटा रुकने के मिनट = (अंतर ÷ बिना रुके चाल) × 60।`),
    };
  }),
  tpl("speed-boat", "ar-speed", "ar-speed-basic", "MEDIUM", 40, "speed.boat-stream", (rng) => {
    const b = randInt(rng, 6, 25), s = randInt(rng, 1, Math.min(8, b - 1));
    const askBoat = rng() < 0.5;
    const ans = askBoat ? b : s;
    return {
      stem: `A boat goes ${b + s} km/h downstream and ${b - s} km/h upstream. What is the speed of the ${askBoat ? "boat in still water" : "stream"}?`,
      stemHi: `एक नाव धारा के साथ ${b + s} किमी/घंटा और धारा के विरुद्ध ${b - s} किमी/घंटा चलती है। ${askBoat ? "शांत जल में नाव" : "धारा"} की चाल कितनी है?`,
      ...mcq(rng, ans, [{ v: askBoat ? s : b, m: "SWAPPED", r: "Mixed up boat speed and stream speed." }, { v: 2 * b, m: "SUM_NOT_HALF", r: "Take half of the sum." }, near(ans + 1)], { unit: "km/h", unitHi: "किमी/घंटा" }),
      ...ex(`${askBoat ? `Boat = (${b + s} + ${b - s}) ÷ 2 = ${b}` : `Stream = (${b + s} − ${b - s}) ÷ 2 = ${s}`} km/h.`, `Boat = (down + up)/2; stream = (down − up)/2.`, `${askBoat ? `नाव = (${b + s} + ${b - s}) ÷ 2 = ${b}` : `धारा = (${b + s} − ${b - s}) ÷ 2 = ${s}`} किमी/घंटा।`, `नाव = (धारा के साथ + विरुद्ध)/2; धारा = (साथ − विरुद्ध)/2।`),
    };
  }),
  tpl("speed-time-change", "ar-speed", "ar-speed-basic", "EASY", 30, "speed.inverse-time", (rng) => {
    const v1 = pick(rng, [30, 40, 45, 48, 50, 60, 72, 80]), t1 = randInt(rng, 2, 9);
    const D = v1 * t1;
    const opts = [20, 24, 30, 36, 40, 45, 48, 60, 72, 80, 90, 96, 120].filter((v) => v !== v1 && isInt((D / v) * 4));
    if (!opts.length) return mathsRetry();
    const v2 = pick(rng, opts);
    const t2 = r2(D / v2);
    return {
      stem: `A car takes ${t1} hours to cover a distance at ${v1} km/h. How long will it take to cover the same distance at ${v2} km/h?`,
      stemHi: `एक कार ${v1} किमी/घंटा की चाल से कोई दूरी ${t1} घंटे में तय करती है। ${v2} किमी/घंटा की चाल से वही दूरी कितने समय में तय करेगी?`,
      ...mcq(rng, t2, [{ v: r2((t1 * v2) / v1), m: "DIRECT_NOT_INVERSE", r: "Faster speed means less time." }, { v: D, m: "DISTANCE", r: "This is the distance." }, near(t2 + 1)], { unit: "hours", unitHi: "घंटे" }),
      ...ex(`Distance = ${v1} × ${t1} = ${D} km. Time = ${D} ÷ ${v2} = ${t2} hours.`, `Same distance: speed × time stays the same → t2 = v1 × t1 ÷ v2.`, `दूरी = ${D} किमी। समय = ${D} ÷ ${v2} = ${t2} घंटे।`, `दूरी समान हो तो चाल × समय समान → t2 = v1 × t1 ÷ v2।`),
    };
  }),

  // ───────── Mensuration ─────────
  tpl("mens-cube", "ar-mensuration", "ar-mensuration-2d", "EASY", 30, "mensuration.cube", (rng) => {
    const a = randInt(rng, 2, 25);
    const ask = pick(rng, ["tsa", "vol", "lsa", "diag"] as const);
    const val = ask === "tsa" ? 6 * a * a : ask === "vol" ? a ** 3 : ask === "lsa" ? 4 * a * a : `${a}√3`;
    const en = { tsa: "total surface area", vol: "volume", lsa: "lateral surface area", diag: "length of the diagonal" }[ask];
    const hi = { tsa: "कुल पृष्ठीय क्षेत्रफल", vol: "आयतन", lsa: "पार्श्व पृष्ठीय क्षेत्रफल", diag: "विकर्ण" }[ask];
    const unit = ask === "vol" ? "cm³" : ask === "diag" ? "cm" : "cm²";
    const ds = ask === "diag" ? [{ v: `${a}√2` }, { v: `${a * 3}` }, { v: `${a}√6` }] : [{ v: ask === "tsa" ? 4 * a * a : 6 * a * a, m: "FORMULA_MIX", r: "Mixed up TSA and LSA." }, { v: ask === "vol" ? 3 * a * a : a ** 3, m: "FORMULA_MIX", r: "Wrong formula." }, near((val as number) + a)];
    return {
      stem: `What is the ${en} of a cube whose edge is ${a} cm?`,
      stemHi: `${a} सेमी भुजा वाले घन का ${hi} कितना है?`,
      ...mcq(rng, val, ds, { unit }),
      ...ex(`${{ tsa: `TSA = 6a² = 6 × ${a}²`, vol: `Volume = a³ = ${a}³`, lsa: `LSA = 4a² = 4 × ${a}²`, diag: `Diagonal = a√3` }[ask]} = ${val} ${unit}.`, `Cube: TSA 6a², LSA 4a², volume a³, diagonal a√3.`, `${hi} = ${val} ${unit}।`, `घन: कुल पृष्ठ 6a², पार्श्व 4a², आयतन a³, विकर्ण a√3।`),
    };
  }, true),
  tpl("mens-cuboid", "ar-mensuration", "ar-mensuration-2d", "MEDIUM", 40, "mensuration.cuboid", (rng) => {
    const l = randInt(rng, 4, 20), b = randInt(rng, 3, 15), h = randInt(rng, 2, 12);
    const ask = pick(rng, ["tsa", "vol"] as const);
    const val = ask === "tsa" ? 2 * (l * b + b * h + h * l) : l * b * h;
    return {
      stem: `A cuboid is ${l} cm long, ${b} cm wide and ${h} cm high. What is its ${ask === "tsa" ? "total surface area" : "volume"}?`,
      stemHi: `एक घनाभ की लंबाई ${l} सेमी, चौड़ाई ${b} सेमी और ऊँचाई ${h} सेमी है। उसका ${ask === "tsa" ? "कुल पृष्ठीय क्षेत्रफल" : "आयतन"} कितना है?`,
      ...mcq(rng, val, ask === "tsa" ? [{ v: l * b + b * h + h * l, m: "FORGOT_2", r: "Multiply by 2." }, { v: l * b * h, m: "VOLUME", r: "This is the volume." }, near(val + 2 * l)] : [{ v: 2 * (l * b + b * h + h * l), m: "TSA", r: "This is the surface area." }, { v: l * b + h, m: "WRONG", r: "Multiply all three." }, near(val + l)], { unit: ask === "tsa" ? "cm²" : "cm³" }),
      ...ex(ask === "tsa" ? `TSA = 2(lb + bh + hl) = 2(${l * b} + ${b * h} + ${h * l}) = ${val} cm².` : `Volume = l × b × h = ${l} × ${b} × ${h} = ${val} cm³.`, `Cuboid: volume = lbh; TSA = 2(lb + bh + hl).`, ask === "tsa" ? `कुल पृष्ठ = 2(lb + bh + hl) = ${val} सेमी²।` : `आयतन = ${l} × ${b} × ${h} = ${val} सेमी³।`, `घनाभ: आयतन = lbh; कुल पृष्ठ = 2(lb + bh + hl)।`),
    };
  }),
  tpl("mens-cylinder", "ar-mensuration", "ar-mensuration-2d", "MEDIUM", 45, "mensuration.cylinder", (rng) => {
    const r = pick(rng, [7, 14, 21, 3.5, 10.5, 28]), h = randInt(rng, 2, 20);
    const ask = pick(rng, ["vol", "csa", "tsa"] as const);
    const val = r2(ask === "vol" ? (22 / 7) * r * r * h : ask === "csa" ? 2 * (22 / 7) * r * h : 2 * (22 / 7) * r * (r + h));
    const en = { vol: "volume", csa: "curved surface area", tsa: "total surface area" }[ask];
    const hi = { vol: "आयतन", csa: "वक्र पृष्ठीय क्षेत्रफल", tsa: "कुल पृष्ठीय क्षेत्रफल" }[ask];
    return {
      stem: `A cylinder has radius ${r} cm and height ${h} cm. What is its ${en}? (Take π = 22/7)`,
      stemHi: `एक बेलन की त्रिज्या ${r} सेमी और ऊँचाई ${h} सेमी है। उसका ${hi} कितना है? (π = 22/7 लें)`,
      ...mcq(rng, val, [{ v: r2(ask === "vol" ? 2 * (22 / 7) * r * h : (22 / 7) * r * r * h), m: "FORMULA_MIX", r: "Mixed up volume and surface formulas." }, { v: r2(ask === "tsa" ? 2 * (22 / 7) * r * h : 2 * (22 / 7) * r * (r + h)), m: "FORMULA_MIX", r: "CSA vs TSA." }, near(r2(val + 22))], { unit: ask === "vol" ? "cm³" : "cm²" }),
      ...ex(`${{ vol: "V = πr²h", csa: "CSA = 2πrh", tsa: "TSA = 2πr(r + h)" }[ask]} = ${val}.`, `Radius in multiples of 7 cancels the 7 in π = 22/7.`, `${{ vol: "आयतन = πr²h", csa: "वक्र पृष्ठ = 2πrh", tsa: "कुल पृष्ठ = 2πr(r + h)" }[ask]} = ${val}।`, `त्रिज्या 7 की गुणज हो तो 22/7 का 7 कट जाता है।`),
    };
  }),
  tpl("mens-sphere", "ar-mensuration", "ar-mensuration-2d", "MEDIUM", 45, "mensuration.sphere", (rng) => {
    const r = pick(rng, [7, 14, 21, 3.5, 10.5]);
    const ask = pick(rng, ["vol", "sa"] as const);
    const val = r2(ask === "vol" ? (4 / 3) * (22 / 7) * r ** 3 : 4 * (22 / 7) * r * r);
    return {
      stem: `What is the ${ask === "vol" ? "volume" : "surface area"} of a sphere of radius ${r} cm? (Take π = 22/7)`,
      stemHi: `${r} सेमी त्रिज्या वाले गोले का ${ask === "vol" ? "आयतन" : "पृष्ठीय क्षेत्रफल"} कितना है? (π = 22/7 लें)`,
      ...mcq(rng, val, [{ v: r2(ask === "vol" ? 4 * (22 / 7) * r * r : (4 / 3) * (22 / 7) * r ** 3), m: "FORMULA_MIX", r: "Mixed up the formulas." }, { v: r2(ask === "vol" ? (2 / 3) * (22 / 7) * r ** 3 : 3 * (22 / 7) * r * r), m: "HEMISPHERE", r: "That is for a hemisphere." }, near(r2(val + 11))], { unit: ask === "vol" ? "cm³" : "cm²" }),
      ...ex(`${ask === "vol" ? "V = 4/3 πr³" : "S = 4πr²"} = ${val}.`, `Sphere: surface 4πr², volume 4/3 πr³ (hemisphere: half volume, 3πr² total surface).`, `${ask === "vol" ? "आयतन = 4/3 πr³" : "पृष्ठ = 4πr²"} = ${val}।`, `गोला: पृष्ठ 4πr², आयतन 4/3 πr³ (अर्धगोला: आधा आयतन, कुल पृष्ठ 3πr²)।`),
    };
  }),
  tpl("mens-cone", "ar-mensuration", "ar-mensuration-2d", "MEDIUM", 45, "mensuration.cone", (rng) => {
    const [a, b, c] = pick(rng, [[7, 24, 25], [21, 20, 29], [14, 48, 50], [7, 24, 25], [35, 12, 37]]);
    const r = a, h = b, l = c;
    const ask = pick(rng, ["vol", "csa"] as const);
    const val = r2(ask === "vol" ? (1 / 3) * (22 / 7) * r * r * h : (22 / 7) * r * l);
    return {
      stem: `A cone has base radius ${r} cm and height ${h} cm. What is its ${ask === "vol" ? "volume" : "curved surface area"}? (Take π = 22/7)`,
      stemHi: `एक शंकु के आधार की त्रिज्या ${r} सेमी और ऊँचाई ${h} सेमी है। उसका ${ask === "vol" ? "आयतन" : "वक्र पृष्ठीय क्षेत्रफल"} कितना है? (π = 22/7 लें)`,
      ...mcq(rng, val, [{ v: r2(ask === "vol" ? (22 / 7) * r * r * h : (22 / 7) * r * h), m: ask === "vol" ? "FORGOT_THIRD" : "HEIGHT_NOT_SLANT", r: ask === "vol" ? "Cone volume has 1/3." : "Use slant height l = √(r² + h²)." }, { v: r2(ask === "vol" ? (22 / 7) * r * l : (1 / 3) * (22 / 7) * r * r * h), m: "FORMULA_MIX", r: "Mixed up formulas." }, near(r2(val + 22))], { unit: ask === "vol" ? "cm³" : "cm²" }),
      ...ex(ask === "vol" ? `V = 1/3 πr²h = ${val} cm³.` : `l = √(${r}² + ${h}²) = ${l}. CSA = πrl = ${val} cm².`, `Cone: V = 1/3 πr²h; CSA = πrl with l from a Pythagoras triple (${a}, ${b}, ${c}).`, ask === "vol" ? `आयतन = 1/3 πr²h = ${val}।` : `l = √(${r}² + ${h}²) = ${l}। वक्र पृष्ठ = πrl = ${val}।`, `शंकु: आयतन = 1/3 πr²h; वक्र पृष्ठ = πrl, l पाइथागोरस त्रिक (${a}, ${b}, ${c}) से।`),
    };
  }),
  tpl("mens-right-triangle", "ar-mensuration", "ar-mensuration-2d", "EASY", 30, "mensuration.right-triangle", (rng) => {
    const [a, b, c] = pick(rng, PY_TRIPLES);
    const k = randInt(rng, 1, 3);
    const A = a * k, B = b * k, C = c * k;
    const askHyp = rng() < 0.5;
    const ans = askHyp ? C : (A * B) / 2;
    return {
      stem: askHyp ? `The two sides of a right-angled triangle containing the right angle are ${A} cm and ${B} cm. What is the hypotenuse?` : `The base and height of a right-angled triangle are ${A} cm and ${B} cm. What is its area?`,
      stemHi: askHyp ? `एक समकोण त्रिभुज की समकोण बनाने वाली भुजाएँ ${A} सेमी और ${B} सेमी हैं। कर्ण कितना है?` : `एक समकोण त्रिभुज का आधार ${A} सेमी और ऊँचाई ${B} सेमी है। उसका क्षेत्रफल कितना है?`,
      ...mcq(rng, ans, askHyp ? [{ v: A + B, m: "ADDED_SIDES", r: "Use Pythagoras, not the sum." }, { v: C + k, m: "NEAR_MISS", r: "Slip." }, { v: Math.abs(B - A) + C, m: "GUESS", r: "Guess." }] : [{ v: A * B, m: "FORGOT_HALF", r: "Area = ½ × base × height." }, { v: A + B + C, m: "PERIMETER", r: "That is the perimeter." }, near(ans + k)], { unit: askHyp ? "cm" : "cm²" }),
      ...ex(askHyp ? `Hypotenuse = √(${A}² + ${B}²) = ${C} cm.` : `Area = ½ × ${A} × ${B} = ${ans} cm².`, askHyp ? `Remember triples: (3,4,5), (5,12,13), (8,15,17), (7,24,25); here ${k} × (${a}, ${b}, ${c}).` : `Area of a right triangle = ½ × the two sides at the right angle.`, askHyp ? `कर्ण = √(${A}² + ${B}²) = ${C} सेमी।` : `क्षेत्रफल = ½ × ${A} × ${B} = ${ans} सेमी²।`, askHyp ? `त्रिक याद रखें: (3,4,5), (5,12,13), (8,15,17), (7,24,25); यहाँ ${k} × (${a}, ${b}, ${c})।` : `समकोण त्रिभुज का क्षेत्रफल = ½ × समकोण वाली दोनों भुजाएँ।`),
    };
  }),
  tpl("mens-chord", "ar-mensuration", "ar-mensuration-2d", "MEDIUM", 45, "mensuration.chord", (rng) => {
    const [a, b, c] = pick(rng, PY_TRIPLES);
    const k = randInt(rng, 1, 2);
    const half = a * k, d = b * k, r = c * k;
    const askR = rng() < 0.5;
    return {
      stem: askR ? `A chord of length ${2 * half} cm is at a distance of ${d} cm from the centre of a circle. What is the radius?` : `In a circle of radius ${r} cm, a chord is at a distance of ${d} cm from the centre. What is the length of the chord?`,
      stemHi: askR ? `एक वृत्त में ${2 * half} सेमी लंबी जीवा केंद्र से ${d} सेमी दूर है। वृत्त की त्रिज्या कितनी है?` : `${r} सेमी त्रिज्या वाले वृत्त में एक जीवा केंद्र से ${d} सेमी दूर है। जीवा की लंबाई कितनी है?`,
      ...mcq(rng, askR ? r : 2 * half, askR ? [{ v: Math.round(Math.sqrt((2 * half) ** 2 + d * d)), m: "FULL_CHORD", r: "Use half the chord." }, { v: half + d, m: "ADDED", r: "Use Pythagoras." }, near(r + 1)] : [{ v: half, m: "HALF_CHORD", r: "Double the half-chord." }, { v: 2 * (r - d), m: "SUBTRACTED", r: "Use Pythagoras." }, near(2 * half + 2)], { unit: "cm" }),
      ...ex(`The perpendicular from the centre halves the chord. r² = (half chord)² + d² → ${r}² = ${half}² + ${d}². ${askR ? `Radius = ${r} cm.` : `Chord = 2 × ${half} = ${2 * half} cm.`}`, `Half chord, distance and radius form a right triangle (${a}, ${b}, ${c} triple × ${k}).`, `केंद्र से लंब जीवा को आधा करता है। r² = (आधी जीवा)² + d² → ${r}² = ${half}² + ${d}²। ${askR ? `त्रिज्या = ${r} सेमी।` : `जीवा = 2 × ${half} = ${2 * half} सेमी।`}`, `आधी जीवा, दूरी और त्रिज्या समकोण त्रिभुज बनाते हैं (${a}, ${b}, ${c} × ${k})।`),
    };
  }),
  tpl("mens-square-diagonal", "ar-mensuration", "ar-mensuration-2d", "EASY", 30, "mensuration.square-diagonal", (rng) => {
    const d = randInt(rng, 2, 30) * 2;
    const area = (d * d) / 2;
    return {
      stem: `The diagonal of a square is ${d} cm. What is its area?`,
      stemHi: `एक वर्ग का विकर्ण ${d} सेमी है। उसका क्षेत्रफल कितना है?`,
      ...mcq(rng, area, [{ v: d * d, m: "FORGOT_HALF", r: "Area = d²/2." }, { v: r2((d * d) / 4), m: "QUARTER", r: "Area = d²/2, not d²/4." }, near(area + d)], { unit: "cm²" }),
      ...ex(`Area = d²/2 = ${d}²/2 = ${area} cm².`, `Square from diagonal: area = d² ÷ 2.`, `क्षेत्रफल = d²/2 = ${area} सेमी²।`, `विकर्ण से वर्ग का क्षेत्रफल = d² ÷ 2।`),
    };
  }),
  tpl("mens-rect-change", "ar-mensuration", "ar-mensuration-2d", "HARD", 45, "mensuration.percent-change-area", (rng) => {
    const a = pick(rng, [10, 20, 25, 30, 40, 50]);
    const b = pick(rng, [10, 20, 25, 30, 40]);
    const sign = pick(rng, [[1, -1], [1, 1], [-1, -1]]);
    const net = r2(sign[0] * a + sign[1] * b + (sign[0] * a * sign[1] * b) / 100);
    const word = net >= 0 ? ["increase", "वृद्धि"] : ["decrease", "कमी"];
    const ans = Math.abs(net);
    if (ans === 0) return mathsRetry();
    return {
      stem: `The length of a rectangle is ${sign[0] > 0 ? "increased" : "decreased"} by ${a}% and its breadth is ${sign[1] > 0 ? "increased" : "decreased"} by ${b}%. What is the percent ${word[0]} in its area?`,
      stemHi: `एक आयत की लंबाई ${a}% ${sign[0] > 0 ? "बढ़ाई" : "घटाई"} जाती है और चौड़ाई ${b}% ${sign[1] > 0 ? "बढ़ाई" : "घटाई"} जाती है। क्षेत्रफल में कितने प्रतिशत ${word[1]} होगी?`,
      ...mcq(rng, ans, [{ v: Math.abs(sign[0] * a + sign[1] * b) || a, m: "ADDED_DIRECTLY", r: "Add the product term ab/100." }, { v: r2(Math.abs(sign[0] * a + sign[1] * b - (sign[0] * a * sign[1] * b) / 100)), m: "WRONG_SIGN", r: "Sign of the product term." }, { v: r2(ans + 2), m: "NEAR_MISS", r: "Slip." }], { unit: "%" }),
      ...ex(`Net = (${sign[0] * a}) + (${sign[1] * b}) + (${sign[0] * a} × ${sign[1] * b})/100 = ${net}%.`, `Use a + b + ab/100 with + for increase and − for decrease.`, `कुल = (${sign[0] * a}) + (${sign[1] * b}) + (${sign[0] * a} × ${sign[1] * b})/100 = ${net}%।`, `a + b + ab/100 लगाएँ; वृद्धि के लिए +, कमी के लिए −।`),
    };
  }),
  tpl("mens-circle-from-circ", "ar-mensuration", "ar-mensuration-2d", "MEDIUM", 40, "mensuration.circle-from-circumference", (rng) => {
    const r = pick(rng, [7, 14, 21, 28, 35, 42, 3.5, 10.5, 49]);
    const C = r2(2 * (22 / 7) * r);
    const area = r2((22 / 7) * r * r);
    return {
      stem: `The circumference of a circle is ${C} cm. What is its area? (Take π = 22/7)`,
      stemHi: `एक वृत्त की परिधि ${C} सेमी है। उसका क्षेत्रफल कितना है? (π = 22/7 लें)`,
      ...mcq(rng, area, [{ v: r2((22 / 7) * (2 * r) ** 2), m: "DIAMETER_AS_RADIUS", r: "Use the radius, not the diameter." }, { v: r2(2 * (22 / 7) * r * 2), m: "WRONG", r: "Wrong formula." }, near(r2(area + 22))], { unit: "cm²" }),
      ...ex(`2πr = ${C} → r = ${r}. Area = πr² = ${area} cm².`, `Find r = C × 7 ÷ 44, then πr².`, `2πr = ${C} → r = ${r}। क्षेत्रफल = πr² = ${area} सेमी²।`, `r = परिधि × 7 ÷ 44, फिर πr²।`),
    };
  }),
  tpl("mens-rhombus", "ar-mensuration", "ar-mensuration-2d", "EASY", 30, "mensuration.rhombus", (rng) => {
    const [a, b, c] = pick(rng, PY_TRIPLES);
    const d1 = 2 * a, d2 = 2 * b;
    const askSide = rng() < 0.4;
    const ans = askSide ? c : (d1 * d2) / 2;
    return {
      stem: `The diagonals of a rhombus are ${d1} cm and ${d2} cm. What is its ${askSide ? "side" : "area"}?`,
      stemHi: `एक समचतुर्भुज के विकर्ण ${d1} सेमी और ${d2} सेमी हैं। उसकी ${askSide ? "भुजा" : "क्षेत्रफल"} कितना है?`,
      ...mcq(rng, ans, askSide ? [{ v: Math.round(Math.sqrt(d1 * d1 + d2 * d2)), m: "FULL_DIAGONALS", r: "Use half diagonals." }, { v: (d1 + d2) / 2, m: "AVERAGE", r: "Use Pythagoras." }, near(c + 1)] : [{ v: d1 * d2, m: "FORGOT_HALF", r: "Area = ½ d1 d2." }, { v: 4 * c, m: "PERIMETER", r: "That is the perimeter." }, near(ans + 4)], { unit: askSide ? "cm" : "cm²" }),
      ...ex(askSide ? `Side = √(${a}² + ${b}²) = ${c} cm (half diagonals).` : `Area = ½ × ${d1} × ${d2} = ${ans} cm².`, askSide ? `Diagonals bisect at right angles: side = √((d1/2)² + (d2/2)²).` : `Rhombus area = ½ × d1 × d2.`, askSide ? `भुजा = √(${a}² + ${b}²) = ${c} सेमी।` : `क्षेत्रफल = ½ × ${d1} × ${d2} = ${ans} सेमी²।`, askSide ? `विकर्ण समकोण पर समद्विभाजित करते हैं: भुजा = √((d1/2)² + (d2/2)²)।` : `समचतुर्भुज का क्षेत्रफल = ½ × d1 × d2।`),
    };
  }),
  tpl("mens-trapezium", "ar-mensuration", "ar-mensuration-2d", "EASY", 30, "mensuration.trapezium", (rng) => {
    const a = randInt(rng, 4, 30), b = randInt(rng, 4, 30), h = randInt(rng, 2, 20);
    if (a === b || ((a + b) * h) % 2) return mathsRetry();
    const ans = ((a + b) * h) / 2;
    return {
      stem: `The parallel sides of a trapezium are ${a} cm and ${b} cm, and the distance between them is ${h} cm. What is its area?`,
      stemHi: `एक समलंब की समांतर भुजाएँ ${a} सेमी और ${b} सेमी हैं और उनके बीच की दूरी ${h} सेमी है। उसका क्षेत्रफल कितना है?`,
      ...mcq(rng, ans, [{ v: (a + b) * h, m: "FORGOT_HALF", r: "Area = ½ (a + b) h." }, { v: a * b * h, m: "WRONG", r: "Add the parallel sides." }, near(ans + h)], { unit: "cm²" }),
      ...ex(`Area = ½ × (${a} + ${b}) × ${h} = ${ans} cm².`, `Trapezium = average of parallel sides × height.`, `क्षेत्रफल = ½ × (${a} + ${b}) × ${h} = ${ans} सेमी²।`, `समलंब = समांतर भुजाओं का औसत × ऊँचाई।`),
    };
  }),

  // ───────── Probability ─────────
  tpl("prob-two-dice", "ar-probability", "ar-probability-basic", "MEDIUM", 40, "probability.two-dice-sum", (rng) => {
    const s = randInt(rng, 2, 12);
    const ways = 6 - Math.abs(7 - s);
    const g = gcd(ways, 36);
    const ans = `${ways / g}/${36 / g}`;
    return {
      stem: `Two dice are thrown together. What is the probability that the sum of the numbers is ${s}?`,
      stemHi: `दो पासे एक साथ फेंके जाते हैं। अंकों का योग ${s} आने की प्रायिकता क्या है?`,
      ...mcq(rng, ans, fracDistractors(ways, 36, [[ways, 12], [1, s], [ways + 1, 36], [Math.max(1, ways - 1), 36], [ways + 2, 36], [1, 4]])),
      ...ex(`Pairs with sum ${s}: ${ways}. Total = 36. P = ${ways}/36 = ${ans}.`, `Ways for sum s = 6 − |7 − s| (sum 7 has the most: 6).`, `योग ${s} वाले जोड़े: ${ways}। कुल = 36। P = ${ans}।`, `योग s के तरीके = 6 − |7 − s| (योग 7 के सबसे अधिक: 6)।`),
    };
  }, false),
  tpl("prob-coins", "ar-probability", "ar-probability-basic", "MEDIUM", 40, "probability.coins", (rng) => {
    const n = pick(rng, [2, 3, 4]);
    const k = randInt(rng, 0, n);
    const kind = pick(rng, ["exactly", "atleast"] as const);
    const C = (a: number, b: number) => { let r = 1; for (let i = 0; i < b; i++) r = (r * (a - i)) / (i + 1); return r; };
    let fav = 0;
    if (kind === "exactly") fav = C(n, k);
    else for (let i = Math.max(1, k); i <= n; i++) fav += C(n, i);
    const tot = 2 ** n;
    const g = gcd(fav, tot);
    const ans = `${fav / g}/${tot / g}`;
    const kk = kind === "exactly" ? k : Math.max(1, k);
    return {
      stem: `${n} coins are tossed together. What is the probability of getting ${kind === "exactly" ? `exactly ${k}` : `at least ${kk}`} head${(kind === "exactly" ? k : kk) === 1 ? "" : "s"}?`,
      stemHi: `${n} सिक्के एक साथ उछाले जाते हैं। ${kind === "exactly" ? `ठीक ${k}` : `कम से कम ${kk}`} चित आने की प्रायिकता क्या है?`,
      ...mcq(rng, ans, fracDistractors(fav, tot, [[fav, n * 2], [1, tot], [fav + 1, tot], [fav - 1, tot], [1, 2], [tot - fav, tot], [fav + 2, tot], [1, n]])),
      ...ex(`Total = 2^${n} = ${tot}. Favourable = ${fav}. P = ${ans}.`, `n coins → 2ⁿ outcomes; exactly k heads = nCk ways.`, `कुल = 2^${n} = ${tot}। अनुकूल = ${fav}। P = ${ans}।`, `n सिक्के → 2ⁿ परिणाम; ठीक k चित = nCk तरीके।`),
    };
  }, false),
  tpl("prob-cards", "ar-probability", "ar-probability-basic", "EASY", 30, "probability.cards", (rng) => {
    const items = [["a king", "एक बादशाह", 4], ["a red card", "एक लाल पत्ता", 26], ["a heart", "एक पान का पत्ता", 13], ["a face card", "एक तस्वीर वाला पत्ता (J, Q, K)", 12], ["a black king", "एक काला बादशाह", 2], ["the ace of spades", "हुकुम का इक्का", 1], ["a red face card", "एक लाल तस्वीर वाला पत्ता", 6], ["an ace", "एक इक्का", 4]] as const;
    const [en, hi, f] = pick(rng, items);
    const g = gcd(f, 52);
    const ans = `${f / g}/${52 / g}`;
    return {
      stem: `One card is drawn from a well-shuffled pack of 52 cards. What is the probability that it is ${en}?`,
      stemHi: `52 पत्तों की अच्छी तरह फेंटी गई गड्डी से एक पत्ता निकाला जाता है। उसके ${hi} होने की प्रायिकता क्या है?`,
      ...mcq(rng, ans, fracDistractors(f, 52, [[f, 13], [1, f === 1 ? 4 : f], [f + 1, 52], [f, 26], [1, 13]])),
      ...ex(`Favourable = ${f}, total = 52. P = ${f}/52 = ${ans}.`, `Pack: 4 suits × 13; 26 red, 26 black; 12 face cards; 4 of each rank.`, `अनुकूल = ${f}, कुल = 52। P = ${ans}।`, `गड्डी: 4 रंग × 13; 26 लाल, 26 काले; 12 तस्वीर वाले; हर अंक के 4।`),
    };
  }, false),
  tpl("prob-balls", "ar-probability", "ar-probability-basic", "EASY", 30, "probability.bag", (rng) => {
    const r = randInt(rng, 2, 12), b = randInt(rng, 2, 12), g0 = randInt(rng, 1, 10);
    const tot = r + b + g0;
    const which = pick(rng, [["red", "लाल", r], ["blue", "नीली", b], ["green", "हरी", g0]] as const);
    const g = gcd(which[2], tot);
    const ans = `${which[2] / g}/${tot / g}`;
        return {
      stem: `A bag has ${r} red, ${b} blue and ${g0} green balls. One ball is taken out at random. What is the probability that it is ${which[0]}?`,
      stemHi: `एक थैले में ${r} लाल, ${b} नीली और ${g0} हरी गेंदें हैं। एक गेंद यूँ ही निकाली जाती है। उसके ${which[1]} होने की प्रायिकता क्या है?`,
      ...mcq(rng, ans, fracDistractors(which[2], tot, [[tot - which[2], tot], [1, 3], [which[2], tot - which[2]], [which[2] + 1, tot], [Math.max(1, which[2] - 1), tot], [1, tot]])),
      ...ex(`Total = ${tot}. P = ${which[2]}/${tot} = ${ans}.`, `Probability = wanted ÷ total.`, `कुल = ${tot}। P = ${which[2]}/${tot} = ${ans}।`, `प्रायिकता = चाहिए ÷ कुल।`),
    };
  }, false),

  // ───────── Data (statistics) ─────────
  tpl("data-mmm", "ar-data", "ar-data-tables", "EASY", 40, "statistics.mean-median-mode", (rng) => {
    const n = pick(rng, [5, 7, 9]);
    const vals = Array.from({ length: n }, () => randInt(rng, 1, 20));
    const ask = pick(rng, ["median", "mode", "mean", "range"] as const);
    const sorted = [...vals].sort((a, b) => a - b);
    const counts = new Map<number, number>();
    vals.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
    const maxC = Math.max(...counts.values());
    const modes = [...counts.entries()].filter(([, c]) => c === maxC).map(([v]) => v);
    if (ask === "mode" && (maxC < 2 || modes.length > 1)) return mathsRetry();
    const mean = vals.reduce((s, v) => s + v, 0) / n;
    if (ask === "mean" && !isInt(mean * 10)) return mathsRetry();
    const ans = ask === "median" ? sorted[(n - 1) / 2] : ask === "mode" ? modes[0] : ask === "mean" ? r2(mean) : sorted[n - 1] - sorted[0];
    const hi = { median: "माध्यिका", mode: "बहुलक", mean: "माध्य (औसत)", range: "परिसर" }[ask];
    return {
      stem: `What is the ${ask === "mean" ? "mean (average)" : ask} of the data: ${vals.join(", ")}?`,
      stemHi: `आँकड़ों ${vals.join(", ")} का ${hi} क्या है?`,
      ...mcq(rng, ans, [{ v: vals[(n - 1) / 2], m: "NOT_SORTED", r: "Arrange in order first." }, { v: r2(mean + 1), m: "NEAR_MISS", r: "Slip." }, { v: sorted[n - 1], m: "LARGEST", r: "Largest value." }, { v: sorted[0] + 1 }]),
      ...ex(`In order: ${sorted.join(", ")}. ${ask === "median" ? `Middle value = ${ans}` : ask === "mode" ? `Most frequent = ${ans}` : ask === "mean" ? `Sum ${vals.reduce((s, v) => s + v, 0)} ÷ ${n} = ${ans}` : `Largest − smallest = ${sorted[n - 1]} − ${sorted[0]} = ${ans}`}.`, `Median: sort, take middle. Mode: most repeated. Range: max − min.`, `क्रम में: ${sorted.join(", ")}। उत्तर = ${ans}।`, `माध्यिका: क्रम में लगाकर बीच वाला। बहुलक: सबसे ज़्यादा बार। परिसर: सबसे बड़ा − सबसे छोटा।`),
    };
  }),
  tpl("data-table", "ar-data", "ar-data-tables", "MEDIUM", 60, "data.table-percent", (rng) => {
    const years = [2019, 2020, 2021, 2022, 2023];
    const base = randInt(rng, 10, 40) * 10;
    const vals = years.map(() => base + randInt(rng, -8, 12) * 10);
    const i = randInt(rng, 0, 3), j = randInt(rng, i + 1, 4);
    const ask = pick(rng, ["avg", "pct"] as const);
    const avg = vals.reduce((s, v) => s + v, 0) / 5;
    const pct = r2(((vals[j] - vals[i]) / vals[i]) * 100);
    if (ask === "pct" && (!isInt(pct * 4) || pct === 0)) return mathsRetry();
    const table = years.map((y, k) => `${y}: ${vals[k]}`).join("; ");
    const ans = ask === "avg" ? avg : Math.abs(pct);
    return {
      stem: `Bicycles made by a factory (in hundreds) — ${table}. ${ask === "avg" ? "What is the average production per year?" : `By what percent did production ${pct >= 0 ? "increase" : "decrease"} from ${years[i]} to ${years[j]}?`}`,
      stemHi: `एक कारखाने में बनी साइकिलें (सैकड़ों में) — ${table}। ${ask === "avg" ? "प्रति वर्ष औसत उत्पादन कितना है?" : `${years[i]} से ${years[j]} तक उत्पादन में कितने प्रतिशत ${pct >= 0 ? "वृद्धि" : "कमी"} हुई?`}`,
      ...mcq(rng, ans, ask === "avg" ? [{ v: r2(avg + 10), m: "NEAR_MISS", r: "Slip." }, { v: r2((vals[0] + vals[4]) / 2), m: "ENDS_ONLY", r: "Use all five years." }, { v: r2(avg - 6) }] : [{ v: r2(Math.abs((vals[j] - vals[i]) / vals[j]) * 100), m: "WRONG_BASE", r: "Divide by the earlier year." }, { v: Math.abs(vals[j] - vals[i]), m: "DIFFERENCE_ONLY", r: "Change to percent." }, { v: r2(Math.abs(pct) + 5) }], { unit: ask === "pct" ? "%" : "" }),
      ...ex(ask === "avg" ? `Sum = ${vals.reduce((s, v) => s + v, 0)}; average = ÷ 5 = ${avg}.` : `Change = ${vals[j]} − ${vals[i]} = ${vals[j] - vals[i]}. % = ${vals[j] - vals[i]} ÷ ${vals[i]} × 100 = ${pct}%.`, ask === "avg" ? `Add all, divide by number of years.` : `% change = change ÷ old value × 100.`, ask === "avg" ? `योग = ${vals.reduce((s, v) => s + v, 0)}; औसत = ${avg}।` : `बदलाव = ${vals[j] - vals[i]}। % = ${vals[j] - vals[i]} ÷ ${vals[i]} × 100 = ${pct}%।`, ask === "avg" ? `सब जोड़ें, वर्षों की संख्या से भाग दें।` : `% बदलाव = बदलाव ÷ पुराना मान × 100।`),
    };
  }),

  // ───────── Trigonometry ─────────
  tpl("trig-values", "ar-trigonometry", "ar-trigonometry-basic", "EASY", 35, "trigonometry.standard-values", (rng) => {
    const T: Record<string, Record<number, [number, string]>> = {
      sin: { 0: [0, "0"], 30: [0.5, "1/2"], 45: [Math.SQRT1_2, "1/√2"], 60: [Math.sqrt(3) / 2, "√3/2"], 90: [1, "1"] },
      cos: { 0: [1, "1"], 30: [Math.sqrt(3) / 2, "√3/2"], 45: [Math.SQRT1_2, "1/√2"], 60: [0.5, "1/2"], 90: [0, "0"] },
      tan: { 0: [0, "0"], 30: [1 / Math.sqrt(3), "1/√3"], 45: [1, "1"], 60: [Math.sqrt(3), "√3"] },
    };
    const exprs: Array<[string, number]> = [
      ["sin 30° + cos 60°", 1], ["sin² 45° + cos² 45°", 1], ["tan 45° + sin 90°", 2], ["2 sin 30° cos 60°", 0.5], ["sin 60° cos 30° + cos 60° sin 30°", 1],
      ["tan² 60° − 1", 2], ["cos 0° + sin 90°", 2], ["sin² 60°", 0.75], ["4 sin² 30°", 1], ["tan 30° × tan 60°", 1], ["cos² 30° − sin² 30°", 0.5], ["2 tan 45° + 3 sin 30°", 3.5], ["sec² 45° − tan² 45°", 1], ["sin 90° − cos 90°", 1], ["3 tan² 30°", 1],
    ];
    if (rng() < 0.5) {
      const fn = pick(rng, ["sin", "cos", "tan"] as const);
      const angs = Object.keys(T[fn]).map(Number);
      const a = pick(rng, angs);
      const ans = T[fn][a][1];
      const others = shuffle(rng, ["0", "1", "1/2", "√3/2", "1/√2", "√3", "1/√3", "2"].filter((x) => x !== ans)).slice(0, 3);
      return {
        stem: `What is the value of ${fn} ${a}°?`,
        stemHi: `${fn} ${a}° का मान क्या है?`,
        ...mcq(rng, ans, others.map((v) => ({ v }))),
        ...ex(`${fn} ${a}° = ${ans}.`, `sin: 0, 1/2, 1/√2, √3/2, 1 for 0°, 30°, 45°, 60°, 90° (√0/2, √1/2, √2/2, √3/2, √4/2); cos is the same list reversed.`, `${fn} ${a}° = ${ans}।`, `sin के मान 0°, 30°, 45°, 60°, 90° पर: √0/2, √1/2, √2/2, √3/2, √4/2; cos उल्टे क्रम में।`),
      };
    }
    const [e, v] = pick(rng, exprs);
    return {
      stem: `What is the value of ${e}?`,
      stemHi: `${e} का मान क्या है?`,
      ...mcq(rng, v, [{ v: v + 1 }, { v: v === 0.5 ? 1.5 : v / 2 || 3 }, { v: v + 0.5 }]),
      ...ex(`Put the standard values: ${e} = ${v}.`, `Learn the table for 0°, 30°, 45°, 60°, 90°; sin²θ + cos²θ = 1 and sec²θ − tan²θ = 1.`, `मानक मान रखें: ${e} = ${v}।`, `0°, 30°, 45°, 60°, 90° की तालिका याद रखें; sin²θ + cos²θ = 1 और sec²θ − tan²θ = 1।`),
    };
  }, false),
  tpl("trig-complement", "ar-trigonometry", "ar-trigonometry-basic", "MEDIUM", 35, "trigonometry.complementary", (rng) => {
    const a = randInt(rng, 10, 80);
    const kind = pick(rng, ["ratio", "product", "diff"] as const);
    const stem = kind === "ratio" ? `sin ${a}° ÷ cos ${90 - a}°` : kind === "product" ? `tan ${a}° × tan ${90 - a}°` : `sin² ${a}° + sin² ${90 - a}°`;
    const ans = 1;
    return {
      stem: `What is the value of ${stem}?`,
      stemHi: `${stem} का मान क्या है?`,
      ...mcq(rng, ans, [{ v: 0, m: "GUESS", r: "Use complementary angles." }, { v: 2 }, { v: "1/2" }]),
      ...ex(kind === "ratio" ? `cos ${90 - a}° = sin ${a}°, so the ratio = 1.` : kind === "product" ? `tan ${90 - a}° = cot ${a}° = 1/tan ${a}°, so the product = 1.` : `sin ${90 - a}° = cos ${a}°, so sin² + cos² = 1.`, `When the two angles add to 90°: sin ↔ cos, tan ↔ cot.`, kind === "ratio" ? `cos ${90 - a}° = sin ${a}°, इसलिए = 1।` : kind === "product" ? `tan ${90 - a}° = 1/tan ${a}°, इसलिए गुणनफल = 1।` : `sin ${90 - a}° = cos ${a}°, इसलिए sin² + cos² = 1।`, `जब दोनों कोणों का योग 90° हो: sin ↔ cos, tan ↔ cot।`),
    };
  }),

  // ───────── Number system ─────────
  tpl("ns-digit-reverse", "ma-number-system", "ma-divisibility", "MEDIUM", 50, "number.two-digit-reverse", (rng) => {
    const t = randInt(rng, 1, 8), u = randInt(rng, t + 1, 9);
    const n = 10 * t + u;
    const add = 9 * (u - t);
    const ask = pick(rng, ["number", "tens"] as const);
    return {
      stem: `The sum of the digits of a two-digit number is ${t + u}. If ${add} is added to the number, the digits are reversed. ${ask === "number" ? "What is the number?" : "What is the tens digit of the number?"}`,
      stemHi: `दो अंकों की एक संख्या के अंकों का योग ${t + u} है। संख्या में ${add} जोड़ने पर अंक उलट जाते हैं। ${ask === "number" ? "संख्या क्या है?" : "संख्या का दहाई का अंक क्या है?"}`,
      ...mcq(rng, ask === "number" ? n : t, ask === "number" ? [{ v: 10 * u + t, m: "REVERSED", r: "That is the reversed number." }, { v: n + 9 }, { v: n - 9 > 9 ? n - 9 : n + 18 }] : [{ v: u, m: "UNITS", r: "That is the units digit." }, { v: t + 1 }, { v: Math.max(0, t - 1) === t ? t + 2 : Math.max(0, t - 1) }]),
      ...ex(`Adding ${add} reverses digits → units − tens = ${add} ÷ 9 = ${u - t}. With sum ${t + u}: tens = ${t}, units = ${u}. Number = ${n}.`, `Reversing changes a number by 9 × (difference of digits).`, `${add} जोड़ने पर अंक उलटते हैं → इकाई − दहाई = ${add} ÷ 9 = ${u - t}। योग ${t + u} से: दहाई = ${t}, इकाई = ${u}। संख्या = ${n}।`, `अंक उलटने पर संख्या 9 × (अंकों का अंतर) से बदलती है।`),
    };
  }),
  tpl("ns-largest-divisible", "ma-number-system", "ma-lcm-hcf", "HARD", 50, "number.largest-divisible", (rng) => {
    const sets = [[12, 15, 18], [8, 12, 15], [6, 9, 15], [10, 12, 15], [16, 20, 24], [15, 25, 40], [18, 24, 30], [9, 12, 18], [6, 8, 10], [20, 25, 30]];
    const s = pick(rng, sets);
    const L = s.reduce((a, b) => lcm(a, b), 1);
    const digits = pick(rng, [3, 4, 5, 6]);
    const biggest = 10 ** digits - 1;
    const ans = biggest - (biggest % L);
    const small = rng() < 0.4;
    const smallest = Math.ceil(10 ** (digits - 1) / L) * L;
    const a2 = small ? smallest : ans;
    return {
      stem: `What is the ${small ? "smallest" : "greatest"} ${digits}-digit number exactly divisible by ${s.join(", ")}?`,
      stemHi: `${digits} अंकों की वह ${small ? "सबसे छोटी" : "सबसे बड़ी"} संख्या कौन सी है जो ${s.join(", ")} से पूरी तरह विभाज्य हो?`,
      ...mcq(rng, a2, [{ v: small ? smallest + L : ans - L, m: "NEXT_MULTIPLE", r: "Not the extreme one." }, { v: small ? 10 ** (digits - 1) : biggest, m: "NOT_DIVISIBLE", r: "This is not divisible." }, { v: small ? smallest + s[0] : ans - s[0] }]),
      ...ex(`LCM of ${s.join(", ")} = ${L}. ${small ? `${10 ** (digits - 1)} ÷ ${L} → round up → ${smallest}` : `${biggest} ÷ ${L} leaves ${biggest % L}; ${biggest} − ${biggest % L} = ${ans}`}.`, `Find LCM; ${small ? "smallest = LCM × (next whole number above 10^(d−1) ÷ LCM)" : "greatest = biggest d-digit number − remainder"}.`, `${s.join(", ")} का LCM = ${L}। उत्तर = ${a2}।`, `LCM निकालें; ${small ? "सबसे छोटी = अगला गुणज" : "सबसे बड़ी = सबसे बड़ी संख्या − शेषफल"}।`),
    };
  }),
  tpl("ns-hcf-remainders", "ma-number-system", "ma-lcm-hcf", "HARD", 50, "number.hcf-with-remainders", (rng) => {
    const h = randInt(rng, 7, 99);
    const m1 = randInt(rng, 5, 40), m2 = randInt(rng, 5, 40);
    if (gcd(m1, m2) !== 1 || m1 === m2) return mathsRetry();
    const r1 = randInt(rng, 1, Math.min(h - 1, 12)), r2v = randInt(rng, 1, Math.min(h - 1, 12));
    const a = h * m1 + r1, b = h * m2 + r2v;
    return {
      stem: `What is the greatest number that divides ${a} and ${b} leaving remainders ${r1} and ${r2v} respectively?`,
      stemHi: `वह सबसे बड़ी संख्या कौन सी है जिससे ${a} और ${b} को भाग देने पर क्रमशः ${r1} और ${r2v} शेष बचें?`,
      ...mcq(rng, h, [{ v: gcd(a, b) === h ? h + 1 : gcd(a, b), m: "IGNORED_REMAINDERS", r: "Subtract the remainders first." }, { v: h * 2, m: "MULTIPLE", r: "Too big: it must divide both." }, { v: Math.max(2, h - 1) }]),
      ...ex(`HCF(${a} − ${r1}, ${b} − ${r2v}) = HCF(${a - r1}, ${b - r2v}) = ${h}.`, `Subtract the remainders, then take the HCF.`, `HCF(${a - r1}, ${b - r2v}) = ${h}।`, `शेषफल घटाएँ, फिर HCF निकालें।`),
    };
  }),
  tpl("ns-unit-digit", "ma-number-system", "ma-divisibility", "MEDIUM", 35, "number.unit-digit-power", (rng) => {
    const base = randInt(rng, 12, 99);
    const p = randInt(rng, 11, 150);
    const u = base % 10;
    const cyc: number[] = [];
    let x = u;
    do { cyc.push(x); x = (x * u) % 10; } while (x !== cyc[0] && cyc.length < 4);
    const ans = cyc[(p - 1) % cyc.length];
    const opts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== ans);
    return {
      stem: `What is the unit digit of ${base}^${p}?`,
      stemHi: `${base}^${p} का इकाई अंक क्या है?`,
      ...mcq(rng, ans, shuffle(rng, opts).slice(0, 3).map((v) => ({ v }))),
      ...ex(`Unit digit of ${u}^n repeats: ${cyc.join(", ")} (cycle ${cyc.length}). ${p} ÷ ${cyc.length} leaves ${p % cyc.length || cyc.length} → ${ans}.`, `Only the last digit matters; powers repeat in a cycle of at most 4.`, `${u}^n का इकाई अंक दोहराता है: ${cyc.join(", ")}। ${p} ÷ ${cyc.length} का शेष ${p % cyc.length || cyc.length} → ${ans}।`, `केवल अंतिम अंक देखें; घात का चक्र अधिकतम 4 का होता है।`),
    };
  }),
  tpl("ns-missing-digit", "ma-number-system", "ma-divisibility", "MEDIUM", 40, "number.divisibility-missing-digit", (rng) => {
    const by = pick(rng, [3, 9, 11]);
    const len = randInt(rng, 4, 6);
    const digits = Array.from({ length: len }, (_, i) => (i === 0 ? randInt(rng, 1, 9) : randInt(rng, 0, 9)));
    const pos = randInt(rng, 1, len - 1);
    const ok: number[] = [];
    for (let d = 0; d <= 9; d++) {
      const ds = [...digits]; ds[pos] = d;
      const num = Number(ds.join(""));
      if (num % by === 0) ok.push(d);
    }
    if (ok.length !== 1 && !(by === 3 && ok.length > 0)) return mathsRetry();
    const ans = ok[0];
    const shown = digits.map((d, i) => (i === pos ? "*" : String(d))).join("");
    return {
      stem: `If the number ${shown} is divisible by ${by}, what is the ${by === 3 ? "smallest whole-number" : ""} value of * ?`.replace("  ", " "),
      stemHi: `यदि संख्या ${shown}, ${by} से विभाज्य है, तो * का ${by === 3 ? "सबसे छोटा" : ""} मान क्या है?`.replace("  ", " "),
      ...mcq(rng, ans, shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !ok.includes(d))).slice(0, 3).map((v) => ({ v }))),
      ...ex(by === 11 ? `(Sum of odd-place digits) − (sum of even-place digits) must be 0 or a multiple of 11 → * = ${ans}.` : `Sum of digits must be a multiple of ${by} → * = ${ans}.`, by === 11 ? `Rule of 11: alternate sum difference is 0, 11, 22…` : `Rule of ${by}: sum of digits divisible by ${by}.`, by === 11 ? `विषम स्थानों के अंकों का योग − सम स्थानों का योग = 0 या 11 का गुणज → * = ${ans}।` : `अंकों का योग ${by} का गुणज होना चाहिए → * = ${ans}।`, by === 11 ? `11 का नियम: एकांतर योगों का अंतर 0, 11, 22…` : `${by} का नियम: अंकों का योग ${by} से विभाज्य।`),
    };
  }),
  tpl("ns-lcm-remainder", "ma-number-system", "ma-lcm-hcf", "MEDIUM", 45, "number.lcm-plus-remainder", (rng) => {
    const sets = [[4, 6, 8], [6, 9, 12], [5, 6, 8], [8, 12, 16], [10, 12, 15], [6, 8, 12], [12, 15, 20], [9, 12, 15], [7, 14, 21], [6, 10, 15]];
    const s = pick(rng, sets);
    const L = s.reduce((a, b) => lcm(a, b), 1);
    const r = randInt(rng, 1, Math.min(...s) - 1);
    const ans = L + r;
    return {
      stem: `What is the smallest number which, when divided by ${s.join(", ")}, leaves a remainder of ${r} in each case?`,
      stemHi: `वह सबसे छोटी संख्या कौन सी है जिसे ${s.join(", ")} से भाग देने पर हर बार ${r} शेष बचे?`,
      ...mcq(rng, ans, [{ v: L, m: "FORGOT_REMAINDER", r: "Add the remainder." }, { v: L - r, m: "SUBTRACTED", r: "Add, don't subtract." }, { v: 2 * L + r, m: "NOT_SMALLEST", r: "Not the smallest." }]),
      ...ex(`LCM(${s.join(", ")}) = ${L}. Answer = ${L} + ${r} = ${ans}.`, `Same remainder r → LCM + r.`, `LCM = ${L}। उत्तर = ${L} + ${r} = ${ans}।`, `हर बार एक ही शेष r → LCM + r।`),
    };
  }),
  tpl("ns-factors-count", "ma-number-system", "ma-divisibility", "MEDIUM", 40, "number.count-factors", (rng) => {
    const primes = [2, 3, 5, 7];
    const p = shuffle(rng, primes).slice(0, 2);
    const a = randInt(rng, 1, 4), b = randInt(rng, 1, 3);
    const N = p[0] ** a * p[1] ** b;
    if (N > 2000) return mathsRetry();
    const ans = (a + 1) * (b + 1);
    return {
      stem: `How many factors (divisors) does ${N} have?`,
      stemHi: `${N} के कितने गुणनखंड (भाजक) हैं?`,
      ...mcq(rng, ans, [{ v: a * b, m: "NO_PLUS_ONE", r: "Add 1 to each power." }, { v: a + b, m: "ADDED_POWERS", r: "Multiply (power + 1)." }, { v: ans + 2 }]),
      ...ex(`${N} = ${p[0]}^${a} × ${p[1]}^${b}. Factors = (${a} + 1)(${b} + 1) = ${ans}.`, `Write as primes; multiply (each power + 1).`, `${N} = ${p[0]}^${a} × ${p[1]}^${b}। गुणनखंड = (${a} + 1)(${b} + 1) = ${ans}।`, `अभाज्य गुणनखंड करें; (हर घात + 1) का गुणा करें।`),
    };
  }),

  // ───────── Simplification ─────────
  tpl("simp-brackets", "ma-simplification", "ma-bodmas", "EASY", 40, "simplification.bodmas-brackets", (rng) => {
    const b = randInt(rng, 2, 12), q1 = randInt(rng, 2, 15), c = randInt(rng, 1, 15);
    const e = randInt(rng, 2, 12), q2 = randInt(rng, 3, 15), f = randInt(rng, 1, q2 - 1);
    const a = b * q1, d = e * q2;
    const ans = (q1 + c) * (q2 - f);
    return {
      stem: `Find the value of (${a} ÷ ${b} + ${c}) × (${d} ÷ ${e} − ${f}).`,
      stemHi: `(${a} ÷ ${b} + ${c}) × (${d} ÷ ${e} − ${f}) का मान ज्ञात कीजिए।`,
      ...mcq(rng, ans, [{ v: r2((a / (b + c)) * (d / (e - f || 1))), m: "LEFT_TO_RIGHT", r: "Division comes before addition (BODMAS)." }, { v: q1 + c + q2 - f, m: "ADDED_BRACKETS", r: "Multiply the brackets." }, near(ans + q1)]),
      ...ex(`First bracket = ${q1} + ${c} = ${q1 + c}. Second = ${q2} − ${f} = ${q2 - f}. Product = ${ans}.`, `Inside each bracket: ÷ first, then + or −; then multiply.`, `पहला कोष्ठक = ${q1 + c}। दूसरा = ${q2 - f}। गुणनफल = ${ans}।`, `हर कोष्ठक में पहले ÷, फिर + या −; फिर गुणा।`),
    };
  }),
  tpl("simp-squares-diff", "ma-simplification", "ma-bodmas", "MEDIUM", 35, "simplification.a2-b2", (rng) => {
    const a = randInt(rng, 30, 150), b = randInt(rng, 10, a - 5);
    const ans = a * a - b * b;
    return {
      stem: `Find the value of ${a}² − ${b}².`,
      stemHi: `${a}² − ${b}² का मान ज्ञात कीजिए।`,
      ...mcq(rng, ans, [{ v: (a - b) ** 2, m: "SQUARE_OF_DIFF", r: "a² − b² ≠ (a − b)²." }, { v: ans + 2 * b, m: "NEAR_MISS", r: "Slip." }, { v: ans - 10 }]),
      ...ex(`(${a} + ${b})(${a} − ${b}) = ${a + b} × ${a - b} = ${ans}.`, `a² − b² = (a + b)(a − b): no need to square big numbers.`, `(${a} + ${b})(${a} − ${b}) = ${a + b} × ${a - b} = ${ans}।`, `a² − b² = (a + b)(a − b): बड़ी संख्याओं का वर्ग करने की ज़रूरत नहीं।`),
    };
  }),
  tpl("simp-percent-sum", "ma-simplification", "ma-bodmas", "EASY", 35, "simplification.percent-sum", (rng) => {
    const x = pick(rng, [10, 20, 25, 40, 50, 75, 12.5, 30, 60]), y = randInt(rng, 2, 40) * 40;
    const z = pick(rng, [5, 10, 15, 20, 25, 50]), w = randInt(rng, 2, 40) * 20;
    const ans = r2((x * y) / 100 + (z * w) / 100);
    return {
      stem: `${x}% of ${y} + ${z}% of ${w} = ?`,
      stemHi: `${y} का ${x}% + ${w} का ${z}% = ?`,
      ...mcq(rng, ans, [{ v: r2(((x + z) * (y + w)) / 100), m: "COMBINED", r: "Work each part separately." }, { v: r2((x * w) / 100 + (z * y) / 100), m: "SWAPPED", r: "Matched the wrong numbers." }, near(ans + 5)]),
      ...ex(`${x}% of ${y} = ${r2((x * y) / 100)}; ${z}% of ${w} = ${r2((z * w) / 100)}; sum = ${ans}.`, `10% = move the decimal one place; 25% = ÷ 4; 12.5% = ÷ 8; 50% = ÷ 2.`, `${y} का ${x}% = ${r2((x * y) / 100)}; ${w} का ${z}% = ${r2((z * w) / 100)}; योग = ${ans}।`, `10% = दशमलव एक स्थान; 25% = ÷ 4; 12.5% = ÷ 8; 50% = ÷ 2।`),
    };
  }),
  tpl("simp-roots", "ma-simplification", "ma-bodmas", "EASY", 30, "simplification.roots", (rng) => {
    const a = randInt(rng, 4, 30), b = randInt(rng, 2, 25), c = randInt(rng, 2, 12);
    const kind = pick(rng, ["sq", "cube"] as const);
    const ans = kind === "sq" ? a + b : a + c;
    const stem = kind === "sq" ? `√${a * a} + √${b * b}` : `√${a * a} + ∛${c ** 3}`;
    return {
      stem: `${stem} = ?`,
      stemHi: `${stem} = ?`,
      ...mcq(rng, ans, [{ v: kind === "sq" ? Math.round(Math.sqrt(a * a + b * b)) : Math.round(Math.sqrt(a * a + c ** 3)), m: "ROOT_OF_SUM", r: "√a + √b ≠ √(a + b)." }, { v: ans + 1 }, { v: ans - 2 }]),
      ...ex(`${kind === "sq" ? `√${a * a} = ${a}, √${b * b} = ${b}` : `√${a * a} = ${a}, ∛${c ** 3} = ${c}`}; sum = ${ans}.`, `Learn squares up to 30 and cubes up to 12; a square ending in 6 comes from a number ending in 4 or 6.`, `योग = ${ans}।`, `30 तक के वर्ग और 12 तक के घन याद रखें।`),
    };
  }),
  tpl("simp-fraction-of", "ma-simplification", "ma-bodmas", "MEDIUM", 40, "simplification.fraction-of", (rng) => {
    const p = randInt(rng, 1, 4), q = pick(rng, [3, 5, 7, 9]);
    const r = randInt(rng, 1, 5), s = pick(rng, [4, 6, 8]);
    if (p >= q || r >= s || gcd(p, q) !== 1 || gcd(r, s) !== 1) return mathsRetry();
    const N = q * s * randInt(rng, 2, 20);
    const ans = (((N * p) / q) * r) / s;
    if (!isInt(ans)) return mathsRetry();
    return {
      stem: `What is ${r}/${s} of ${p}/${q} of ${N}?`,
      stemHi: `${N} के ${p}/${q} का ${r}/${s} कितना है?`,
      ...mcq(rng, ans, [{ v: (N * p) / q, m: "STOPPED_EARLY", r: "Apply both fractions." }, { v: r2((N * (p + r)) / (q + s)), m: "ADDED_FRACTIONS", r: "'of' means multiply." }, near(ans + 2)]),
      ...ex(`${N} × ${p}/${q} × ${r}/${s} = ${ans}.`, `'of' means multiply; cancel first to keep numbers small.`, `${N} × ${p}/${q} × ${r}/${s} = ${ans}।`, `'का' यानी गुणा; पहले काट लें ताकि संख्याएँ छोटी रहें।`),
    };
  }),
];

/** Marker thrown by a build that wants a new random draw (the generator retries with the next seed). */
export class RetryDraw extends Error {}
function mathsRetry(): never {
  throw new RetryDraw("retry");
}
function pctSalaryFallback(_rng: Rng): never {
  throw new RetryDraw("retry");
}
