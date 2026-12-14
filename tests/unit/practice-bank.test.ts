import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/rng";
import { buildPracticeSet, MATHS_TOPICS, REASONING_TOPICS } from "@/lib/questions/practice-bank";
import { MATHS_TEMPLATES } from "@/lib/questions/templates-maths";
import { REASONING_TEMPLATES, compose, follows, concl, ord } from "@/lib/questions/templates-reasoning";
import { validateQuestion, hasErrors } from "@/lib/questions/validate";
import { loadConfigFile, lookupFromConfig } from "@/lib/server/syllabus";

const cfg = loadConfigFile();
const lookup = lookupFromConfig(cfg);
const weights: Record<string, number> = {};
for (const s of cfg.syllabus) for (const t of s.topics) weights[t.id] = t.weight;

describe("practice bank", () => {
  it("builds valid, unique maths and reasoning questions, each with a short trick, waiting for review", () => {
    const seen = new Set<string>();
    const m = buildPracticeSet(MATHS_TOPICS, weights, 400, seen);
    const r = buildPracticeSet(REASONING_TOPICS, weights, 400, seen);
    expect(m.questions).toHaveLength(400);
    expect(r.questions).toHaveLength(400);
    for (const q of [...m.questions, ...r.questions]) {
      expect(hasErrors(validateQuestion(q, lookup))).toBe(false);
      expect(q.verificationStatus).toBe("PENDING_REVIEW");
      expect(q.explanation).toContain("Short trick");
      expect(q.explanationHi).toContain("शॉर्ट ट्रिक");
      expect(q.stemHi).toBeTruthy();
      expect(q.stem).not.toMatch(/\b(1|2|3|21|22|23)th\b/);
    }
  });

  it("never repeats the same question wording, and Hindi text is never a copy of the English", () => {
    const seen = new Set<string>();
    const qs = [...buildPracticeSet(MATHS_TOPICS, weights, 600, seen).questions, ...buildPracticeSet(REASONING_TOPICS, weights, 600, seen).questions];
    const stems = qs.map((q) => q.stem.trim().toLowerCase().replace(/\s+/g, " "));
    expect(new Set(stems).size).toBe(stems.length);
    for (const q of qs) expect(q.stemHi).not.toBe(q.stem);
  });

  it("every new template uses a topic from the exam config", () => {
    for (const t of [...MATHS_TEMPLATES, ...REASONING_TEMPLATES]) {
      expect(lookup.subjectOfTopic(t.topicId)).toBe(t.subjectId);
      expect(lookup.topicOfSubtopic(t.subtopicId)).toBe(t.topicId);
    }
  });

  it("is the same every time it is built (seeded)", () => {
    const a = buildPracticeSet(["ar-speed"], weights, 20, new Set()).questions.map((q) => q.stem);
    const b = buildPracticeSet(["ar-speed"], weights, 20, new Set()).questions.map((q) => q.stem);
    expect(a).toEqual(b);
  });
});

describe("reasoning solvers", () => {
  it("syllogisms: classic cases", () => {
    // All A are B, All B are C → All A are C follows; Some C are A follows; All C are A does not.
    expect(follows([["all", 0, 1], ["all", 1, 2]], ["all", 0, 2])).toBe(true);
    expect(follows([["all", 0, 1], ["all", 1, 2]], ["some", 2, 0])).toBe(true);
    expect(follows([["all", 0, 1], ["all", 1, 2]], ["all", 2, 0])).toBe(false);
    // Some A are B, No B is C → Some A are not C follows; No A is C does not.
    expect(follows([["some", 0, 1], ["no", 1, 2]], ["somenot", 0, 2])).toBe(true);
    expect(follows([["some", 0, 1], ["no", 1, 2]], ["no", 0, 2])).toBe(false);
    // All A are B, No B is C → No A is C.
    expect(follows([["all", 0, 1], ["no", 1, 2]], ["no", 0, 2])).toBe(true);
  });

  it("inequalities", () => {
    // P > Q ≥ R = S < T
    const syms = [">", "≥", "=", "<"] as const;
    expect(concl([...syms], 0, 3, ">")).toBe(true);
    expect(concl([...syms], 1, 3, "≥")).toBe(true);
    expect(concl([...syms], 1, 3, ">")).toBe(false);
    expect(concl([...syms], 0, 4, ">")).toBe(false);
    expect(concl([...syms], 3, 0, "<")).toBe(true);
  });

  it("family relations", () => {
    expect(compose("father", "father")?.[1]).toBe("दादा");
    expect(compose("sister", "mother")?.[1]).toBe("मौसी");
    expect(compose("husband", "daughter")?.[1]).toBe("दामाद");
    expect(compose("son", "brother")?.[1]).toBe("भतीजा");
    expect(compose("husband", "brother")).toBeNull(); // Y cannot be both a wife and a brother
  });

  it("calendar template matches the real calendar (15 August 1947 was a Friday)", () => {
    expect(new Date(Date.UTC(1947, 7, 15)).getUTCDay()).toBe(5);
    const t = REASONING_TEMPLATES.find((x) => x.id === "calendar-real-date")!;
    let checked = 0;
    for (let s = 1; s < 200 && checked < 30; s++) {
      try {
        const v = t.build(mulberry32(s));
        const m = v.stem.match(/was (\d+) (\w+) (\d+)\?/)!;
        const month = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].indexOf(m[2]);
        const day = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date(Date.UTC(+m[3], month, +m[1])).getUTCDay()];
        expect(v.options.find((o) => o.key === v.correctOption)!.text).toBe(day);
        checked++;
      } catch { /* retry draws */ }
    }
    expect(checked).toBe(30);
  });

  it("ordinals", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101].map(ord)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "101st"]);
  });
});
