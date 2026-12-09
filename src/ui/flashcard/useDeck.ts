"use client";
import { useEffect, useMemo, useState } from "react";
import type { Flashcard } from "@/data/flashcard";
import { allAlphabetFlashCards, allDataFlashCards } from "@/data/comon";
import { deckForChapters } from "@/lib/chapters";
import { type DeckRef, JLPT_LEVELS, encodeDeck, jlptCards, kanjiCard, kanjiCards } from "@/lib/decks";
import { loadJlpt, loadKanji } from "@/lib/dataClient";
import { type ProgressStore, hardCardIds } from "@/lib/progress";
import { isDue, today } from "@/lib/srs";
import { useProgress } from "../common/hooks";

export const LESSON_CARDS: Flashcard[] = allDataFlashCards.flatMap((c) => c.dataFlashCard);
export const ALPHABET_CARDS: Flashcard[] = allAlphabetFlashCards.flatMap((c) => c.dataFlashCard);

export const lessonName = (id: number, kind: "lesson" | "alphabet" = "lesson") =>
  (kind === "lesson" ? allDataFlashCards : allAlphabetFlashCards).find((c) => c.id === id)?.chapTer;

/** Cards for saved progress ids, loading only the data files those ids need. */
export async function cardsForIds(ids: string[]): Promise<Flashcard[]> {
  const pools: Flashcard[][] = [LESSON_CARDS, ALPHABET_CARDS];
  if (ids.some((id) => id.startsWith("jlpt:"))) {
    const levels = await Promise.all(JLPT_LEVELS.map(async (level) => jlptCards(await loadJlpt(level), level)));
    pools.push(...levels);
  }
  if (ids.some((id) => id.startsWith("kanji:"))) {
    const map = await loadKanji();
    pools.push(Object.keys(map).map((ch) => kanjiCard(ch, map[ch])));
  }
  const byId = new Map<string, Flashcard>();
  for (const card of pools.flat()) if (!byId.has(card.uniqueId)) byId.set(card.uniqueId, card);
  return ids.map((id) => byId.get(id)).filter((c): c is Flashcard => !!c);
}

export function dueIds(store: ProgressStore, day: string): string[] {
  return Object.entries(store.cards)
    // Grammar points share the progress store but are reviewed on the grammar page, not as flashcards.
    .filter(([id, s]) => !id.startsWith("grammar:") && isDue(s, day))
    .sort((a, b) => a[1].due.localeCompare(b[1].due))
    .map(([id]) => id);
}

export async function loadDeckCards(deck: DeckRef, store: ProgressStore): Promise<Flashcard[]> {
  switch (deck.kind) {
    case "lesson":
      return deckForChapters(allDataFlashCards, deck.ids);
    case "alphabet":
      return deckForChapters(allAlphabetFlashCards, deck.ids);
    case "jlpt":
      return jlptCards(await loadJlpt(deck.level), deck.level);
    case "kanji":
      return kanjiCards(await loadKanji(), deck.level, LESSON_CARDS);
    case "due":
      return cardsForIds(dueIds(store, today()));
    case "hard":
      return cardsForIds(hardCardIds(store));
  }
}

export type DeckState = { status: "loading" } | { status: "ready"; cards: Flashcard[] } | { status: "error"; message: string };

/**
 * Cards of a deck. "due" and "hard" are computed once when the deck is
 * opened, so answering cards does not reshuffle the session under the learner.
 */
export function useDeck(deck: DeckRef, version = 0): DeckState {
  const [progress] = useProgress();
  const key = `${encodeDeck(deck)}#${version}`;
  const [state, setState] = useState<{ key: string; value: DeckState }>({ key: "", value: { status: "loading" } });

  // Snapshot of progress taken when the deck key changes.
  const progressAtOpen = useMemo(() => progress, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    loadDeckCards(deck, progressAtOpen).then(
      (cards) => !cancelled && setState({ key, value: { status: "ready", cards } }),
      (err: Error) => !cancelled && setState({ key, value: { status: "error", message: err.message } }),
    );
    return () => {
      cancelled = true;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return state.key === key ? state.value : { status: "loading" };
}
