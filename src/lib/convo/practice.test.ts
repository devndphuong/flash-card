import { describe, expect, it } from "vitest";
import { GRAMMAR_LESSONS } from "@/data/grammar";
import { plainText } from "@/lib/grammar";
import { generateConvo } from "./engine";
import { buildPractice, checkDictation, diffChars, orderPieces } from "./practice";
import { stripRuby } from "./ruby";

describe("buildPractice", () => {
  it("makes valid exercises of every kind for generated conversations", () => {
    const kinds = new Set<string>();
    for (let n = 1; n <= 25; n++) {
      for (let seed = 1; seed <= 4; seed++) {
        const c = generateConvo({ lessons: [n], length: "medium", seed: seed * 13 + n })!;
        const set = buildPractice(c, seed);
        expect(set.length, `lesson ${n}`).toBeGreaterThanOrEqual(6);
        for (const e of set) {
          kinds.add(e.kind);
          if (e.kind === "order") {
            expect(e.pieces.length).toBeGreaterThanOrEqual(3);
            expect([...e.shuffled].sort((a, b) => a - b)).toEqual(e.pieces.map((_, i) => i));
            expect(e.shuffled.some((k, i) => k !== i)).toBe(true);
          } else if (e.kind === "dictation") {
            expect(checkDictation(e.ja, plainText(e.ja))).toBe(true);
          } else {
            expect(e.answer).toBeGreaterThanOrEqual(0);
            expect(e.answer).toBeLessThan(e.options.length);
            expect(new Set(e.options.map(stripRuby)).size).toBe(e.options.length);
            expect(e.options.length).toBeGreaterThanOrEqual(2);
            if (e.sentence && e.kind !== "reply") expect(e.sentence).toContain("＿＿");
          }
        }
      }
    }
    expect([...kinds].sort()).toEqual(["comprehension", "dictation", "form", "order", "particle", "reply", "truefalse"]);
  });

  it("works for hand-written lesson dialogues too", () => {
    for (const lesson of GRAMMAR_LESSONS.slice(0, 25)) {
      for (const d of lesson.dialogues) {
        const set = buildPractice(d, 1);
        expect(set.length).toBeGreaterThan(0);
      }
    }
  });
});

describe("helpers", () => {
  it("cuts a sentence into pieces that join back", () => {
    const line = { who: "A" as const, ja: "わたしは毎朝《まいあさ》六時《ろくじ》に起《お》きます。", vi: "" };
    const pieces = orderPieces(line);
    expect(pieces.join("")).toBe(plainText(line.ja));
    expect(pieces.length).toBeGreaterThanOrEqual(3);
  });

  it("checks dictation in kana or kanji", () => {
    const ja = "[何《なん》]で行《い》きますか。";
    expect(checkDictation(ja, "なんでいきますか")).toBe(true);
    expect(checkDictation(ja, "何で行きますか？")).toBe(true);
    expect(checkDictation(ja, "なにでいきますか")).toBe(false);
    expect(checkDictation(ja, "")).toBe(false);
    expect(diffChars("なんで", "なで").map((c) => c.ok)).toEqual([true, false, true]);
  });
});

describe("grammar point extras", () => {
  it("drills and tables work for every point of lessons 1–25", async () => {
    const { pointDrill } = await import("./practice");
    const { formTable, POINT_FORMS } = await import("./forms");
    const { hasExamples, pointExamples } = await import("./engine");
    const { parseMarked } = await import("@/lib/grammar");
    const { hasKanji, parseRuby } = await import("./ruby");
    const bare = (ja: string) =>
      parseRuby(parseMarked(ja).map((s) => s.text).join(""))
        .filter((p) => !p.ruby && hasKanji(p.text))
        .map((p) => p.text);
    for (const l of GRAMMAR_LESSONS.slice(0, 25)) {
      for (const p of l.points) {
        if (hasExamples(p.id)) {
          const ex = pointExamples(p.id, 3);
          expect(ex.length, p.id).toBeGreaterThan(0);
          for (const e of ex) for (const line of e.lines) expect(bare(line.ja), line.ja).toEqual([]);
          for (const q of pointDrill(p.id, 2)) {
            expect(q.options[q.answer]).toBeDefined();
            expect(new Set(q.options.map(stripRuby)).size).toBe(q.options.length);
            expect(q.sentence).toContain("＿＿");
          }
        }
        if (POINT_FORMS[p.id]) {
          const table = formTable(p.id, p.lesson);
          for (const t of table) {
            expect(t.rows.length, p.id).toBeGreaterThanOrEqual(3);
            for (const r of t.rows) expect([...bare(r.from), ...bare(r.to)], `${p.id} ${r.to}`).toEqual([]);
          }
        }
      }
    }
  });

  it("builds the right forms", async () => {
    const { formTable } = await import("./forms");
    const rows = formTable("l17-3", 17).flatMap((t) => t.rows);
    for (const r of rows) expect(stripRuby(r.to)).toMatch(/なければなりません$/);
    const te = formTable("l14-2", 14).flatMap((t) => t.rows);
    for (const r of te) expect(stripRuby(r.to)).toMatch(/[てで]ください$/);
  });
});
