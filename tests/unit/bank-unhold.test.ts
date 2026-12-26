import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadBankFixes } from "@/lib/questions/bank-fixes";

describe("loadBankFixes unhold", () => {
  it("a later file's unhold lifts an earlier hold, and a later hold still wins over an older unhold", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bankfix-"));
    const w = (name: string, body: object) => fs.writeFileSync(path.join(dir, name), JSON.stringify({ meta: {}, fixes: [], retire: [], ...body }));
    w("quality-1.json", { hold: [{ id: "q_a", exam: "x", reason: "r" }, { id: "q_b", exam: "x", reason: "r" }] });
    w("quality-2.json", { unhold: [{ id: "q_a", exam: "x", reason: "confirmed" }, { id: "q_c", exam: "x", reason: "confirmed" }] });
    w("quality-3.json", { hold: [{ id: "q_c", exam: "x", reason: "doubt again" }] });
    const bf = loadBankFixes(dir);
    expect(bf.hold.has("q_a")).toBe(false);
    expect(bf.hold.has("q_b")).toBe(true);
    expect(bf.hold.has("q_c")).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });
  it("a later file's unretire brings back an earlier retired repeat", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bankfix-"));
    const w = (name: string, body: object) => fs.writeFileSync(path.join(dir, name), JSON.stringify({ meta: {}, fixes: [], retire: [], ...body }));
    w("quality-1.json", { retire: [{ id: "q_a", exam: "x", reason: "repeat of q_b" }] });
    w("quality-2.json", { unretire: [{ id: "q_a", exam: "x", reason: "q_b goes instead" }], retire: [{ id: "q_b", exam: "x", reason: "repeat of q_a" }] });
    const bf = loadBankFixes(dir);
    expect(bf.retire.has("q_a")).toBe(false);
    expect(bf.retire.has("q_b")).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
