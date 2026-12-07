import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  type ProgressStore,
  dueCards,
  emptyProgress,
  exportProgress,
  importProgress,
  isProgressStore,
  pickNewCards,
  recordAnswer,
  recordStudyAnswer,
  restoreCard,
  streak,
} from "./progress";
import { GRADES, addDays, isDue } from "./srs";
import { dayArb, deckArb, srsStateArb } from "./testing/arbitraries";

const storeArb: fc.Arbitrary<ProgressStore> = fc
  .record({
    cards: fc.dictionary(fc.string({ minLength: 1, maxLength: 5 }), srsStateArb, { maxKeys: 10 }),
    activity: fc.dictionary(dayArb, fc.integer({ min: 1, max: 500 }), { maxKeys: 10 }),
  })
  .map(({ cards, activity }) => ({ version: 1 as const, cards: { ...cards }, activity: { ...activity } }));

const total = (activity: Record<string, number>) => Object.values(activity).reduce((a, b) => a + b, 0);

describe("progress store", () => {
  it("undo restores the store exactly (bug: Prev left the answer recorded)", () => {
    fc.assert(
      fc.property(storeArb, fc.string({ minLength: 1, maxLength: 5 }), fc.constantFrom(...GRADES), dayArb, (store, id, grade, day) => {
        const previous = store.cards[id];
        const after = restoreCard(recordAnswer(store, id, grade, day), id, previous, day);
        expect(after).toEqual(store);
      }),
    );
  });

  it("each answer adds exactly one to today's activity", () => {
    fc.assert(
      fc.property(storeArb, fc.string({ minLength: 1 }), fc.boolean(), dayArb, (store, id, known, day) => {
        const next = recordStudyAnswer(store, id, known, day);
        expect(total(next.activity)).toBe(total(store.activity) + 1);
        expect(next.activity[day]).toBe((store.activity[day] ?? 0) + 1);
      }),
    );
  });

  it("browsing a chapter does not reschedule a card that is not due yet", () => {
    fc.assert(
      fc.property(storeArb, srsStateArb, fc.boolean(), (store, state, known) => {
        const day = addDays(state.due, -1);
        const withCard = { ...store, cards: { ...store.cards, x: state } };
        expect(recordStudyAnswer(withCard, "x", known, day).cards.x).toBe(state);
      }),
    );
  });

  it("dueCards returns each due card once, earliest first", () => {
    fc.assert(
      fc.property(deckArb(), storeArb, dayArb, (deck, store, day) => {
        const due = dueCards([...deck, ...deck], store, day);
        expect(new Set(due.map((c) => c.uniqueId)).size).toBe(due.length);
        for (const card of due) expect(isDue(store.cards[card.uniqueId], day)).toBe(true);
        for (let i = 1; i < due.length; i++) {
          expect(store.cards[due[i - 1].uniqueId].due <= store.cards[due[i].uniqueId].due).toBe(true);
        }
      }),
    );
  });

  it("pickNewCards only returns unseen, distinct cards, at most the requested count", () => {
    fc.assert(
      fc.property(deckArb(), storeArb, fc.nat(15), (deck, store, count) => {
        const picked = pickNewCards([...deck, ...deck], store, count);
        expect(picked.length).toBe(Math.min(count, deck.filter((c) => !store.cards[c.uniqueId]).length));
        expect(new Set(picked.map((c) => c.uniqueId)).size).toBe(picked.length);
        for (const c of picked) expect(store.cards[c.uniqueId]).toBeUndefined();
      }),
    );
  });

  it("a streak of k consecutive days ending today counts k", () => {
    fc.assert(
      fc.property(dayArb, fc.integer({ min: 1, max: 60 }), fc.boolean(), (day, k, endYesterday) => {
        const end = endYesterday ? addDays(day, -1) : day;
        const activity: Record<string, number> = {};
        for (let i = 0; i < k; i++) activity[addDays(end, -i)] = 1;
        activity[addDays(end, -k - 1)] = 3; // after a gap: must not count
        expect(streak(activity, day)).toBe(k);
      }),
    );
  });

  it("the streak is broken after a day without study", () => {
    fc.assert(
      fc.property(dayArb, fc.integer({ min: 2, max: 30 }), (day, gap) => {
        expect(streak({ [addDays(day, -gap)]: 5 }, day)).toBe(0);
      }),
    );
    expect(streak({}, "2026-12-07")).toBe(0);
  });

  it("export then import gives the same progress back", () => {
    fc.assert(
      fc.property(storeArb, (store) => {
        const result = importProgress(exportProgress(store));
        expect(result).toEqual({ ok: true, store });
      }),
    );
  });

  it("importing any text never throws, and garbage is rejected", () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.json()), (text) => {
        const result = importProgress(text);
        if (result.ok) expect(isProgressStore(result.store)).toBe(true);
        else expect(result.error.length).toBeGreaterThan(0);
      }),
    );
    expect(importProgress('{"version":1,"cards":{"a":{"reps":"x"}},"activity":{}}').ok).toBe(false);
    expect(isProgressStore(emptyProgress())).toBe(true);
  });
});
