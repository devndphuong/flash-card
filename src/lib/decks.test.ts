import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { type DeckRef, type JlptWord, type KanjiInfo, JLPT_LEVELS, decodeDeck, encodeDeck, hanVietLabel, jlptCards, kanjiCard, kanjiIn } from "./decks";
import { hardCardIds, isHard, srsQueue } from "./progress";
import { DEFAULT_SETTINGS, normalizeSettings } from "./settings";
import { isDue } from "./srs";
import { dayArb, deckArb, srsStateArb, storeArb } from "./testing/arbitraries";

const idsArb = fc.uniqueArray(fc.integer({ min: 1, max: 999 }), { minLength: 1, maxLength: 8 });
const levelArb = fc.constantFrom(...JLPT_LEVELS);

const deckRefArb: fc.Arbitrary<DeckRef> = fc.oneof(
  idsArb.map((ids) => ({ kind: "lesson", ids }) as const),
  idsArb.map((ids) => ({ kind: "alphabet", ids }) as const),
  levelArb.map((level) => ({ kind: "jlpt", level }) as const),
  fc.oneof(levelArb, fc.constant("lesson" as const)).map((level) => ({ kind: "kanji", level }) as const),
  fc.constant({ kind: "due" } as const),
  fc.constant({ kind: "hard" } as const),
);

describe("deck references", () => {
  it("survive a round trip through the URL / localStorage string", () => {
    fc.assert(fc.property(deckRefArb, (deck) => {
        expect(decodeDeck(encodeDeck(deck))).toEqual(deck);
      }));
  });

  it("never throw on arbitrary text, and anything accepted encodes back to the same text", () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        const deck = decodeDeck(text);
        if (deck) expect(decodeDeck(encodeDeck(deck))).toEqual(deck);
      }),
    );
  });

  it("reject malformed values (bug class: a bad ?deck= link crashing the page)", () => {
    for (const bad of ["", "lesson:", "lesson:1,,2", "lesson:a", "jlpt:6", "jlpt:0", "jlpt:", "kanji:x", "due:1", "hard:x", "foo", "lesson:1.5"]) {
      expect(decodeDeck(bad)).toBeNull();
    }
  });
});

describe("settings", () => {
  it("always come back valid, whatever was stored", () => {
    fc.assert(
      fc.property(fc.anything(), (value) => {
        const s = normalizeSettings(value);
        expect(Number.isInteger(s.dailyGoal) && s.dailyGoal >= 1).toBe(true);
        expect(["system", "light", "dark"]).toContain(s.theme);
        expect(typeof s.autoSpeak).toBe("boolean");
        expect(["mincho", "gothic", "kyokasho"]).toContain(s.cardFont);
      }),
    );
  });

  it("keep valid values untouched", () => {
    const custom = { dailyGoal: 50, theme: "dark", autoSpeak: true, speakOnFlip: true, speakExamples: true, showExampleMeaning: true, cardFont: "kyokasho", sidebarCollapsed: true };
    expect(normalizeSettings(custom)).toEqual(custom);
    // Settings saved before the new options existed keep their values and get defaults for the rest.
    expect(normalizeSettings({ dailyGoal: 30, theme: "light", autoSpeak: true })).toEqual({ ...DEFAULT_SETTINGS, dailyGoal: 30, theme: "light", autoSpeak: true });
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
  });
});

