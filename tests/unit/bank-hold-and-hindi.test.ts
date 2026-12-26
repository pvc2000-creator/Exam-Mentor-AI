import { describe, expect, it } from "vitest";
import { pick } from "@/lib/i18n";
import { applyBankFixes, type BankFix, type BankHold, type BankRetire } from "@/lib/questions/bank-fixes";
import type { QuestionInput } from "@/lib/questions/types";

describe("Hindi option fallback", () => {
  it("shows the English text when the Hindi text is blank or missing", () => {
    expect(pick("HI", "Kanpur", "")).toBe("Kanpur");
    expect(pick("HI", "Kanpur", null)).toBe("Kanpur");
    expect(pick("HI", "Kanpur", undefined)).toBe("Kanpur");
    expect(pick("HI", "Kanpur", "कानपुर")).toBe("कानपुर");
    expect(pick("EN", "Kanpur", "कानपुर")).toBe("Kanpur");
  });
});

describe("held and retired questions", () => {
  const q = (id: string): QuestionInput => ({
    id, stem: `Question ${id}`, options: [{ key: "A", text: "a" }, { key: "B", text: "b" }, { key: "C", text: "c" }, { key: "D", text: "d" }],
    correctOption: "A", verificationStatus: "VERIFIED",
  } as unknown as QuestionInput);
  const bf = {
    fixes: new Map<string, BankFix>(),
    retire: new Map<string, BankRetire>([["q_r", { id: "q_r", exam: "x", reason: "repeat" }]]),
    hold: new Map<string, BankHold>([["q_h", { id: "q_h", exam: "x", reason: "not confirmed" }]]),
  };

  it("drops retired questions and marks held ones PENDING_REVIEW so mocks skip them", () => {
    const out = applyBankFixes([q("q_ok"), q("q_r"), q("q_h")], bf);
    expect(out.map((x) => x.id)).toEqual(["q_ok", "q_h"]);
    expect(out[0].verificationStatus).toBe("VERIFIED");
    expect(out[1].verificationStatus).toBe("PENDING_REVIEW");
    expect(out[1].reviewNotes).toContain("not confirmed");
  });
});
