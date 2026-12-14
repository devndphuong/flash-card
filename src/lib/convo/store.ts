/**
 * Generated conversations kept in this browser: the one being studied, the
 * ones the learner saved, recent ones, and what has been used before so the
 * next conversation is always new.
 */
import { isRecord, readJSON, writeJSON } from "@/lib/storage";
import { generateConvo } from "./engine";
import { THEMES, type Convo, type ConvoLength, type Theme } from "./types";

export const CONVO_STORE_KEY = "convoStore";
export const MAX_SAVED = 50;
export const MAX_RECENT = 8;
const MAX_FINGERPRINTS = 2000;
const MAX_SCENES = 40;
const MAX_WORDS = 120;

export interface ConvoStore {
  version: 1;
  /** Newest first; the first one is the conversation being studied. */
  recent: Convo[];
  /** Saved by the learner, newest first. */
  saved: Convo[];
  fingerprints: string[];
  scenes: string[];
  words: string[];
  length: ConvoLength;
  theme: Theme | "all";
  seed: number;
}

export const emptyConvoStore = (): ConvoStore => ({
  version: 1,
  recent: [],
  saved: [],
  fingerprints: [],
  scenes: [],
  words: [],
  length: "medium",
  theme: "all",
  seed: 1,
});

const LENGTHS: ConvoLength[] = ["short", "medium", "long"];
const isLength = (v: unknown): v is ConvoLength => LENGTHS.includes(v as ConvoLength);
const isTheme = (v: unknown): v is Theme | "all" => v === "all" || THEMES.some((t) => t.value === v);
const strings = (v: unknown, max: number): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(-max) : []);

export function isConvo(v: unknown): v is Convo {
  if (!isRecord(v)) return false;
  return (
    typeof v.id === "string" &&
    v.id.startsWith("gen-") &&
    typeof v.title === "string" &&
    typeof v.fingerprint === "string" &&
    Array.isArray(v.cast) &&
    Array.isArray(v.scenes) &&
    Array.isArray(v.vocab) &&
    Array.isArray(v.points) &&
    Array.isArray(v.questions) &&
    Array.isArray(v.lessons) &&
    Array.isArray(v.lines) &&
    v.lines.length > 0 &&
    v.lines.every(
      (l) =>
        isRecord(l) &&
        (l.who === "A" || l.who === "B") &&
        typeof l.ja === "string" &&
        typeof l.vi === "string" &&
        typeof l.name === "string" &&
        Number.isInteger(l.scene) &&
        Array.isArray(l.parts),
    )
  );
}

export function normalizeConvoStore(value: unknown): ConvoStore {
  const out = emptyConvoStore();
  if (!isRecord(value)) return out;
  const convos = (v: unknown, max: number) => {
    const list = Array.isArray(v) ? v.filter(isConvo) : [];
    const seen = new Set<string>();
    return list.filter((c) => !seen.has(c.id) && !!seen.add(c.id)).slice(0, max);
  };
  out.recent = convos(value.recent, MAX_RECENT);
  out.saved = convos(value.saved, MAX_SAVED);
  out.fingerprints = strings(value.fingerprints, MAX_FINGERPRINTS);
  out.scenes = strings(value.scenes, MAX_SCENES);
  out.words = strings(value.words, MAX_WORDS);
  if (isLength(value.length)) out.length = value.length;
  if (isTheme(value.theme)) out.theme = value.theme;
  if (typeof value.seed === "number" && Number.isInteger(value.seed) && value.seed > 0) out.seed = value.seed;
  return out;
}

export const loadConvoStore = (): ConvoStore => normalizeConvoStore(readJSON<unknown>(CONVO_STORE_KEY, (v): v is unknown => true, null));
export const saveConvoStore = (s: ConvoStore): void => writeJSON(CONVO_STORE_KEY, s);

/**
 * Makes a conversation never made before for `lessons` and puts it first in
 * the recent list. Returns the store unchanged when the lessons have no scene.
 */
export function addNewConvo(store: ConvoStore, lessons: number[], now = Date.now()): { store: ConvoStore; convo: Convo | null } {
  // A fresh seed each time; the time is mixed in so two devices do not walk the same path.
  const seed = ((store.seed * 48271) % 2147483647) ^ (now & 0xffff);
  const convo = generateConvo({
    lessons,
    length: store.length,
    theme: store.theme,
    seed: seed >>> 0,
    avoid: store.fingerprints,
    recentScenes: store.scenes,
    recentWords: store.words,
  });
  if (!convo) return { store, convo: null };
  const made: Convo = { ...convo, createdAt: now };
  return {
    convo: made,
    store: {
      ...store,
      seed: (store.seed % 2147483646) + 1,
      recent: [made, ...store.recent.filter((c) => c.id !== made.id)].slice(0, MAX_RECENT),
      fingerprints: [...store.fingerprints.filter((f) => f !== made.fingerprint), made.fingerprint].slice(-MAX_FINGERPRINTS),
      scenes: [...store.scenes, ...made.scenes.map((s) => s.id)].slice(-MAX_SCENES),
      words: [...store.words.filter((w) => !made.vocab.includes(w)), ...made.vocab].slice(-MAX_WORDS),
    },
  };
}

export const isSaved = (store: ConvoStore, id: string): boolean => store.saved.some((c) => c.id === id);

export function toggleSaved(store: ConvoStore, convo: Convo): ConvoStore {
  return isSaved(store, convo.id)
    ? { ...store, saved: store.saved.filter((c) => c.id !== convo.id) }
    : { ...store, saved: [convo, ...store.saved].slice(0, MAX_SAVED) };
}

/** Every conversation kept, without duplicates: recent first, then saved. */
export const allConvos = (store: ConvoStore): Convo[] => {
  const seen = new Set<string>();
  return [...store.recent, ...store.saved].filter((c) => !seen.has(c.id) && !!seen.add(c.id));
};
