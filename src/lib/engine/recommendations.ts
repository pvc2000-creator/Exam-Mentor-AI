/**
 * Rule-based recommendation engine. Works without any LLM. Every recommendation carries a reason built
 * from the student's own data.
 */
import type { MasteryStateT } from "./mastery";
import type { ErrorCategoryT } from "./errors";
import { ERROR_LABEL } from "./errors";
import { STUDENT_ERROR_ADVICE, STUDENT_ERROR_INFO, STUDENT_ERROR_TYPES, type StudentErrorTypeT } from "./student-errors";

export interface RecTopic {
  topicId: string;
  name: string;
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

const n = (count: number, one: string) => `${count} ${count === 1 ? one : `${one}s`}`;
const pct = (x: number | null) => (x === null ? "n/a" : `${Math.round(x * 100)}%`);

export function buildRecommendations(topics: RecTopic[], ctx: { totalAttempts: number; now: Date; incorrectToRetry: number; studentErrors?: Partial<Record<StudentErrorTypeT, number>>; taggedMistakesOpen?: number }): RecommendationT[] {
  const recs: RecommendationT[] = [];
  if (ctx.totalAttempts === 0) {
    recs.push({ kind: "DIAGNOSTIC", nodeId: null, title: "Take the starting test", reason: "You have not answered any questions yet. A short test on every subject shows what you already know and what you need to learn.", priority: 100 });
    return recs;
  }
  for (const t of topics) {
    const recurring = t.topErrors.filter((e) => e.status === "recurring");
    if (t.state === "WEAK") {
      const err = recurring[0];
      recs.push({ kind: "REVIEW_CONCEPT", nodeId: t.topicId, title: `Study this topic again: ${t.name}`, reason: `This topic is weak for you right now (about ${pct(t.masteryScore)} sure, from ${t.attempts} answers)${err ? `. Most mistakes look like "${ERROR_LABEL[err.category].toLowerCase()}" (${err.count} times)` : ""}. Read the notes again before practising.`, priority: 90 - Math.round(t.masteryScore * 20) });
      recs.push({ kind: "TARGETED_PRACTICE", nodeId: t.topicId, title: `Practise easy questions on ${t.name}`, reason: `You got ${pct(t.recentAccuracy)} right here recently. Start with easy questions that show the answer straight away, so you learn the method before harder ones.`, priority: 85 - Math.round(t.masteryScore * 20) });
    } else if (t.state === "NEEDS_REVIEW") {
      recs.push({ kind: "REASSESS", nodeId: t.topicId, title: `Check ${t.name} again`, reason: `You were strong in this topic, but ${t.recentAccuracy !== null && t.recentAccuracy < 0.6 ? `lately only ${pct(t.recentAccuracy)} of your answers were right` : "you have not practised it for a while, so you may be forgetting it"}.`, priority: t.recentAccuracy !== null && t.recentAccuracy < 0.6 ? 92 : 72 });
    } else if (t.repeatedMistakes >= 2) {
      recs.push({ kind: "RETRY_SIMILAR", nodeId: t.topicId, title: `Try new questions on ${t.name}`, reason: `You made the same kind of mistake ${t.repeatedMistakes} times here. New questions on the same thing will show if you have really fixed it.`, priority: 75 });
    }
    if (t.slowShare > 0.4 && t.attempts >= 5) {
      recs.push({ kind: "TIMED_DRILL", nodeId: t.topicId, title: `Get faster at ${t.name}`, reason: `${pct(t.slowShare)} of your answers here took much longer than they should. In the real exam that time is lost from other questions. Practise with a timer and learn short methods.`, priority: 60 });
    }
    const rushed = t.topErrors.find((e) => e.category === "RUSHED" && e.status === "recurring");
    if (rushed) recs.push({ kind: "TIMED_DRILL", nodeId: t.topicId, title: `Slow down on ${t.name}`, reason: `${rushed.count} wrong answers were given much faster than usual, on a topic you normally get right. Read the question again before you choose.`, priority: 58 });
    if (t.state === "PROFICIENT" && t.retentionDueAt && t.retentionDueAt <= ctx.now) {
      recs.push({ kind: "REVISE", nodeId: t.topicId, title: `Do you still remember ${t.name}?`, reason: "You did well in this topic some days ago. Answering it right again now shows you have really learned it.", priority: 70 });
    } else if (t.state === "DEVELOPING" && (t.trend ?? 0) > 0.1) {
      recs.push({ kind: "TARGETED_PRACTICE", nodeId: t.topicId, title: `You are improving in ${t.name}`, reason: `You are getting ${Math.round((t.trend ?? 0) * 100)}% more right lately. Try a few harder questions to be sure.`, priority: 55 });
    }
  }
  // The student's own error log: the two most frequent error types (at least 2 each) get specific advice.
  const se = ctx.studentErrors ?? {};
  const totalTagged = STUDENT_ERROR_TYPES.reduce((s, t) => s + (se[t] ?? 0), 0);
  STUDENT_ERROR_TYPES.filter((t) => (se[t] ?? 0) >= 2)
    .sort((a, b) => (se[b] ?? 0) - (se[a] ?? 0))
    .slice(0, 2)
    .forEach((t, i) => {
      recs.push({ kind: "FIX_ERROR_TYPE", nodeId: t, title: `${i ? "Your second most common mistake" : "Your most common mistake"}: ${STUDENT_ERROR_INFO[t].label}`, reason: `${se[t]} of your last ${totalTagged} mistakes were like this. ${STUDENT_ERROR_ADVICE[t]}`, priority: 88 - i * 6 });
    });
  if ((ctx.taggedMistakesOpen ?? 0) > 0)
    recs.push({ kind: "RETEST_MISTAKES", nodeId: null, title: "Try your old mistakes again", reason: `${n(ctx.taggedMistakesOpen ?? 0, "question")} you got wrong ${(ctx.taggedMistakesOpen ?? 0) === 1 ? "is" : "are"} waiting. Your next practice test will ask them again: a new question on the same thing if you didn't know it, or the same question after 2 days if it was a silly mistake.`, priority: 80 });
  if (ctx.incorrectToRetry > 0)
    recs.push({ kind: "RETRY_SIMILAR", nodeId: null, title: "Look at your recent mistakes", reason: `${n(ctx.incorrectToRetry, "wrong answer")} ${ctx.incorrectToRetry === 1 ? "has its explanation" : "have explanations"} waiting for you. Read why the right answer is right, then try new questions on the same things.`, priority: 65 });
  const untested = topics.filter((t) => t.state === "NOT_STARTED" || t.state === "INSUFFICIENT_DATA").length;
  if (untested > 0) recs.push({ kind: "MIXED_ASSESSMENT", nodeId: null, title: "Take a test on all subjects", reason: `You have not answered enough questions in ${n(untested, "topic")} yet. A test on all subjects will cover them.`, priority: 50 });
  recs.push({ kind: "MIXED_ASSESSMENT", nodeId: null, title: "Take your next practice test", reason: "It is made just for you: more questions from your weak topics, and a few from strong topics so you don't forget them.", priority: 45 });
  // De-duplicate by (kind,node), keep highest priority.
  const seen = new Map<string, RecommendationT>();
  for (const r of recs) {
    const k = `${r.kind}:${r.nodeId}`;
    if (!seen.has(k) || seen.get(k)!.priority < r.priority) seen.set(k, r);
  }
  return [...seen.values()].sort((a, b) => b.priority - a.priority).slice(0, 12);
}
