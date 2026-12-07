/**
 * Safe wrappers around localStorage. A missing, corrupted or hand-edited value
 * must never crash a page: readers validate what they parse and fall back.
 */

export function parseJSON<T>(raw: string | null, isValid: (value: unknown) => value is T, fallback: T): T {
  if (raw === null) return fallback;
  try {
    const value: unknown = JSON.parse(raw);
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function readJSON<T>(key: string, isValid: (value: unknown) => value is T, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    return parseJSON(window.localStorage.getItem(key), isValid, fallback);
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or disabled (private mode): studying still works, it just is not saved.
  }
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isNumberArray = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((v) => typeof v === "number" && Number.isFinite(v));

// ===== Card face settings, shared by every study page =====

export interface VisibleFields {
  word: boolean;
  reading: boolean;
  romaji: boolean;
  type: boolean;
}

export const VISIBLE_FIELD_KEYS: (keyof VisibleFields)[] = ["word", "reading", "romaji", "type"];

/** Fills missing or wrongly typed keys from `defaults`. */
export function normalizeVisibleFields(value: unknown, defaults: VisibleFields): VisibleFields {
  if (!isRecord(value)) return { ...defaults };
  const result = { ...defaults };
  for (const key of VISIBLE_FIELD_KEYS) {
    if (typeof value[key] === "boolean") result[key] = value[key] as boolean;
  }
  return result;
}

export function readVisibleFields(defaults: VisibleFields): VisibleFields {
  const raw = readJSON<unknown>("visibleFields", (v): v is unknown => true, null);
  return normalizeVisibleFields(raw, defaults);
}
