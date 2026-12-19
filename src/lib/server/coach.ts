/**
 * Everything the mentor's coaching screens need, read for one student: streak, badges, wins after a
 * test, top mistake patterns and the dashboard's performance cards. All queries are scoped to userId.
 */
import { prisma } from "./db";
import { hasCarefulWord } from "../coach";
import {
  BADGES, beatBest, dayStreak, earnedBadges, findPatterns, longestRun, mistakeFixes,
  type BadgeFacts, type BadgeId, type Pattern,
} from "../engine/coach";
import type { StudentErrorTypeT } from "../engine/student-errors";

type AttemptRow = {
  id: string;
  submittedAt: Date | null;
  score: number | null;
  maxScore: number | null;
  correctCount: number | null;
  incorrectCount: number | null;
  summary: unknown;
  reviewCompletedAt: Date | null;
  mockTest: { type: string; scope: unknown };
};

const pctOf = (a: AttemptRow) => {
  const p = (a.summary as { percentage?: number } | null)?.percentage;
  if (typeof p === "number") return p;
  return a.maxScore ? Math.max(0, ((a.score ?? 0) / a.maxScore) * 100) : 0;
};
const selfChecked = (a: AttemptRow) => !!(a.summary as { selfCheck?: boolean } | null)?.selfCheck;
const isAuto = (ev: unknown) => !!(ev as { autoTagged?: boolean } | null)?.autoTagged;

async function load(userId: string) {
  const attempts: AttemptRow[] = await prisma.attempt.findMany({
    where: { userId, status: { not: "IN_PROGRESS" }, submittedAt: { not: null } },
    select: { id: true, submittedAt: true, score: true, maxScore: true, correctCount: true, incorrectCount: true, summary: true, reviewCompletedAt: true, mockTest: { select: { type: true, scope: true } } },
    orderBy: { submittedAt: "asc" },
  });
  const ids = attempts.map((a) => a.id);
  const answers = ids.length
    ? await prisma.response.findMany({
        where: { userId, attemptId: { in: ids } },
        select: { attemptId: true, skillKey: true, topicId: true, isCorrect: true, answeredAt: true, createdAt: true, studentErrorType: true, errorEvidence: true, timeSpentMs: true, selectedOption: true },
      })
    : [];
  // Stems only for right answers in the last 20 tests: enough for the "tricky question" praise.
  const recent = ids.slice(-20);
  const carefulRows = recent.length
    ? await prisma.response.findMany({ where: { userId, attemptId: { in: recent }, isCorrect: true }, select: { attemptId: true, question: { select: { stem: true, stemHi: true } } } })
    : [];
  return { attempts, answers, carefulRows };
}

type Loaded = Awaited<ReturnType<typeof load>>;

function factsUpTo(d: Loaded, lastIndex: number, now: Date): BadgeFacts {
  const list = d.attempts.slice(0, lastIndex + 1);
  const keep = new Set(list.map((a) => a.id));
  const answers = d.answers.filter((r) => keep.has(r.attemptId));
  const order = new Map(list.map((a, i) => [a.id, a.submittedAt ?? new Date(0)]));
  const fixes = mistakeFixes(answers.map((r) => ({ skillKey: r.skillKey, isCorrect: r.isCorrect, at: r.answeredAt ?? order.get(r.attemptId) ?? r.createdAt, attemptId: r.attemptId })));
  const lastAt = list[list.length - 1]?.submittedAt ?? now;
  return {
    mocks: list.length,
    bestBeaten: beatBest(list.map(pctOf)),
    fixes: fixes.length,
    streak: dayStreak(list.map((a) => a.submittedAt!).filter(Boolean), lastAt),
    carefulRight: d.carefulRows.filter((r) => keep.has(r.attemptId) && hasCarefulWord(r.question.stem, r.question.stemHi)).length,
    selfChecks: list.filter(selfChecked).length,
    ownTags: answers.filter((r) => r.isCorrect === false && r.studentErrorType && !isAuto(r.errorEvidence)).length,
  };
}

export type Win = { emoji: string; title: string; titleHi: string; detail: string; detailHi: string };

