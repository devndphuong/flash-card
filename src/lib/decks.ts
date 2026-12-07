import type { Flashcard } from "@/data/flashcard";
import { toRomaji } from "wanakana";

/**
 * Every set of cards the learner can study, written as a short string so it
 * fits in a URL and in localStorage:
 *   lesson:1,2,3   chapters of the textbook vocabulary
 *   alphabet:1,2   hiragana / katakana / combined sounds
 *   jlpt:5         JLPT N5 vocabulary (1–5)
 *   kanji:5        JLPT N5 kanji (1–5), or kanji:lesson for kanji used in the lessons
 *   due            cards due for review today (all sources)
 *   hard           the learner's hard words
 */
export type DeckRef =
  | { kind: "lesson"; ids: number[] }
  | { kind: "alphabet"; ids: number[] }
  | { kind: "jlpt"; level: JlptLevel }
  | { kind: "kanji"; level: JlptLevel | "lesson" }
  | { kind: "due" }
  | { kind: "hard" };

export type JlptLevel = 1 | 2 | 3 | 4 | 5;
export const JLPT_LEVELS: JlptLevel[] = [5, 4, 3, 2, 1];

const isLevel = (n: number): n is JlptLevel => Number.isInteger(n) && n >= 1 && n <= 5;

export function encodeDeck(deck: DeckRef): string {
  switch (deck.kind) {
    case "lesson":
    case "alphabet":
      return `${deck.kind}:${deck.ids.join(",")}`;
    case "jlpt":
      return `jlpt:${deck.level}`;
    case "kanji":
      return `kanji:${deck.level}`;
    default:
      return deck.kind;
  }
}

/** Parses a deck string; anything unknown or malformed gives null. */
export function decodeDeck(text: string | null | undefined): DeckRef | null {
  if (!text) return null;
  const [kind, arg = ""] = text.split(":", 2);
  if ((kind === "due" || kind === "hard") && arg === "") return { kind };
  if (kind === "lesson" || kind === "alphabet") {
    const ids = [...new Set(arg.split(",").filter((s) => /^\d+$/.test(s)).map(Number))];
    return ids.length > 0 && ids.length === arg.split(",").length ? { kind, ids } : null;
  }
  if (kind === "jlpt" && /^\d$/.test(arg) && isLevel(Number(arg))) return { kind, level: Number(arg) as JlptLevel };
  if (kind === "kanji") {
    if (arg === "lesson") return { kind, level: "lesson" };
    if (/^\d$/.test(arg) && isLevel(Number(arg))) return { kind, level: Number(arg) as JlptLevel };
  }
  return null;
}

export function deckTitle(deck: DeckRef, chapterName?: (id: number, kind: "lesson" | "alphabet") => string | undefined): string {
  switch (deck.kind) {
    case "lesson":
      return deck.ids.length === 1 ? (chapterName?.(deck.ids[0], "lesson") ?? `Bài ${deck.ids[0]}`) : `${deck.ids.length} bài học`;
    case "alphabet":
      return deck.ids.length === 1 ? (chapterName?.(deck.ids[0], "alphabet") ?? "Bảng chữ cái") : "Bảng chữ cái";
    case "jlpt":
      return `Từ vựng JLPT N${deck.level}`;
    case "kanji":
      return deck.level === "lesson" ? "Kanji trong bài học" : `Kanji JLPT N${deck.level}`;
    case "due":
      return "Đến hạn ôn hôm nay";
    case "hard":
      return "Sổ từ khó";
  }
}

// ===== Data files in public/data, built by scripts/build_data.py =====

export interface JlptWord {
  w: string;
  r: string;
  m: string;
  vi?: string;
}

export interface KanjiInfo {
  s: number;
  j: number | null;
  f: number | null;
  on: string[];
  kun: string[];
  m: string[];
  hv: string[];
  mv: string;
  r: number | null;
}

export type KanjiMap = Record<string, KanjiInfo>;

export interface RadicalInfo {
  n: number;
  c: string;
  forms: string[];
  name: string;
  meaning: string;
  s: number;
  k: string[];
}

/** [Japanese sentence, translation, translation language] */
export type Example = [string, string, "vie" | "eng"];

/** First reading of entries such as "いい; よい" or "けっこん (する)". */
export const primaryReading = (reading: string): string =>
  reading.split(/[;、,]/)[0].replace(/\s*\(.*?\)\s*/g, "").trim();

export function jlptCards(rows: JlptWord[], level: JlptLevel): Flashcard[] {
  return rows.map((row, i) => {
    const reading = primaryReading(row.r) || row.w;
    return {
      id: String(i + 1),
      word: row.w,
      type: `N${level}`,
      reading,
      romaji: toRomaji(reading),
      meaning: row.vi ?? row.m,
      idChapter: 0,
      uniqueId: `jlpt:${row.w}|${row.r}`,
    };
  });
}

/** "thuỷ" and "thủy" are the same syllable with the tone mark placed differently. */
const syllableKey = (text: string) => {
  const nfd = text.normalize("NFD");
  return nfd.replace(/[̀-ͯ]/g, "") + [...nfd.matchAll(/[̀-ͯ]/g)].map((m) => m[0]).sort().join("");
};

export const hanVietLabel = (info: KanjiInfo): string => {
  const seen = new Set<string>();
  return info.hv
    .filter((h) => (seen.has(syllableKey(h)) ? false : (seen.add(syllableKey(h)), true)))
    .map((h) => h.toUpperCase())
    .join(", ");
};

export function kanjiCard(ch: string, info: KanjiInfo): Flashcard {
  const kun = info.kun.map((k) => k.replace(/^-|-$/g, "")).slice(0, 3);
  const reading = [...info.on.slice(0, 2), ...kun].join("、");
  const hv = hanVietLabel(info);
  const meaning = [hv, info.mv || info.m.slice(0, 3).join(", ")].filter(Boolean).join(" — ");
  return {
    id: ch,
    word: ch,
    type: `${info.j ? `N${info.j} · ` : ""}${info.s} nét`,
    reading,
    romaji: toRomaji(info.on[0] ?? kun[0] ?? ""),
    meaning,
    idChapter: 0,
    uniqueId: `kanji:${ch}`,
  };
}

/** Kanji characters in a text, in order, without duplicates. */
export function kanjiIn(text: string): string[] {
  return [...new Set(text.match(/[㐀-䶿一-鿿]/g) ?? [])];
}

export function kanjiCards(map: KanjiMap, level: JlptLevel | "lesson", lessonCards: Flashcard[]): Flashcard[] {
  const chars =
    level === "lesson"
      ? kanjiIn(lessonCards.map((c) => c.word).join("")).filter((ch) => map[ch])
      : Object.keys(map).filter((ch) => map[ch].j === level);
  return chars.map((ch) => kanjiCard(ch, map[ch]));
}
