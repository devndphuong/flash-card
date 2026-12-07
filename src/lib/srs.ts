/**
 * Spaced repetition scheduling (a simplified SM-2).
 * Days are local calendar days written as "YYYY-MM-DD", so a card that is due
 * "today" stays due all day regardless of the hour it was reviewed.
 */

export type Grade = "again" | "hard" | "good" | "easy";
export const GRADES: Grade[] = ["again", "hard", "good", "easy"];

export interface SrsState {
  /** Correct answers in a row (reset by "again"). */
  reps: number;
  /** Days until the next review. 0 means "again today". */
  interval: number;
  ease: number;
  due: string;
  lapses: number;
  lastReview: string;
}

export const MIN_EASE = 1.3;
export const START_EASE = 2.5;
export const MAX_INTERVAL = 36500;

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export const isDay = (value: unknown): value is string =>
  typeof value === "string" && DAY_RE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

export function toDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const today = (): string => toDay(new Date());

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export const newSrsState = (day: string): SrsState => ({
  reps: 0,
  interval: 0,
  ease: START_EASE,
  due: day,
  lapses: 0,
  lastReview: day,
});

const clampInterval = (n: number) => Math.min(MAX_INTERVAL, Math.max(0, Math.round(n)));

/** Next interval (in days) for each grade. Always again <= hard <= good <= easy. */
export function previewIntervals(state: SrsState | undefined): Record<Grade, number> {
  const reps = state?.reps ?? 0;
  const interval = state?.interval ?? 0;
  const ease = state?.ease ?? START_EASE;

  const hard = clampInterval(reps === 0 ? 1 : Math.max(1, interval * 1.2));
  const goodRaw = reps === 0 ? 1 : reps === 1 ? 3 : interval * ease;
  const good = Math.max(hard, clampInterval(goodRaw));
  const easyRaw = reps === 0 ? 3 : interval * ease * 1.3;
  const easy = Math.min(MAX_INTERVAL, Math.max(good + 1, clampInterval(easyRaw)));
  return { again: 0, hard, good, easy };
}

export function review(state: SrsState | undefined, grade: Grade, day: string): SrsState {
  const base = state ?? newSrsState(day);
  const intervals = previewIntervals(state);
  const interval = intervals[grade];

  let ease = base.ease;
  if (grade === "again") ease -= 0.2;
  else if (grade === "hard") ease -= 0.15;
  else if (grade === "easy") ease += 0.15;
  ease = Math.max(MIN_EASE, Math.round(ease * 100) / 100);

  return {
    reps: grade === "again" ? 0 : base.reps + 1,
    interval,
    ease,
    due: addDays(day, interval),
    lapses: base.lapses + (grade === "again" && state ? 1 : 0),
    lastReview: day,
  };
}

export const isDue = (state: SrsState, day: string): boolean => state.due <= day;

/** A card counts as learned once its last answer was correct. */
export const isLearned = (state: SrsState | undefined): boolean => !!state && state.reps > 0;

export function isSrsState(value: unknown): value is SrsState {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const nonNegInt = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n >= 0;
  return (
    nonNegInt(v.reps) &&
    nonNegInt(v.interval) &&
    nonNegInt(v.lapses) &&
    typeof v.ease === "number" &&
    Number.isFinite(v.ease) &&
    v.ease >= MIN_EASE &&
    isDay(v.due) &&
    isDay(v.lastReview)
  );
}
