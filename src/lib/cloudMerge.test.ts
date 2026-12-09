import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { mergeGrammarStudy, mergeProgress, normalizeCloudData } from "./cloudMerge";
import { isProgressStore, type ProgressStore } from "./progress";
import type { SrsState } from "./srs";

const day = fc.integer({ min: 0, max: 400 }).map((n) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10));
const state: fc.Arbitrary<SrsState> = fc.record({
  reps: fc.nat(10),
  interval: fc.nat(100),
  ease: fc.double({ min: 1.3, max: 3, noNaN: true }),
  due: day,
  lapses: fc.nat(5),
  lastReview: day,
});
const store: fc.Arbitrary<ProgressStore> = fc.record({
  version: fc.constant(1 as const),
  cards: fc.dictionary(fc.constantFrom("1_1", "1_2", "jlpt:a|b", "kanji:日", "grammar:l1-1"), state),
  activity: fc.dictionary(day, fc.nat(50)),
});

describe("cloud merge", () => {
  it("keeps every card and day from both sides, and is commutative", () => {
    fc.assert(
      fc.property(store, store, (a, b) => {
        const m = mergeProgress(a, b);
        expect(isProgressStore(m)).toBe(true);
        for (const id of [...Object.keys(a.cards), ...Object.keys(b.cards)]) expect(m.cards[id]).toBeDefined();
        for (const d of Object.keys(a.activity)) expect(m.activity[d]).toBeGreaterThanOrEqual(a.activity[d]);
        expect(mergeProgress(b, a)).toEqual(m);
      }),
    );
  });

  it("is idempotent: merging twice changes nothing", () => {
    fc.assert(
      fc.property(store, store, (a, b) => {
        expect(mergeProgress(mergeProgress(a, b), b)).toEqual(mergeProgress(a, b));
      }),
    );
  });

  it("never lowers a grammar quiz best score", () => {
    const study = fc.record({ quizBest: fc.dictionary(fc.constantFrom("1", "2", "30"), fc.integer({ min: 0, max: 100 })) });
    fc.assert(
      fc.property(study, study, (a, b) => {
        const m = mergeGrammarStudy(normalizeCloudData({ grammarStudy: a })!.grammarStudy, normalizeCloudData({ grammarStudy: b })!.grammarStudy);
        for (const [k, v] of Object.entries(a.quizBest)) expect(m.quizBest[k]).toBeGreaterThanOrEqual(v);
      }),
    );
  });
});
