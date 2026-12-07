import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { deckForChapters, sanitizeChapterIds, toggleChapterId, type Chapter } from "./chapters";
import { keyToCommand } from "./shortcuts";
import { type VisibleFields, VISIBLE_FIELD_KEYS, normalizeVisibleFields, parseJSON } from "./storage";
import { deckArb } from "./testing/arbitraries";

const chaptersArb: fc.Arbitrary<Chapter[]> = fc
  .uniqueArray(fc.integer({ min: 1, max: 40 }), { minLength: 1, maxLength: 6 })
  .chain((ids) =>
    fc.tuple(...ids.map((id) => deckArb(4).map((dataFlashCard) => ({ id, chapTer: `Bài ${id}`, dataFlashCard })))),
  );

describe("saved settings (bug: corrupted localStorage crashed the page)", () => {
  it("parseJSON never throws and only returns validated values", () => {
    const isNumber = (v: unknown): v is number => typeof v === "number";
    fc.assert(
      fc.property(fc.option(fc.oneof(fc.string(), fc.json()), { nil: null }), (raw) => {
        const value = parseJSON(raw, isNumber, -1);
        expect(typeof value).toBe("number");
      }),
    );
  });

  it("visible fields always have the four boolean keys", () => {
    const defaults: VisibleFields = { word: true, reading: false, romaji: false, type: true };
    fc.assert(
      fc.property(fc.anything(), (value) => {
        const fields = normalizeVisibleFields(value, defaults);
        expect(Object.keys(fields).sort()).toEqual([...VISIBLE_FIELD_KEYS].sort());
        for (const key of VISIBLE_FIELD_KEYS) expect(typeof fields[key]).toBe("boolean");
      }),
    );
  });
});

describe("chapter selection", () => {
  it("sanitizes any saved value to a non-empty list of distinct existing chapters", () => {
    fc.assert(
      fc.property(chaptersArb, fc.anything(), (chapters, saved) => {
        const ids = sanitizeChapterIds(saved, chapters);
        expect(ids.length).toBeGreaterThan(0);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(chapters.some((c) => c.id === id)).toBe(true);
      }),
    );
  });

  it("the last selected chapter cannot be removed, others toggle on and off", () => {
    fc.assert(
      fc.property(fc.uniqueArray(fc.nat(30), { minLength: 1, maxLength: 8 }), fc.nat(30), (selected, id) => {
        const once = toggleChapterId(selected, id);
        expect(once.length).toBeGreaterThan(0);
        if (selected.length === 1 && selected[0] === id) expect(once).toEqual(selected);
        else expect(new Set(toggleChapterId(once, id))).toEqual(new Set(selected));
      }),
    );
  });

  it("the deck holds every card of the selected chapters, tagged with its chapter", () => {
    fc.assert(
      fc.property(chaptersArb, (chapters) => {
        const ids = chapters.map((c) => c.id);
        const deck = deckForChapters(chapters, ids);
        expect(deck.length).toBe(chapters.reduce((n, c) => n + c.dataFlashCard.length, 0));
        const expected = chapters.flatMap((c) => c.dataFlashCard.map(() => c.id));
        expect(deck.map((card) => card.idChapter)).toEqual(expected);
      }),
    );
  });
});

describe("keyboard shortcuts", () => {
  const modeArb = fc.constantFrom("binary" as const, "srs" as const);

  it("never hijacks browser shortcuts (bug: Ctrl+R shuffled instead of only reloading)", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 1 }), modeArb, fc.constantFrom("ctrlKey", "metaKey", "altKey"), (key, mode, mod) => {
        expect(keyToCommand({ key, [mod]: true }, mode)).toBeNull();
      }),
    );
  });

  it("ignores held keys and typing inside form fields", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 1 }), modeArb, fc.constantFrom("INPUT", "TEXTAREA", "SELECT", "input"), (key, mode, tag) => {
        expect(keyToCommand({ key, targetTag: tag }, mode)).toBeNull();
        expect(keyToCommand({ key, repeat: true }, mode)).toBeNull();
      }),
    );
  });

  it("is case-insensitive (Caps Lock on still works)", () => {
    fc.assert(
      fc.property(fc.constantFrom(..."adrsqfv".split("")), modeArb, (key, mode) => {
        expect(keyToCommand({ key: key.toUpperCase() }, mode)).toEqual(keyToCommand({ key }, mode));
        expect(keyToCommand({ key }, mode)).not.toBeNull();
      }),
    );
  });

  it("keeps the original shortcuts in normal study", () => {
    expect(keyToCommand({ key: "d" }, "binary")).toEqual({ type: "known" });
    expect(keyToCommand({ key: "6" }, "binary")).toEqual({ type: "known" });
    expect(keyToCommand({ key: "a" }, "binary")).toEqual({ type: "unknown" });
    expect(keyToCommand({ key: "4" }, "binary")).toEqual({ type: "unknown" });
    expect(keyToCommand({ key: "q" }, "binary")).toEqual({ type: "prev" });
    expect(keyToCommand({ key: "+" }, "binary")).toEqual({ type: "toggleReading" });
    expect(keyToCommand({ key: " ", targetTag: "BUTTON" }, "binary")).toBeNull();
    expect(keyToCommand({ key: "3" }, "srs")).toEqual({ type: "grade", grade: "good" });
  });
});
