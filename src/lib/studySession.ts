import type { Flashcard } from "@/data/flashcard";
import { fisherYatesShuffle } from "@/utils/handle";

/**
 * Pure state machine for one flashcard study session.
 *
 * Every study page (vocabulary, review, alphabet, spaced repetition) uses this
 * reducer, so the rules below hold everywhere and are covered by property tests
 * in `studySession.test.ts`:
 *  - a card is never both known and unknown;
 *  - `0 <= pos <= order.length`, and `history.length === pos`;
 *  - "prev" undoes exactly the last mark, restoring the card's earlier status;
 *  - shuffle permutes the cards currently being studied and nothing else;
 *  - shuffling or restarting a round never loses the known / not-yet status
 *    of cards outside that round (e.g. after "Học lại từ chưa thuộc").
 */

export type CardStatus = "known" | "unknown";

export interface HistoryEntry<Snapshot = unknown> {
  cardId: string;
  previous: CardStatus | null;
  /** Opaque data the caller wants back when this mark is undone. */
  snapshot?: Snapshot;
}

export interface SessionState {
  deck: Flashcard[];
  /** Indexes into `deck`, in the order they are studied in this round. */
  order: number[];
  /** Position in `order`; equals `order.length` when the round is finished. */
  pos: number;
  flipped: boolean;
  /** Card ids (uniqueId) → status for this session. */
  status: Record<string, CardStatus>;
  history: HistoryEntry[];
}

export type RelearnFilter = "all" | "known" | "unknown";

export type SessionAction =
  | { type: "setDeck"; deck: Flashcard[] }
  | { type: "mark"; known: boolean; snapshot?: unknown }
  | { type: "prev" }
  | { type: "flip" }
  | { type: "shuffle"; random?: () => number }
  | { type: "restart"; keepProgress: boolean }
  | { type: "relearn"; filter: RelearnFilter };

export const cardId = (card: Flashcard): string => card.uniqueId;

const identityOrder = (length: number): number[] =>
  Array.from({ length }, (_, i) => i);

export function createSession(deck: Flashcard[]): SessionState {
  return {
    deck,
    order: identityOrder(deck.length),
    pos: 0,
    flipped: false,
    status: {},
    history: [],
  };
}

export const isFinished = (s: SessionState): boolean => s.pos >= s.order.length;

export const currentCard = (s: SessionState): Flashcard | null =>
  isFinished(s) ? null : s.deck[s.order[s.pos]] ?? null;

export function countStatus(s: SessionState): { known: number; unknown: number } {
  let known = 0;
  let unknown = 0;
  for (const value of Object.values(s.status)) {
    if (value === "known") known++;
    else unknown++;
  }
  return { known, unknown };
}

export const cardsWithStatus = (s: SessionState, wanted: CardStatus): Flashcard[] =>
  s.deck.filter((card) => s.status[cardId(card)] === wanted);

/** Returns a permutation of `order`, different from it whenever that is possible. */
export function shuffleOrder(order: number[], random: () => number = Math.random): number[] {
  if (order.length <= 1) return [...order];
  const next = fisherYatesShuffle(order, random);
  if (next.every((value, i) => value === order[i])) {
    // Same as before: swap two positions so the user sees a change.
    const first = Math.floor(random() * next.length) % next.length;
    const second = (first + 1) % next.length;
    [next[first], next[second]] = [next[second], next[first]];
  }
  return next;
}

/** Status without the cards of the current round, which are about to be studied again. */
function statusOutsideRound(state: SessionState): Record<string, CardStatus> {
  const inRound = new Set(state.order.map((i) => (state.deck[i] ? cardId(state.deck[i]) : "")));
  return Object.fromEntries(Object.entries(state.status).filter(([id]) => !inRound.has(id)));
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "setDeck":
      return createSession(action.deck);

    case "flip":
      if (isFinished(state)) return state;
      return { ...state, flipped: !state.flipped };

    case "mark": {
      const card = currentCard(state);
      if (!card) return state;
      const id = cardId(card);
      return {
        ...state,
        status: { ...state.status, [id]: action.known ? "known" : "unknown" },
        history: [
          ...state.history,
          { cardId: id, previous: state.status[id] ?? null, snapshot: action.snapshot },
        ],
        pos: state.pos + 1,
        flipped: false,
      };
    }

    case "prev": {
      const last = state.history[state.history.length - 1];
      if (state.pos === 0 || !last) return { ...state, flipped: false };
      const status = { ...state.status };
      if (last.previous) status[last.cardId] = last.previous;
      else delete status[last.cardId];
      return {
        ...state,
        status,
        history: state.history.slice(0, -1),
        pos: state.pos - 1,
        flipped: false,
      };
    }

    case "shuffle":
      if (state.order.length <= 1) return state;
      return {
        ...state,
        order: shuffleOrder(state.order, action.random),
        pos: 0,
        flipped: false,
        // Keep every answer: a reshuffled round re-marks its cards as they come up again.
        history: [],
      };

    case "restart":
      return {
        ...state,
        pos: 0,
        flipped: false,
        history: [],
        status: action.keepProgress ? state.status : statusOutsideRound(state),
      };

    case "relearn": {
      if (action.filter === "all") {
        return { ...createSession(state.deck) };
      }
      const order = state.deck
        .map((card, i) => (state.status[cardId(card)] === action.filter ? i : -1))
        .filter((i) => i !== -1);
      if (order.length === 0) return state;
      return { ...state, order, pos: 0, flipped: false, history: [] };
    }

    default:
      return state;
  }
}
