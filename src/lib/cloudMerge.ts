import { type ProgressStore, emptyProgress, isProgressStore } from "./progress";
import { type GrammarStudy, normalizeGrammarStudy } from "./grammar";
import type { SrsState } from "./srs";
import { isRecord } from "./storage";

/** What is saved in the cloud for one learner. */
export interface CloudData {
  version: 1;
  progress: ProgressStore;
  grammarStudy: GrammarStudy;
  updatedAt: string;
}

export function normalizeCloudData(value: unknown): CloudData | null {
  if (!isRecord(value)) return null;
  return {
    version: 1,
    progress: isProgressStore(value.progress) ? value.progress : emptyProgress(),
    grammarStudy: normalizeGrammarStudy(value.grammarStudy),
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : "",
  };
}

/** The more recent of two states of the same card: later review first, then more reps, then later due. */
export function newerState(a: SrsState, b: SrsState): SrsState {
  if (a.lastReview !== b.lastReview) return a.lastReview > b.lastReview ? a : b;
  if (a.reps !== b.reps) return a.reps > b.reps ? a : b;
  return a.due >= b.due ? a : b;
}

/**
 * Combines progress from two devices without losing work from either:
 * each card keeps its most recent state, each day keeps the larger count.
 */
export function mergeProgress(a: ProgressStore, b: ProgressStore): ProgressStore {
  const cards: ProgressStore["cards"] = { ...a.cards };
  for (const [id, state] of Object.entries(b.cards)) cards[id] = cards[id] ? newerState(cards[id], state) : state;
  const activity: ProgressStore["activity"] = { ...a.activity };
  for (const [day, n] of Object.entries(b.activity)) activity[day] = Math.max(activity[day] ?? 0, n);
  return { version: 1, cards, activity };
}

export function mergeGrammarStudy(a: GrammarStudy, b: GrammarStudy): GrammarStudy {
  const later = (x: Record<string, string>, y: Record<string, string>) => {
    const out = { ...x };
    for (const [k, v] of Object.entries(y)) if (!out[k] || v > out[k]) out[k] = v;
    return out;
  };
  const quizBest = { ...a.quizBest };
  for (const [k, v] of Object.entries(b.quizBest)) quizBest[k] = Math.max(quizBest[k] ?? 0, v);
  return { version: 1, listened: later(a.listened, b.listened), shadowed: later(a.shadowed, b.shadowed), quizBest };
}
