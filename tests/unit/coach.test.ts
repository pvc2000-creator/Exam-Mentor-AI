import { describe, expect, it } from "vitest";
import { carefulWords, hasCarefulWord, markText, skipAdvice, splitCareful, strategyFor, timePlan, STRATEGIES } from "@/lib/coach";
import { beatBest, dayStreak, earnedBadges, expectedMocks, findPatterns, longestRun, mistakeFixes, planPhases, planStatus } from "@/lib/engine/coach";
import { choiceToType, typeToChoice, REVIEW_CHOICES } from "@/lib/engine/student-errors";

const at = (iso: string) => new Date(iso);

describe("careful words (NOT / EXCEPT / ONLY)", () => {
  it("spots them in English and Hindi, as whole words only", () => {
    expect(hasCarefulWord("Which of the following is NOT a constitutional body?")).toBe(true);
    expect(hasCarefulWord("All are rivers except")).toBe(true);
    expect(hasCarefulWord("Nothing to see in this nothingness")).toBe(false);
    expect(hasCarefulWord("Who wrote Godan?", "निम्नलिखित में से कौन संवैधानिक निकाय नहीं है?")).toBe(true);
    expect(carefulWords("Which is not true? Only one")).toEqual(["NOT", "ONLY"]);
  });
  it("splits text so the review can highlight the word", () => {
    const parts = splitCareful("Which is NOT a river?");
    expect(parts.filter((p) => p.mark).map((p) => p.text)).toEqual(["NOT"]);
    expect(parts.map((p) => p.text).join("")).toBe("Which is NOT a river?");
  });
});

describe("strategy coach", () => {
  it("never says skip without negative marking", () => {
    expect(skipAdvice(4, 1, 0)).toBe("ATTEMPT");
  });
  it("Railways (−1/3): attempt with 2 options left, skip a blind guess among 4", () => {
    const s = strategyFor("RAILWAYS");
    expect(skipAdvice(2, s.marking.correct, s.marking.incorrect)).toBe("ATTEMPT");
    expect(skipAdvice(3, s.marking.correct, s.marking.incorrect)).toBe("YOUR_CALL");
    expect(skipAdvice(4, s.marking.correct, s.marking.incorrect)).toBe("SKIP");
    expect(markText(s.marking.incorrect)).toBe("−1/3");
  });
  it("time plans add up to the exam time", () => {
    for (const s of STRATEGIES) {
      const p = timePlan(s);
      const sum = p.sections.reduce((a, x) => a + x.minutes, 0) + p.check;
      if (s.sectionalMinutes) expect(sum).toBe(s.sectionalMinutes * s.sections.length);
      else expect(sum).toBe(s.minutes);
      expect(s.sections.reduce((a, x) => a + x.questions, 0)).toBe(s.questions);
    }
  });
  it("falls back to MP Constable for an unknown exam", () => {
    expect(strategyFor(null).code).toBe("MP_POLICE_CONSTABLE");
  });
});

describe("What happened here? choices", () => {
  it("map to stored types, with slips split by question kind", () => {
    expect(REVIEW_CHOICES).toHaveLength(5);
    expect(choiceToType("SLIP", true)).toBe("CALCULATION");
    expect(choiceToType("SLIP", false)).toBe("RUSHED");
    expect(choiceToType("MISREAD", false)).toBe("READING");
    for (const c of REVIEW_CHOICES) expect(typeToChoice(choiceToType(c.id, false))).toBe(c.id);
    expect(typeToChoice("FORGOT")).toBe("DIDNT_KNOW");
  });
});

describe("praise and badges", () => {
  it("counts a study streak in India time, ending today or yesterday", () => {
    const now = at("2026-12-19T10:00:00Z");
    expect(dayStreak([at("2026-12-19T03:00:00Z"), at("2026-12-18T03:00:00Z"), at("2026-12-17T03:00:00Z")], now)).toBe(3);
    expect(dayStreak([at("2026-12-18T03:00:00Z")], now)).toBe(1);
    expect(dayStreak([at("2026-12-16T03:00:00Z")], now)).toBe(0);
  });
  it("finds fixed mistakes and runs of right answers", () => {
    const rows = [
      { skillKey: "a", isCorrect: false, at: at("2026-12-01"), attemptId: "t1" },
      { skillKey: "a", isCorrect: true, at: at("2026-12-02"), attemptId: "t2" },
      { skillKey: "b", isCorrect: true, at: at("2026-12-02"), attemptId: "t2" },
    ];
    expect(mistakeFixes(rows)).toEqual(["t2"]);
    expect(longestRun([1, 2, 3, 4, 5, 6].map((p) => ({ position: p, isCorrect: p !== 2 })))).toEqual({ length: 4, from: 3, to: 6 });
  });
  it("awards badges from facts", () => {
    expect(beatBest([40, 35, 50])).toBe(true);
    expect(beatBest([40, 35])).toBe(false);
    const ids = earnedBadges({ mocks: 5, bestBeaten: true, fixes: 5, streak: 3, carefulRight: 2, selfChecks: 1, ownTags: 3 });
    expect(ids).toEqual(expect.arrayContaining(["FIRST_STEP", "FIVE_MOCKS", "SCORE_CLIMBER", "MISTAKE_FIXER", "STREAK_3", "CALM_FINISHER"]));
    expect(ids).not.toContain("STREAK_7");
  });
});

describe("mistake patterns", () => {
  it("needs 2 tests, then ranks topics by wrong answers with the student's most common reason", () => {
    const rows = [
      { topicId: "pct", attemptId: "1", studentErrorType: "CONCEPT" as const, timeSpentMs: 100_000 },
      { topicId: "pct", attemptId: "2", studentErrorType: "CONCEPT" as const, timeSpentMs: 80_000 },
      { topicId: "pct", attemptId: "2", studentErrorType: "RUSHED" as const, timeSpentMs: 10_000 },
      { topicId: "gk", attemptId: "1", studentErrorType: "READING" as const, timeSpentMs: 20_000 },
    ];
    expect(findPatterns(rows, 1)).toEqual([]);
    const p = findPatterns(rows, 2);
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ topicId: "pct", wrong: 3, kind: "CONCEPT", kindCount: 2, avgSec: 63, perTest: 1.5 });
  });
});

describe("My plan", () => {
  it("splits the days into 4 phases in order, ending on exam day", () => {
    const ph = planPhases(86);
    expect(ph.map((p) => p.id)).toEqual([1, 2, 3, 4]);
    expect(ph[0].startDay).toBe(1);
    expect(ph[3].endDay).toBe(86);
    for (let i = 1; i < 4; i++) expect(ph[i].startDay).toBeLessThanOrEqual(ph[i - 1].endDay + 1);
    expect(expectedMocks(ph, 10)).toBe(0);
    expect(expectedMocks(ph, 86)).toBeGreaterThan(10);
  });
  it("is kind about status", () => {
    expect(planStatus({ practice: 0, mocks: 0 }, { practice: 1, mocks: 0 })).toBe("ON_TRACK");
    expect(planStatus({ practice: 10, mocks: 2 }, { practice: 10, mocks: 2 })).toBe("ON_TRACK");
    expect(planStatus({ practice: 2, mocks: 0 }, { practice: 20, mocks: 3 })).toBe("BEHIND");
    expect(planStatus({ practice: 30, mocks: 5 }, { practice: 20, mocks: 3 })).toBe("AHEAD");
  });
});
