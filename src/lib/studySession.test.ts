import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  type SessionState,
  cardId,
  countStatus,
  createSession,
  currentCard,
  isFinished,
  sessionReducer,
  shuffleOrder,
} from "./studySession";
import { actionArb, deckArb, seededRandom } from "./testing/arbitraries";

const run = (state: SessionState, actions: Parameters<typeof sessionReducer>[1][]) =>
  actions.reduce(sessionReducer, state);

/** Any reachable session: a deck plus some actions applied to it. */
const sessionArb = fc
  .tuple(deckArb(), fc.array(actionArb, { maxLength: 40 }))
  .map(([deck, actions]) => run(createSession(deck), actions));

function expectInvariants(s: SessionState) {
  // Position stays inside the round; the summary shows exactly when pos === order.length.
  expect(s.pos).toBeGreaterThanOrEqual(0);
  expect(s.pos).toBeLessThanOrEqual(s.order.length);
  // One undo entry per card answered in this round, so "prev" always undoes the right card.
  expect(s.history.length).toBe(s.pos);
  // Order holds distinct valid indexes into the deck.
  expect(new Set(s.order).size).toBe(s.order.length);
  for (const i of s.order) expect(i >= 0 && i < s.deck.length).toBe(true);
  // Status only mentions cards of this deck, and a card has one status at most.
  const ids = new Set(s.deck.map(cardId));
  for (const id of Object.keys(s.status)) expect(ids.has(id)).toBe(true);
  const { known, unknown } = countStatus(s);
  expect(known + unknown).toBe(Object.keys(s.status).length);
  expect(known + unknown).toBeLessThanOrEqual(s.deck.length);
}

describe("study session reducer", () => {
  it("keeps its invariants after every action", () => {
    fc.assert(
      fc.property(deckArb(), fc.array(actionArb, { maxLength: 60 }), (deck, actions) => {
        let s = createSession(deck);
        expectInvariants(s);
        for (const action of actions) {
          s = sessionReducer(s, action);
          expectInvariants(s);
        }
      }),
    );
  });

  it("prev exactly undoes the last mark (bug: undo hit the wrong card or left it marked)", () => {
    fc.assert(
      fc.property(sessionArb, fc.boolean(), (s, known) => {
        fc.pre(!isFinished(s));
        const after = sessionReducer(sessionReducer(s, { type: "mark", known }), { type: "prev" });
        expect(after.status).toEqual(s.status);
        expect(after.pos).toBe(s.pos);
        expect(after.history.length).toBe(s.history.length);
        expect(after.order).toEqual(s.order);
      }),
    );
  });

  it("marking sets the status of the card that was on screen and moves on", () => {
    fc.assert(
      fc.property(sessionArb, fc.boolean(), (s, known) => {
        const card = currentCard(s);
        fc.pre(card !== null);
        const next = sessionReducer(s, { type: "mark", known });
        expect(next.status[card!.uniqueId]).toBe(known ? "known" : "unknown");
        expect(next.pos).toBe(s.pos + 1);
        expect(next.flipped).toBe(false);
      }),
    );
  });

  it("does nothing when marking after the round is finished", () => {
    fc.assert(
      fc.property(sessionArb, fc.boolean(), (s, known) => {
        fc.pre(isFinished(s));
        expect(sessionReducer(s, { type: "mark", known })).toBe(s);
      }),
    );
  });

  it("shuffle keeps the same cards (bug: shuffling a relearn subset brought back the whole chapter)", () => {
    fc.assert(
      fc.property(sessionArb, fc.integer(), (s, seed) => {
        const next = sessionReducer(s, { type: "shuffle", random: seededRandom(seed) });
        expect([...next.order].sort((a, b) => a - b)).toEqual([...s.order].sort((a, b) => a - b));
        if (s.order.length > 1) expect(next.pos).toBe(0);
        else expect(next).toBe(s);
      }),
    );
  });

  it("shuffleOrder returns a different permutation whenever there are 2+ cards", () => {
    fc.assert(
      fc.property(fc.uniqueArray(fc.nat(100), { minLength: 2, maxLength: 20 }), fc.integer(), (order, seed) => {
        const next = shuffleOrder(order, seededRandom(seed));
        expect([...next].sort()).toEqual([...order].sort());
        expect(next).not.toEqual(order);
      }),
    );
  });

  it("relearn known/unknown studies exactly the cards with that status (bug: 'unknown' included unseen cards)", () => {
    fc.assert(
      fc.property(sessionArb, fc.constantFrom("known" as const, "unknown" as const), (s, filter) => {
        const counts = countStatus(s);
        const next = sessionReducer(s, { type: "relearn", filter });
        if (counts[filter] === 0) {
          expect(next).toBe(s);
          return;
        }
        expect(next.order.length).toBe(counts[filter]);
        for (const i of next.order) expect(s.status[cardId(s.deck[i])]).toBe(filter);
      }),
    );
  });

  it("shuffle never loses known / not-yet answers (bug: relearn + shuffle wiped both lists)", () => {
    fc.assert(
      fc.property(sessionArb, fc.integer(), (s, seed) => {
        const next = sessionReducer(s, { type: "shuffle", random: seededRandom(seed) });
        expect(next.status).toEqual(s.status);
      }),
    );
  });

  it("relearning a subset then shuffling keeps the other cards' statuses", () => {
    fc.assert(
      fc.property(deckArb(), fc.integer(), (deck, seed) => {
        let s = createSession(deck);
        // Answer every card, alternating known / not yet.
        deck.forEach((_, i) => (s = sessionReducer(s, { type: "mark", known: i % 2 === 0 })));
        const before = s.status;
        if (!Object.values(before).includes("unknown")) return;
        s = sessionReducer(s, { type: "relearn", filter: "unknown" });
        s = sessionReducer(s, { type: "shuffle", random: seededRandom(seed) });
        s = sessionReducer(s, { type: "restart", keepProgress: false });
        for (const card of deck) if (before[card.uniqueId] === "known") expect(s.status[card.uniqueId]).toBe("known");
      }),
    );
  });

  it("restart without keeping progress clears the round's statuses and undo history", () => {
    fc.assert(
      fc.property(sessionArb, (s) => {
        const next = sessionReducer(s, { type: "restart", keepProgress: false });
        for (const i of s.order) if (s.deck[i]) expect(next.status[s.deck[i].uniqueId]).toBeUndefined();
        expect(next.history).toEqual([]);
        expect(next.pos).toBe(0);
      }),
    );
  });

  it("changing the deck starts from a clean session (bug: unknown list survived a chapter change)", () => {
    fc.assert(
      fc.property(sessionArb, deckArb(), (s, deck) => {
        expect(sessionReducer(s, { type: "setDeck", deck })).toEqual(createSession(deck));
      }),
    );
  });

  it("an empty deck is finished and has no current card", () => {
    const s = createSession([]);
    expect(isFinished(s)).toBe(true);
    expect(currentCard(s)).toBeNull();
  });
});