/** What went right in one test, plus any badge it earned. Shown first on the result page. */
export async function attemptWins(userId: string, attemptId: string, now = new Date()) {
  const d = await load(userId);
  const i = d.attempts.findIndex((a) => a.id === attemptId);
  if (i < 0) return { wins: [] as Win[], newBadges: [] as Array<Omit<(typeof BADGES)[number], "earned"> & { earned: boolean }>, best: false, change: null as number | null };
  const a = d.attempts[i];
  const pct = pctOf(a);
  const before = d.attempts.slice(0, i).map(pctOf);
  const best = before.length > 0 && pct > Math.max(...before);
  const change = before.length ? Math.round(pct - before[before.length - 1]) : null;
  const wins: Win[] = [];
  if (best) wins.push({ emoji: "🎉", title: "Best score yet!", titleHi: "अब तक का सबसे अच्छा स्कोर!", detail: `${Math.round(pct)}%, better than every test before. Your hard work is paying off.`, detailHi: `${Math.round(pct)}%, पिछले हर टेस्ट से बेहतर। आपकी मेहनत रंग ला रही है।` });
  else if (change !== null && change > 0) wins.push({ emoji: "📈", title: `Up ${change}% from last time`, titleHi: `पिछली बार से ${change}% ज़्यादा`, detail: "Step by step, you're getting better.", detailHi: "कदम-दर-कदम आप बेहतर हो रहे हैं।" });

  const rows = await prisma.response.findMany({ where: { attemptId, userId }, select: { isCorrect: true, mockTestQuestion: { select: { position: true } } } });
  const run = longestRun(rows.map((r) => ({ position: r.mockTestQuestion.position, isCorrect: r.isCorrect })));
  if (run.length >= 5) wins.push({ emoji: "✅", title: `${run.length} right in a row`, titleHi: `लगातार ${run.length} सही`, detail: `Q ${run.from} to ${run.to} without a single slip.`, detailHi: `प्रश्न ${run.from} से ${run.to} तक बिना एक भी चूक।` });

  const careful = d.carefulRows.filter((r) => r.attemptId === attemptId && hasCarefulWord(r.question.stem, r.question.stemHi)).length;
  if (careful >= 2) wins.push({ emoji: "👀", title: `Spotted ${careful} tricky questions`, titleHi: `${careful} पेचीदा प्रश्न पकड़े`, detail: "Sharp eyes on NOT, EXCEPT and ONLY.", detailHi: "\"नहीं\", \"को छोड़कर\", \"केवल\" पर तेज़ नज़र।" });

  const keep = new Set(d.attempts.slice(0, i + 1).map((x) => x.id));
  const order = new Map(d.attempts.map((x) => [x.id, x.submittedAt ?? new Date(0)]));
  const fixed = mistakeFixes(d.answers.filter((r) => keep.has(r.attemptId)).map((r) => ({ skillKey: r.skillKey, isCorrect: r.isCorrect, at: r.answeredAt ?? order.get(r.attemptId) ?? r.createdAt, attemptId: r.attemptId }))).filter((x) => x === attemptId).length;
  if (fixed >= 1) wins.push({ emoji: "🔧", title: fixed === 1 ? "Fixed an old mistake" : `Fixed ${fixed} old mistakes`, titleHi: fixed === 1 ? "एक पुरानी गलती सुधारी" : `${fixed} पुरानी गलतियाँ सुधारीं`, detail: "You got right what you once got wrong. That's real learning.", detailHi: "जो पहले गलत हुआ था, वह अब सही किया। यही असली सीख है।" });

  if (selfChecked(a)) wins.push({ emoji: "🧘", title: "Checked your work", titleHi: "अपना काम जाँचा", detail: "You re-checked before submitting. That's a topper's habit.", detailHi: "आपने जमा करने से पहले दोबारा जाँचा। यह टॉपर्स की आदत है।" });

  if (wins.length === 0 && i === 0) wins.push({ emoji: "🚀", title: "Your first test is done!", titleHi: "आपका पहला टेस्ट पूरा!", detail: "Now we know your starting point, and every mock from here is made for you.", detailHi: "अब हमें आपकी शुरुआत पता है, और यहाँ से हर मॉक आपके लिए बनेगा।" });
  if (wins.length === 0) wins.push({ emoji: "💪", title: "Another test done", titleHi: "एक और टेस्ट पूरा", detail: "Every test teaches you something. Showing up is the hardest part, and you did it.", detailHi: "हर टेस्ट कुछ सिखाता है। शुरुआत करना सबसे मुश्किल है, और आपने किया।" });

  const had = new Set(i > 0 ? earnedBadges(factsUpTo(d, i - 1, now)) : []);
  const has = earnedBadges(factsUpTo(d, i, now));
  const newBadges = BADGES.filter((b) => has.includes(b.id) && !had.has(b.id)).map(({ earned: _e, ...b }) => ({ ...b, earned: true }));
  return { wins, newBadges, best, change };
}

/** Badges earned so far (and the ones still to earn), plus the study streak. */
export async function badgeBoard(userId: string, now = new Date()) {
  const d = await load(userId);
  const facts = d.attempts.length ? factsUpTo(d, d.attempts.length - 1, now) : { mocks: 0, bestBeaten: false, fixes: 0, streak: 0, carefulRight: 0, selfChecks: 0, ownTags: 0 };
  const streak = dayStreak(d.attempts.map((a) => a.submittedAt!).filter(Boolean), now);
  const earned = new Set<BadgeId>(earnedBadges(facts));
  return { streak, facts, badges: BADGES.map((b) => ({ id: b.id, emoji: b.emoji, name: b.name, nameHi: b.nameHi, how: b.how, howHi: b.howHi, earned: earned.has(b.id) })) };
}

