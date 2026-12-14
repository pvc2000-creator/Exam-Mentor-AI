/**
 * Rule-based recommendation engine. Works without any LLM. Every recommendation carries a reason built
 * from the student's own data, in simple English and simple Hindi.
 */
import type { MasteryStateT } from "./mastery";
import type { ErrorCategoryT } from "./errors";
import { STUDENT_ERROR_ADVICE, STUDENT_ERROR_INFO, STUDENT_ERROR_TYPES, type StudentErrorTypeT } from "./student-errors";

export interface RecTopic {
  topicId: string;
  name: string;
  nameHi?: string | null;
  state: MasteryStateT;
  masteryScore: number;
  confidence: number;
  attempts: number;
  accuracy: number;
  recentAccuracy: number | null;
  slowShare: number;
  repeatedMistakes: number;
  trend: number | null;
  retentionDueAt: Date | null;
  topErrors: Array<{ category: ErrorCategoryT; count: number; status: "recurring" | "possible" }>;
}

export interface RecommendationT {
  kind: "REVIEW_CONCEPT" | "TARGETED_PRACTICE" | "RETRY_SIMILAR" | "TIMED_DRILL" | "REVISE" | "MIXED_ASSESSMENT" | "REASSESS" | "DIAGNOSTIC" | "FIX_ERROR_TYPE" | "RETEST_MISTAKES";
  nodeId: string | null;
  title: string;
  titleHi: string;
  reason: string;
  reasonHi: string;
  priority: number; // higher first
}

/** Plain names for the app's error categories, used inside to-do reasons. */
const CATEGORY_WORDS: Record<ErrorCategoryT, { en: string; hi: string }> = {
  CONCEPTUAL: { en: "the topic is not clear yet", hi: "टॉपिक अभी साफ़ समझ नहीं आया" },
  KNOWLEDGE_GAP: { en: "a fact was not known or was forgotten", hi: "तथ्य पता नहीं था या भूल गए" },
  CALCULATION: { en: "small mistakes in calculation", hi: "हिसाब में छोटी गलतियाँ" },
  MISREAD: { en: "the question was read wrongly", hi: "प्रश्न गलत पढ़ा गया" },
  RULE_MISAPPLICATION: { en: "the rule was used the wrong way", hi: "नियम गलत तरीके से लगाया गया" },
  GUESSING: { en: "guessing", hi: "अंदाज़ा लगाना" },
  RUSHED: { en: "answering too fast", hi: "जल्दबाज़ी" },
  TIME_MANAGEMENT: { en: "running out of time", hi: "समय कम पड़ना" },
  UNCLASSIFIED: { en: "reasons that are not clear", hi: "कारण साफ़ नहीं" },
};

const pct = (x: number | null) => (x === null ? "–" : `${Math.round(x * 100)}%`);
const qEn = (n: number) => `${n} ${n === 1 ? "question" : "questions"}`;

