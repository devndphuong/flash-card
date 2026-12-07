import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { answerText, buildQuiz, isTypedAnswerCorrect, normalizeAnswer, readingOf, scoreQuiz } from "./quiz";
import { deckArb, seededRandom } from "./testing/arbitraries";

const modeArb = fc.constantFrom("jp-vi" as const, "vi-jp" as const, "typing" as const);

const toKatakana = (s: string) =>
  [...s].map((ch) => {
    const c = ch.codePointAt(0)!;
    return c >= 0x3041 && c <= 0x3096 ? String.fromCodePoint(c + 0x60) : ch;
  }).join("");

describe("quiz", () => {
  it("builds distinct questions, each with the right answer exactly once among distinct options", () => {
    fc.assert(
      fc.property(deckArb(15), modeArb, fc.nat(20), fc.integer(), (deck, mode, count, seed) => {
        const quiz = buildQuiz([...deck, ...deck], mode, count, seededRandom(seed));
        expect(quiz.length).toBe(Math.min(count, deck.length));
        expect(new Set(quiz.map((q) => q.card.uniqueId)).size).toBe(quiz.length);
        const distinctAnswers = new Set(deck.map((c) => answerText(c, mode))).size;
        for (const q of quiz) {
          expect(q.answer).toBe(answerText(q.card, mode));
          if (mode === "typing") {
            expect(q.options).toEqual([]);
            continue;
          }
          expect(q.options.filter((o) => o === q.answer).length).toBe(1);
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.options.length).toBe(Math.min(4, distinctAnswers));
        }
      }),
    );
  });

  it("normalizeAnswer is idempotent", () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        expect(normalizeAnswer(normalizeAnswer(s))).toBe(normalizeAnswer(s));
      }),
    );
  });

  it("accepts the reading typed in hiragana, katakana, with spaces, or as romaji", () => {
    const hira = fc.string({ unit: fc.integer({ min: 0x3041, max: 0x3093 }).map((c) => String.fromCodePoint(c)), minLength: 1, maxLength: 6 });
    fc.assert(
      fc.property(deckArb(1), hira, (deck, reading) => {
        fc.pre(deck.length === 1);
        const card = { ...deck[0], reading };
        expect(isTypedAnswerCorrect(card, reading)).toBe(true);
        expect(isTypedAnswerCorrect(card, ` ${toKatakana(reading)} `)).toBe(true);
        expect(isTypedAnswerCorrect(card, card.romaji.toUpperCase())).toBe(normalizeAnswer(card.romaji) !== "");
      }),
    );
  });

  it("does not accept copying the kanji shown in the question", () => {
    fc.assert(
      fc.property(deckArb(1), (deck) => {
        fc.pre(deck.length === 1);
        const card = deck[0];
        const copyIsAlsoAnswer = [readingOf(card), card.romaji].some((a) => normalizeAnswer(a) === normalizeAnswer(card.word));
        expect(isTypedAnswerCorrect(card, card.word)).toBe(copyIsAlsoAnswer && normalizeAnswer(card.word) !== "");
      }),
    );
  });

  it("never accepts an empty answer", () => {
    fc.assert(
      fc.property(deckArb(1), fc.constantFrom("", " ", "  ", "～", "・"), (deck, input) => {
        fc.pre(deck.length === 1);
        expect(isTypedAnswerCorrect(deck[0], input)).toBe(false);
      }),
    );
  });

  it("scores between 0 and 100 percent", () => {
    fc.assert(
      fc.property(fc.array(fc.boolean()), (results) => {
        const s = scoreQuiz(results);
        expect(s.correct).toBeLessThanOrEqual(s.total);
        expect(s.percent).toBeGreaterThanOrEqual(0);
        expect(s.percent).toBeLessThanOrEqual(100);
      }),
    );
  });
});
