// Checks on the real lesson data, so a copy/paste mistake in a new chapter is caught early.
import { describe, expect, it } from "vitest";
import { allAlphabetFlashCards, allDataFlashCards } from "./comon";
import { isTypedAnswerCorrect, readingOf } from "@/lib/quiz";
import { speechText } from "@/lib/speech";

const groups = { vocabulary: allDataFlashCards, alphabet: allAlphabetFlashCards };

describe.each(Object.entries(groups))("%s data", (_, chapters) => {
  const cards = chapters.flatMap((c) => c.dataFlashCard);

  it("has unique chapter ids", () => {
    const ids = chapters.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every card a unique, non-empty uniqueId (progress is saved by it)", () => {
    const ids = cards.map((c) => c.uniqueId);
    expect(ids.filter((id) => !id)).toEqual([]);
    const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(duplicates).toEqual([]);
  });

  it("fills word, meaning and a reading on every card (kana-only words may leave reading empty)", () => {
    const broken = cards.filter((c) => !c.word.trim() || !readingOf(c) || !c.meaning.trim());
    expect(broken.map((c) => c.uniqueId)).toEqual([]);
  });

  it("lets every card be answered by typing its reading, and pronounced", () => {
    expect(cards.filter((c) => !isTypedAnswerCorrect(c, readingOf(c))).map((c) => c.uniqueId)).toEqual([]);
    expect(cards.filter((c) => !speechText(c)).map((c) => c.uniqueId)).toEqual([]);
  });
});