export type PatternView = Pattern & { stepPractice: boolean; stepMock: boolean; windowEnd: Date | null };

/**
 * The student's top mistake patterns over their last 2 to 4 reviewed tests, with progress on the 3-step
 * fix (revise, topic practice, then a full mock).
 */
export async function topPatterns(userId: string, max = 3): Promise<{ patterns: PatternView[]; tests: number }> {
  const recent = await prisma.attempt.findMany({
    where: { userId, reviewCompletedAt: { not: null }, mockTest: { type: { in: ["FULL_LENGTH", "MIXED", "DIAGNOSTIC", "ADAPTIVE_WEAKNESS", "SUBJECT"] } } },
    select: { id: true, submittedAt: true },
    orderBy: { submittedAt: "desc" },
    take: 4,
  });
  if (recent.length < 2) return { patterns: [], tests: recent.length };
  const rows = await prisma.response.findMany({
    where: { userId, attemptId: { in: recent.map((a) => a.id) }, isCorrect: false },
    select: { topicId: true, attemptId: true, studentErrorType: true, timeSpentMs: true },
  });
  const patterns = findPatterns(rows.map((r) => ({ ...r, studentErrorType: r.studentErrorType as StudentErrorTypeT | null })), recent.length, max);
  const windowEnd = recent[0].submittedAt;
  const later = windowEnd
    ? await prisma.attempt.findMany({ where: { userId, submittedAt: { gt: windowEnd } }, select: { submittedAt: true, mockTest: { select: { type: true, scope: true } } }, orderBy: { submittedAt: "asc" } })
    : [];
  return {
    tests: recent.length,
    patterns: patterns.map((p) => {
      const practice = later.find((a) => a.mockTest.type === "TOPIC_PRACTICE" && (a.mockTest.scope as { topicId?: string } | null)?.topicId === p.topicId);
      const mock = practice && later.find((a) => a.mockTest.type === "FULL_LENGTH" && a.submittedAt! > practice.submittedAt!);
      return { ...p, stepPractice: !!practice, stepMock: !!mock, windowEnd };
    }),
  };
}

export type PerfCards = {
  tests: number;
  accuracy: number | null;
  accuracyChange: number | null;
  avgSec: number | null;
  avgSecChange: number | null;
  slips: number | null;
  slipsBefore: number | null;
  scores: Array<{ id: string; pct: number }>;
};

/** Dashboard performance cards: last 3 tests compared with the 3 before them. */
export async function performanceCards(userId: string): Promise<PerfCards> {
  const attempts = await prisma.attempt.findMany({
    where: { userId, status: { not: "IN_PROGRESS" }, submittedAt: { not: null } },
    select: { id: true, score: true, maxScore: true, summary: true },
    orderBy: { submittedAt: "desc" },
    take: 6,
  });
  const empty: PerfCards = { tests: 0, accuracy: null, accuracyChange: null, avgSec: null, avgSecChange: null, slips: null, slipsBefore: null, scores: [] };
  if (!attempts.length) return empty;
  const rows = await prisma.response.findMany({ where: { userId, attemptId: { in: attempts.map((a) => a.id) } }, select: { attemptId: true, isCorrect: true, timeSpentMs: true, selectedOption: true, studentErrorType: true } });
  const group = (ids: string[]) => {
    const set = new Set(ids);
    const list = rows.filter((r) => set.has(r.attemptId) && r.selectedOption);
    if (!list.length) return null;
    return {
      acc: Math.round((list.filter((r) => r.isCorrect).length / list.length) * 100),
      sec: Math.round(list.reduce((s, r) => s + r.timeSpentMs, 0) / list.length / 1000),
    };
  };
  const ids = attempts.map((a) => a.id);
  const now3 = group(ids.slice(0, 3));
  const prev3 = group(ids.slice(3, 6));
  const slipsIn = (id: string | undefined) => (id ? rows.filter((r) => r.attemptId === id && ["RUSHED", "CALCULATION", "READING"].includes(r.studentErrorType ?? "")).length : null);
  return {
    tests: attempts.length,
    accuracy: now3?.acc ?? null,
    accuracyChange: now3 && prev3 ? now3.acc - prev3.acc : null,
    avgSec: now3?.sec ?? null,
    avgSecChange: now3 && prev3 ? now3.sec - prev3.sec : null,
    slips: slipsIn(ids[0]),
    slipsBefore: slipsIn(ids[1]),
    scores: attempts.slice(0, 5).reverse().map((a) => ({ id: a.id, pct: Math.round(pctOf({ ...a, submittedAt: null, correctCount: null, incorrectCount: null, reviewCompletedAt: null, mockTest: { type: "", scope: null } })) })),
  };
}
