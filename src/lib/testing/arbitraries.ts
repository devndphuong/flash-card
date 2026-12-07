// Shared fast-check generators for the property tests.
import fc from "fast-check";
import type { Flashcard } from "@/data/flashcard";
import type { ProgressStore } from "../progress";
import type { SessionAction } from "../studySession";
import { MAX_INTERVAL, MIN_EASE, type SrsState, addDays } from "../srs";

export const dayArb = fc
  .date({ min: new Date("2000-01-01T00:00:00Z"), max: new Date("2099-12-31T00:00:00Z"), noInvalidDate: true })
  .map((d) => d.toISOString().slice(0, 10));

export const cardArb = (uniqueId: string): fc.Arbitrary<Flashcard> =>
  fc.record({
    word: fc.string({ minLength: 1, maxLength: 6 }),
    type: fc.constantFrom("(N)", "(V)", "(Aい)", "Hiragana"),
    reading: fc.string({ minLength: 1, maxLength: 6 }),
    romaji: fc.string({ minLength: 1, maxLength: 8 }),
    meaning: fc.string({ minLength: 1, maxLength: 10 }),
    id: fc.constant(uniqueId),
    idChapter: fc.nat(30),
    uniqueId: fc.constant(uniqueId),
  });

/** A deck whose cards have distinct uniqueIds, like real chapters. */
export const deckArb = (maxLength = 12): fc.Arbitrary<Flashcard[]> =>
  fc
    .uniqueArray(fc.string({ minLength: 1, maxLength: 5 }), { maxLength })
    .chain((ids) => (ids.length === 0 ? fc.constant([]) : fc.tuple(...ids.map(cardArb))));

/** Deterministic random number source for shuffles. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const actionArb: fc.Arbitrary<SessionAction> = fc.oneof(
  { weight: 5, arbitrary: fc.boolean().map((known) => ({ type: "mark", known }) as const) },
  { weight: 3, arbitrary: fc.constant({ type: "prev" } as const) },
  { weight: 1, arbitrary: fc.constant({ type: "flip" } as const) },
  { weight: 1, arbitrary: fc.integer().map((seed) => ({ type: "shuffle", random: seededRandom(seed) }) as const) },
  { weight: 1, arbitrary: fc.boolean().map((keepProgress) => ({ type: "restart", keepProgress }) as const) },
  {
    weight: 2,
    arbitrary: fc.constantFrom("all", "known", "unknown").map((filter) => ({ type: "relearn", filter }) as const),
  },
);

export const srsStateArb: fc.Arbitrary<SrsState> = fc
  .record({
    reps: fc.nat(50),
    interval: fc.nat(MAX_INTERVAL),
    ease: fc.double({ min: MIN_EASE, max: 4, noNaN: true }),
    lapses: fc.nat(50),
    lastReview: dayArb,
  })
  .map((s) => ({ ...s, due: addDays(s.lastReview, Math.min(s.interval, 3650)) }));

export const storeArb: fc.Arbitrary<ProgressStore> = fc
  .record({
    cards: fc.dictionary(fc.string({ minLength: 1, maxLength: 5 }), srsStateArb, { maxKeys: 10 }),
    activity: fc.dictionary(dayArb, fc.integer({ min: 1, max: 500 }), { maxKeys: 10 }),
  })
  .map(({ cards, activity }) => ({ version: 1 as const, cards: { ...cards }, activity: { ...activity } }));
