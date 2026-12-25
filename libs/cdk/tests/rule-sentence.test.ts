import { describe, expect, it } from "vitest";
import { rulePieces, ruleText } from "../rule-sentence/words.ts";

const PARTS = ["When ", { slot: "when" }, { slot: "if", before: " and " }, ", then set ", { slot: "what" }, "."] as const;

describe("rule sentence as data", () => {
  it("cuts words, keeps slots in one piece, and knows where no space belongs", () => {
    const pieces = rulePieces(PARTS, (slot) => ({ when: "the sun sets", what: "all lamps" })[slot] ?? null);
    expect(pieces.map(({ text, slot, isClose }) => `${isClose ? "" : " "}${slot ? `[${text}]` : text}`).join("")).toBe(
      " When [the sun sets] [null], then set [all lamps].",
    );
  });

  it("words of a condition come and go with it, the others keep their keys", () => {
    const value = (condition: string | null) => (slot: string) => (slot === "if" ? condition : slot);
    const [without, has] = [rulePieces(PARTS, value(null)), rulePieces(PARTS, value("it rains"))];
    const keys = without.map(({ key }) => key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(has.filter(({ key }) => !keys.includes(key)).map(({ text }) => text)).toEqual(["and"]);
    expect(has.map(({ key }) => key).filter((key) => keys.includes(key))).toEqual(keys);
  });

  it("is one sentence to be read out", () => {
    expect(ruleText(PARTS, (slot) => (slot === "if" ? "it rains" : `(${slot})`))).toBe("When (when) and it rains, then set (what).");
    expect(ruleText(PARTS, (slot) => (slot === "if" ? null : `(${slot})`))).toBe("When (when), then set (what).");
  });
});
