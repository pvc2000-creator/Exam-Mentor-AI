import { afterEach, describe, expect, it, vi } from "vitest";
import { pickMistakeRetests, scoreBandAdvice, countByType, STUDENT_ERROR_INFO, STUDENT_ERROR_TYPES } from "@/lib/engine/student-errors";
import { buildRecommendations } from "@/lib/engine/recommendations";
import { inviteCodeMatches, registrationMode } from "@/lib/server/registration";

const DAY = 86_400_000;
const now = new Date("2026-12-06T10:00:00Z");
const pool = [
  { id: "q1", skillKey: "pct", topicId: "t-pct" },
  { id: "q2", skillKey: "pct", topicId: "t-pct" },
  { id: "q3", skillKey: "avg", topicId: "t-avg" },
  { id: "q4", skillKey: "ratio", topicId: "t-ratio" },
];

describe("student error types", () => {
  it("maps every type to an engine category with English and Hindi labels", () => {
    for (const t of STUDENT_ERROR_TYPES) {
      expect(STUDENT_ERROR_INFO[t].label.length).toBeGreaterThan(2);
      expect(STUDENT_ERROR_INFO[t].labelHi.length).toBeGreaterThan(2);
      expect(STUDENT_ERROR_INFO[t].category).toBeTruthy();
    }
    expect(countByType([{ studentErrorType: "RUSHED" }, { studentErrorType: "RUSHED" }, { studentErrorType: null }]).RUSHED).toBe(2);
  });
});

describe("pickMistakeRetests", () => {
  it("re-tests a concept mistake with a new question on the same skill", () => {
    const picks = pickMistakeRetests({ mistakes: [{ questionId: "q1", skillKey: "pct", topicId: "t-pct", studentErrorType: "CONCEPT", lastSeenAt: new Date(now.getTime() - DAY) }], pool, seenIds: new Set(["q1"]), max: 5, now });
    expect(picks).toHaveLength(1);
    expect(picks[0]).toMatchObject({ questionId: "q2", previouslySeen: false });
    expect(picks[0].reason).toMatch(/new question on the same skill/);
  });

  it("re-uses the same question for a slip, but only after the gap", () => {
    const m = (days: number) => [{ questionId: "q3", skillKey: "avg", topicId: "t-avg", studentErrorType: "READING" as const, lastSeenAt: new Date(now.getTime() - days * DAY) }];
    expect(pickMistakeRetests({ mistakes: m(1), pool, seenIds: new Set(["q3"]), max: 5, now })).toHaveLength(0);
    const later = pickMistakeRetests({ mistakes: m(3), pool, seenIds: new Set(["q3"]), max: 5, now });
    expect(later[0]).toMatchObject({ questionId: "q3", previouslySeen: true });
  });

  it("inside the gap, a slip is re-tested with a new question on the same skill instead of being skipped", () => {
    const picks = pickMistakeRetests({ mistakes: [{ questionId: "q1", skillKey: "pct", topicId: "t-pct", studentErrorType: "RUSHED", lastSeenAt: new Date(now.getTime() - DAY) }], pool, seenIds: new Set(["q1"]), max: 5, now });
    expect(picks).toHaveLength(1);
    expect(picks[0]).toMatchObject({ questionId: "q2", previouslySeen: false });
  });

  it("a knowledge mistake with no new question left falls back to the same question after the gap", () => {
    const picks = pickMistakeRetests({ mistakes: [{ questionId: "q3", skillKey: "avg", topicId: "t-avg", studentErrorType: "CONCEPT", lastSeenAt: new Date(now.getTime() - 3 * DAY) }], pool, seenIds: new Set(["q3"]), max: 5, now });
    expect(picks[0]).toMatchObject({ questionId: "q3", previouslySeen: true });
  });

  it("every error type has Hindi advice and a Hindi hint", () => {
    for (const t of STUDENT_ERROR_TYPES) {
      expect(STUDENT_ERROR_INFO[t].hintHi.length).toBeGreaterThan(5);
    }
  });

  it("respects the cap, one pick per skill, most recent first", () => {
    const mistakes = [
      { questionId: "q1", skillKey: "pct", topicId: "t-pct", studentErrorType: "FORGOT" as const, lastSeenAt: new Date(now.getTime() - 5 * DAY) },
      { questionId: "q2", skillKey: "pct", topicId: "t-pct", studentErrorType: "FORGOT" as const, lastSeenAt: new Date(now.getTime() - 4 * DAY) },
      { questionId: "q4", skillKey: "ratio", topicId: "t-ratio", studentErrorType: "RUSHED" as const, lastSeenAt: new Date(now.getTime() - 3 * DAY) },
    ];
    const picks = pickMistakeRetests({ mistakes, pool, seenIds: new Set(["q1", "q2", "q4"]), max: 1, now });
    expect(picks.map((p) => p.questionId)).toEqual(["q4"]);
    const all = pickMistakeRetests({ mistakes, pool, seenIds: new Set(["q1", "q2", "q4"]), max: 10, now });
    expect(new Set(all.map((p) => p.topicId)).size).toBe(all.length);
  });
});

describe("score band advice", () => {
  it("gives a band for every score", () => {
    expect(scoreBandAdvice(25).band).toBe("foundation");
    expect(scoreBandAdvice(55).band).toBe("building");
    expect(scoreBandAdvice(70).band).toBe("competitive");
    expect(scoreBandAdvice(90).band).toBe("strong");
  });
});

describe("recommendations from the error log", () => {
  it("adds advice for the most common marked error types", () => {
    const recs = buildRecommendations([], { totalAttempts: 30, now, incorrectToRetry: 0, studentErrors: { READING: 4, CONCEPT: 2, RUSHED: 1 }, taggedMistakesOpen: 3 });
    const fix = recs.filter((r) => r.kind === "FIX_ERROR_TYPE");
    expect(fix.map((r) => r.nodeId)).toEqual(["READING", "CONCEPT"]);
    expect(fix[0].reason).toMatch(/4 of your 7 wrong answers/);
    expect(recs.some((r) => r.kind === "RETEST_MISTAKES")).toBe(true);
  });
});

describe("registration mode", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("defaults to closed in production and open otherwise", () => {
    vi.stubEnv("REGISTRATION_MODE", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(registrationMode()).toBe("closed");
    vi.stubEnv("NODE_ENV", "development");
    expect(registrationMode()).toBe("open");
  });
  it("treats invite mode without a code as closed, and checks the code", () => {
    vi.stubEnv("REGISTRATION_MODE", "invite");
    vi.stubEnv("INVITE_CODE", "");
    expect(registrationMode()).toBe("closed");
    vi.stubEnv("INVITE_CODE", "mp-trial-2026");
    expect(registrationMode()).toBe("invite");
    expect(inviteCodeMatches("mp-trial-2026")).toBe(true);
    expect(inviteCodeMatches(" mp-trial-2026 ")).toBe(true);
    expect(inviteCodeMatches("wrong")).toBe(false);
    expect(inviteCodeMatches(null)).toBe(false);
  });
});
