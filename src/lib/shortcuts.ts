import type { Grade } from "./srs";

export type StudyCommand =
  | { type: "known" }
  | { type: "unknown" }
  | { type: "grade"; grade: Grade }
  | { type: "shuffle" }
  | { type: "direction" }
  | { type: "prev" }
  | { type: "toggleReading" }
  | { type: "flip" }
  | { type: "speak" };

export type GradingMode = "binary" | "srs";

const COMMON: Record<string, StudyCommand> = {
  r: { type: "shuffle" },
  "9": { type: "shuffle" },
  s: { type: "direction" },
  "5": { type: "direction" },
  q: { type: "prev" },
  "7": { type: "prev" },
  f: { type: "toggleReading" },
  "+": { type: "toggleReading" },
  " ": { type: "flip" },
  v: { type: "speak" },
};

const BINARY: Record<string, StudyCommand> = {
  d: { type: "known" },
  "6": { type: "known" },
  a: { type: "unknown" },
  "4": { type: "unknown" },
};

const SRS: Record<string, StudyCommand> = {
  a: { type: "grade", grade: "again" },
  d: { type: "grade", grade: "good" },
  "1": { type: "grade", grade: "again" },
  "2": { type: "grade", grade: "hard" },
  "3": { type: "grade", grade: "good" },
  "4": { type: "grade", grade: "easy" },
};

export interface KeyInput {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  repeat?: boolean;
  /** Tag name of the focused element, e.g. "INPUT". */
  targetTag?: string;
}

const TYPING_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);
const ACTIVATABLE_TAGS = new Set(["BUTTON", "A"]);

/**
 * Maps a key press to a study command, or null when the key must be left to
 * the browser: held keys, shortcuts with Ctrl/Cmd/Alt (e.g. Ctrl+R reload),
 * typing in a form field, or Space on a focused button.
 */
export function keyToCommand(input: KeyInput, mode: GradingMode): StudyCommand | null {
  if (input.repeat || input.ctrlKey || input.metaKey || input.altKey) return null;
  const tag = input.targetTag?.toUpperCase() ?? "";
  if (TYPING_TAGS.has(tag)) return null;
  const key = input.key.length === 1 ? input.key.toLowerCase() : input.key;
  if (key === " " && ACTIVATABLE_TAGS.has(tag)) return null;
  return (mode === "srs" ? SRS : BINARY)[key] ?? COMMON[key] ?? null;
}
