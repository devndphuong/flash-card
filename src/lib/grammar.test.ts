import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { GRAMMAR } from "@/data/grammar";
import { grammarByLevel, grammarProgressId, parseMarked, plainText } from "./grammar";

describe("grammar postcards", () => {
  it("removing the markers keeps every other character in order", () => {
    const piece = fc.string().map((s) => s.replace(/[[\]]/g, ""));
    fc.assert(
      fc.property(fc.array(fc.tuple(piece, fc.boolean())), (parts) => {
        const source = parts.map(([t, m]) => (m ? `[${t}]` : t)).join("");
        expect(plainText(source)).toBe(parts.map(([t]) => t).join(""));
        expect(parseMarked(source).every((s) => s.text.length > 0)).toBe(true);
      }),
    );
  });

  it("marks the bracketed part only", () => {
    expect(parseMarked("わたし[は]マイ[です]。")).toEqual([
      { text: "わたし", mark: false },
      { text: "は", mark: true },
      { text: "マイ", mark: false },
      { text: "です", mark: true },
      { text: "。", mark: false },
    ]);
  });

  it("has unique ids, both levels, and well-formed dialogues", () => {
    const ids = GRAMMAR.map(grammarProgressId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(grammarByLevel(5).length).toBeGreaterThanOrEqual(20);
    expect(grammarByLevel(4).length).toBeGreaterThanOrEqual(20);
    for (const point of GRAMMAR) {
      expect(point.dialogue.length).toBeGreaterThanOrEqual(3);
      expect(point.dialogue.some((l) => parseMarked(l.ja).some((s) => s.mark))).toBe(true);
      for (const line of point.dialogue) {
        expect(line.ja.split("[").length).toBe(line.ja.split("]").length);
        expect(line.vi.trim()).not.toBe("");
      }
    }
  });
});
