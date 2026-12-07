import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { GRADES, MIN_EASE, addDays, daysBetween, isSrsState, previewIntervals, review, toDay } from "./srs";
import { dayArb, srsStateArb } from "./testing/arbitraries";

const maybeState = fc.option(srsStateArb, { nil: undefined });

describe("spaced repetition", () => {
  it("orders intervals again <= hard <= good <= easy for any card", () => {
    fc.assert(
      fc.property(maybeState, (state) => {
        const i = previewIntervals(state);
        expect(i.again).toBe(0);
        expect(i.again).toBeLessThanOrEqual(i.hard);
        expect(i.hard).toBeLessThanOrEqual(i.good);
        expect(i.good).toBeLessThanOrEqual(i.easy);
      }),
    );
  });

  it("always produces a valid state due on or after the review day", () => {
    fc.assert(
      fc.property(maybeState, fc.constantFrom(...GRADES), dayArb, (state, grade, day) => {
        const next = review(state, grade, day);
        expect(isSrsState(next)).toBe(true);
        expect(next.ease).toBeGreaterThanOrEqual(MIN_EASE);
        expect(next.lastReview).toBe(day);
        expect(next.due).toBe(addDays(day, next.interval));
        expect(next.due >= day).toBe(true);
      }),
    );
  });

  it("'again' brings the card back today and resets the streak; other grades push it to a later day", () => {
    fc.assert(
      fc.property(maybeState, fc.constantFrom(...GRADES), dayArb, (state, grade, day) => {
        const next = review(state, grade, day);
        if (grade === "again") {
          expect(next.due).toBe(day);
          expect(next.reps).toBe(0);
        } else {
          expect(next.due > day).toBe(true);
          expect(next.reps).toBe((state?.reps ?? 0) + 1);
        }
      }),
    );
  });

  it("a correct answer never shortens the interval of a card that was already learned", () => {
    fc.assert(
      fc.property(srsStateArb, fc.constantFrom("good" as const, "easy" as const), dayArb, (state, grade, day) => {
        fc.pre(state.reps >= 2);
        expect(review(state, grade, day).interval).toBeGreaterThanOrEqual(state.interval);
      }),
    );
  });

  it("addDays and daysBetween are inverse", () => {
    fc.assert(
      fc.property(dayArb, fc.integer({ min: -5000, max: 5000 }), (day, n) => {
        expect(daysBetween(day, addDays(day, n))).toBe(n);
      }),
    );
  });

  it("toDay writes local calendar days", () => {
    fc.assert(
      fc.property(fc.integer({ min: 2000, max: 2099 }), fc.integer({ min: 0, max: 11 }), fc.integer({ min: 1, max: 28 }), (y, m, d) => {
        expect(toDay(new Date(y, m, d, 23, 59))).toBe(`${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
      }),
    );
  });

  it("rejects malformed states", () => {
    fc.assert(
      fc.property(fc.anything(), (value) => {
        if (isSrsState(value)) expect(typeof (value as { ease: unknown }).ease).toBe("number");
      }),
    );
    expect(isSrsState({ reps: -1, interval: 0, ease: 2.5, lapses: 0, due: "2026-01-01", lastReview: "2026-01-01" })).toBe(false);
    expect(isSrsState({ reps: 0, interval: 0, ease: 2.5, lapses: 0, due: "tomorrow", lastReview: "2026-01-01" })).toBe(false);
  });
});