export function buildRecommendations(topics: RecTopic[], ctx: { totalAttempts: number; now: Date; incorrectToRetry: number; studentErrors?: Partial<Record<StudentErrorTypeT, number>>; taggedMistakesOpen?: number }): RecommendationT[] {
  const recs: RecommendationT[] = [];
  const add = (r: RecommendationT) => recs.push(r);
  if (ctx.totalAttempts === 0) {
    add({
      kind: "DIAGNOSTIC", nodeId: null, priority: 100,
      title: "Take the starting test", titleHi: "शुरुआती टेस्ट दें",
      reason: "You have not answered any questions yet. A short test on every subject shows what you already know and what you need to learn.",
      reasonHi: "आपने अभी तक कोई प्रश्न हल नहीं किया है। सभी विषयों का एक छोटा टेस्ट बताएगा कि आपको क्या आता है और क्या सीखना है।",
    });
    return recs;
  }
  for (const t of topics) {
    const hiName = t.nameHi || t.name;
    const right = Math.round(t.accuracy * t.attempts);
    const recurring = t.topErrors.filter((e) => e.status === "recurring");
    if (t.state === "WEAK") {
      const err = recurring[0];
      const errEn = err ? ` Most of these mistakes happened because ${CATEGORY_WORDS[err.category].en} (${err.count} times).` : "";
      const errHi = err ? ` ज़्यादातर गलतियों का कारण: ${CATEGORY_WORDS[err.category].hi} (${err.count} बार)।` : "";
      add({
        kind: "REVIEW_CONCEPT", nodeId: t.topicId, priority: 90 - Math.round(t.masteryScore * 20),
        title: `Study this topic again: ${t.name}`, titleHi: `यह टॉपिक फिर से पढ़ें: ${hiName}`,
        reason: `This is a weak topic for you right now. You got ${right} of ${qEn(t.attempts)} right here.${errEn} Read the notes again before you practise more.`,
        reasonHi: `अभी यह टॉपिक आपका कमज़ोर है। यहाँ ${t.attempts} में से ${right} प्रश्न सही हुए।${errHi} और अभ्यास से पहले नोट्स दोबारा पढ़ें।`,
      });
      add({
        kind: "TARGETED_PRACTICE", nodeId: t.topicId, priority: 85 - Math.round(t.masteryScore * 20),
        title: `Practise easy questions on ${t.name}`, titleHi: `${hiName} के आसान प्रश्नों का अभ्यास करें`,
        reason: `Recently you got ${pct(t.recentAccuracy)} right in this topic. Start with easy questions that show the answer straight away, so you learn the method before the harder ones.`,
        reasonHi: `हाल में इस टॉपिक में आपके ${pct(t.recentAccuracy)} उत्तर सही हुए। ऐसे आसान प्रश्नों से शुरू करें जिनका उत्तर तुरंत दिखता है, ताकि कठिन प्रश्नों से पहले तरीका सीख लें।`,
      });
    } else if (t.state === "NEEDS_REVIEW") {
      const dropped = t.recentAccuracy !== null && t.recentAccuracy < 0.6;
      add({
        kind: "REASSESS", nodeId: t.topicId, priority: dropped ? 92 : 72,
        title: `Check ${t.name} again`, titleHi: `${hiName} फिर से जाँचें`,
        reason: `You were strong in this topic before, but ${dropped ? `lately only ${pct(t.recentAccuracy)} of your answers here were right` : "you have not practised it for a while, so you may be forgetting it"}.`,
        reasonHi: `पहले यह टॉपिक आपका मज़बूत था, पर ${dropped ? `हाल में यहाँ आपके केवल ${pct(t.recentAccuracy)} उत्तर सही हुए` : "काफ़ी दिनों से इसका अभ्यास नहीं हुआ, इसलिए आप इसे भूल सकते हैं"}।`,
      });
    } else if (t.repeatedMistakes >= 2) {
      add({
        kind: "RETRY_SIMILAR", nodeId: t.topicId, priority: 75,
        title: `Try new questions on ${t.name}`, titleHi: `${hiName} के नए प्रश्न हल करें`,
        reason: `You made the same kind of mistake ${t.repeatedMistakes} times here. New questions on the same thing will show if you have really fixed it.`,
        reasonHi: `यहाँ आपने एक ही तरह की गलती ${t.repeatedMistakes} बार की। इसी चीज़ पर नए प्रश्न बताएँगे कि गलती सच में ठीक हुई या नहीं।`,
      });
    }
    if (t.slowShare > 0.4 && t.attempts >= 5) {
      add({
        kind: "TIMED_DRILL", nodeId: t.topicId, priority: 60,
        title: `Get faster at ${t.name}`, titleHi: `${hiName} में अपनी गति बढ़ाएँ`,
        reason: `${pct(t.slowShare)} of your answers here took much longer than they should. In the real exam that time is lost from other questions. Practise with a timer and learn short methods.`,
        reasonHi: `यहाँ आपके ${pct(t.slowShare)} उत्तरों में ज़रूरत से बहुत ज़्यादा समय लगा। असली परीक्षा में यह समय दूसरे प्रश्नों से कटता है। टाइमर लगाकर अभ्यास करें और छोटे तरीके (शॉर्ट ट्रिक) सीखें।`,
      });
    }
    const rushed = t.topErrors.find((e) => e.category === "RUSHED" && e.status === "recurring");
    if (rushed)
      add({
        kind: "TIMED_DRILL", nodeId: t.topicId, priority: 58,
        title: `Slow down on ${t.name}`, titleHi: `${hiName} में थोड़ा धीरे चलें`,
        reason: `${rushed.count} wrong answers here were given too fast. Read the question once more before you choose.`,
        reasonHi: `यहाँ ${rushed.count} गलत उत्तर बहुत जल्दी में दिए गए। उत्तर चुनने से पहले प्रश्न एक बार और पढ़ें।`,
      });
    if (t.state === "PROFICIENT" && t.retentionDueAt && t.retentionDueAt <= ctx.now) {
      add({
        kind: "REVISE", nodeId: t.topicId, priority: 70,
        title: `Do you still remember ${t.name}?`, titleHi: `क्या आपको ${hiName} अब भी याद है?`,
        reason: "You did well in this topic some days ago. Getting it right again now shows you have really learned it.",
        reasonHi: "कुछ दिन पहले आपने इस टॉपिक में अच्छा किया था। अब फिर से सही करने पर पक्का होगा कि आपने इसे सच में सीख लिया है।",
      });
    } else if (t.state === "DEVELOPING" && (t.trend ?? 0) > 0.1) {
      const up = Math.round((t.trend ?? 0) * 100);
      add({
        kind: "TARGETED_PRACTICE", nodeId: t.topicId, priority: 55,
        title: `You are improving in ${t.name}`, titleHi: `${hiName} में आप सुधार कर रहे हैं`,
        reason: `You are getting ${up}% more right here lately. Try a few harder questions to be sure.`,
        reasonHi: `हाल में यहाँ आपके ${up}% ज़्यादा उत्तर सही हो रहे हैं। पक्का करने के लिए कुछ कठिन प्रश्न हल करें।`,
      });
    }
  }
  // The student's own error log: the two most frequent error types (at least 2 each, last 30 days) get specific advice.
  const se = ctx.studentErrors ?? {};
  const totalTagged = STUDENT_ERROR_TYPES.reduce((s, t) => s + (se[t] ?? 0), 0);
  STUDENT_ERROR_TYPES.filter((t) => (se[t] ?? 0) >= 2)
    .sort((a, b) => (se[b] ?? 0) - (se[a] ?? 0))
    .slice(0, 2)
    .forEach((t, i) => {
      const info = STUDENT_ERROR_INFO[t];
      add({
        kind: "FIX_ERROR_TYPE", nodeId: t, priority: 88 - i * 6,
        title: `${i ? "Your second most common mistake" : "Your most common mistake"}: ${info.label}`,
        titleHi: `${i ? "आपकी दूसरी सबसे आम गलती" : "आपकी सबसे आम गलती"}: ${info.labelHi}`,
        reason: `In the last 30 days, ${se[t]} of your ${totalTagged} wrong answers were like this. ${STUDENT_ERROR_ADVICE[t].en}`,
        reasonHi: `पिछले 30 दिनों में आपके ${totalTagged} गलत उत्तरों में से ${se[t]} इसी तरह के थे। ${STUDENT_ERROR_ADVICE[t].hi}`,
      });
    });
  const open = ctx.taggedMistakesOpen ?? 0;
  if (open > 0)
    add({
      kind: "RETEST_MISTAKES", nodeId: null, priority: 80,
      title: "Try your old mistakes again", titleHi: "अपनी पुरानी गलतियाँ फिर से हल करें",
      reason: `${qEn(open)} you got wrong ${open === 1 ? "is" : "are"} still waiting. Your next practice test will ask them again: a new question on the same thing if you did not know it, or the same question after 2 days if it was a silly mistake. When you get it right, it is removed from this list.`,
      reasonHi: `${open} गलत प्रश्न अभी बाकी हैं। आपका अगला प्रैक्टिस टेस्ट इन्हें फिर से पूछेगा: अगर आपको नहीं आता था तो उसी चीज़ पर नया प्रश्न, और अगर छोटी-सी भूल थी तो 2 दिन बाद वही प्रश्न। सही करते ही यह इस सूची से हट जाएगा।`,
    });
  else if (ctx.incorrectToRetry > 0)
    // Older mistakes that were never marked (from before the review existed): read the explanations.
    add({
      kind: "RETRY_SIMILAR", nodeId: null, priority: 65,
      title: "Look at your recent mistakes", titleHi: "अपनी हाल की गलतियाँ देखें",
      reason: `${ctx.incorrectToRetry} wrong ${ctx.incorrectToRetry === 1 ? "answer has its explanation" : "answers have explanations"} waiting for you. Read why the right answer is right, then try new questions on the same things.`,
      reasonHi: `${ctx.incorrectToRetry} गलत उत्तरों के हल आपका इंतज़ार कर रहे हैं। पढ़ें कि सही उत्तर सही क्यों है, फिर उसी चीज़ पर नए प्रश्न हल करें।`,
    });
  const untested = topics.filter((t) => t.state === "NOT_STARTED" || t.state === "INSUFFICIENT_DATA").length;
  if (untested > 0)
    add({
      kind: "MIXED_ASSESSMENT", nodeId: null, priority: 50,
      title: "Take a test on all subjects", titleHi: "सभी विषयों का टेस्ट दें",
      reason: `You have not answered enough questions in ${untested} ${untested === 1 ? "topic" : "topics"} yet. A test on all subjects will cover them.`,
      reasonHi: `${untested} टॉपिक में आपने अभी पर्याप्त प्रश्न हल नहीं किए हैं। सभी विषयों का टेस्ट इन्हें भी शामिल करेगा।`,
    });
  add({
    kind: "MIXED_ASSESSMENT", nodeId: null, priority: 45,
    title: "Take your next practice test", titleHi: "अपना अगला प्रैक्टिस टेस्ट दें",
    reason: "It is made just for you: more questions from your weak topics, your old mistakes asked again, and a few from strong topics so you don't forget them.",
    reasonHi: "यह केवल आपके लिए बनता है: कमज़ोर टॉपिक से ज़्यादा प्रश्न, पुरानी गलतियाँ दोबारा, और मज़बूत टॉपिक से कुछ प्रश्न ताकि आप उन्हें भूलें नहीं।",
  });
  // De-duplicate by (kind,node), keep highest priority.
  const seen = new Map<string, RecommendationT>();
  for (const r of recs) {
    const k = `${r.kind}:${r.nodeId}`;
    if (!seen.has(k) || seen.get(k)!.priority < r.priority) seen.set(k, r);
  }
  return [...seen.values()].sort((a, b) => b.priority - a.priority).slice(0, 12);
}
