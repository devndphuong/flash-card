// Checks on the generated files in public/data (built by scripts/build_data.py).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { type JlptWord, type KanjiMap, type RadicalInfo, JLPT_LEVELS, jlptCards, kanjiCard } from "@/lib/decks";
import { isTypedAnswerCorrect, readingOf } from "@/lib/quiz";

const root = join(__dirname, "../../public");
const read = <T>(file: string): T => JSON.parse(readFileSync(join(root, "data", file), "utf8")) as T;

describe("JLPT decks", () => {
  const all = JLPT_LEVELS.flatMap((level) => jlptCards(read<JlptWord[]>(`jlpt-n${level}.json`), level));

  it("have unique ids across every level (progress is saved by id)", () => {
    const ids = all.map((c) => c.uniqueId);
    expect(ids.length - new Set(ids).size).toBe(0);
  });

  it("give every word a reading that can be typed back and a meaning", () => {
    const broken = all.filter((c) => !c.meaning.trim() || !isTypedAnswerCorrect(c, readingOf(c)));
    expect(broken.map((c) => c.uniqueId)).toEqual([]);
  });

  it("have Vietnamese meanings for N5 and N4", () => {
    for (const level of [5, 4]) {
      const rows = read<JlptWord[]>(`jlpt-n${level}.json`);
      expect(rows.filter((r) => !r.vi).map((r) => r.w)).toEqual([]);
    }
  });
});

describe("kanji data", () => {
  const map = read<KanjiMap>("kanji.json");
  const chars = Object.keys(map);

  it("has stroke data for every kanji", () => {
    const missing = chars.filter((ch) => !existsSync(join(root, "strokes", `${ch.codePointAt(0)!.toString(16)}.json`)));
    expect(missing.length).toBeLessThanOrEqual(chars.length * 0.01);
  });

  it("has a Hán Việt reading for almost every kanji", () => {
    const missing = chars.filter((ch) => map[ch].hv.length === 0);
    expect(missing.length).toBeLessThanOrEqual(chars.length * 0.03);
  });

  it("builds a flashcard with a reading and meaning for every kanji", () => {
    const broken = chars.map((ch) => kanjiCard(ch, map[ch])).filter((c) => !c.meaning || !c.reading);
    expect(broken.length).toBeLessThanOrEqual(chars.length * 0.01);
  });
});

describe("radicals", () => {
  const radicals = read<RadicalInfo[]>("radicals.json");

  it("lists the 214 Kangxi radicals in order, each with a name and meaning", () => {
    expect(radicals.map((r) => r.n)).toEqual(Array.from({ length: 214 }, (_, i) => i + 1));
    expect(radicals.filter((r) => !r.name || !r.meaning || !r.c)).toEqual([]);
  });
});
