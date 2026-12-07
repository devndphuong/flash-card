"use client";
import { useEffect, useState } from "react";
import type { Flashcard } from "@/data/flashcard";
import { JLPT_LEVELS, type KanjiMap, jlptCards } from "@/lib/decks";
import { loadJlpt, loadKanji } from "@/lib/dataClient";
import { LESSON_CARDS, lessonName } from "../flashcard/useDeck";

export interface WordEntry {
  card: Flashcard;
  /** Where the word comes from, e.g. "Bài 3" or "JLPT N4". */
  source: string;
}

let wordsPromise: Promise<WordEntry[]> | null = null;

/** Lesson words first, then JLPT words not already in the lessons. */
export function loadAllWords(): Promise<WordEntry[]> {
  wordsPromise ??= Promise.all(JLPT_LEVELS.map(async (level) => jlptCards(await loadJlpt(level), level)))
    .then((levels) => {
      const seen = new Set<string>();
      const entries: WordEntry[] = [];
      for (const card of LESSON_CARDS) {
        const key = `${card.word}|${card.reading}`;
        if (seen.has(key)) continue;
        seen.add(key);
        entries.push({ card, source: lessonName(card.idChapter) ?? "Giáo trình" });
      }
      for (const card of levels.flat()) {
        const key = `${card.word}|${card.reading}`;
        if (seen.has(key)) continue;
        seen.add(key);
        entries.push({ card, source: `JLPT ${card.type}` });
      }
      return entries;
    })
    .catch((err) => {
      wordsPromise = null;
      throw err;
    });
  return wordsPromise;
}

/** Loads a data file once per component, with loading / error state. */
export function useAsync<T>(load: () => Promise<T>): { data: T | null; error: string | null } {
  const [state, setState] = useState<{ data: T | null; error: string | null }>({ data: null, error: null });
  useEffect(() => {
    let cancelled = false;
    load().then(
      (data) => !cancelled && setState({ data, error: null }),
      (err: Error) => !cancelled && setState({ data: null, error: err.message }),
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return state;
}

export const useKanjiMap = () => useAsync<KanjiMap>(loadKanji);
export const useAllWords = () => useAsync(loadAllWords);