describe("SRS queue and hard words", () => {
  it("queues each due card of the deck plus at most newLimit unseen cards, without duplicates", () => {
    fc.assert(
      fc.property(deckArb(), storeArb, dayArb, fc.nat(20), (deck, store, day, newLimit) => {
        const queue = srsQueue(deck, store, day, newLimit);
        const ids = queue.map((c) => c.uniqueId);
        expect(new Set(ids).size).toBe(ids.length);
        const fresh = queue.filter((c) => !store.cards[c.uniqueId]);
        expect(fresh.length).toBeLessThanOrEqual(newLimit);
        for (const card of queue) {
          const state = store.cards[card.uniqueId];
          if (state) expect(isDue(state, day)).toBe(true);
        }
        const dueInDeck = deck.filter((c) => store.cards[c.uniqueId] && isDue(store.cards[c.uniqueId], day));
        expect(new Set(dueInDeck.map((c) => c.uniqueId)).size).toBe(queue.length - fresh.length);
      }),
    );
  });

  it("lists exactly the hard cards, most forgotten first", () => {
    fc.assert(
      fc.property(storeArb, (store) => {
        const ids = hardCardIds(store);
        expect(new Set(ids)).toEqual(new Set(Object.keys(store.cards).filter((id) => isHard(store.cards[id]))));
        const lapses = ids.map((id) => store.cards[id].lapses);
        expect(lapses).toEqual([...lapses].sort((a, b) => b - a));
      }),
    );
  });

  it("never marks a card that was never forgotten as hard", () => {
    fc.assert(fc.property(srsStateArb, (state) => {
        expect(isHard({ ...state, lapses: 0 })).toBe(false);
      }));
  });
});

describe("generated cards", () => {
  const wordArb: fc.Arbitrary<JlptWord> = fc.record({
    w: fc.string({ minLength: 1, maxLength: 4 }),
    r: fc.string({ minLength: 1, maxLength: 6 }),
    m: fc.string({ maxLength: 8 }),
    vi: fc.option(fc.string({ minLength: 1, maxLength: 8 }), { nil: undefined }),
  });

  it("JLPT cards get distinct uniqueIds when word+reading pairs are distinct", () => {
    fc.assert(
      fc.property(fc.uniqueArray(wordArb, { selector: (w) => `${w.w}|${w.r}`, maxLength: 20 }), levelArb, (rows, level) => {
        const ids = jlptCards(rows, level).map((c) => c.uniqueId);
        expect(new Set(ids).size).toBe(rows.length);
        expect(ids.every((id) => id.startsWith("jlpt:"))).toBe(true);
      }),
    );
  });

  it("JLPT cards prefer the Vietnamese meaning", () => {
    const [card] = jlptCards([{ w: "食べる", r: "たべる", m: "to eat", vi: "ăn" }], 5);
    expect(card.meaning).toBe("ăn");
    expect(card.romaji).toBe("taberu");
  });

  it("kanji cards show Hán Việt and are keyed by the character", () => {
    const info: KanjiInfo = { s: 4, j: 5, f: 1, on: ["にち"], kun: ["ひ", "-び"], m: ["Day"], hv: ["nhật"], mv: "Mặt trời", r: 72 };
    const card = kanjiCard("日", info);
    expect(card.uniqueId).toBe("kanji:日");
    expect(card.meaning).toBe("NHẬT — Mặt trời");
    expect(card.reading).toBe("にち、ひ、び");
  });

  it("Hán Việt label lists a syllable once even when its tone mark is placed differently (bug: THUỶ, THỦY)", () => {
    const base: KanjiInfo = { s: 4, j: 5, f: 1, on: [], kun: [], m: [], hv: [], mv: "", r: null };
    expect(hanVietLabel({ ...base, hv: ["thuỷ", "thủy"] })).toBe("THUỶ");
    expect(hanVietLabel({ ...base, hv: ["hoà", "hòa", "hoạ"] })).toBe("HOÀ, HOẠ");
    expect(hanVietLabel({ ...base, hv: ["hành", "hàng"] })).toBe("HÀNH, HÀNG");
  });

  it("kanjiIn keeps only CJK ideographs, once each, in order", () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        const chars = kanjiIn(text);
        expect(new Set(chars).size).toBe(chars.length);
        for (const ch of chars) expect(text).toContain(ch);
      }),
    );
    expect(kanjiIn("日本語の日本")).toEqual(["日", "本", "語"]);
  });
});
