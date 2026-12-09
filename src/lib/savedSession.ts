import type { Flashcard } from "@/data/flashcard";
import type { CardStatus, HistoryEntry, SessionState } from "./studySession";
import type { QuizQuestion } from "./quiz";
import { isRecord, readJSON, writeJSON } from "./storage";

/**
 * Work in progress (a flashcard round, a quiz, a writing drill, a listening
 * playlist…) is saved under its own key, so leaving a page or switching to
 * another feature never throws it away. Only the most recent sessions are kept.
 */

const INDEX_KEY = "sessions";
const PREFIX = "session:";
export const MAX_SESSIONS = 40;

type Index = Record<string, number>;

const isIndex = (v: unknown): v is Index => isRecord(v) && Object.values(v).every((t) => typeof t === "number");

/** Keys to drop so that at most `max` sessions remain, oldest first. */
export function sessionsToEvict(index: Index, max = MAX_SESSIONS): string[] {
  const keys = Object.keys(index).sort((a, b) => index[a] - index[b]);
  return keys.slice(0, Math.max(0, keys.length - max));
}

export function readSession<T>(key: string, isValid: (value: unknown) => value is T): T | null {
  return readJSON<T | null>(PREFIX + key, (v): v is T | null => v === null || isValid(v), null);
}

export function writeSession(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  writeJSON(PREFIX + key, value);
  const index = readJSON<Index>(INDEX_KEY, isIndex, {});
  index[key] = Date.now();
  for (const old of sessionsToEvict(index)) {
    delete index[old];
    try {
      window.localStorage.removeItem(PREFIX + old);
    } catch {
      // ignore
    }
  }
  writeJSON(INDEX_KEY, index);
}

export function clearSession(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // ignore
  }
}

/** Short fingerprint of a list of ids (FNV-1a), to check a saved session still matches its deck. */
export function fingerprint(ids: string[]): string {
  let h = 0x811c9dc5;
  for (const id of ids) {
    for (let i = 0; i < id.length; i++) {
      h ^= id.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    h ^= 0x1f;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${ids.length}:${h.toString(36)}`;
}

// ===== Flashcard round =====


export interface SavedStudy {
  deck: string;
  order: number[];
  pos: number;
  status: Record<string, CardStatus>;
  history: HistoryEntry[];
  japaneseFirst?: boolean;
}

const isIntArray = (v: unknown): v is number[] => Array.isArray(v) && v.every((n) => Number.isInteger(n));

export function isSavedStudy(v: unknown): v is SavedStudy {
  return (
    isRecord(v) &&
    typeof v.deck === "string" &&
    isIntArray(v.order) &&
    Number.isInteger(v.pos) &&
    isRecord(v.status) &&
    Array.isArray(v.history) &&
    v.history.every((h) => isRecord(h) && typeof h.cardId === "string")
  );
}

export const saveStudy = (s: SessionState, japaneseFirst: boolean): SavedStudy => ({
  deck: fingerprint(s.deck.map((c) => c.uniqueId)),
  order: s.order,
  pos: s.pos,
  status: s.status,
  history: s.history,
  japaneseFirst,
});

/** The saved round for this deck, or null when the deck changed since it was saved. */
export function restoreStudy(saved: SavedStudy | null, deck: Flashcard[]): (SessionState & { japaneseFirst: boolean }) | null {
  if (!saved || saved.deck !== fingerprint(deck.map((c) => c.uniqueId))) return null;
  const n = deck.length;
  if (saved.order.some((i) => i < 0 || i >= n) || saved.pos < 0 || saved.pos > saved.order.length) return null;
  if (saved.history.length !== saved.pos) return null;
  return {
    deck,
    order: saved.order,
    pos: saved.pos,
    flipped: false,
    status: saved.status,
    history: saved.history,
    japaneseFirst: saved.japaneseFirst !== false,
  };
}

// ===== Quiz =====

export interface SavedQuiz {
  name: "playing" | "done";
  questions: { id: string; options: string[]; answer: string }[];
  answers: { given: string; correct: boolean }[];
  /** Answer given to the current question before moving on. */
  pending?: { given: string; correct: boolean } | null;
}

const isAnswer = (v: unknown): v is { given: string; correct: boolean } =>
  isRecord(v) && typeof v.given === "string" && typeof v.correct === "boolean";

export function isSavedQuiz(v: unknown): v is SavedQuiz {
  return (
    isRecord(v) &&
    (v.name === "playing" || v.name === "done") &&
    Array.isArray(v.questions) &&
    v.questions.every((q) => isRecord(q) && typeof q.id === "string" && typeof q.answer === "string" && Array.isArray(q.options)) &&
    Array.isArray(v.answers) &&
    v.answers.every(isAnswer) &&
    (v.pending === undefined || v.pending === null || isAnswer(v.pending))
  );
}

export const saveQuestions = (questions: QuizQuestion[]): SavedQuiz["questions"] =>
  questions.map((q) => ({ id: q.card.uniqueId, options: q.options, answer: q.answer }));

/** Rebuilds the questions from the current cards; null if a card is no longer in the deck. */
export function restoreQuestions(saved: SavedQuiz["questions"], cards: Flashcard[]): QuizQuestion[] | null {
  const byId = new Map(cards.map((c) => [c.uniqueId, c]));
  const out: QuizQuestion[] = [];
  for (const q of saved) {
    const card = byId.get(q.id);
    if (!card) return null;
    out.push({ card, options: q.options.map(String), answer: q.answer });
  }
  return out;
}
