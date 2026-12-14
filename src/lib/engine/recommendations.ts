/**
 * Rule-based recommendation engine. Works without any LLM. Every recommendation carries a reason built
 * from the student's own data.
 */
import type { MasteryStateT } from "./mastery";
import type { ErrorCategoryT } from "./errors";
import { ERROR_LABEL } from "./errors";
import { makeT, type T } from "../i18n/core";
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
  reason: string;
  priority: number; // higher first
}

const pct = (x: number | null) => (x === null ? "–" : `${Math.round(x * 100)}%`);

/** Builds the to-do list in one language (`t`); the caller builds it in English and Hindi and stores both. */
export function buildRecommendations(
  topics: RecTopic[],
  ctx: { totalAttempts: number; now: Date; incorrectToRetry: number; studentErrors?: Partial<Record<StudentErrorTypeT, number>>; taggedMistakesOpen?: number },
  t: T = makeT("EN"),
): RecommendationT[] {
  const recs: RecommendationT[] = [];
  if (ctx.totalAttempts === 0) {
    recs.push({ kind: "DIAGNOSTIC", nodeId: null, title: t("Take the starting test"), reason: t("You have not answered any questions yet. A short test on every subject shows what you already know and what you need to learn."), priority: 100 });
    return recs;
  }
  for (const tp of topics) {
    const topic = t.lang === "HI" && tp.nameHi ? tp.nameHi : tp.name;
    const recurring = tp.topErrors.filter((e) => e.status === "recurring");
    if (tp.state === "WEAK") {
      const err = recurring[0];
      recs.push({ kind: "REVIEW_CONCEPT", nodeId: tp.topicId, title: t("Study this topic again: {topic}", { topic }), reason: [t("This topic is weak for you right now (about {sure} sure, from {n} answers).", { sure: pct(tp.masteryScore), n: tp.attempts }), err ? t("Most mistakes look like \"{kind}\" ({n} times).", { kind: t(ERROR_LABEL[err.category]).toLowerCase(), n: err.count }) : "", t("Read the notes again before practising.")].filter(Boolean).join(" "), priority: 90 - Math.round(tp.masteryScore * 20) });
      recs.push({ kind: "TARGETED_PRACTICE", nodeId: tp.topicId, title: t("Practise easy questions on {topic}", { topic }), reason: t("You got {pct} right here recently. Start with easy questions that show the answer straight away, so you learn the method before harder ones.", { pct: pct(tp.recentAccuracy) }), priority: 85 - Math.round(tp.masteryScore * 20) });
    } else if (tp.state === "NEEDS_REVIEW") {
      recs.push({ kind: "REASSESS", nodeId: tp.topicId, title: t("Check {topic} again", { topic }), reason: tp.recentAccuracy !== null && tp.recentAccuracy < 0.6 ? t("You were strong in this topic, but lately only {pct} of your answers were right.", { pct: pct(tp.recentAccuracy) }) : t("You were strong in this topic, but you have not practised it for a while, so you may be forgetting it."), priority: tp.recentAccuracy !== null && tp.recentAccuracy < 0.6 ? 92 : 72 });
    } else if (tp.repeatedMistakes >= 2) {
      recs.push({ kind: "RETRY_SIMILAR", nodeId: tp.topicId, title: t("Try new questions on {topic}", { topic }), reason: t("You made the same kind of mistake {n} times here. New questions on the same thing will show if you have really fixed it.", { n: tp.repeatedMistakes }), priority: 75 });
    }
    if (tp.slowShare > 0.4 && tp.attempts >= 5) {
      recs.push({ kind: "TIMED_DRILL", nodeId: tp.topicId, title: t("Get faster at {topic}", { topic }), reason: t("{pct} of your answers here took much longer than they should. In the real exam that time is lost from other questions. Practise with a timer and learn short methods.", { pct: pct(tp.slowShare) }), priority: 60 });
    }
    const rushed = tp.topErrors.find((e) => e.category === "RUSHED" && e.status === "recurring");
    if (rushed) recs.push({ kind: "TIMED_DRILL", nodeId: tp.topicId, title: t("Slow down on {topic}", { topic }), reason: t("{n} wrong answers were given much faster than usual, on a topic you normally get right. Read the question again before you choose.", { n: rushed.count }), priority: 58 });
    if (tp.state === "PROFICIENT" && tp.retentionDueAt && tp.retentionDueAt <= ctx.now) {
      recs.push({ kind: "REVISE", nodeId: tp.topicId, title: t("Do you still remember {topic}?", { topic }), reason: t("You did well in this topic some days ago. Answering it right again now shows you have really learned it."), priority: 70 });
    } else if (tp.state === "DEVELOPING" && (tp.trend ?? 0) > 0.1) {
      recs.push({ kind: "TARGETED_PRACTICE", nodeId: tp.topicId, title: t("You are improving in {topic}", { topic }), reason: t("You are getting {n}% more right lately. Try a few harder questions to be sure.", { n: Math.round((tp.trend ?? 0) * 100) }), priority: 55 });
    }
  }
  // The student's own error log: the two most frequent error types (at least 2 each) get specific advice.
  const se = ctx.studentErrors ?? {};
  const totalTagged = STUDENT_ERROR_TYPES.reduce((s, k) => s + (se[k] ?? 0), 0);
  STUDENT_ERROR_TYPES.filter((k) => (se[k] ?? 0) >= 2)
    .sort((a, b) => (se[b] ?? 0) - (se[a] ?? 0))
    .slice(0, 2)
    .forEach((k, i) => {
      recs.push({ kind: "FIX_ERROR_TYPE", nodeId: k, title: t(i ? "Your second most common mistake: {kind}" : "Your most common mistake: {kind}", { kind: t(STUDENT_ERROR_INFO[k].label) }), reason: `${t("{n} of your last {total} mistakes were like this.", { n: se[k] ?? 0, total: totalTagged })} ${t(STUDENT_ERROR_ADVICE[k])}`, priority: 88 - i * 6 });
    });
  if ((ctx.taggedMistakesOpen ?? 0) > 0)
    recs.push({ kind: "RETEST_MISTAKES", nodeId: null, title: t("Try your old mistakes again"), reason: t.n(ctx.taggedMistakesOpen ?? 0, "{n} question you got wrong is waiting. Your next practice test will ask it again: a new question on the same thing if you didn't know it, or the same question after 2 days if it was a silly mistake.", "{n} questions you got wrong are waiting. Your next practice test will ask them again: a new question on the same thing if you didn't know it, or the same question after 2 days if it was a silly mistake."), priority: 80 });
  if (ctx.incorrectToRetry > 0)
    recs.push({ kind: "RETRY_SIMILAR", nodeId: null, title: t("Look at your recent mistakes"), reason: t.n(ctx.incorrectToRetry, "{n} wrong answer has its explanation waiting for you. Read why the right answer is right, then try new questions on the same things.", "{n} wrong answers have explanations waiting for you. Read why the right answer is right, then try new questions on the same things."), priority: 65 });
  const untested = topics.filter((tp) => tp.state === "NOT_STARTED" || tp.state === "INSUFFICIENT_DATA").length;
  if (untested > 0) recs.push({ kind: "MIXED_ASSESSMENT", nodeId: null, title: t("Take a test on all subjects"), reason: t.n(untested, "You have not answered enough questions in {n} topic yet. A test on all subjects will cover it.", "You have not answered enough questions in {n} topics yet. A test on all subjects will cover them."), priority: 50 });
  recs.push({ kind: "MIXED_ASSESSMENT", nodeId: null, title: t("Take your next practice test"), reason: t("It is made just for you: more questions from your weak topics, and a few from strong topics so you don't forget them."), priority: 45 });
  // De-duplicate by (kind,node), keep highest priority.
  const seen = new Map<string, RecommendationT>();
  for (const r of recs) {
    const k = `${r.kind}:${r.nodeId}`;
    if (!seen.has(k) || seen.get(k)!.priority < r.priority) seen.set(k, r);
  }
  return [...seen.values()].sort((a, b) => b.priority - a.priority).slice(0, 12);
}
