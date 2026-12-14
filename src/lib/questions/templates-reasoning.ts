/**
 * More reasoning and mental-ability templates, modelled on real MP Police Constable questions.
 * Answers are computed in code (syllogisms and seating puzzles are solved by checking every possible case).
 * Explanations give the steps and a short trick, in English and Hindi.
 */
import { pick, randInt, shuffle, type Rng } from "../rng";
import { mcq, type TemplateDef } from "./templates";
import { tpl, ex, RetryDraw } from "./templates-maths";

const retry = (): never => {
  throw new RetryDraw("retry");
};
const A2Z = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** 1st, 2nd, 3rd, 4th, 11th, 21st … */
export function ord(n: number) {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${s}`;
}
const L = (i: number) => A2Z[((i % 26) + 26) % 26];
const P = (c: string) => A2Z.indexOf(c);
const MALES: Array<[string, string]> = [["Ravi", "रवि"], ["Amit", "अमित"], ["Suresh", "सुरेश"], ["Mohan", "मोहन"], ["Rakesh", "राकेश"], ["Vikas", "विकास"], ["Deepak", "दीपक"], ["Arjun", "अर्जुन"], ["Manoj", "मनोज"], ["Rahul", "राहुल"], ["Gopal", "गोपाल"], ["Kishan", "किशन"]];
const FEMALES: Array<[string, string]> = [["Sita", "सीता"], ["Priya", "प्रिया"], ["Neha", "नेहा"], ["Kavita", "कविता"], ["Anita", "अनीता"], ["Pooja", "पूजा"], ["Meena", "मीना"], ["Rekha", "रेखा"], ["Sunita", "सुनीता"], ["Asha", "आशा"], ["Geeta", "गीता"], ["Radha", "राधा"]];
const WORDS = ["POLICE", "THANA", "GUARD", "SAFETY", "LAWFUL", "DUTY", "BHOPAL", "RIVER", "PATROL", "CAMP", "MARCH", "BADGE", "INDORE", "UJJAIN", "REWA", "SAGAR", "CRIME", "JUDGE", "COURT", "BATON", "RADIO", "TRUCK", "PRISON", "SIREN", "UNIFORM", "CADET", "FORCE", "CLUE", "WITNESS", "OFFICER", "NATION", "STATE", "MOTHER", "FATHER", "SCHOOL", "PENCIL", "GARDEN", "MARKET", "TEMPLE", "WINTER"];

// ───────── Family relation solver (two links) ─────────
export type Rel = "father" | "mother" | "brother" | "sister" | "husband" | "wife" | "son" | "daughter";
const REL_KIND: Record<Rel, "parent" | "sibling" | "spouse" | "child"> = { father: "parent", mother: "parent", brother: "sibling", sister: "sibling", husband: "spouse", wife: "spouse", son: "child", daughter: "child" };
const REL_MALE: Record<Rel, boolean> = { father: true, mother: false, brother: true, sister: false, husband: true, wife: false, son: true, daughter: false };
const REL_HI: Record<Rel, string> = { father: "पिता", mother: "माता", brother: "भाई", sister: "बहन", husband: "पति", wife: "पत्नी", son: "पुत्र", daughter: "पुत्री" };

/** X r1 Y and Y r2 Z → what is X to Z? Returns [English, Hindi] or null when it is not fixed. */
export function compose(r1: Rel, r2: Rel): [string, string] | null {
  const k1 = REL_KIND[r1], k2 = REL_KIND[r2];
  const xm = REL_MALE[r1], ym = REL_MALE[r2];
  if (k1 === "spouse" && REL_MALE[r1] === ym) return null; // Y's gender clash
  if (k1 === "parent" && k2 === "sibling") return xm ? ["Father", "पिता"] : ["Mother", "माता"];
  if (k1 === "parent" && k2 === "parent") return xm ? (ym ? ["Grandfather (father's father)", "दादा"] : ["Grandfather (mother's father)", "नाना"]) : ym ? ["Grandmother (father's mother)", "दादी"] : ["Grandmother (mother's mother)", "नानी"];
  if (k1 === "parent" && k2 === "spouse") return xm ? ["Father-in-law", "ससुर"] : ["Mother-in-law", "सास"];
  if (k1 === "sibling" && k2 === "parent") return xm ? (ym ? ["Uncle (father's brother)", "चाचा/ताऊ"] : ["Uncle (mother's brother)", "मामा"]) : ym ? ["Aunt (father's sister)", "बुआ"] : ["Aunt (mother's sister)", "मौसी"];
  if (k1 === "sibling" && k2 === "sibling") return xm ? ["Brother", "भाई"] : ["Sister", "बहन"];
  if (k1 === "sibling" && k2 === "child") return xm ? ["Son", "पुत्र"] : ["Daughter", "पुत्री"];
  if (k1 === "spouse" && k2 === "parent") return xm ? ["Father", "पिता"] : ["Mother", "माता"];
  if (k1 === "spouse" && k2 === "sibling") return xm ? ["Brother-in-law (sister's husband)", "जीजा (बहनोई)"] : ["Sister-in-law (brother's wife)", "भाभी"];
  if (k1 === "spouse" && k2 === "child") return xm ? ["Son-in-law", "दामाद"] : ["Daughter-in-law", "बहू"];
  if (k1 === "child" && k2 === "parent") return xm ? ["Brother", "भाई"] : ["Sister", "बहन"];
  if (k1 === "child" && k2 === "child") return xm ? (ym ? ["Grandson (son's son)", "पोता"] : ["Grandson (daughter's son)", "नाती"]) : ym ? ["Granddaughter (son's daughter)", "पोती"] : ["Granddaughter (daughter's daughter)", "नातिन"];
  if (k1 === "child" && k2 === "sibling") return xm ? (ym ? ["Nephew (brother's son)", "भतीजा"] : ["Nephew (sister's son)", "भांजा"]) : ym ? ["Niece (brother's daughter)", "भतीजी"] : ["Niece (sister's daughter)", "भांजी"];
  if (k1 === "child" && k2 === "spouse") return xm ? ["Son", "पुत्र"] : ["Daughter", "पुत्री"];
  return null;
}
const ALL_REL_ANSWERS: Array<[string, string]> = [["Father", "पिता"], ["Mother", "माता"], ["Brother", "भाई"], ["Sister", "बहन"], ["Uncle (father's brother)", "चाचा/ताऊ"], ["Uncle (mother's brother)", "मामा"], ["Aunt (father's sister)", "बुआ"], ["Aunt (mother's sister)", "मौसी"], ["Grandfather (father's father)", "दादा"], ["Grandmother (father's mother)", "दादी"], ["Son", "पुत्र"], ["Daughter", "पुत्री"], ["Father-in-law", "ससुर"], ["Son-in-law", "दामाद"], ["Nephew (brother's son)", "भतीजा"], ["Niece (brother's daughter)", "भतीजी"], ["Grandson (son's son)", "पोता"], ["Cousin", "चचेरा भाई/बहन"]];

function relDistractors(rng: Rng, ans: [string, string]) {
  return shuffle(rng, ALL_REL_ANSWERS.filter(([e]) => e !== ans[0] && e.split(" ")[0] !== ans[0].split(" ")[0])).slice(0, 5).map(([v, hi]) => ({ v, hi, m: "RELATION_CHAIN", r: "Re-trace the chain one link at a time." }));
}

// ───────── Syllogism by checking every Venn case ─────────
export type Form = "all" | "some" | "no" | "somenot";
const REGIONS = 7; // bit0 = in X, bit1 = in Y, bit2 = in Z (region index 1..7)
function holds(model: number, f: Form, a: number, b: number): boolean {
  let inA = false, inAB = false, inAnotB = false;
  for (let r = 1; r <= REGIONS; r++) {
    if (!(model & (1 << (r - 1)))) continue;
    const ia = !!(r & (1 << a)), ib = !!(r & (1 << b));
    if (ia) inA = true;
    if (ia && ib) inAB = true;
    if (ia && !ib) inAnotB = true;
  }
  if (!inA) return false;
  if (f === "all") return !inAnotB;
  if (f === "some") return inAB;
  if (f === "no") return !inAB;
  return inAnotB;
}
function nonEmptyAll(model: number) {
  return [0, 1, 2].every((s) => { for (let r = 1; r <= 7; r++) if (model & (1 << (r - 1)) && r & (1 << s)) return true; return false; });
}
export function follows(prem: Array<[Form, number, number]>, concl: [Form, number, number]): boolean | null {
  let any = false;
  for (let m = 1; m < 128; m++) {
    if (!nonEmptyAll(m)) continue;
    if (!prem.every(([f, a, b]) => holds(m, f, a, b))) continue;
    any = true;
    if (!holds(m, ...concl)) return false;
  }
  return any ? true : null;
}
const NOUNS: Array<[string, string]> = [["pens", "कलम"], ["books", "किताबें"], ["chairs", "कुर्सियाँ"], ["tables", "मेज़ें"], ["dogs", "कुत्ते"], ["cats", "बिल्लियाँ"], ["cars", "कारें"], ["buses", "बसें"], ["flowers", "फूल"], ["trees", "पेड़"], ["boys", "लड़के"], ["students", "छात्र"], ["teachers", "शिक्षक"], ["doctors", "डॉक्टर"], ["rivers", "नदियाँ"], ["hills", "पहाड़ियाँ"], ["birds", "पक्षी"], ["stones", "पत्थर"], ["phones", "फ़ोन"], ["rings", "अँगूठियाँ"]];
function sayEn(f: Form, a: string, b: string) {
  return f === "all" ? `All ${a} are ${b}.` : f === "some" ? `Some ${a} are ${b}.` : f === "no" ? `No ${a} are ${b}.` : `Some ${a} are not ${b}.`;
}
function sayHi(f: Form, a: string, b: string) {
  return f === "all" ? `सभी ${a} ${b} हैं।` : f === "some" ? `कुछ ${a} ${b} हैं।` : f === "no" ? `कोई ${a} ${b} नहीं है।` : `कुछ ${a} ${b} नहीं हैं।`;
}

// ───────── Inequality chain ─────────
export type Sym = ">" | "≥" | "=" | "<" | "≤";
function relBetween(syms: Sym[], i: number, j: number): Sym | null {
  const seg = syms.slice(i, j);
  if (seg.every((s) => s === "=")) return "=";
  if (seg.every((s) => s === ">" || s === "≥" || s === "=")) return seg.includes(">") ? ">" : "≥";
  if (seg.every((s) => s === "<" || s === "≤" || s === "=")) return seg.includes("<") ? "<" : "≤";
  return null;
}
export function concl(syms: Sym[], i: number, j: number, c: Sym): boolean {
  const r = relBetween(syms, Math.min(i, j), Math.max(i, j));
  if (!r) return false;
  const flip: Record<Sym, Sym> = { ">": "<", "<": ">", "≥": "≤", "≤": "≥", "=": "=" };
  const rel = i < j ? r : flip[r];
  if (c === rel) return true;
  if (c === "≥") return rel === ">" || rel === "=";
  if (c === "≤") return rel === "<" || rel === "=";
  return false;
}

const FOUR_WAY = [["Only I follows", "केवल I अनुसरण करता है"], ["Only II follows", "केवल II अनुसरण करता है"], ["Both I and II follow", "I और II दोनों अनुसरण करते हैं"], ["Neither I nor II follows", "न I और न II अनुसरण करता है"]] as const;
function fourWay(a: boolean, b: boolean) {
  return a && b ? 2 : a ? 0 : b ? 1 : 3;
}
function fourWayMcq(rng: Rng, idx: number) {
  const ans = FOUR_WAY[idx];
  return mcq(rng, ans[0], FOUR_WAY.filter((_, i) => i !== idx).map(([v, hi]) => ({ v, hi })), { correctHi: ans[1] });
}

// ───────── Word lists for analogy and odd-one-out ─────────
const PAIRS: Record<string, Array<[string, string, string, string]>> = {
  "worker : tool": [["Carpenter", "बढ़ई", "Saw", "आरी"], ["Tailor", "दर्जी", "Needle", "सुई"], ["Farmer", "किसान", "Plough", "हल"], ["Doctor", "डॉक्टर", "Stethoscope", "स्टेथोस्कोप"], ["Painter", "चित्रकार", "Brush", "ब्रश"], ["Writer", "लेखक", "Pen", "कलम"], ["Barber", "नाई", "Razor", "उस्तरा"], ["Woodcutter", "लकड़हारा", "Axe", "कुल्हाड़ी"]],
  "animal : young one": [["Cow", "गाय", "Calf", "बछड़ा"], ["Dog", "कुत्ता", "Puppy", "पिल्ला"], ["Hen", "मुर्गी", "Chick", "चूज़ा"], ["Horse", "घोड़ा", "Foal", "बछेड़ा"], ["Lion", "शेर", "Cub", "शावक"], ["Frog", "मेंढक", "Tadpole", "टैडपोल"], ["Sheep", "भेड़", "Lamb", "मेमना"], ["Cat", "बिल्ली", "Kitten", "बिल्ली का बच्चा"]],
  "animal : home": [["Bird", "पक्षी", "Nest", "घोंसला"], ["Lion", "शेर", "Den", "माँद"], ["Bee", "मधुमक्खी", "Hive", "छत्ता"], ["Horse", "घोड़ा", "Stable", "अस्तबल"], ["Spider", "मकड़ी", "Web", "जाला"], ["Rabbit", "खरगोश", "Burrow", "बिल"], ["Dog", "कुत्ता", "Kennel", "कुत्ताघर"], ["Pig", "सूअर", "Sty", "बाड़ा"]],
  "worker : workplace": [["Doctor", "डॉक्टर", "Hospital", "अस्पताल"], ["Teacher", "शिक्षक", "School", "विद्यालय"], ["Judge", "न्यायाधीश", "Court", "न्यायालय"], ["Farmer", "किसान", "Field", "खेत"], ["Constable", "आरक्षक", "Police station", "थाना"], ["Actor", "अभिनेता", "Stage", "मंच"], ["Cook", "रसोइया", "Kitchen", "रसोई"], ["Sailor", "नाविक", "Ship", "जहाज़"]],
  "instrument : what it measures": [["Thermometer", "थर्मामीटर", "Temperature", "तापमान"], ["Barometer", "बैरोमीटर", "Air pressure", "वायुदाब"], ["Odometer", "ओडोमीटर", "Distance", "दूरी"], ["Hygrometer", "हाइग्रोमीटर", "Humidity", "आर्द्रता"], ["Ammeter", "एमीटर", "Electric current", "विद्युत धारा"], ["Seismograph", "सिस्मोग्राफ", "Earthquake", "भूकंप"], ["Clock", "घड़ी", "Time", "समय"], ["Speedometer", "स्पीडोमीटर", "Speed", "चाल"]],
  "word : opposite": [["Hot", "गर्म", "Cold", "ठंडा"], ["Rich", "अमीर", "Poor", "गरीब"], ["Day", "दिन", "Night", "रात"], ["Victory", "जीत", "Defeat", "हार"], ["Light", "प्रकाश", "Darkness", "अंधकार"], ["Friend", "मित्र", "Enemy", "शत्रु"], ["Truth", "सत्य", "Lie", "असत्य"], ["Ancient", "प्राचीन", "Modern", "आधुनिक"]],
  "part : whole": [["Page", "पन्ना", "Book", "किताब"], ["Petal", "पंखुड़ी", "Flower", "फूल"], ["Wheel", "पहिया", "Cart", "गाड़ी"], ["Leaf", "पत्ती", "Tree", "पेड़"], ["Finger", "उंगली", "Hand", "हाथ"], ["Room", "कमरा", "House", "घर"], ["Player", "खिलाड़ी", "Team", "टीम"], ["Soldier", "सैनिक", "Army", "सेना"]],
  "organ : work": [["Eye", "आँख", "Seeing", "देखना"], ["Ear", "कान", "Hearing", "सुनना"], ["Nose", "नाक", "Smelling", "सूँघना"], ["Tongue", "जीभ", "Tasting", "चखना"], ["Lungs", "फेफड़े", "Breathing", "साँस लेना"], ["Heart", "हृदय", "Pumping blood", "रक्त पंप करना"], ["Kidney", "गुर्दा", "Cleaning blood", "रक्त साफ़ करना"], ["Teeth", "दाँत", "Chewing", "चबाना"]],
};

// ───────── Odd one out: close groups (all four words come from the same field, as in real papers) ─────────
type W = [string, string];
type Odd = [string, string, string, string]; // English, Hindi, why it is different (EN), (HI)
const NEAR: Array<{ en: string; hi: string; members: W[]; odd: Odd[] }> = [
  { en: "noble (inert) gases", hi: "उत्कृष्ट (अक्रिय) गैसें", members: [["Helium", "हीलियम"], ["Neon", "नियॉन"], ["Argon", "आर्गन"], ["Krypton", "क्रिप्टॉन"], ["Xenon", "ज़ेनॉन"]], odd: [["Chlorine", "क्लोरीन", "it is a reactive gas (a halogen)", "यह क्रियाशील गैस (हैलोजन) है"], ["Nitrogen", "नाइट्रोजन", "it is not a noble gas", "यह उत्कृष्ट गैस नहीं है"], ["Oxygen", "ऑक्सीजन", "it is not a noble gas", "यह उत्कृष्ट गैस नहीं है"]] },
  { en: "diseases caused by lack of a vitamin", hi: "विटामिन की कमी से होने वाले रोग", members: [["Scurvy", "स्कर्वी"], ["Rickets", "रिकेट्स"], ["Night blindness", "रतौंधी"], ["Beriberi", "बेरी-बेरी"], ["Pellagra", "पेलाग्रा"]], odd: [["Typhoid", "टाइफ़ाइड", "it is caused by bacteria", "यह जीवाणु से होता है"], ["Malaria", "मलेरिया", "it is caused by a parasite (Plasmodium)", "यह परजीवी (प्लाज़्मोडियम) से होता है"], ["Cholera", "हैजा", "it is caused by bacteria", "यह जीवाणु से होता है"]] },
  { en: "diseases caused by viruses", hi: "विषाणु (वायरस) से होने वाले रोग", members: [["Polio", "पोलियो"], ["Measles", "खसरा"], ["Chickenpox", "छोटी माता (चिकनपॉक्स)"], ["Dengue", "डेंगू"], ["Rabies", "रेबीज़"]], odd: [["Tuberculosis", "क्षय रोग (टीबी)", "it is caused by bacteria", "यह जीवाणु से होता है"], ["Typhoid", "टाइफ़ाइड", "it is caused by bacteria", "यह जीवाणु से होता है"], ["Cholera", "हैजा", "it is caused by bacteria", "यह जीवाणु से होता है"]] },
  { en: "diseases caused by bacteria", hi: "जीवाणु से होने वाले रोग", members: [["Tuberculosis", "क्षय रोग (टीबी)"], ["Typhoid", "टाइफ़ाइड"], ["Cholera", "हैजा"], ["Tetanus", "टिटनेस"], ["Diphtheria", "डिप्थीरिया"]], odd: [["Polio", "पोलियो", "it is caused by a virus", "यह विषाणु से होता है"], ["Measles", "खसरा", "it is caused by a virus", "यह विषाणु से होता है"], ["Malaria", "मलेरिया", "it is caused by a parasite (Plasmodium)", "यह परजीवी (प्लाज़्मोडियम) से होता है"]] },
  { en: "branches of science", hi: "विज्ञान की शाखाएँ", members: [["Zoology", "प्राणी विज्ञान"], ["Botany", "वनस्पति विज्ञान"], ["Entomology", "कीट विज्ञान"], ["Mycology", "कवक विज्ञान"], ["Ornithology", "पक्षी विज्ञान"]], odd: [["Astrology", "ज्योतिष", "it is not a science", "यह विज्ञान नहीं है"]] },
  { en: "birds that cannot fly", hi: "न उड़ने वाले पक्षी", members: [["Ostrich", "शुतुरमुर्ग"], ["Emu", "एमू"], ["Penguin", "पेंगुइन"], ["Kiwi", "कीवी"]], odd: [["Eagle", "चील", "it can fly", "यह उड़ सकती है"], ["Sparrow", "गौरैया", "it can fly", "यह उड़ सकती है"], ["Parrot", "तोता", "it can fly", "यह उड़ सकता है"]] },
  { en: "mammals that live in water", hi: "पानी में रहने वाले स्तनधारी", members: [["Whale", "व्हेल"], ["Dolphin", "डॉल्फ़िन"], ["Seal", "सील"], ["Walrus", "वालरस"]], odd: [["Shark", "शार्क", "it is a fish, not a mammal", "यह मछली है, स्तनधारी नहीं"], ["Rohu", "रोहू", "it is a fish, not a mammal", "यह मछली है, स्तनधारी नहीं"]] },
  { en: "insects (six legs)", hi: "कीट (छह पैर)", members: [["Ant", "चींटी"], ["Bee", "मधुमक्खी"], ["Mosquito", "मच्छर"], ["Housefly", "मक्खी"], ["Butterfly", "तितली"]], odd: [["Spider", "मकड़ी", "it has eight legs; it is not an insect", "इसके आठ पैर हैं; यह कीट नहीं है"], ["Scorpion", "बिच्छू", "it has eight legs; it is not an insect", "इसके आठ पैर हैं; यह कीट नहीं है"]] },
  { en: "amphibians", hi: "उभयचर", members: [["Frog", "मेंढक"], ["Toad", "टोड"], ["Salamander", "सैलामैंडर"]], odd: [["Lizard", "छिपकली", "it is a reptile", "यह सरीसृप है"], ["Crocodile", "मगरमच्छ", "it is a reptile", "यह सरीसृप है"], ["Snake", "साँप", "it is a reptile", "यह सरीसृप है"]] },
  { en: "reptiles", hi: "सरीसृप", members: [["Snake", "साँप"], ["Lizard", "छिपकली"], ["Crocodile", "मगरमच्छ"], ["Tortoise", "कछुआ"]], odd: [["Frog", "मेंढक", "it is an amphibian", "यह उभयचर है"], ["Toad", "टोड", "it is an amphibian", "यह उभयचर है"]] },
  { en: "kharif (rainy season) crops", hi: "खरीफ़ (वर्षा ऋतु) की फ़सलें", members: [["Rice", "धान"], ["Maize", "मक्का"], ["Cotton", "कपास"], ["Soybean", "सोयाबीन"], ["Jowar", "ज्वार"]], odd: [["Wheat", "गेहूँ", "it is a rabi (winter) crop", "यह रबी (शीत ऋतु) की फ़सल है"], ["Gram", "चना", "it is a rabi (winter) crop", "यह रबी (शीत ऋतु) की फ़सल है"], ["Mustard", "सरसों", "it is a rabi (winter) crop", "यह रबी (शीत ऋतु) की फ़सल है"]] },
  { en: "rabi (winter) crops", hi: "रबी (शीत ऋतु) की फ़सलें", members: [["Wheat", "गेहूँ"], ["Gram", "चना"], ["Mustard", "सरसों"], ["Barley", "जौ"], ["Pea", "मटर"]], odd: [["Rice", "धान", "it is a kharif (rainy season) crop", "यह खरीफ़ (वर्षा ऋतु) की फ़सल है"], ["Cotton", "कपास", "it is a kharif (rainy season) crop", "यह खरीफ़ (वर्षा ऋतु) की फ़सल है"], ["Soybean", "सोयाबीन", "it is a kharif (rainy season) crop", "यह खरीफ़ (वर्षा ऋतु) की फ़सल है"]] },
  { en: "solid (3-D) shapes", hi: "ठोस (त्रिविमीय) आकृतियाँ", members: [["Cube", "घन"], ["Sphere", "गोला"], ["Cone", "शंकु"], ["Cylinder", "बेलन"]], odd: [["Square", "वर्ग", "it is a flat (2-D) shape", "यह समतल (द्विविमीय) आकृति है"], ["Circle", "वृत्त", "it is a flat (2-D) shape", "यह समतल (द्विविमीय) आकृति है"], ["Triangle", "त्रिभुज", "it is a flat (2-D) shape", "यह समतल (द्विविमीय) आकृति है"]] },
  { en: "flat (2-D) shapes", hi: "समतल (द्विविमीय) आकृतियाँ", members: [["Square", "वर्ग"], ["Circle", "वृत्त"], ["Triangle", "त्रिभुज"], ["Rectangle", "आयत"]], odd: [["Cube", "घन", "it is a solid (3-D) shape", "यह ठोस (त्रिविमीय) आकृति है"], ["Sphere", "गोला", "it is a solid (3-D) shape", "यह ठोस (त्रिविमीय) आकृति है"]] },
  { en: "computer input devices", hi: "कंप्यूटर के इनपुट उपकरण", members: [["Keyboard", "कीबोर्ड"], ["Mouse", "माउस"], ["Scanner", "स्कैनर"], ["Microphone", "माइक्रोफ़ोन"]], odd: [["Printer", "प्रिंटर", "it is an output device", "यह आउटपुट उपकरण है"], ["Monitor", "मॉनिटर", "it is an output device", "यह आउटपुट उपकरण है"], ["Speaker", "स्पीकर", "it is an output device", "यह आउटपुट उपकरण है"]] },
  { en: "computer output devices", hi: "कंप्यूटर के आउटपुट उपकरण", members: [["Printer", "प्रिंटर"], ["Monitor", "मॉनिटर"], ["Speaker", "स्पीकर"], ["Projector", "प्रोजेक्टर"]], odd: [["Keyboard", "कीबोर्ड", "it is an input device", "यह इनपुट उपकरण है"], ["Mouse", "माउस", "it is an input device", "यह इनपुट उपकरण है"], ["Scanner", "स्कैनर", "it is an input device", "यह इनपुट उपकरण है"]] },
  { en: "alloys (mixtures of metals)", hi: "मिश्र धातुएँ", members: [["Brass", "पीतल"], ["Bronze", "कांसा"], ["Steel", "स्टील"], ["Solder", "सोल्डर (टाँका)"]], odd: [["Copper", "तांबा", "it is a pure metal (an element)", "यह शुद्ध धातु (तत्व) है"], ["Iron", "लोहा", "it is a pure metal (an element)", "यह शुद्ध धातु (तत्व) है"], ["Zinc", "जस्ता", "it is a pure metal (an element)", "यह शुद्ध धातु (तत्व) है"]] },
  { en: "pure metals (elements)", hi: "शुद्ध धातुएँ (तत्व)", members: [["Iron", "लोहा"], ["Copper", "तांबा"], ["Zinc", "जस्ता"], ["Aluminium", "एल्युमिनियम"], ["Silver", "चाँदी"]], odd: [["Brass", "पीतल", "it is an alloy (copper + zinc)", "यह मिश्र धातु (तांबा + जस्ता) है"], ["Bronze", "कांसा", "it is an alloy (copper + tin)", "यह मिश्र धातु (तांबा + टिन) है"], ["Steel", "स्टील", "it is an alloy (mainly iron + carbon)", "यह मिश्र धातु (मुख्यतः लोहा + कार्बन) है"]] },
  { en: "mountain ranges", hi: "पर्वत श्रेणियाँ", members: [["Vindhya", "विंध्याचल"], ["Satpura", "सतपुड़ा"], ["Aravalli", "अरावली"], ["Himalaya", "हिमालय"]], odd: [["Narmada", "नर्मदा", "it is a river", "यह नदी है"], ["Chambal", "चंबल", "it is a river", "यह नदी है"]] },
  { en: "rivers that flow west into the Arabian Sea", hi: "पश्चिम की ओर अरब सागर में बहने वाली नदियाँ", members: [["Narmada", "नर्मदा"], ["Tapti", "ताप्ती"], ["Mahi", "माही"], ["Sabarmati", "साबरमती"]], odd: [["Son", "सोन", "it flows east (it joins the Ganga)", "यह पूर्व की ओर बहती है (गंगा में मिलती है)"], ["Godavari", "गोदावरी", "it flows east into the Bay of Bengal", "यह पूर्व की ओर बंगाल की खाड़ी में बहती है"], ["Mahanadi", "महानदी", "it flows east into the Bay of Bengal", "यह पूर्व की ओर बंगाल की खाड़ी में बहती है"]] },
  { en: "tiger reserves of Madhya Pradesh", hi: "मध्य प्रदेश के टाइगर रिज़र्व", members: [["Kanha", "कान्हा"], ["Pench", "पेंच"], ["Bandhavgarh", "बांधवगढ़"], ["Panna", "पन्ना"], ["Sanjay-Dubri", "संजय-दुबरी"]], odd: [["Jim Corbett", "जिम कॉर्बेट", "it is in Uttarakhand", "यह उत्तराखंड में है"], ["Ranthambore", "रणथंभौर", "it is in Rajasthan", "यह राजस्थान में है"], ["Tadoba", "ताडोबा", "it is in Maharashtra", "यह महाराष्ट्र में है"]] },
  { en: "cities of Madhya Pradesh", hi: "मध्य प्रदेश के शहर", members: [["Indore", "इंदौर"], ["Ujjain", "उज्जैन"], ["Gwalior", "ग्वालियर"], ["Jabalpur", "जबलपुर"], ["Sagar", "सागर"], ["Rewa", "रीवा"]], odd: [["Kota", "कोटा", "it is in Rajasthan", "यह राजस्थान में है"], ["Jhansi", "झाँसी", "it is in Uttar Pradesh", "यह उत्तर प्रदेश में है"], ["Nagpur", "नागपुर", "it is in Maharashtra", "यह महाराष्ट्र में है"], ["Raipur", "रायपुर", "it is in Chhattisgarh", "यह छत्तीसगढ़ में है"]] },
  { en: "tribes of Madhya Pradesh", hi: "मध्य प्रदेश की जनजातियाँ", members: [["Gond", "गोंड"], ["Bhil", "भील"], ["Baiga", "बैगा"], ["Korku", "कोरकू"], ["Sahariya", "सहरिया"]], odd: [["Toda", "टोडा", "it is a tribe of Tamil Nadu (Nilgiri hills)", "यह तमिलनाडु (नीलगिरि) की जनजाति है"], ["Khasi", "खासी", "it is a tribe of Meghalaya", "यह मेघालय की जनजाति है"]] },
  { en: "Indian classical dances", hi: "भारतीय शास्त्रीय नृत्य", members: [["Kathak", "कथक"], ["Bharatanatyam", "भरतनाट्यम"], ["Odissi", "ओडिसी"], ["Kuchipudi", "कुचिपुड़ी"], ["Manipuri", "मणिपुरी"]], odd: [["Garba", "गरबा", "it is a folk dance of Gujarat", "यह गुजरात का लोकनृत्य है"], ["Bhangra", "भांगड़ा", "it is a folk dance of Punjab", "यह पंजाब का लोकनृत्य है"], ["Bihu", "बिहू", "it is a folk dance of Assam", "यह असम का लोकनृत्य है"]] },
  { en: "string instruments", hi: "तार वाले वाद्य", members: [["Sitar", "सितार"], ["Veena", "वीणा"], ["Sarangi", "सारंगी"], ["Violin", "वायलिन"], ["Sarod", "सरोद"]], odd: [["Tabla", "तबला", "it is a drum (percussion)", "यह ताल वाद्य है"], ["Flute", "बाँसुरी", "it is a wind instrument", "यह फूँक से बजने वाला वाद्य है"], ["Dholak", "ढोलक", "it is a drum (percussion)", "यह ताल वाद्य है"]] },
  { en: "wind instruments (played by blowing)", hi: "फूँक से बजने वाले वाद्य", members: [["Flute", "बाँसुरी"], ["Shehnai", "शहनाई"], ["Trumpet", "तुरही"], ["Saxophone", "सैक्सोफ़ोन"]], odd: [["Sitar", "सितार", "it is a string instrument", "यह तार वाला वाद्य है"], ["Tabla", "तबला", "it is a drum (percussion)", "यह ताल वाद्य है"], ["Veena", "वीणा", "it is a string instrument", "यह तार वाला वाद्य है"]] },
  { en: "gas giant planets", hi: "गैसीय विशाल ग्रह", members: [["Jupiter", "बृहस्पति"], ["Saturn", "शनि"], ["Uranus", "अरुण"], ["Neptune", "वरुण"]], odd: [["Mars", "मंगल", "it is a rocky planet", "यह चट्टानी ग्रह है"], ["Venus", "शुक्र", "it is a rocky planet", "यह चट्टानी ग्रह है"], ["Earth", "पृथ्वी", "it is a rocky planet", "यह चट्टानी ग्रह है"]] },
  { en: "rocky planets", hi: "चट्टानी ग्रह", members: [["Mercury", "बुध"], ["Venus", "शुक्र"], ["Earth", "पृथ्वी"], ["Mars", "मंगल"]], odd: [["Jupiter", "बृहस्पति", "it is a gas giant", "यह गैसीय विशाल ग्रह है"], ["Saturn", "शनि", "it is a gas giant", "यह गैसीय विशाल ग्रह है"]] },
  { en: "parts of the eye", hi: "आँख के भाग", members: [["Pupil", "पुतली"], ["Iris", "आइरिस (परितारिका)"], ["Cornea", "कॉर्निया"], ["Retina", "रेटिना"], ["Lens", "लेंस"]], odd: [["Medulla", "मेडुला", "it is a part of the brain", "यह मस्तिष्क का भाग है"], ["Cochlea", "कॉक्लिया", "it is a part of the ear", "यह कान का भाग है"]] },
  { en: "plant-eating animals (herbivores)", hi: "शाकाहारी जंतु", members: [["Cow", "गाय"], ["Goat", "बकरी"], ["Deer", "हिरण"], ["Elephant", "हाथी"], ["Rabbit", "खरगोश"]], odd: [["Tiger", "बाघ", "it eats flesh (carnivore)", "यह मांसाहारी है"], ["Lion", "शेर", "it eats flesh (carnivore)", "यह मांसाहारी है"], ["Wolf", "भेड़िया", "it eats flesh (carnivore)", "यह मांसाहारी है"]] },
  { en: "units of mass", hi: "द्रव्यमान की इकाइयाँ", members: [["Gram", "ग्राम"], ["Kilogram", "किलोग्राम"], ["Quintal", "क्विंटल"], ["Tonne", "टन"]], odd: [["Litre", "लीटर", "it measures volume", "यह आयतन की इकाई है"], ["Metre", "मीटर", "it measures length", "यह लंबाई की इकाई है"]] },
  { en: "units of length", hi: "लंबाई की इकाइयाँ", members: [["Metre", "मीटर"], ["Kilometre", "किलोमीटर"], ["Centimetre", "सेंटीमीटर"], ["Inch", "इंच"], ["Mile", "मील"]], odd: [["Kilogram", "किलोग्राम", "it measures mass", "यह द्रव्यमान की इकाई है"], ["Litre", "लीटर", "it measures volume", "यह आयतन की इकाई है"], ["Second", "सेकंड", "it measures time", "यह समय की इकाई है"]] },
  { en: "roots we eat", hi: "खाई जाने वाली जड़ें", members: [["Carrot", "गाजर"], ["Radish", "मूली"], ["Beetroot", "चुकंदर"], ["Turnip", "शलजम"]], odd: [["Potato", "आलू", "it is a stem (tuber), not a root", "यह तना (कंद) है, जड़ नहीं"], ["Ginger", "अदरक", "it is a stem (rhizome), not a root", "यह तना (प्रकंद) है, जड़ नहीं"]] },
  { en: "oceans", hi: "महासागर", members: [["Pacific Ocean", "प्रशांत महासागर"], ["Atlantic Ocean", "अटलांटिक महासागर"], ["Indian Ocean", "हिंद महासागर"], ["Arctic Ocean", "आर्कटिक महासागर"]], odd: [["Arabian Sea", "अरब सागर", "it is a sea, not an ocean", "यह सागर है, महासागर नहीं"], ["Caspian Sea", "कैस्पियन सागर", "it is a sea (a lake), not an ocean", "यह सागर (झील) है, महासागर नहीं"]] },
  { en: "continents", hi: "महाद्वीप", members: [["Asia", "एशिया"], ["Africa", "अफ़्रीका"], ["Europe", "यूरोप"], ["South America", "दक्षिण अमेरिका"], ["Antarctica", "अंटार्कटिका"]], odd: [["India", "भारत", "it is a country", "यह देश है"], ["Brazil", "ब्राज़ील", "it is a country", "यह देश है"], ["Greenland", "ग्रीनलैंड", "it is an island", "यह द्वीप है"]] },
  { en: "countries that share a land border with India", hi: "भारत से स्थल सीमा वाले देश", members: [["Nepal", "नेपाल"], ["Bhutan", "भूटान"], ["Bangladesh", "बांग्लादेश"], ["Myanmar", "म्यांमार"], ["Pakistan", "पाकिस्तान"], ["China", "चीन"]], odd: [["Japan", "जापान", "it has no land border with India", "इसकी भारत से कोई स्थल सीमा नहीं है"], ["Iran", "ईरान", "it has no land border with India", "इसकी भारत से कोई स्थल सीमा नहीं है"], ["Kazakhstan", "कज़ाख़स्तान", "it has no land border with India", "इसकी भारत से कोई स्थल सीमा नहीं है"]] },
  { en: "sense organs", hi: "ज्ञानेंद्रियाँ", members: [["Eye", "आँख"], ["Ear", "कान"], ["Nose", "नाक"], ["Tongue", "जीभ"], ["Skin", "त्वचा"]], odd: [["Heart", "हृदय", "it is not a sense organ", "यह ज्ञानेंद्रिय नहीं है"], ["Liver", "यकृत", "it is not a sense organ", "यह ज्ञानेंद्रिय नहीं है"], ["Kidney", "गुर्दा", "it is not a sense organ", "यह ज्ञानेंद्रिय नहीं है"]] },
  { en: "renewable sources of energy", hi: "नवीकरणीय ऊर्जा स्रोत", members: [["Solar energy", "सौर ऊर्जा"], ["Wind energy", "पवन ऊर्जा"], ["Tidal energy", "ज्वारीय ऊर्जा"], ["Geothermal energy", "भूतापीय ऊर्जा"]], odd: [["Coal", "कोयला", "it is a fossil fuel that will run out", "यह जीवाश्म ईंधन है जो खत्म हो जाएगा"], ["Petroleum", "पेट्रोलियम", "it is a fossil fuel that will run out", "यह जीवाश्म ईंधन है जो खत्म हो जाएगा"], ["Natural gas", "प्राकृतिक गैस", "it is a fossil fuel that will run out", "यह जीवाश्म ईंधन है जो खत्म हो जाएगा"]] },
];

const DIRS8 = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"];
const DIRS8_HI = ["उत्तर", "उत्तर-पूर्व", "पूर्व", "दक्षिण-पूर्व", "दक्षिण", "दक्षिण-पश्चिम", "पश्चिम", "उत्तर-पश्चिम"];
const PY = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25], [15, 20, 25]];

export const REASONING_TEMPLATES: TemplateDef[] = [
  // ───────── Coding–decoding ─────────
  tpl("coding-pattern", "rsn-coding", "rsn-coding-letter-shift", "MEDIUM", 45, "coding.letter-pattern", (rng) => {
    const kind = pick(rng, ["shift", "reverse", "opposite", "reverse-shift"] as const);
    const k = pick(rng, [1, 2, 3, -1, -2]);
    const [w1, w2] = shuffle(rng, WORDS.filter((w) => w.length >= 4 && w.length <= 6)).slice(0, 2);
    const enc = (w: string) => {
      if (kind === "shift") return [...w].map((c) => L(P(c) + k)).join("");
      if (kind === "reverse") return [...w].reverse().join("");
      if (kind === "opposite") return [...w].map((c) => L(25 - P(c))).join("");
      return [...w].reverse().map((c) => L(P(c) + k)).join("");
    };
    const c1 = enc(w1), ans = enc(w2);
    if (c1 === w1) return retry();
    const why = { shift: [`each letter moves ${k > 0 ? "+" : ""}${k}`, `हर अक्षर ${k > 0 ? "+" : ""}${k} खिसकता है`], reverse: ["the word is written backwards", "शब्द उल्टा लिखा गया है"], opposite: ["each letter is replaced by its opposite letter (A↔Z, B↔Y…)", "हर अक्षर अपने विपरीत अक्षर से बदला गया है (A↔Z, B↔Y…)"], "reverse-shift": [`the word is written backwards and each letter moves ${k > 0 ? "+" : ""}${k}`, `शब्द उल्टा लिखकर हर अक्षर ${k > 0 ? "+" : ""}${k} खिसकाया गया है`] }[kind];
    return {
      stem: `In a certain code, ${w1} is written as ${c1}. How is ${w2} written in that code?`,
      stemHi: `किसी कूट भाषा में ${w1} को ${c1} लिखा जाता है। उसी भाषा में ${w2} को कैसे लिखा जाएगा?`,
      ...mcq(rng, ans, [{ v: [...ans].reverse().join(""), m: "REVERSED", r: "Order of letters is off." }, { v: [...w2].map((c) => L(P(c) + 1)).join(""), m: "WRONG_RULE", r: "Check the rule on every letter." }]),
      ...ex(`Here ${why[0]}: ${w1} → ${c1}. Same for ${w2} → ${ans}.`, `Check the first and last letters of the example first; opposite pairs add up to 27 (A=1, Z=26).`, `यहाँ ${why[1]}: ${w1} → ${c1}। इसी तरह ${w2} → ${ans}।`, `पहले उदाहरण के पहले और आखिरी अक्षर जाँचें; विपरीत अक्षरों का योग 27 होता है (A=1, Z=26)।`),
    };
  }, false),
  tpl("coding-position-number", "rsn-coding", "rsn-coding-number", "MEDIUM", 45, "coding.letter-to-number", (rng) => {
    const kind = pick(rng, ["sum", "reverse-pos", "product-len", "sum-plus"] as const);
    const [w1, w2] = shuffle(rng, WORDS.filter((w) => w.length <= 6)).slice(0, 2);
    const pos = (c: string) => P(c) + 1;
    const val = (w: string): number => kind === "sum" ? [...w].reduce((s, c) => s + pos(c), 0) : kind === "reverse-pos" ? [...w].reduce((s, c) => s + (27 - pos(c)), 0) : kind === "product-len" ? [...w].reduce((s, c) => s + pos(c), 0) * w.length : [...w].reduce((s, c) => s + pos(c) + 1, 0);
    const v1 = val(w1), ans = val(w2);
    const rule = { sum: ["sum of letter positions (A=1 … Z=26)", "अक्षरों की स्थिति का योग (A=1 … Z=26)"], "reverse-pos": ["sum of reverse positions (Z=1 … A=26)", "उल्टी स्थिति का योग (Z=1 … A=26)"], "product-len": ["sum of positions × number of letters", "स्थितियों का योग × अक्षरों की संख्या"], "sum-plus": ["sum of (position + 1) for each letter", "हर अक्षर की (स्थिति + 1) का योग"] }[kind];
    return {
      stem: `If ${w1} is coded as ${v1}, then how will ${w2} be coded?`,
      stemHi: `यदि ${w1} को ${v1} लिखा जाता है, तो ${w2} को कैसे लिखा जाएगा?`,
      ...mcq(rng, ans, [{ v: [...w2].reduce((s, c) => s + pos(c), 0) + (kind === "sum" ? w2.length : 0), m: "WRONG_RULE", r: "Rule misread." }, { v: ans + 2 }, { v: ans - 3 }]),
      ...ex(`Rule: ${rule[0]}. ${w1} = ${v1}, so ${w2} = ${ans}.`, `Remember EJOTY: E=5, J=10, O=15, T=20, Y=25 to find positions fast.`, `नियम: ${rule[1]}। ${w1} = ${v1}, इसलिए ${w2} = ${ans}।`, `EJOTY याद रखें: E=5, J=10, O=15, T=20, Y=25।`),
    };
  }),
  tpl("coding-sentence", "rsn-coding", "rsn-coding-number", "MEDIUM", 50, "coding.sentence-codes", (rng) => {
    const words: Array<[string, string]> = [["police", "पुलिस"], ["city", "शहर"], ["safe", "सुरक्षित"], ["people", "लोग"], ["peace", "शांति"], ["work", "काम"], ["hard", "कड़ा"], ["good", "अच्छा"], ["boys", "लड़के"], ["play", "खेल"], ["cricket", "क्रिकेट"], ["daily", "रोज़"], ["fruits", "फल"], ["fresh", "ताज़ा"], ["books", "किताबें"], ["read", "पढ़ो"]];
    const codes = ["ka", "lo", "mi", "tu", "pa", "ze", "ri", "no", "su", "ve", "ja", "ho"];
    const w = shuffle(rng, words).slice(0, 6);
    const c = shuffle(rng, codes).slice(0, 6);
    // x=0, y=1, z=2 in S1; x,p=3,q=4 in S2; z,p,r=5 in S3
    const S = [[0, 1, 2], [0, 3, 4], [2, 3, 5]].map((s) => shuffle(rng, s));
    const ask = pick(rng, [0, 1, 2] as const);
    const fmtEn = (s: number[]) => `'${s.map((i) => w[i][0]).join(" ")}' is written as '${shuffle(rng, s).map((i) => c[i]).join(" ")}'`;
    const lines = S.map(fmtEn);
    const linesHi = S.map((s, k) => `'${s.map((i) => w[i][1]).join(" ")}' को '${lines[k].split("'")[3]}' लिखा जाता है`);
    const ans = c[ask];
    return {
      stem: `In a code language, ${lines.join("; ")}. What is the code for '${w[ask][0]}'?`,
      stemHi: `एक कूट भाषा में ${linesHi.join("; ")}। '${w[ask][1]}' का कूट क्या है?`,
      ...mcq(rng, ans, [0, 1, 2, 3, 4, 5].filter((i) => i !== ask).map((i) => ({ v: c[i], m: "WRONG_COMMON", r: "Match words that appear in two sentences." }))),
      ...ex(ask === 0 ? `'${w[0][0]}' is the only word common to sentences 1 and 2, and '${c[0]}' is the only code common to them.` : ask === 2 ? `'${w[2][0]}' is common to sentences 1 and 3; the common code is '${c[2]}'.` : `In sentence 1, '${w[0][0]}' = '${c[0]}' (common with 2) and '${w[2][0]}' = '${c[2]}' (common with 3), so '${w[1][0]}' = '${c[1]}'.`, `A word in two sentences has the code that is in both.`, ask === 1 ? `वाक्य 1 में '${w[0][1]}' = '${c[0]}' और '${w[2][1]}' = '${c[2]}', इसलिए '${w[1][1]}' = '${c[1]}'।` : `'${w[ask][1]}' दो वाक्यों में है; दोनों में आम कूट '${ans}' है।`, `जो शब्द दो वाक्यों में है, उसका कूट वही है जो दोनों में आता है।`),
    };
  }, false),

  // ───────── Letter series ─────────
  tpl("letter-pairs-series", "rsn-series", "rsn-series-letter", "MEDIUM", 40, "series.letter-pairs", (rng) => {
    const a = pick(rng, [1, 2, 3, 4, -1, -2]), b = pick(rng, [1, 2, 3, -1, -2, -3]);
    const s1 = randInt(rng, 0, 25), s2 = randInt(rng, 0, 25);
    const terms = Array.from({ length: 5 }, (_, i) => L(s1 + a * i) + L(s2 + b * i));
    const shown = terms.slice(0, 4).join(", ");
    const ans = terms[4];
    return {
      stem: `Find the next term: ${shown}, ?`,
      stemHi: `अगला पद ज्ञात कीजिए: ${shown}, ?`,
      ...mcq(rng, ans, [{ v: L(s1 + a * 4) + L(s2 + b * 5), m: "SKIPPED", r: "Second letter moved one step too far." }, { v: L(s1 + a * 5) + L(s2 + b * 4), m: "SKIPPED", r: "First letter moved one step too far." }, { v: L(s2 + b * 4) + L(s1 + a * 4), m: "SWAPPED", r: "Letters swapped." }]),
      ...ex(`First letters move ${a > 0 ? "+" : ""}${a}; second letters move ${b > 0 ? "+" : ""}${b}. Next = ${ans}.`, `Treat each letter place as its own series.`, `पहला अक्षर ${a > 0 ? "+" : ""}${a}, दूसरा अक्षर ${b > 0 ? "+" : ""}${b} चलता है। अगला = ${ans}।`, `हर स्थान के अक्षर को अलग श्रृंखला मानें।`),
    };
  }, false),
  tpl("letter-number-series", "rsn-series", "rsn-series-letter", "MEDIUM", 40, "series.letter-number", (rng) => {
    const a = pick(rng, [1, 2, 3, 4]), d = pick(rng, [2, 3, 4, 5, 7]);
    const s = randInt(rng, 0, 10), n0 = randInt(rng, 1, 20);
    const terms = Array.from({ length: 5 }, (_, i) => `${L(s + a * i)}${n0 + d * i}`);
    const ans = terms[4];
    return {
      stem: `Find the next term: ${terms.slice(0, 4).join(", ")}, ?`,
      stemHi: `अगला पद ज्ञात कीजिए: ${terms.slice(0, 4).join(", ")}, ?`,
      ...mcq(rng, ans, [{ v: `${L(s + a * 4)}${n0 + d * 4 + 1}` }, { v: `${L(s + a * 5)}${n0 + d * 4}` }, { v: `${L(s + a * 4 - 1)}${n0 + d * 4}` }]),
      ...ex(`Letters move +${a}; numbers go up by ${d}. Next = ${ans}.`, `Split letter and number; find each step separately.`, `अक्षर +${a}, संख्या +${d}। अगला = ${ans}।`, `अक्षर और संख्या को अलग करके देखें।`),
    };
  }, false),

  // ───────── Blood relations ─────────
  tpl("blood-coded", "rsn-blood", "rsn-blood-basic", "HARD", 60, "blood.coded-symbols", (rng) => {
    const rels = shuffle(rng, ["father", "mother", "brother", "sister", "husband", "wife", "son", "daughter"] as Rel[]).slice(0, 4);
    const syms = shuffle(rng, ["+", "−", "×", "÷"]);
    const i1 = randInt(rng, 0, 3), i2 = randInt(rng, 0, 3);
    const r1 = rels[i1], r2 = rels[i2];
    const ans = compose(r1, r2);
    if (!ans) return retry();
    const [X, Y, Z] = shuffle(rng, ["P", "Q", "R", "S", "T", "M"]).slice(0, 3);
    const legend = rels.map((r, k) => `'A ${syms[k]} B' means A is the ${r} of B`).join("; ");
    const legendHi = rels.map((r, k) => `'A ${syms[k]} B' का अर्थ है A, B का/की ${REL_HI[r]} है`).join("; ");
    return {
      stem: `${legend}. If ${X} ${syms[i1]} ${Y} ${syms[i2]} ${Z}, how is ${X} related to ${Z}?`,
      stemHi: `${legendHi}। यदि ${X} ${syms[i1]} ${Y} ${syms[i2]} ${Z} है, तो ${X} का ${Z} से क्या संबंध है?`,
      ...mcq(rng, ans[0], relDistractors(rng, ans), { correctHi: ans[1] }),
      ...ex(`${X} is the ${r1} of ${Y}; ${Y} is the ${r2} of ${Z}. So ${X} is ${Z}'s ${ans[0].toLowerCase()}.`, `Decode one symbol at a time and draw a small family tree (male +, female −).`, `${X}, ${Y} का/की ${REL_HI[r1]} है; ${Y}, ${Z} का/की ${REL_HI[r2]} है। इसलिए ${X}, ${Z} का/की ${ans[1]} है।`, `एक-एक चिन्ह को खोलें और छोटा परिवार-वृक्ष बनाएँ (पुरुष +, स्त्री −)।`),
    };
  }, false),
  tpl("blood-chain", "rsn-blood", "rsn-blood-basic", "MEDIUM", 45, "blood.two-links", (rng) => {
    const all: Rel[] = ["father", "mother", "brother", "sister", "husband", "wife", "son", "daughter"];
    const r1 = pick(rng, all), r2 = pick(rng, all);
    const ans = compose(r1, r2);
    if (!ans) return retry();
    const nm = (male: boolean, avoid: string[]) => pick(rng, (male ? MALES : FEMALES).filter(([e]) => !avoid.includes(e)));
    const X = nm(REL_MALE[r1], []);
    const Y = nm(REL_MALE[r2], [X[0]]);
    const Z = REL_KIND[r1] === "spouse" || REL_KIND[r2] === "spouse" ? nm(REL_KIND[r2] === "spouse" ? !REL_MALE[r2] : rng() < 0.5, [X[0], Y[0]]) : nm(rng() < 0.5, [X[0], Y[0]]);
    return {
      stem: `${X[0]} is the ${r1} of ${Y[0]}. ${Y[0]} is the ${r2} of ${Z[0]}. How is ${X[0]} related to ${Z[0]}?`,
      stemHi: `${X[1]}, ${Y[1]} का/की ${REL_HI[r1]} है। ${Y[1]}, ${Z[1]} का/की ${REL_HI[r2]} है। ${X[1]} का ${Z[1]} से क्या संबंध है?`,
      ...mcq(rng, ans[0], relDistractors(rng, ans), { correctHi: ans[1] }),
      ...ex(`${Y[0]} is ${Z[0]}'s ${r2}, and ${X[0]} is ${Y[0]}'s ${r1}. So ${X[0]} is ${Z[0]}'s ${ans[0].toLowerCase()}.`, `Start from the last person and walk back one link at a time.`, `${Y[1]}, ${Z[1]} का/की ${REL_HI[r2]} है और ${X[1]}, ${Y[1]} का/की ${REL_HI[r1]} है। इसलिए ${X[1]}, ${Z[1]} का/की ${ans[1]} है।`, `आखिरी व्यक्ति से शुरू करके एक-एक कड़ी पीछे चलें।`),
    };
  }, false),
  tpl("blood-pointing", "rsn-blood", "rsn-blood-basic", "MEDIUM", 45, "blood.pointing-photo", (rng) => {
    const pats: Array<{ en: string; hi: string; male: boolean; sp: "M" | "F"; a: [string, string]; e: string; eh: string }> = [
      { en: "He is the only son of my father's only son", hi: "यह मेरे पिता के इकलौते पुत्र का इकलौता पुत्र है", male: true, sp: "M", a: ["Son", "पुत्र"], e: "My father's only son is me (a man), so it is my son.", eh: "मेरे पिता का इकलौता पुत्र मैं हूँ, इसलिए यह मेरा पुत्र है।" },
      { en: "She is the daughter of my grandfather's only son", hi: "यह मेरे दादा के इकलौते पुत्र की पुत्री है", male: false, sp: "M", a: ["Sister", "बहन"], e: "Grandfather's only son is my father; his daughter is my sister.", eh: "दादा का इकलौता पुत्र मेरे पिता हैं; उनकी पुत्री मेरी बहन है।" },
      { en: "He is the son of my mother's only brother", hi: "यह मेरी माँ के इकलौते भाई का पुत्र है", male: true, sp: "M", a: ["Cousin", "ममेरा भाई"], e: "Mother's brother is my maternal uncle; his son is my cousin.", eh: "माँ का भाई मेरे मामा हैं; उनका पुत्र मेरा ममेरा भाई है।" },
      { en: "Her mother is the only daughter of my mother", hi: "इसकी माँ मेरी माँ की इकलौती पुत्री है", male: false, sp: "F", a: ["Daughter", "पुत्री"], e: "My mother's only daughter is me (a woman), so she is my daughter.", eh: "मेरी माँ की इकलौती पुत्री मैं हूँ, इसलिए यह मेरी पुत्री है।" },
      { en: "His father is the only son of my grandfather", hi: "इसके पिता मेरे दादा के इकलौते पुत्र हैं", male: true, sp: "F", a: ["Brother", "भाई"], e: "Grandfather's only son is my father; his son is my brother.", eh: "दादा का इकलौता पुत्र मेरे पिता हैं; उनका पुत्र मेरा भाई है।" },
      { en: "She is the wife of my father's only son", hi: "यह मेरे पिता के इकलौते पुत्र की पत्नी है", male: false, sp: "M", a: ["Wife", "पत्नी"], e: "My father's only son is me, so she is my wife.", eh: "मेरे पिता का इकलौता पुत्र मैं हूँ, इसलिए यह मेरी पत्नी है।" },
      { en: "He is the brother of my father's only daughter", hi: "यह मेरे पिता की इकलौती पुत्री का भाई है", male: true, sp: "F", a: ["Brother", "भाई"], e: "My father's only daughter is me (a woman); her brother is my brother.", eh: "मेरे पिता की इकलौती पुत्री मैं हूँ; उसका भाई मेरा भाई है।" },
    ];
    const p = pick(rng, pats);
    const speaker = pick(rng, p.sp === "M" ? MALES : FEMALES);
    const others = shuffle(rng, ALL_REL_ANSWERS.filter(([e]) => e !== p.a[0])).slice(0, 4).map(([v, hi]) => ({ v, hi }));
    return {
      stem: `Pointing to a photograph, ${speaker[0]} said, "${p.en}." How is the person in the photograph related to ${speaker[0]}?`,
      stemHi: `एक फ़ोटो की ओर इशारा करते हुए ${speaker[1]} ने कहा, "${p.hi}।" फ़ोटो वाला व्यक्ति ${speaker[1]} का क्या लगता है?`,
      ...mcq(rng, p.a[0], others, { correctHi: p.a[1] }),
      ...ex(p.e, `Replace "my father's only son" (said by a man) with "me" and read the rest.`, p.eh, `"मेरे पिता का इकलौता पुत्र" (पुरुष के लिए) = "मैं" रखकर बाकी पढ़ें।`),
    };
  }, false),

  // ───────── Directions ─────────
  tpl("direction-turns", "rsn-direction", "rsn-direction-distance", "EASY", 35, "direction.turns", (rng) => {
    const start = randInt(rng, 0, 3);
    const n = randInt(rng, 2, 4);
    const turns = Array.from({ length: n }, () => pick(rng, ["left", "right", "right", "left", "back"] as const));
    let d = start * 2;
    for (const t of turns) d = (d + (t === "right" ? 2 : t === "left" ? 6 : 4)) % 8;
    const tEn = turns.map((t) => (t === "back" ? "turns back" : `turns ${t}`)).join(", then ");
    const tHi = turns.map((t) => (t === "back" ? "पीछे मुड़ता है" : t === "left" ? "बाएँ मुड़ता है" : "दाएँ मुड़ता है")).join(", फिर ");
    const name = pick(rng, MALES);
    return {
      stem: `${name[0]} is facing ${DIRS8[start * 2]}. He ${tEn}. Which direction is he facing now?`,
      stemHi: `${name[1]} का मुख ${DIRS8_HI[start * 2]} की ओर है। वह ${tHi}। अब उसका मुख किस दिशा में है?`,
      ...mcq(rng, DIRS8[d], [0, 2, 4, 6].filter((x) => x !== d).map((x) => ({ v: DIRS8[x], hi: DIRS8_HI[x] })), { correctHi: DIRS8_HI[d] }),
      ...ex(`Right = +90°, left = −90°, back = 180° (clockwise N→E→S→W). Final: ${DIRS8[d]}.`, `Count: each right is one step clockwise, each left one step anticlockwise; two lefts = back.`, `दाएँ = घड़ी की दिशा में 90°, बाएँ = उल्टी दिशा में 90°, पीछे = 180°। अंत में: ${DIRS8_HI[d]}।`, `हर दाएँ = घड़ी की दिशा में एक कदम, हर बाएँ = उल्टी दिशा में एक कदम।`),
    };
  }, false),
  tpl("direction-three-legs", "rsn-direction", "rsn-direction-distance", "MEDIUM", 50, "direction.distance-and-side", (rng) => {
    const [a, b, c] = pick(rng, PY);
    const k = randInt(rng, 1, 3);
    const along = a * k, across = b * k, dist = c * k;
    const back = randInt(rng, 1, 3) * k;
    const firstLeg = along + back;
    const d0 = pick(rng, [0, 2, 4, 6]);
    const turn = pick(rng, [2, 6]);
    const d1 = (d0 + turn) % 8;
    const d2 = (d0 + 4) % 8;
    const name = pick(rng, FEMALES);
    const ask = pick(rng, ["dist", "dir"] as const);
    // final position: along d0 by `along`, across d1 by `across`
    const vec = (d: number, m: number) => [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]][d].map((x) => x * m);
    const p = [vec(d0, firstLeg), vec(d1, across), vec(d2, back)].reduce((s, v) => [s[0] + v[0], s[1] + v[1]], [0, 0]);
    // Exact compass sector: any sideways offset makes it a diagonal direction (e.g. North-East).
    const sx = Math.sign(p[0]), sy = Math.sign(p[1]);
    const dirIdx = [[7, 6, 5], [0, -1, 4], [1, 2, 3]][sx + 1][1 - sy];
    if (dirIdx < 0) return retry();
    const ans = ask === "dist" ? dist : DIRS8[dirIdx];
    return {
      stem: `${name[0]} walks ${firstLeg} m towards ${DIRS8[d0]}, then ${across} m towards ${DIRS8[d1]}, and then ${back} m towards ${DIRS8[d2]}. ${ask === "dist" ? "How far is she from the starting point?" : "In which direction is she from the starting point?"}`,
      stemHi: `${name[1]} ${DIRS8_HI[d0]} की ओर ${firstLeg} मी चलती है, फिर ${DIRS8_HI[d1]} की ओर ${across} मी, और फिर ${DIRS8_HI[d2]} की ओर ${back} मी चलती है। ${ask === "dist" ? "वह आरंभिक स्थान से कितनी दूर है?" : "वह आरंभिक स्थान से किस दिशा में है?"}`,
      ...(ask === "dist"
        ? mcq(rng, dist, [{ v: along + across, m: "ADDED_LEGS", r: "Use Pythagoras on the straight-line gap." }, { v: firstLeg + across + back, m: "TOTAL_WALK", r: "That is the total walk." }, { v: dist + k }], { unit: "m", unitHi: "मी" })
        : mcq(rng, DIRS8[dirIdx], [1, 3, 5, 7, 0, 2, 4, 6].filter((x) => x !== dirIdx).slice(0, 3).map((x) => ({ v: DIRS8[x], hi: DIRS8_HI[x] })), { correctHi: DIRS8_HI[dirIdx] })),
      ...ex(`Net: ${firstLeg} − ${back} = ${along} m towards ${DIRS8[d0]} and ${across} m towards ${DIRS8[d1]}. Distance = √(${along}² + ${across}²) = ${dist} m; direction ${DIRS8[dirIdx]}.`, `Cancel opposite moves first, then use a Pythagoras triple (${a}, ${b}, ${c}).`, `कुल: ${DIRS8_HI[d0]} की ओर ${along} मी और ${DIRS8_HI[d1]} की ओर ${across} मी। दूरी = ${dist} मी; दिशा ${DIRS8_HI[dirIdx]}।`, `पहले उल्टी दिशा की चाल घटाएँ, फिर पाइथागोरस त्रिक (${a}, ${b}, ${c}) लगाएँ।`),
    };
  }, true),
  tpl("direction-shadow", "rsn-direction", "rsn-direction-distance", "MEDIUM", 40, "direction.shadow", (rng) => {
    const morning = rng() < 0.5;
    const side = pick(rng, ["left", "right", "behind", "in front of"] as const);
    // shadow points West in the morning, East in the evening
    const shadow = morning ? 6 : 2;
    const rel = { "in front of": 0, right: 2, behind: 4, left: 6 }[side];
    const facing = (shadow - rel + 8) % 8;
    const name = pick(rng, MALES);
    const sideHi = { left: "बाईं ओर", right: "दाईं ओर", behind: "पीछे", "in front of": "सामने" }[side];
    return {
      stem: `One ${morning ? "morning after sunrise" : "evening before sunset"}, ${name[0]} was standing and his shadow fell ${side === "left" || side === "right" ? `to his ${side}` : side === "behind" ? "behind him" : "in front of him"}. Which direction was he facing?`,
      stemHi: `एक ${morning ? "सुबह सूर्योदय के बाद" : "शाम सूर्यास्त से पहले"} ${name[1]} खड़ा था और उसकी छाया उसके ${sideHi} पड़ रही थी। उसका मुख किस दिशा में था?`,
      ...mcq(rng, DIRS8[facing], [0, 2, 4, 6].filter((x) => x !== facing).map((x) => ({ v: DIRS8[x], hi: DIRS8_HI[x] })), { correctHi: DIRS8_HI[facing] }),
      ...ex(`${morning ? "Sun in the East, shadow towards West" : "Sun in the West, shadow towards East"}. Shadow ${side === "left" || side === "right" ? `on the ${side}` : side} means he faces ${DIRS8[facing]}.`, `Morning shadow → West; evening shadow → East. Then turn yourself so the shadow is on the given side.`, `${morning ? "सुबह सूर्य पूर्व में, छाया पश्चिम की ओर" : "शाम को सूर्य पश्चिम में, छाया पूर्व की ओर"}। छाया ${sideHi} हो तो मुख ${DIRS8_HI[facing]} की ओर।`, `सुबह छाया पश्चिम; शाम छाया पूर्व। फिर खुद को घुमाकर छाया को बताई तरफ़ रखें।`),
    };
  }, false),

  // ───────── Analogy and classification ─────────
  tpl("analogy-number-rule", "rsn-analogy", "rsn-analogy-number", "MEDIUM", 40, "analogy.number-rule", (rng) => {
    const rules: Array<[string, string, (n: number) => number]> = [["n²", "n²", (n) => n * n], ["n³", "n³", (n) => n ** 3], ["n² + 1", "n² + 1", (n) => n * n + 1], ["n² − 1", "n² − 1", (n) => n * n - 1], ["n³ + 1", "n³ + 1", (n) => n ** 3 + 1], ["n(n + 1)", "n(n + 1)", (n) => n * (n + 1)], ["2n + 3", "2n + 3", (n) => 2 * n + 3], ["n² + n + 1", "n² + n + 1", (n) => n * n + n + 1]];
    const [re, rh, f] = pick(rng, rules);
    const a = randInt(rng, 2, 12), b = randInt(rng, 2, 14);
    if (a === b) return retry();
    const ans = f(b);
    // Other simple rules that also turn a into f(a) give a second "right" answer; keep those values out of the options.
    const alts = new Set<number>(rules.filter(([, , g]) => g(a) === f(a)).map(([, , g]) => g(b)));
    if (f(a) % a === 0) alts.add((b * f(a)) / a);
    alts.add(b + f(a) - a);
    alts.delete(ans);
    const pool = [ans + 1, ans - 1, b * b === ans ? b ** 3 : b * b, ans + b, ans + 2, ans - 2, ans + b + 1, 2 * ans].filter((v) => v > 0 && !alts.has(v));
    return {
      stem: `${a} : ${f(a)} :: ${b} : ?`,
      stemHi: `${a} : ${f(a)} :: ${b} : ?`,
      ...mcq(rng, ans, pool.map((v) => ({ v }))),
      ...ex(`Rule: ${re}. ${a} → ${f(a)}, so ${b} → ${ans}.`, `Try square, cube, ±1 first: most number analogies use them.`, `नियम: ${rh}। ${a} → ${f(a)}, इसलिए ${b} → ${ans}।`, `पहले वर्ग, घन, ±1 आज़माएँ।`),
    };
  }),
  tpl("analogy-letters", "rsn-analogy", "rsn-analogy-number", "MEDIUM", 40, "analogy.letter-groups", (rng) => {
    const k = pick(rng, [1, 2, 3, 4, -1, -2]);
    const gap = pick(rng, [1, 2]);
    const mk = (s: number) => [0, 1, 2].map((i) => L(s + i * gap)).join("");
    const s1 = randInt(rng, 0, 22), s2 = randInt(rng, 0, 22);
    const shift = (g: string) => [...g].map((c) => L(P(c) + k)).join("");
    const a = mk(s1), b = shift(a), c = mk(s2), ans = shift(c);
    if (s1 === s2) return retry();
    return {
      stem: `${a} : ${b} :: ${c} : ?`,
      stemHi: `${a} : ${b} :: ${c} : ?`,
      ...mcq(rng, ans, [{ v: [...c].map((x) => L(P(x) + k + 1)).join("") }, { v: [...ans].reverse().join("") }, { v: [...c].map((x) => L(P(x) - k)).join("") }]),
      ...ex(`Each letter moves ${k > 0 ? "+" : ""}${k}: ${a} → ${b}. So ${c} → ${ans}.`, `Compare the first letters only; then check the others follow.`, `हर अक्षर ${k > 0 ? "+" : ""}${k} खिसकता है। इसलिए ${c} → ${ans}।`, `पहले केवल पहले अक्षर की तुलना करें; फिर बाकी जाँचें।`),
    };
  }, false),
  tpl("odd-number-out", "rsn-analogy", "rsn-classification", "MEDIUM", 40, "classification.numbers", (rng) => {
    const props: Array<[string, string, (n: number) => boolean, () => number]> = [
      ["prime", "अभाज्य", (n) => n > 1 && [...Array(Math.floor(Math.sqrt(n)) - 1)].every((_, i) => n % (i + 2) !== 0), () => pick(rng, [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97])],
      ["perfect square", "पूर्ण वर्ग", (n) => Number.isInteger(Math.sqrt(n)), () => randInt(rng, 4, 20) ** 2],
      ["perfect cube", "पूर्ण घन", (n) => Number.isInteger(Math.round(Math.cbrt(n))) && Math.round(Math.cbrt(n)) ** 3 === n, () => randInt(rng, 2, 10) ** 3],
      ["multiple of 7", "7 का गुणज", (n) => n % 7 === 0, () => 7 * randInt(rng, 3, 20)],
      ["multiple of 9", "9 का गुणज", (n) => n % 9 === 0, () => 9 * randInt(rng, 3, 15)],
    ];
    const pi = randInt(rng, 0, props.length - 1);
    const [pe, ph, has, gen] = props[pi];
    const set = new Set<number>();
    let guard = 0;
    while (set.size < 3 && guard++ < 50) set.add(gen());
    if (set.size < 3) return retry();
    const oj = pick(rng, props.filter((_, j) => j !== pi));
    let odd = oj[3]();
    guard = 0;
    while ((has(odd) || set.has(odd)) && guard++ < 30) odd = oj[3]();
    if (has(odd)) return retry();
    const nums = [...set, odd];
    // reject if some other property also singles out a different number
    for (const [, , h] of props.filter((_, j) => j !== pi)) {
      const withP = nums.filter((x) => h(x));
      if (withP.length === 3 && h(odd)) return retry();
      if (withP.length === 1 && withP[0] !== odd) return retry();
    }
    return {
      stem: `Find the odd number out: ${shuffle(rng, nums).join(", ")}`,
      stemHi: `विषम संख्या चुनिए: ${shuffle(rng, nums).join(", ")}`,
      ...mcq(rng, odd, [...set].map((v) => ({ v, m: "MISSED_PATTERN", r: `This one is a ${pe}.` }))),
      ...ex(`All except ${odd} are ${pe}s.`, `Check: prime? square? cube? multiple of 7 or 9? One quick test usually finds it.`, `${odd} को छोड़कर सभी ${ph} हैं।`, `जाँचें: अभाज्य? वर्ग? घन? 7 या 9 का गुणज?`),
    };
  }),
  tpl("odd-letters-out", "rsn-analogy", "rsn-classification", "MEDIUM", 40, "classification.letter-groups", (rng) => {
    const g = pick(rng, [1, 2, 3]);
    const mk = (s: number, gg: number) => [0, 1, 2].map((i) => L(s + i * gg)).join("");
    const starts = shuffle(rng, [0, 2, 4, 6, 8, 10, 12, 14, 16, 18]).slice(0, 4);
    const good = starts.slice(0, 3).map((s) => mk(s, g));
    const s4 = starts[3];
    const bad = L(s4) + L(s4 + g) + L(s4 + g + (g === 1 ? 2 : g + 1));
    return {
      stem: `Find the odd one out: ${shuffle(rng, [...good, bad]).join(", ")}`,
      stemHi: `बेमेल चुनिए: ${shuffle(rng, [...good, bad]).join(", ")}`,
      ...mcq(rng, bad, good.map((v) => ({ v, m: "MISSED_PATTERN", r: `Gap of ${g} between letters.` }))),
      ...ex(`In all except ${bad}, the letters move by ${g} each time.`, `Write the letter positions under each group and look at the gaps.`, `${bad} को छोड़कर सभी में अक्षर ${g} के अंतर से हैं।`, `हर समूह के नीचे अक्षरों की स्थिति लिखें और अंतर देखें।`),
    };
  }, false),
  tpl("analogy-words", "rsn-analogy", "rsn-analogy-number", "EASY", 30, "analogy.word-pairs", (rng) => {
    const kinds = Object.keys(PAIRS);
    const kind = pick(rng, kinds);
    const [p1, p2] = shuffle(rng, PAIRS[kind]).slice(0, 2);
    if (p1[0] === p2[0] || p1[2] === p2[2]) return retry();
    // All wrong options come from the same relation, so the student must know the pair (no give-away options).
    const [wrongSame, wrongOther, wrong3] = shuffle(rng, PAIRS[kind].filter((p) => p[2] !== p2[2] && p[2] !== p1[2] && p[3] !== p2[3]));
    return {
      stem: `${p1[0]} : ${p1[2]} :: ${p2[0]} : ?`,
      stemHi: `${p1[1]} : ${p1[3]} :: ${p2[1]} : ?`,
      ...mcq(rng, p2[2], [{ v: wrongSame[2], hi: wrongSame[3] }, { v: wrongOther[2], hi: wrongOther[3] }, { v: wrong3[2], hi: wrong3[3] }], { correctHi: p2[3] }),
      ...ex(`Relation: ${kind}. ${p1[0]} → ${p1[2]}, so ${p2[0]} → ${p2[2]}.`, `Say the first pair in one sentence, then use the same sentence for the second.`, `संबंध: ${p1[1]} → ${p1[3]}, इसलिए ${p2[1]} → ${p2[3]}।`, `पहले जोड़े का संबंध एक वाक्य में बोलें, वही वाक्य दूसरे पर लगाएँ।`),
    };
  }, false),
  tpl("odd-word-out", "rsn-analogy", "rsn-classification", "MEDIUM", 35, "classification.words", (rng) => {
    const g = pick(rng, NEAR);
    const three = shuffle(rng, g.members).slice(0, 3);
    const odd = pick(rng, g.odd);
    if (three.some((m) => m[0] === odd[0])) return retry();
    return {
      stem: `Find the odd one out: ${shuffle(rng, [...three.map((x) => x[0]), odd[0]]).join(", ")}`,
      stemHi: `बेमेल चुनिए: ${shuffle(rng, [...three.map((x) => x[1]), odd[1]]).join(", ")}`,
      ...mcq(rng, odd[0], three.map(([v, hi]) => ({ v, hi, m: "MISSED_PATTERN", r: `This one is one of the ${g.en}.` })), { correctHi: odd[1] }),
      ...ex(`${three.map((x) => x[0]).join(", ")} are ${g.en}; ${odd[0]} is different because ${odd[2]}.`, `Name the group that three of them belong to, then check the fourth.`, `${three.map((x) => x[1]).join(", ")} ${g.hi} हैं; ${odd[1]} अलग है क्योंकि ${odd[3]}।`, `पहले तीनों का समूह पहचानें, फिर चौथे को जाँचें।`),
    };
  }, false),

  // ───────── Venn (counting) ─────────
  tpl("venn-two-sets", "rsn-venn", "rsn-venn-basic", "MEDIUM", 45, "venn.two-sets-count", (rng) => {
    const both = randInt(rng, 5, 30), onlyA = randInt(rng, 5, 60), onlyB = randInt(rng, 5, 60), none = randInt(rng, 0, 25);
    const A = onlyA + both, B = onlyB + both, total = onlyA + onlyB + both + none;
    const items = pick(rng, [["tea", "चाय", "coffee", "कॉफ़ी"], ["Hindi", "हिंदी", "English", "अंग्रेज़ी"], ["cricket", "क्रिकेट", "football", "फ़ुटबॉल"], ["newspaper A", "अख़बार A", "newspaper B", "अख़बार B"]]);
    const ask = pick(rng, ["onlyA", "atleast", "none"] as const);
    const ans = ask === "onlyA" ? onlyA : ask === "atleast" ? onlyA + onlyB + both : none;
    const qEn = { onlyA: `How many like only ${items[0]}?`, atleast: `How many like at least one of the two?`, none: `How many like neither?` }[ask];
    const qHi = { onlyA: `कितने लोग केवल ${items[1]} पसंद करते हैं?`, atleast: `कितने लोग दोनों में से कम से कम एक पसंद करते हैं?`, none: `कितने लोग दोनों में से कोई भी पसंद नहीं करते?` }[ask];
    return {
      stem: `In a group of ${total} people, ${A} like ${items[0]}, ${B} like ${items[2]} and ${both} like both. ${qEn}`,
      stemHi: `${total} लोगों के समूह में ${A} लोग ${items[1]}, ${B} लोग ${items[3]} पसंद करते हैं और ${both} दोनों पसंद करते हैं। ${qHi}`,
      ...mcq(rng, ans, [{ v: ask === "onlyA" ? A : A + B, m: "COUNTED_BOTH_TWICE", r: "Those who like both are counted in each group." }, { v: ans + both, m: "NEAR", r: "Subtract the overlap." }, { v: Math.abs(ans - 5) || ans + 3 }]),
      ...ex(`At least one = ${A} + ${B} − ${both} = ${onlyA + onlyB + both}. Only ${items[0]} = ${A} − ${both} = ${onlyA}. Neither = ${total} − ${onlyA + onlyB + both} = ${none}.`, `n(A or B) = n(A) + n(B) − n(both).`, `कम से कम एक = ${A} + ${B} − ${both} = ${onlyA + onlyB + both}। केवल ${items[1]} = ${onlyA}। कोई नहीं = ${none}।`, `n(A या B) = n(A) + n(B) − n(दोनों)।`),
    };
  }),

  // ───────── Syllogism ─────────
  tpl("syllogism", "rsn-syllogism", "rsn-syllogism-basic", "MEDIUM", 60, "syllogism.two-premises", (rng) => {
    const forms: Form[] = ["all", "some", "no", "somenot"];
    const t = shuffle(rng, NOUNS).slice(0, 3);
    const p1: [Form, number, number] = [pick(rng, ["all", "all", "some", "no"] as Form[]), 0, 1];
    const p2: [Form, number, number] = [pick(rng, ["all", "all", "some", "no"] as Form[]), 1, 2];
    const pairs: Array<[number, number]> = [[0, 2], [2, 0], [0, 1], [1, 0], [1, 2], [2, 1]];
    const c1: [Form, number, number] = [pick(rng, forms), ...pick(rng, pairs)];
    const c2: [Form, number, number] = [pick(rng, forms), ...pick(rng, pairs)];
    if (c1.join() === c2.join()) return retry();
    const f1 = follows([p1, p2], c1), f2 = follows([p1, p2], c2);
    if (f1 === null || f2 === null) return retry();
    const idx = fourWay(f1, f2);
    const S = (x: [Form, number, number]) => sayEn(x[0], t[x[1]][0], t[x[2]][0]);
    const SH = (x: [Form, number, number]) => sayHi(x[0], t[x[1]][1], t[x[2]][1]);
    return {
      stem: `Statements: ${S(p1)} ${S(p2)} Conclusions: I. ${S(c1)} II. ${S(c2)} Which conclusion(s) follow?`,
      stemHi: `कथन: ${SH(p1)} ${SH(p2)} निष्कर्ष: I. ${SH(c1)} II. ${SH(c2)} कौन सा/से निष्कर्ष अनुसरण करता/करते है/हैं?`,
      ...fourWayMcq(rng, idx),
      ...ex(`Draw every possible Venn diagram that fits both statements. I ${f1 ? "is true in all of them" : "fails in at least one"}; II ${f2 ? "is true in all of them" : "fails in at least one"}.`, `All + All = All; All + No = No; Some + All = Some; Some + No = Some-not. "Some" can be reversed; "All A are B" gives "Some B are A".`, `दोनों कथनों के हर संभव वेन आरेख बनाएँ। I ${f1 ? "सभी में सही है" : "कम से कम एक में गलत है"}; II ${f2 ? "सभी में सही है" : "कम से कम एक में गलत है"}।`, `सभी + सभी = सभी; सभी + कोई नहीं = कोई नहीं; कुछ + सभी = कुछ; कुछ + कोई नहीं = कुछ नहीं। "कुछ" उल्टा हो सकता है; "सभी A, B हैं" से "कुछ B, A हैं"।`),
    };
  }, false),

  // ───────── Alphabet ─────────
  tpl("alphabet-position", "rsn-alphabet", "rsn-alphabet-position", "EASY", 35, "alphabet.position", (rng) => {
    const kind = pick(rng, ["rightOfLeft", "leftOfRight", "reverse", "middle"] as const);
    let ans = "", en = "", hi = "", step = "", stepHi = "";
    if (kind === "rightOfLeft") {
      const m = randInt(rng, 2, 15), n = randInt(rng, 2, 26 - m);
      ans = L(m + n - 1); en = `Which letter is ${ord(n)} to the right of the ${ord(m)} letter from the left in the English alphabet?`; hi = `अंग्रेज़ी वर्णमाला में बाएँ से ${m}वें अक्षर के दाएँ ${n}वाँ अक्षर कौन सा है?`; step = `${m} + ${n} = ${ord(m + n)} letter = ${ans}.`; stepHi = `${m} + ${n} = ${m + n}वाँ अक्षर = ${ans}।`;
    } else if (kind === "leftOfRight") {
      const m = randInt(rng, 2, 15), n = randInt(rng, 2, 26 - m);
      const posFromLeft = 27 - m - n;
      ans = L(posFromLeft - 1); en = `Which letter is ${ord(n)} to the left of the ${ord(m)} letter from the right in the English alphabet?`; hi = `अंग्रेज़ी वर्णमाला में दाएँ से ${m}वें अक्षर के बाएँ ${n}वाँ अक्षर कौन सा है?`; step = `From right: ${m} + ${n} = ${m + n}; from left = 27 − ${m + n} = ${posFromLeft} = ${ans}.`; stepHi = `दाएँ से: ${m + n}; बाएँ से = 27 − ${m + n} = ${posFromLeft} = ${ans}।`;
    } else if (kind === "reverse") {
      const n = randInt(rng, 2, 25);
      ans = L(26 - n); en = `If the English alphabet is written in reverse order, which letter will be ${ord(n)} from the left?`; hi = `यदि अंग्रेज़ी वर्णमाला उल्टे क्रम में लिखी जाए, तो बाएँ से ${n}वाँ अक्षर कौन सा होगा?`; step = `Reverse position ${n} = normal position 27 − ${n} = ${27 - n} = ${ans}.`; stepHi = `उल्टी स्थिति ${n} = सीधी स्थिति 27 − ${n} = ${27 - n} = ${ans}।`;
    } else {
      const a = randInt(rng, 0, 20), b = a + 2 * randInt(rng, 1, 3);
      if (b > 25) return retry();
      ans = L((a + b) / 2); en = `Which letter is exactly midway between ${L(a)} and ${L(b)} in the English alphabet?`; hi = `अंग्रेज़ी वर्णमाला में ${L(a)} और ${L(b)} के ठीक बीच में कौन सा अक्षर है?`; step = `(${a + 1} + ${b + 1}) ÷ 2 = ${(a + b) / 2 + 1} = ${ans}.`; stepHi = `(${a + 1} + ${b + 1}) ÷ 2 = ${(a + b) / 2 + 1} = ${ans}।`;
    }
    return {
      stem: en, stemHi: hi,
      ...mcq(rng, ans, [{ v: L(P(ans) + 1) }, { v: L(P(ans) - 1) }, { v: L(25 - P(ans)) === ans ? L(P(ans) + 2) : L(25 - P(ans)) }]),
      ...ex(step, `Position from right = 27 − position from left. Same direction → add; opposite → subtract.`, stepHi, `दाएँ से स्थिति = 27 − बाएँ से स्थिति। एक ही दिशा → जोड़ें; उल्टी दिशा → घटाएँ।`),
    };
  }, false),
  tpl("alphabet-word-count", "rsn-alphabet", "rsn-alphabet-position", "MEDIUM", 40, "alphabet.letter-pairs-in-word", (rng) => {
    const w = pick(rng, WORDS.filter((x) => x.length >= 5));
    let count = 0;
    const pairs: string[] = [];
    for (let i = 0; i < w.length; i++)
      for (let j = i + 1; j < w.length; j++)
        if (Math.abs(P(w[j]) - P(w[i])) === j - i) { count++; pairs.push(`${w[i]}${w[j]}`); }
    return {
      stem: `How many pairs of letters are there in the word "${w}" which have as many letters between them in the word as in the English alphabet?`,
      stemHi: `शब्द "${w}" में ऐसे कितने अक्षर-युग्म हैं जिनके बीच शब्द में उतने ही अक्षर हैं जितने अंग्रेज़ी वर्णमाला में?`,
      ...mcq(rng, count, [{ v: count + 1 }, { v: count + 2 }, { v: count === 0 ? 3 : count - 1 }]),
      ...ex(`Pairs: ${pairs.length ? pairs.join(", ") : "none"}. Count = ${count}.`, `Check each letter forward against the letters after it; gap in word = gap in alphabet.`, `युग्म: ${pairs.length ? pairs.join(", ") : "कोई नहीं"}। संख्या = ${count}।`, `हर अक्षर को आगे के अक्षरों से मिलाएँ; शब्द में अंतर = वर्णमाला में अंतर।`),
    };
  }),

  // ───────── Inequality ─────────
  tpl("inequality", "rsn-inequality", "rsn-inequality-basic", "MEDIUM", 45, "inequality.chain", (rng) => {
    const n = randInt(rng, 4, 5);
    const letters = shuffle(rng, ["P", "Q", "R", "S", "T", "U", "V", "W"]).slice(0, n);
    const syms = Array.from({ length: n - 1 }, () => pick(rng, [">", "≥", "=", "<", "≤", ">", "<"] as Sym[]));
    const mkC = (): [number, number, Sym] => { const i = randInt(rng, 0, n - 1); let j = randInt(rng, 0, n - 1); if (j === i) j = (i + 2) % n; return [i, j, pick(rng, [">", "<", "≥", "≤", "="] as Sym[])]; };
    const C1 = mkC(), C2 = mkC();
    if (C1.join() === C2.join()) return retry();
    const t1 = concl(syms, C1[0], C1[1], C1[2]), t2 = concl(syms, C2[0], C2[1], C2[2]);
    const st = letters.map((x, i) => (i < n - 1 ? `${x} ${syms[i]} ` : x)).join("");
    const cs = (c: [number, number, Sym]) => `${letters[c[0]]} ${c[2]} ${letters[c[1]]}`;
    const idx = fourWay(t1, t2);
    const ans = FOUR_WAY[idx];
    return {
      stem: `Statement: ${st}. Conclusions: I. ${cs(C1)} II. ${cs(C2)}. Which is definitely true?`,
      stemHi: `कथन: ${st}। निष्कर्ष: I. ${cs(C1)} II. ${cs(C2)}। कौन सा निश्चित रूप से सत्य है?`,
      ...mcq(rng, ans[0].replace("follows", "is true").replace("follow", "are true"), FOUR_WAY.filter((_, i) => i !== idx).map(([v, hi]) => ({ v: v.replace("follows", "is true").replace("follow", "are true"), hi: hi.replace("अनुसरण करता है", "सत्य है").replace("अनुसरण करते हैं", "सत्य हैं") })), { correctHi: ans[1].replace("अनुसरण करता है", "सत्य है").replace("अनुसरण करते हैं", "सत्य हैं") }),
      ...ex(`Read the chain between the two letters: I is ${t1 ? "true" : "not certain"}; II is ${t2 ? "true" : "not certain"}.`, `Between two letters, if the signs point the same way (> ≥ =) the relation is known; if they open in opposite directions, nothing can be said.`, `दोनों अक्षरों के बीच की श्रृंखला देखें: I ${t1 ? "सत्य है" : "निश्चित नहीं"}; II ${t2 ? "सत्य है" : "निश्चित नहीं"}।`, `दो अक्षरों के बीच चिन्ह एक ही दिशा में हों (> ≥ =) तो संबंध पता है; उल्टी दिशा में हों तो कुछ नहीं कह सकते।`),
    };
  }, false),

  // ───────── Puzzles ─────────
  tpl("puzzle-row", "rsn-puzzle", "rsn-puzzle-seating", "HARD", 90, "puzzle.linear-seating", (rng) => {
    const people = shuffle(rng, ["A", "B", "C", "D", "E"]);
    const n = 5;
    const perms: string[][] = [];
    const permute = (arr: string[], k = 0) => { if (k === arr.length) { perms.push([...arr]); return; } for (let i = k; i < arr.length; i++) { [arr[k], arr[i]] = [arr[i], arr[k]]; permute(arr, k + 1); [arr[k], arr[i]] = [arr[i], arr[k]]; } };
    permute(["A", "B", "C", "D", "E"]);
    type Clue = { en: string; hi: string; ok: (p: string[]) => boolean };
    const idx = (p: string[], x: string) => p.indexOf(x);
    const clueFor = (): Clue => {
      const [x, y] = shuffle(rng, people).slice(0, 2);
      const t = randInt(rng, 0, 4);
      const real = people;
      if (t === 0) { const d = idx(real, x) - idx(real, y); if (d === -1) return { en: `${x} sits immediately to the left of ${y}.`, hi: `${x}, ${y} के ठीक बाएँ बैठा है।`, ok: (p) => idx(p, x) - idx(p, y) === -1 }; }
      if (t === 1) { const g = Math.abs(idx(real, x) - idx(real, y)) - 1; return { en: g === 0 ? `${x} and ${y} sit next to each other.` : `Exactly ${g} ${g === 1 ? "person sits" : "people sit"} between ${x} and ${y}.`, hi: g === 0 ? `${x} और ${y} एक-दूसरे के बगल में बैठे हैं।` : `${x} और ${y} के बीच ठीक ${g} व्यक्ति बैठे हैं।`, ok: (p) => Math.abs(idx(p, x) - idx(p, y)) - 1 === g }; }
      if (t === 2) { const e = idx(real, x) === 0 || idx(real, x) === n - 1; return e ? { en: `${x} sits at one of the ends.`, hi: `${x} किसी एक छोर पर बैठा है।`, ok: (p) => idx(p, x) === 0 || idx(p, x) === n - 1 } : { en: `${x} does not sit at either end.`, hi: `${x} किसी छोर पर नहीं बैठा है।`, ok: (p) => idx(p, x) !== 0 && idx(p, x) !== n - 1 }; }
      if (t === 3) { const adj = Math.abs(idx(real, x) - idx(real, y)) === 1; if (!adj) return { en: `${x} does not sit next to ${y}.`, hi: `${x}, ${y} के बगल में नहीं बैठा है।`, ok: (p) => Math.abs(idx(p, x) - idx(p, y)) !== 1 }; }
      const left = idx(real, x) < idx(real, y);
      return { en: `${x} sits somewhere to the ${left ? "left" : "right"} of ${y}.`, hi: `${x}, ${y} के ${left ? "बाईं" : "दाईं"} ओर कहीं बैठा है।`, ok: (p) => (idx(p, x) < idx(p, y)) === left };
    };
    const clues: Clue[] = [];
    let cands = perms;
    let guard = 0;
    while (cands.length > 1 && guard++ < 40) {
      const c = clueFor();
      if (clues.some((k) => k.en === c.en)) continue;
      const next = cands.filter(c.ok);
      if (next.length < cands.length) { clues.push(c); cands = next; }
    }
    if (cands.length !== 1 || clues.length > 6) return retry();
    const askPos = pick(rng, [0, 2, 4, 1, 3]);
    const posEn = ["at the extreme left end", "second from the left", "in the middle", "second from the right", "at the extreme right end"][askPos];
    const posHi = ["सबसे बाएँ छोर पर", "बाएँ से दूसरे स्थान पर", "बीच में", "दाएँ से दूसरे स्थान पर", "सबसे दाएँ छोर पर"][askPos];
    const ans = people[askPos];
    return {
      stem: `Five friends A, B, C, D and E sit in a row facing North. ${clues.map((c) => c.en).join(" ")} Who sits ${posEn}?`,
      stemHi: `पाँच मित्र A, B, C, D और E उत्तर की ओर मुख करके एक पंक्ति में बैठे हैं। ${clues.map((c) => c.hi).join(" ")} ${posHi} कौन बैठा है?`,
      ...mcq(rng, ans, people.filter((x) => x !== ans).map((v) => ({ v }))),
      ...ex(`Only one order fits all the clues: ${people.join(" ")} (left to right). So ${ans} sits ${posEn}.`, `Start with the fixed clues (ends, "immediately left"), place them, then fill the gaps; cross out orders that break a "not" clue.`, `सभी संकेतों पर केवल एक क्रम ठीक बैठता है: ${people.join(" ")} (बाएँ से दाएँ)। इसलिए ${posHi} ${ans} है।`, `पहले पक्के संकेत (छोर, "ठीक बाएँ") रखें, फिर खाली जगह भरें; "नहीं" वाले संकेत से गलत क्रम हटाएँ।`),
    };
  }, false),
  tpl("puzzle-compare", "rsn-puzzle", "rsn-puzzle-seating", "MEDIUM", 50, "puzzle.order-by-comparison", (rng) => {
    const names = shuffle(rng, MALES.concat(FEMALES)).slice(0, 5);
    const attr = pick(rng, [["taller", "tallest", "shortest", "लंबा", "सबसे लंबा", "सबसे छोटा (कद में)"], ["heavier", "heaviest", "lightest", "भारी", "सबसे भारी", "सबसे हल्का"], ["richer", "richest", "poorest", "अमीर", "सबसे अमीर", "सबसे गरीब"]]);
    // names[0] is the most, names[4] the least
    const facts = shuffle(rng, [0, 1, 2, 3]).map((i) => [names[i], names[i + 1]] as const);
    const ask = pick(rng, ["top", "bottom", "second", "middle"] as const);
    const ans = { top: names[0], bottom: names[4], second: names[1], middle: names[2] }[ask];
    const qEn = { top: `Who is the ${attr[1]}?`, bottom: `Who is the ${attr[2]}?`, second: `Who is the second ${attr[1]}?`, middle: `Who is in the middle?` }[ask];
    const qHi = { top: `${attr[4]} कौन है?`, bottom: `${attr[5]} कौन है?`, second: `दूसरा ${attr[4]} कौन है?`, middle: `बीच में कौन है?` }[ask];
    return {
      stem: `${facts.map(([a, b]) => `${a[0]} is ${attr[0]} than ${b[0]}.`).join(" ")} ${qEn}`,
      stemHi: `${facts.map(([a, b]) => `${a[1]}, ${b[1]} से ${attr[3]} है।`).join(" ")} ${qHi}`,
      ...mcq(rng, ans[0], names.filter((x) => x[0] !== ans[0]).map(([v, hi]) => ({ v, hi })), { correctHi: ans[1] }),
      ...ex(`Join the facts into one line: ${names.map((x) => x[0]).join(" > ")}. Answer: ${ans[0]}.`, `Write each fact as A > B and chain them.`, `सभी तथ्यों को एक पंक्ति में जोड़ें: ${names.map((x) => x[1]).join(" > ")}। उत्तर: ${ans[1]}।`, `हर तथ्य को A > B लिखें और जोड़ते जाएँ।`),
    };
  }, false),

  // ───────── Number series (mental ability) ─────────
  tpl("series-mixed", "ma-number-series", "ma-series-multiplicative", "MEDIUM", 45, "series.mixed-rules", (rng) => {
    const rules: Array<[string, string, (x: number, i: number) => number]> = [
      ["× 2 + 1", "× 2 + 1", (x) => 2 * x + 1], ["× 3 − 1", "× 3 − 1", (x) => 3 * x - 1], ["× 2 + 2", "× 2 + 2", (x) => 2 * x + 2], ["+1², +2², +3², …", "+1², +2², +3², …", (x, i) => x + (i + 1) ** 2],
      ["+1, ×2 alternately", "+1, ×2 बारी-बारी", (x, i) => (i % 2 === 0 ? x + 1 : x * 2)], ["× 1, × 2, × 3, …", "× 1, × 2, × 3, …", (x, i) => x * (i + 1)], ["+2, +4, +6, …", "+2, +4, +6, …", (x, i) => x + 2 * (i + 1)], ["× 2 − 1", "× 2 − 1", (x) => 2 * x - 1], ["+1³, +2³, +3³, …", "+1³, +2³, +3³, …", (x, i) => x + (i + 1) ** 3],
    ];
    const [re, rh, f] = pick(rng, rules);
    const a = randInt(rng, 1, 15);
    const terms = [a];
    for (let i = 0; i < 5; i++) terms.push(f(terms[i], i));
    if (terms[5] > 5000) return retry();
    const missing = rng() < 0.5 ? 5 : randInt(rng, 2, 4);
    const shown = terms.map((t, i) => (i === missing ? "?" : String(t))).join(", ");
    const ans = terms[missing];
    return {
      stem: `Find the missing number: ${shown}`,
      stemHi: `लुप्त संख्या ज्ञात कीजिए: ${shown}`,
      ...mcq(rng, ans, [{ v: ans + 1 }, { v: ans - 2 > 0 ? ans - 2 : ans + 3 }, { v: ans + (terms[1] - terms[0]) }]),
      ...ex(`Rule: ${re}. ${terms.join(", ")}.`, `Find differences first; if they grow fast, try × 2 or × 3 with a small add/subtract.`, `नियम: ${rh}। ${terms.join(", ")}।`, `पहले अंतर देखें; अंतर तेज़ी से बढ़े तो × 2 या × 3 के साथ छोटा जोड़/घटाव आज़माएँ।`),
    };
  }),
  tpl("series-wrong-term", "ma-number-series", "ma-series-difference", "HARD", 50, "series.wrong-term", (rng) => {
    const kind = pick(rng, ["ap", "sq", "x2", "diff"] as const);
    const a = randInt(rng, 2, 20), d = randInt(rng, 3, 9);
    const terms = Array.from({ length: 6 }, (_, i) => kind === "ap" ? a + d * i : kind === "sq" ? (a + i) ** 2 : kind === "x2" ? a * 2 ** i : a + (d * i * (i + 1)) / 2);
    const wi = randInt(rng, 1, 4);
    const wrongVal = terms[wi] + pick(rng, [1, 2, -1, 3, -2]);
    const shown = terms.map((t, i) => (i === wi ? wrongVal : t));
    const ruleEn = { ap: `+${d} each time`, sq: `squares of ${a}, ${a + 1}, …`, x2: "× 2 each time", diff: `differences ${d}, ${2 * d}, ${3 * d}, …` }[kind];
    const ruleHi = { ap: `हर बार +${d}`, sq: `${a}, ${a + 1}, … के वर्ग`, x2: "हर बार × 2", diff: `अंतर ${d}, ${2 * d}, ${3 * d}, …` }[kind];
    return {
      stem: `Find the wrong number in the series: ${shown.join(", ")}`,
      stemHi: `श्रृंखला में गलत संख्या ज्ञात कीजिए: ${shown.join(", ")}`,
      ...mcq(rng, wrongVal, shuffle(rng, shown.filter((_, i) => i !== wi)).slice(0, 3).map((v) => ({ v }))),
      ...ex(`Rule: ${ruleEn}. The term should be ${terms[wi]}, not ${wrongVal}.`, `Find the rule from the first two or three terms, then test each term.`, `नियम: ${ruleHi}। सही पद ${terms[wi]} होना चाहिए, ${wrongVal} नहीं।`, `पहले दो-तीन पदों से नियम निकालें, फिर हर पद जाँचें।`),
    };
  }),

  // ───────── Ranking ─────────
  tpl("rank-between", "ma-ranking", "ma-ranking-position", "MEDIUM", 40, "ranking.between", (rng) => {
    const N = randInt(rng, 20, 60);
    const a = randInt(rng, 2, N - 3), bFromRight = randInt(rng, 2, N - 3);
    const bLeft = N - bFromRight + 1;
    if (Math.abs(bLeft - a) < 2) return retry();
    const between = Math.abs(bLeft - a) - 1;
    const [x, y] = [pick(rng, MALES), pick(rng, FEMALES)];
    return {
      stem: `In a row of ${N} students, ${x[0]} is ${ord(a)} from the left and ${y[0]} is ${ord(bFromRight)} from the right. How many students are there between them?`,
      stemHi: `${N} छात्रों की एक पंक्ति में ${x[1]} बाएँ से ${a}वें और ${y[1]} दाएँ से ${bFromRight}वें स्थान पर है। दोनों के बीच कितने छात्र हैं?`,
      ...mcq(rng, between, [{ v: between + 1, m: "OFF_BY_ONE", r: "Do not count either of them." }, { v: Math.abs(N - a - bFromRight), m: "NO_CONVERSION", r: "Change both to the same side first." }, { v: between + 2 }]),
      ...ex(`${y[0]} from left = ${N} − ${bFromRight} + 1 = ${bLeft}. Between = |${bLeft} − ${a}| − 1 = ${between}.`, `From the other side = total − position + 1.`, `${y[1]} बाएँ से = ${N} − ${bFromRight} + 1 = ${bLeft}। बीच में = |${bLeft} − ${a}| − 1 = ${between}।`, `दूसरी ओर से स्थान = कुल − स्थान + 1।`),
    };
  }),
  tpl("rank-interchange", "ma-ranking", "ma-ranking-position", "HARD", 50, "ranking.interchange", (rng) => {
    const aOld = randInt(rng, 3, 20), aNew = randInt(rng, aOld + 2, aOld + 20), bRight = randInt(rng, 3, 25);
    const N = aNew + bRight - 1;
    const [x, y] = [pick(rng, MALES), pick(rng, MALES)];
    if (x[0] === y[0]) return retry();
    return {
      stem: `In a row, ${x[0]} is ${ord(aOld)} from the left and ${y[0]} is ${ord(bRight)} from the right. When they interchange their positions, ${x[0]} becomes ${ord(aNew)} from the left. How many people are there in the row?`,
      stemHi: `एक पंक्ति में ${x[1]} बाएँ से ${aOld}वें और ${y[1]} दाएँ से ${bRight}वें स्थान पर है। स्थान बदलने पर ${x[1]} बाएँ से ${aNew}वें स्थान पर आ जाता है। पंक्ति में कितने लोग हैं?`,
      ...mcq(rng, N, [{ v: aOld + bRight - 1, m: "USED_OLD_POSITION", r: "Use the new position after the swap." }, { v: aNew + bRight, m: "FORGOT_MINUS_ONE", r: "Subtract 1 (he is counted twice)." }, { v: N - 2 }]),
      ...ex(`After swapping, ${x[0]} is where ${y[0]} was: ${ord(aNew)} from left and ${ord(bRight)} from right. Total = ${aNew} + ${bRight} − 1 = ${N}.`, `Total = position from left + position from right − 1 (for the same place).`, `अदला-बदली के बाद ${x[1]} वहीं है जहाँ ${y[1]} था: बाएँ से ${aNew}, दाएँ से ${bRight}। कुल = ${aNew} + ${bRight} − 1 = ${N}।`, `कुल = बाएँ से स्थान + दाएँ से स्थान − 1 (एक ही स्थान के लिए)।`),
    };
  }),

  // ───────── Calendar and clock ─────────
  tpl("calendar-real-date", "ma-calendar-clock", "ma-calendar-days", "HARD", 60, "calendar.day-of-date", (rng) => {
    const y = randInt(rng, 1947, 2030), m = randInt(rng, 1, 12);
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const d = randInt(rng, 1, dim);
    const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const MONTHS_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
    const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const DAYS_HI = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];
    // odd-days working: years 1900 (1 odd day) + extra years and leap years + months + days
    const yrs = y - 1 - (y > 2000 ? 2000 : 1900);
    const leaps = Math.floor(yrs / 4);
    const baseOdd = y > 2000 ? 0 : 1;
    const monthOdd = Array.from({ length: m - 1 }, (_, i) => new Date(Date.UTC(y, i + 1, 0)).getUTCDate() % 7).reduce((s, v) => s + v, 0);
    const total = baseOdd + yrs + leaps + monthOdd + d;
    if (total % 7 !== day) return retry();
    return {
      stem: `What day of the week was ${d} ${MONTHS[m - 1]} ${y}?`,
      stemHi: `${d} ${MONTHS_HI[m - 1]} ${y} को सप्ताह का कौन सा दिन था?`,
      ...mcq(rng, DAYS[day], [1, 2, 6, 3].map((k) => ({ v: DAYS[(day + k) % 7], hi: DAYS_HI[(day + k) % 7] })), { correctHi: DAYS_HI[day] }),
      ...ex(`Odd days: ${y > 2000 ? "2000 years = 0" : "1900 years = 1"}; next ${yrs} years = ${yrs} + ${leaps} leap = ${yrs + leaps}; months before ${MONTHS[m - 1]} = ${monthOdd}; days = ${d}. Total ${total} → remainder ${total % 7} → ${DAYS[day]} (0 = Sunday).`, `Odd days: normal year 1, leap year 2; 100 years 5, 200 years 3, 300 years 1, 400 years 0. Month codes: 31 days = 3, 30 days = 2, Feb = 0 or 1.`, `विषम दिन: कुल ${total} → शेष ${total % 7} → ${DAYS_HI[day]} (0 = रविवार)।`, `विषम दिन: साधारण वर्ष 1, लीप वर्ष 2; 100 वर्ष 5, 200 वर्ष 3, 300 वर्ष 1, 400 वर्ष 0। 31 दिन = 3, 30 दिन = 2।`),
    };
  }, false),
  tpl("clock-mirror", "ma-calendar-clock", "ma-clock-angle", "MEDIUM", 35, "clock.mirror-image", (rng) => {
    const h = randInt(rng, 1, 11), m = randInt(rng, 0, 59);
    let mh = 11 - h, mm = 60 - m;
    if (mm === 60) { mm = 0; mh += 1; }
    if (mh <= 0) mh += 12;
    const f = (a: number, b: number) => `${a}:${String(b).padStart(2, "0")}`;
    const ans = f(mh, mm);
    return {
      stem: `A clock shows ${f(h, m)}. What time will its mirror image show?`,
      stemHi: `एक घड़ी ${f(h, m)} बजा रही है। उसकी दर्पण छवि में कितना समय दिखेगा?`,
      ...mcq(rng, ans, [{ v: f(12 - h === 0 ? 12 : 12 - h, m) }, { v: f(mh, (mm + 5) % 60) }, { v: f(h, (60 - m) % 60) }, { v: f(((mh + 1) % 12) || 12, mm) }]),
      ...ex(`Mirror time = 11:60 − ${f(h, m)} = ${ans}.`, `Subtract the time from 11:60 (or from 23:60 for 24-hour times).`, `दर्पण समय = 11:60 − ${f(h, m)} = ${ans}।`, `समय को 11:60 में से घटाएँ।`),
    };
  }, false),
  tpl("clock-together", "ma-calendar-clock", "ma-clock-angle", "HARD", 50, "clock.hands-together", (rng) => {
    const H = randInt(rng, 1, 10);
    const whole = Math.floor((60 * H) / 11), num = (60 * H) % 11;
    const ans = `${whole} ${num}/11 minutes past ${H}`;
    const ansHi = `${H} बजकर ${whole} ${num}/11 मिनट`;
    const alt = (w: number, n: number) => [`${w} ${n}/11 minutes past ${H}`, `${H} बजकर ${w} ${n}/11 मिनट`];
    const d1 = alt(5 * H, 0), d2 = alt(whole + 1, (num + 3) % 11 || 2), d3 = alt(Math.max(0, whole - 1), (num + 5) % 11 || 4);
    return {
      stem: `At what time between ${H} and ${H + 1} o'clock will the hands of a clock be together?`,
      stemHi: `${H} और ${H + 1} बजे के बीच किस समय घड़ी की दोनों सुइयाँ एक साथ होंगी?`,
      ...mcq(rng, ans, [{ v: d1[0].replace(" 0/11", ""), hi: d1[1].replace(" 0/11", "") }, { v: d2[0], hi: d2[1] }, { v: d3[0], hi: d3[1] }], { correctHi: ansHi }),
      ...ex(`Minutes = 60 × ${H} ÷ 11 = ${(60 * H) / 11 >= 0 ? `${whole} ${num}/11` : ""}.`, `Hands meet at (60/11) × H minutes past H.`, `मिनट = 60 × ${H} ÷ 11 = ${whole} ${num}/11।`, `सुइयाँ H बजे के (60/11) × H मिनट बाद मिलती हैं।`),
    };
  }, false),

  // ───────── Ages ─────────
  tpl("ages-ratio-ago", "ma-ages", "ma-ages-linear", "HARD", 60, "ages.ratio-then-now", (rng) => {
    const [a, b] = pick(rng, [[3, 4], [4, 5], [5, 6], [2, 3], [3, 5], [5, 7], [4, 7], [7, 9]]);
    const k = randInt(rng, 3, 10), n = randInt(rng, 2, 10);
    const A = a * k, B = b * k;
    if (A - n <= 0) return retry();
    const g = (x: number, y: number): number => (y === 0 ? x : g(y, x % y));
    const gg = g(A - n, B - n);
    const c = (A - n) / gg, d = (B - n) / gg;
    if (c > 20 || d > 20 || (c === a && d === b)) return retry();
    const [x, y] = [pick(rng, MALES), pick(rng, FEMALES)];
    return {
      stem: `The present ages of ${x[0]} and ${y[0]} are in the ratio ${a} : ${b}. ${n} years ago, the ratio was ${c} : ${d}. What is ${x[0]}'s present age?`,
      stemHi: `${x[1]} और ${y[1]} की वर्तमान आयु का अनुपात ${a} : ${b} है। ${n} वर्ष पहले यह अनुपात ${c} : ${d} था। ${x[1]} की वर्तमान आयु कितनी है?`,
      ...mcq(rng, A, [{ v: B, m: "OTHER_PERSON", r: "That is the other person's age." }, { v: A - n, m: "PAST_AGE", r: "That was the age then." }, { v: A + a }], { unit: "years", unitHi: "वर्ष" }),
      ...ex(`(${a}x − ${n}) : (${b}x − ${n}) = ${c} : ${d} → x = ${k}. ${x[0]} = ${a} × ${k} = ${A} years.`, `Test options: the answer must be a multiple of ${a}, and (answer − ${n}) must fit the old ratio.`, `(${a}x − ${n}) : (${b}x − ${n}) = ${c} : ${d} → x = ${k}। ${x[1]} = ${A} वर्ष।`, `विकल्प जाँचें: उत्तर ${a} का गुणज हो और (उत्तर − ${n}) पुराने अनुपात में बैठे।`),
    };
  }),
  tpl("ages-times", "ma-ages", "ma-ages-linear", "MEDIUM", 50, "ages.father-son-multiple", (rng) => {
    const s = randInt(rng, 4, 20), k = pick(rng, [3, 4, 5]), n = randInt(rng, 2, 16);
    const F = k * s;
    const m = (F + n) / (s + n);
    if (!Number.isInteger(m) || m < 2 || m === k) return retry();
    return {
      stem: `A father is ${k} times as old as his son. After ${n} years, he will be ${m} times as old as his son. What is the son's present age?`,
      stemHi: `एक पिता की आयु उसके पुत्र की आयु की ${k} गुना है। ${n} वर्ष बाद पिता की आयु पुत्र की आयु की ${m} गुना होगी। पुत्र की वर्तमान आयु कितनी है?`,
      ...mcq(rng, s, [{ v: F, m: "FATHER_AGE", r: "That is the father's age." }, { v: s + n, m: "FUTURE_AGE", r: "That is the age after " + n + " years." }, { v: s + 2 }], { unit: "years", unitHi: "वर्ष" }),
      ...ex(`${k}x + ${n} = ${m}(x + ${n}) → ${k - m}x = ${(m - 1) * n} → x = ${s}.`, `Try the options: father now = ${k} × son; check father + ${n} = ${m} × (son + ${n}).`, `${k}x + ${n} = ${m}(x + ${n}) → x = ${s}।`, `विकल्प आज़माएँ: पिता = ${k} × पुत्र; जाँचें पिता + ${n} = ${m} × (पुत्र + ${n})।`),
    };
  }),

  // ───────── Mathematical signs ─────────
  tpl("signs-replace", "ma-signs", "ma-signs-replace", "MEDIUM", 50, "signs.replace-and-evaluate", (rng) => {
    const real = ["+", "−", "×", "÷"];
    let codes = shuffle(rng, real);
    if (codes.every((c, i) => c === real[i])) codes = [codes[1], codes[0], codes[2], codes[3]];
    // codes[i] is the symbol written for real[i]
    const map: Record<string, string> = {};
    real.forEach((r, i) => (map[codes[i]] = r));
    const b = randInt(rng, 2, 9), q = randInt(rng, 2, 12);
    const a = b * q;
    const c = randInt(rng, 2, 9), d = randInt(rng, 2, 9), e = randInt(rng, 1, 20);
    // real expression: a ÷ b × c + d − e  (computed with BODMAS)
    const value = q * c + d - e;
    if (value <= 0) return retry();
    const W = (r: string) => codes[real.indexOf(r)];
    const shown = `${a} ${W("÷")} ${b} ${W("×")} ${c} ${W("+")} ${d} ${W("−")} ${e}`;
    const legend = real.map((r, i) => `'${codes[i]}' means '${r}'`).join(", ");
    const legendHi = real.map((r, i) => `'${codes[i]}' का अर्थ '${r}'`).join(", ");
    const naive = a + b; // a wrong reading
    return {
      stem: `If ${legend}, then what is the value of ${shown}?`,
      stemHi: `यदि ${legendHi} है, तो ${shown} का मान क्या है?`,
      ...mcq(rng, value, [{ v: r2n((a / b) * (c + d) - e), m: "LEFT_TO_RIGHT", r: "Use BODMAS after replacing." }, { v: naive, m: "NO_REPLACE", r: "Replace the signs first." }, { v: value + c }]),
      ...ex(`After replacing: ${a} ÷ ${b} × ${c} + ${d} − ${e} = ${q} × ${c} + ${d} − ${e} = ${value}.`, `Rewrite the expression with real signs first, then BODMAS (÷, ×, +, −).`, `चिन्ह बदलने पर: ${a} ÷ ${b} × ${c} + ${d} − ${e} = ${value}।`, `पहले असली चिन्ह लिखें, फिर BODMAS (÷, ×, +, −)।`),
    };
  }),
];

function r2n(x: number) {
  return Math.round(x * 100) / 100;
}
