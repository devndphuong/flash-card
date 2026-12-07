import type { Flashcard } from "@/data/flashcard";
import { fisherYatesShuffle } from "@/utils/handle";
import { toHiragana } from "wanakana";

export type QuizMode = "jp-vi" | "vi-jp" | "typing" | "listen";

export interface QuizQuestion {
  card: Flashcard;
  /** Answer choices for multiple-choice modes; empty for typing. */
  options: string[];
  answer: string;
}

/** Kana reading of a card; kana-only expressions are stored with an empty reading. */
export const readingOf = (card: Flashcard): string => card.reading.trim() || card.word;

/** Text shown as the answer for a card in a given mode. */
export const answerText = (card: Flashcard, mode: QuizMode): string =>
  mode === "jp-vi" ? card.meaning : mode === "vi-jp" || mode === "listen" ? card.word : readingOf(card);

const KATAKANA_START = 0x30a1;
const KATAKANA_END = 0x30f6;

/** Lower-case, NFKC, katakana → hiragana, and drop spaces / punctuation that do not change a reading. */
export function normalizeAnswer(text: string): string {
  const nfkc = text.normalize("NFKC").toLowerCase();
  let out = "";
  for (const ch of nfkc) {
    const code = ch.codePointAt(0)!;
    out += code >= KATAKANA_START && code <= KATAKANA_END ? String.fromCodePoint(code - 0x60) : ch;
  }
  return out.replace(/[\s~～〜・.,、。'"\-‐()（）]/g, "");
}

/**
 * Typing mode accepts the kana reading (hiragana or katakana) or the romaji.
 * The written word is shown as the question, so copying it does not count.
 */
export function isTypedAnswerCorrect(card: Flashcard, input: string): boolean {
  const given = normalizeAnswer(input);
  if (given === "") return false;
  const expected = [readingOf(card), card.romaji].map(normalizeAnswer);
  if (expected.includes(given)) return true;
  // Romaji spelled differently from the stored one ("kyou" / "kyō") still counts if it spells the reading.
  const asKana = normalizeAnswer(toHiragana(input));
  return asKana !== "" && asKana === expected[0];
}

/** Removes cards that would make an ambiguous question (same uniqueId twice). */
export function uniqueCards(cards: Flashcard[]): Flashcard[] {
  const seen = new Set<string>();
  return cards.filter((card) => (seen.has(card.uniqueId) ? false : (seen.add(card.uniqueId), true)));
}

/**
 * Builds up to `count` questions. Each multiple-choice question has the right
 * answer exactly once and up to 3 distinct wrong answers taken from the pool.
 */
export function buildQuiz(
  pool: Flashcard[],
  mode: QuizMode,
  count: number,
  random: () => number = Math.random,
): QuizQuestion[] {
  const cards = uniqueCards(pool);
  const picked = fisherYatesShuffle(cards, random).slice(0, Math.max(0, count));
  const allAnswers = [...new Set(cards.map((c) => answerText(c, mode)))];

  return picked.map((card) => {
    const answer = answerText(card, mode);
    if (mode === "typing") return { card, options: [], answer };
    const wrong = fisherYatesShuffle(
      allAnswers.filter((a) => a !== answer),
      random,
    ).slice(0, 3);
    return { card, answer, options: fisherYatesShuffle([answer, ...wrong], random) };
  });
}

export function scoreQuiz(results: boolean[]): { correct: number; total: number; percent: number } {
  const correct = results.filter(Boolean).length;
  const total = results.length;
  return { correct, total, percent: total === 0 ? 0 : Math.round((correct / total) * 100) };
}
