import { describe, expect, it } from "vitest";
import { allDataFlashCards } from "../comon";
import { LEXICON } from "./lexicon";
import { conjugate } from "@/lib/convo/conjugate";
import { stripRuby, rubyToKana, toHiragana } from "@/lib/convo/ruby";

const clean = (s: string) =>
  toHiragana(s.replace(/[［\[\]（）()「」～〜~\s]/g, "").replace(/^お(?=.)/, "お"));

/** Every way a flashcard writes a word: each spelling and reading, split on ／ and /. */
function spellings(word: string, reading: string): string[] {
  const parts = [...word.split(/[／/]/), ...reading.split(/[／/]/)];
  const out = new Set<string>();
  for (const p of parts) {
    out.add(clean(p));
    out.add(clean(p.replace(/（.*?）|\(.*?\)/g, "")));
    out.add(clean(p.replace(/\[.*?\]/g, "")));
  }
  return [...out].filter(Boolean);
}

describe("lexicon", () => {
  it("has unique ids and known kinds", () => {
    expect(new Set(LEXICON.map((w) => w.id)).size).toBe(LEXICON.length);
    for (const w of LEXICON) expect(["n", "v1", "v2", "v3", "ai", "ana"]).toContain(w.kind);
  });

  it("only uses words of the Flashcard deck of the same lesson", () => {
    const missing: string[] = [];
    for (const w of LEXICON) {
      const deck = allDataFlashCards.find((c) => c.id === w.lesson)?.dataFlashCard ?? [];
      const known = new Set(deck.flatMap((c) => spellings(c.word, c.reading)));
      const forms = [w.ja, w.kana];
      if (w.kind.startsWith("v")) {
        const verb = { ja: w.ja, kana: w.kana, group: Number(w.kind[1]) as 1 | 2 | 3 };
        const masu = conjugate(verb, "masu");
        forms.push(stripRuby(masu), rubyToKana(masu));
      }
      if (!forms.some((f) => known.has(clean(f)))) missing.push(`${w.ja} (bài ${w.lesson})`);
    }
    expect(missing).toEqual([]);
  });
});
