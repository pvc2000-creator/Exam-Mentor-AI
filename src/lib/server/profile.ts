/**
 * Builds and stores each student's learning profile from their raw responses.
 * Derived tables (StudentSkillState, MasterySnapshot, MasteryMilestone, Recommendation) can always be
 * rebuilt from Response rows, which are never deleted when a topic is mastered.
 */
import { MY_PLAN } from "./my-plan";
import type { MasteryState, Prisma } from "@prisma/client";
import { prisma } from "./db";
import { examCodeForUser } from "./syllabus";
import { computeSkillState, type ResponseEvent, type SkillMetrics } from "../engine/mastery";
import { DEFAULT_POLICY, type LearningPolicy } from "../engine/policy";
import { summariseErrorPatterns, type ErrorCategoryT } from "../engine/errors";
import { buildRecommendations, type RecTopic } from "../engine/recommendations";
import type { QuestionOption } from "../questions/types";
import { countByType, type MistakeRow, type StudentErrorTypeT } from "../engine/student-errors";

type Db = Prisma.TransactionClient | typeof prisma;

export async function loadEvents(db: Db, userId: string, topicIds?: string[]) {
  const rows = await db.response.findMany({
    where: { userId, scored: true, ...(topicIds ? { topicId: { in: topicIds } } : {}) },
    select: {
      questionId: true, skillKey: true, topicId: true, subtopicId: true, difficulty: true, isCorrect: true,
      timeSpentMs: true, answeredAt: true, selectedOption: true, errorCategory: true, errorConfidence: true,
      attempt: { select: { submittedAt: true } },
      question: { select: { expectedTimeSec: true, options: true } },
    },
    orderBy: [{ answeredAt: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((r) => {
    const opts = r.question.options as unknown as QuestionOption[];
    const mis = r.selectedOption && r.isCorrect === false ? opts.find((o) => o.key === r.selectedOption)?.misconception ?? null : null;
    const ev: ResponseEvent & { topicId: string; subtopicId: string | null; errorCategory: ErrorCategoryT | null; errorConfidence: number | null } = {
      questionId: r.questionId,
      skillKey: r.skillKey,
      difficulty: r.difficulty,
      isCorrect: r.isCorrect,
      timeSpentMs: r.timeSpentMs,
      expectedTimeSec: r.question.expectedTimeSec,
      at: r.answeredAt ?? r.attempt.submittedAt ?? new Date(0),
      misconception: mis,
      topicId: r.topicId,
      subtopicId: r.subtopicId,
      errorCategory: r.errorCategory,
      errorConfidence: r.errorConfidence,
    };
    return ev;
  });
}

function stateData(m: SkillMetrics) {
  return {
    attempts: m.attempts, correct: m.correct, incorrect: m.incorrect, unanswered: m.unanswered,
    distinctQuestions: m.distinctQuestions, accuracy: m.accuracy, smoothedAccuracy: m.smoothedAccuracy,
    recentAccuracy: m.recentAccuracy, difficultyAdjusted: m.difficultyAdjusted, medianTimeMs: m.medianTimeMs,
    p25TimeMs: m.p25TimeMs, p75TimeMs: m.p75TimeMs, slowShare: m.slowShare, repeatedMistakes: m.repeatedMistakes,
    masteryScore: m.masteryScore, confidence: m.confidence, state: m.state as MasteryState, stateReason: m.stateReason,
    gateProgress: m.gate as unknown as Prisma.InputJsonValue, trend: m.trend, lastPracticedAt: m.lastPracticedAt,
    masteredAt: m.masteredAt, retentionDueAt: m.retentionDueAt, retentionPassedAt: m.retentionPassedAt, nextAction: m.nextAction,
  };
}

/**
 * Recomputes topic and subtopic states for the given topics (or every practised topic), records
 * snapshots for an attempt, emits milestones on state transitions and refreshes recommendations.
 */
export async function recomputeProfile(userId: string, opts: { topicIds?: string[]; attemptId?: string; now?: Date; policy?: LearningPolicy } = {}) {
  const now = opts.now ?? new Date();
  const policy = opts.policy ?? DEFAULT_POLICY;
  const events = await loadEvents(prisma, userId, opts.topicIds);
  const byTopic = new Map<string, typeof events>();
  const bySub = new Map<string, typeof events>();
  for (const e of events) {
    (byTopic.get(e.topicId) ?? byTopic.set(e.topicId, []).get(e.topicId)!).push(e);
    if (e.subtopicId) (bySub.get(e.subtopicId) ?? bySub.set(e.subtopicId, []).get(e.subtopicId)!).push(e);
  }
  const nodes: Array<{ level: "TOPIC" | "SUBTOPIC"; nodeId: string; m: SkillMetrics }> = [];
  for (const [id, evs] of byTopic) nodes.push({ level: "TOPIC", nodeId: id, m: computeSkillState(evs, policy, now) });
  for (const [id, evs] of bySub) nodes.push({ level: "SUBTOPIC", nodeId: id, m: computeSkillState(evs, policy, now) });

  const previous = new Map(
    (await prisma.studentSkillState.findMany({ where: { userId, nodeId: { in: nodes.map((n) => n.nodeId) } }, select: { level: true, nodeId: true, state: true } })).map((s) => [`${s.level}:${s.nodeId}`, s.state]),
  );

  await prisma.$transaction(async (tx) => {
    for (const n of nodes) {
      const data = stateData(n.m);
      await tx.studentSkillState.upsert({
        where: { userId_level_nodeId: { userId, level: n.level, nodeId: n.nodeId } },
        create: { userId, level: n.level, nodeId: n.nodeId, ...data },
        update: data,
      });
      const prev = previous.get(`${n.level}:${n.nodeId}`);
      if (n.level === "TOPIC" && prev !== n.m.state) {
        const kind =
          n.m.state === "MASTERED" ? "MASTERY_ACHIEVED"
          : (prev === "MASTERED" || prev === "PROFICIENT") && (n.m.state === "NEEDS_REVIEW" || n.m.state === "WEAK") ? "MASTERY_LOST"
          : n.m.state === "WEAK" && prev !== undefined && prev !== "INSUFFICIENT_DATA" && prev !== "NOT_STARTED" ? "BECAME_WEAK"
          : null;
        if (kind) await tx.masteryMilestone.create({ data: { userId, level: "TOPIC", nodeId: n.nodeId, kind, detail: `${prev ?? "NEW"} → ${n.m.state}: ${n.m.stateReason}` } });
        if (kind === "MASTERY_ACHIEVED" && n.m.retentionPassedAt)
          await tx.masteryMilestone.create({ data: { userId, level: "TOPIC", nodeId: n.nodeId, kind: "RETENTION_CONFIRMED", detail: `Retention check passed on ${n.m.retentionPassedAt.toISOString().slice(0, 10)}` } });
      }
    }
    if (opts.attemptId) {
      await tx.masterySnapshot.createMany({
        data: nodes.map((n) => ({ userId, attemptId: opts.attemptId!, level: n.level, nodeId: n.nodeId, masteryScore: n.m.masteryScore, confidence: n.m.confidence, state: n.m.state as MasteryState, accuracy: n.m.accuracy, createdAt: now })),
      });
    }
  }, { timeout: 30_000 });

  await refreshRecommendations(userId, now, opts.attemptId);
  return nodes;
}

export async function topicErrorPatterns(userId: string, since: Date) {
  const rows = await prisma.response.findMany({
    where: { userId, scored: true, isCorrect: { not: true }, errorCategory: { not: null }, answeredAt: { gte: since } },
    select: { topicId: true, errorCategory: true, errorConfidence: true },
  });
  const by = new Map<string, Array<{ category: ErrorCategoryT; confidence: number }>>();
  for (const r of rows) (by.get(r.topicId) ?? by.set(r.topicId, []).get(r.topicId)!).push({ category: r.errorCategory as ErrorCategoryT, confidence: r.errorConfidence ?? 0.3 });
  return new Map([...by.entries()].map(([k, v]) => [k, summariseErrorPatterns(v)]));
}

export interface OpenMistake {
  responseId: string;
  questionId: string;
  skillKey: string;
  topicId: string;
  subtopicId: string | null;
  studentErrorType: StudentErrorTypeT | null;
  at: Date;
}

/**
 * The student's open mistakes: questions whose latest answer was wrong, and where the student has not
 * since answered this question or any other question on the same skill correctly. A correct answer on a
 * new question of the same skill means the weak point was fixed, so the mistake closes.
 */
export async function openMistakes(userId: string, opts: { topicId?: string | null } = {}): Promise<OpenMistake[]> {
  const topic = opts.topicId ?? null;
  const rows = await prisma.$queryRaw<Array<{ id: string; questionId: string; skillKey: string; topicId: string; subtopicId: string | null; studentErrorType: string | null; at: Date }>>`
    WITH latest AS (
      SELECT DISTINCT ON ("questionId") id, "questionId", "skillKey", "topicId", "subtopicId", "studentErrorType"::text AS "studentErrorType", "isCorrect",
             COALESCE("answeredAt", "createdAt") AS at
      FROM "Response" WHERE "userId" = ${userId} AND scored = true AND "selectedOption" IS NOT NULL
      ORDER BY "questionId", "answeredAt" DESC NULLS LAST, "createdAt" DESC
    )
    SELECT l.id, l."questionId", l."skillKey", l."topicId", l."subtopicId", l."studentErrorType", l.at FROM latest l
    WHERE l."isCorrect" = false
      AND (${topic}::text IS NULL OR l."topicId" = ${topic}::text)
      AND NOT EXISTS (
        SELECT 1 FROM "Response" r
        WHERE r."userId" = ${userId} AND r.scored = true AND r."isCorrect" = true AND r."skillKey" = l."skillKey"
          AND COALESCE(r."answeredAt", r."createdAt") > l.at
      )
    ORDER BY l.at DESC`;
  return rows.map((r) => ({ responseId: r.id, questionId: r.questionId, skillKey: r.skillKey, topicId: r.topicId, subtopicId: r.subtopicId, studentErrorType: (r.studentErrorType as StudentErrorTypeT | null) ?? null, at: r.at }));
}

/** How many open mistakes are waiting (see openMistakes). */
export async function incorrectToRetry(userId: string) {
  return (await openMistakes(userId)).length;
}

/** Open mistakes the student tagged with an error type, for the re-tests in personalised mocks. */
export async function taggedMistakes(userId: string): Promise<MistakeRow[]> {
  return (await openMistakes(userId))
    .filter((r) => r.studentErrorType)
    .map((r) => ({ questionId: r.questionId, skillKey: r.skillKey, topicId: r.topicId, subtopicId: r.subtopicId, studentErrorType: r.studentErrorType!, lastSeenAt: r.at }));
}

export async function refreshRecommendations(userId: string, now = new Date(), attemptId?: string) {
  const [topics, states, totalAttempts, patterns, open, tagged] = await Promise.all([
    examCodeForUser(userId).then((code) => prisma.topic.findMany({ where: { subject: { exam: { code } } }, select: { id: true, name: true, nameHi: true } })),
    prisma.studentSkillState.findMany({ where: { userId, level: "TOPIC" } }),
    prisma.response.count({ where: { userId, scored: true } }),
    topicErrorPatterns(userId, new Date(now.getTime() - 60 * 86_400_000)),
    openMistakes(userId),
    prisma.response.findMany({ where: { userId, isCorrect: false, studentErrorType: { not: null }, studentTaggedAt: { gte: new Date(now.getTime() - 30 * 86_400_000) } }, select: { studentErrorType: true } }),
  ]);
  const sMap = new Map(states.map((s) => [s.nodeId, s]));
  const recTopics: RecTopic[] = topics.map((t) => {
    const s = sMap.get(t.id);
    return {
      topicId: t.id, name: t.name, nameHi: t.nameHi, state: (s?.state ?? "NOT_STARTED") as RecTopic["state"], masteryScore: s?.masteryScore ?? 0,
      confidence: s?.confidence ?? 0, attempts: s?.attempts ?? 0, accuracy: s?.accuracy ?? 0, recentAccuracy: s?.recentAccuracy ?? null,
      slowShare: s?.slowShare ?? 0, repeatedMistakes: s?.repeatedMistakes ?? 0, trend: s?.trend ?? null, retentionDueAt: s?.retentionDueAt ?? null,
      topErrors: (patterns.get(t.id) ?? []).map((p) => ({ category: p.category, count: p.count, status: p.status })),
    };
  });
  const recs = buildRecommendations(recTopics, { totalAttempts, now, incorrectToRetry: open.length, studentErrors: countByType(tagged), taggedMistakesOpen: open.filter((m) => m.studentErrorType).length });
  await prisma.$transaction([
    prisma.recommendation.updateMany({ where: { userId, status: "ACTIVE", kind: { not: MY_PLAN } }, data: { status: "SUPERSEDED" } }),
    prisma.recommendation.createMany({ data: recs.map((r) => ({ userId, kind: r.kind, nodeId: r.nodeId, title: r.title, titleHi: r.titleHi, reason: r.reason, reasonHi: r.reasonHi, priority: r.priority, attemptId: attemptId ?? null, createdAt: now })) }),
  ]);
  return recs;
}
