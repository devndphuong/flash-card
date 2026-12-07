import type { Flashcard } from "@/data/flashcard";
import { type Grade, type SrsState, daysBetween, isDay, isDue, isLearned, isSrsState, review } from "./srs";
import { isRecord, readJSON, writeJSON } from "./storage";

/**
 * Long-term learning progress, kept in localStorage under PROGRESS_KEY:
 * one spaced-repetition state per card (by uniqueId) and the number of
 * answers given on each day (for streaks and the activity chart).
 */
export interface ProgressStore {
  version: 1;
  cards: Record<string, SrsState>;
  activity: Record<string, number>;
}

export const PROGRESS_KEY = "studyProgress";

export const emptyProgress = (): ProgressStore => ({ version: 1, cards: {}, activity: {} });

export function isProgressStore(value: unknown): value is ProgressStore {
  if (!isRecord(value) || value.version !== 1) return false;
  if (!isRecord(value.cards) || !isRecord(value.activity)) return false;
  for (const state of Object.values(value.cards)) if (!isSrsState(state)) return false;
  for (const [day, count] of Object.entries(value.activity)) {
    if (!isDay(day) || typeof count !== "number" || !Number.isInteger(count) || count < 0) return false;
  }
  return true;
}

export const loadProgress = (): ProgressStore => readJSON(PROGRESS_KEY, isProgressStore, emptyProgress());

export const saveProgress = (store: ProgressStore): void => writeJSON(PROGRESS_KEY, store);

/** Records one answer: reschedules the card and counts it in today's activity. */
export function recordAnswer(store: ProgressStore, id: string, grade: Grade, day: string): ProgressStore {
  return {
    ...store,
    cards: { ...store.cards, [id]: review(store.cards[id], grade, day) },
    activity: { ...store.activity, [day]: (store.activity[day] ?? 0) + 1 },
  };
}

/**
 * Answer given while browsing flashcards (not in a spaced-repetition review).
 * It schedules a card that is new or due; a card that is not due yet keeps its
 * schedule, so re-studying a chapter many times a day does not inflate intervals.
 * The answer always counts in today's activity.
 */
export function recordStudyAnswer(store: ProgressStore, id: string, known: boolean, day: string): ProgressStore {
  const state = store.cards[id];
  if (!state || isDue(state, day)) return recordAnswer(store, id, known ? "good" : "again", day);
  return { ...store, activity: { ...store.activity, [day]: (store.activity[day] ?? 0) + 1 } };
}

/** Puts a card back to the state it had before an answer (used by "undo"). */
export function restoreCard(
  store: ProgressStore,
  id: string,
  previous: SrsState | undefined,
  day: string,
): ProgressStore {
  const cards = { ...store.cards };
  if (previous) cards[id] = previous;
  else delete cards[id];
  const count = (store.activity[day] ?? 0) - 1;
  const activity = { ...store.activity };
  if (count > 0) activity[day] = count;
  else delete activity[day];
  return { ...store, cards, activity };
}

export function dueCards(cards: Flashcard[], store: ProgressStore, day: string): Flashcard[] {
  const seen = new Set<string>();
  return cards
    .filter((card) => {
      const state = store.cards[card.uniqueId];
      if (!state || !isDue(state, day) || seen.has(card.uniqueId)) return false;
      seen.add(card.uniqueId);
      return true;
    })
    .sort((a, b) => store.cards[a.uniqueId].due.localeCompare(store.cards[b.uniqueId].due));
}

/** The first `count` cards never studied before, in deck order, without duplicates. */
export function pickNewCards(cards: Flashcard[], store: ProgressStore, count: number): Flashcard[] {
  const seen = new Set<string>();
  const result: Flashcard[] = [];
  for (const card of cards) {
    if (result.length >= count) break;
    if (store.cards[card.uniqueId] || seen.has(card.uniqueId)) continue;
    seen.add(card.uniqueId);
    result.push(card);
  }
  return result;
}

/** A review session for a deck: its due cards first, then up to `newLimit` unseen ones. */
export function srsQueue(cards: Flashcard[], store: ProgressStore, day: string, newLimit: number): Flashcard[] {
  return [...dueCards(cards, store, day), ...pickNewCards(cards, store, newLimit)];
}

/** A card is "hard" once forgotten and not yet answered right three times in a row. */
export const isHard = (state: SrsState | undefined): boolean => !!state && state.lapses > 0 && state.reps < 3;

/** Ids of hard cards, most forgotten first. */
export function hardCardIds(store: ProgressStore): string[] {
  return Object.entries(store.cards)
    .filter(([, state]) => isHard(state))
    .sort((a, b) => b[1].lapses - a[1].lapses || a[1].due.localeCompare(b[1].due))
    .map(([id]) => id);
}

export interface DeckStats {
  total: number;
  seen: number;
  learned: number;
  due: number;
}

export function deckStats(cards: Flashcard[], store: ProgressStore, day: string): DeckStats {
  let seen = 0;
  let learned = 0;
  let due = 0;
  for (const card of cards) {
    const state = store.cards[card.uniqueId];
    if (!state) continue;
    seen++;
    if (isLearned(state)) learned++;
    if (isDue(state, day)) due++;
  }
  return { total: cards.length, seen, learned, due };
}

/** Consecutive days with at least one answer, ending today (or yesterday if today is still empty). */
export function streak(activity: Record<string, number>, day: string): number {
  const days = Object.keys(activity)
    .filter((d) => activity[d] > 0 && d <= day)
    .sort()
    .reverse();
  if (days.length === 0) return 0;
  if (daysBetween(days[0], day) > 1) return 0;
  let count = 1;
  for (let i = 1; i < days.length; i++) {
    if (daysBetween(days[i], days[i - 1]) !== 1) break;
    count++;
  }
  return count;
}

// ===== Backup =====

export const exportProgress = (store: ProgressStore): string =>
  JSON.stringify({ ...store, exportedAt: new Date().toISOString() }, null, 2);

export type ImportResult = { ok: true; store: ProgressStore } | { ok: false; error: string };

export function importProgress(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "File không phải JSON hợp lệ." };
  }
  if (isRecord(parsed)) {
    const { exportedAt: _ignored, ...rest } = parsed;
    void _ignored;
    if (isProgressStore(rest)) return { ok: true, store: { version: 1, cards: rest.cards, activity: rest.activity } };
  }
  return { ok: false, error: "File không đúng định dạng backup tiến độ." };
}
