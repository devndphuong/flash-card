import { describe, expect, it } from "vitest";
import { WORD_BY_ID } from "@/data/convo/lexicon";
import { SCENES } from "@/data/convo/scenes";
import { parseMarked } from "@/lib/grammar";
import { canGenerate, generateConvo, lessonOfPoint, parseLine, scenesFor, slotsIn } from "./engine";
import { hasKanji, parseRuby } from "./ruby";
import type { Convo, ConvoLength } from "./types";

const LESSONS = Array.from({ length: 25 }, (_, i) => i + 1);
const LENGTHS: ConvoLength[] = ["short", "medium", "long"];

/** Kanji written without a reading. */
const bareKanji = (ja: string) =>
  parseRuby(parseMarked(ja).map((s) => s.text).join(""))
    .filter((p) => !p.ruby && hasKanji(p.text))
    .map((p) => p.text);

function check(c: Convo, lessons: number[]) {
  const max = Math.max(...lessons);
  for (const l of c.lines) {
    expect(bareKanji(l.ja), l.ja).toEqual([]);
    expect(l.ja).not.toMatch(/[{}]/);
    expect(l.vi).not.toMatch(/[{}]/);
    expect(l.ja.split("[").length, l.ja).toBe(l.ja.split("]").length);
    expect(l.ja).not.toMatch(/\[[^\]]*\[/);
    expect(l.name.length).toBeGreaterThan(0);
  }
  for (const id of c.vocab) expect(WORD_BY_ID.get(id)!.lesson, id).toBeLessThanOrEqual(max);
  for (const p of c.points) expect(lessons).toContain(lessonOfPoint(p));
  expect(c.points.length).toBeGreaterThanOrEqual(1);
  for (const q of c.questions) {
    expect(q.options[0]).toBe(q.answer);
    expect(new Set(q.options).size).toBe(q.options.length);
    expect(q.options.length).toBeGreaterThanOrEqual(3);
    expect(q.truth).not.toBe(q.lie);
    expect(q.truth + q.lie + q.ask).not.toMatch(/[{}]/);
  }
}

describe("scene data", () => {
  it("has unique ids and well-formed lines", () => {
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length);
    for (const s of SCENES) {
      for (const step of s.steps) {
        for (const ex of "any" in step ? step.any : [step]) {
          for (const raw of ex.lines) {
            const { ja } = parseLine(raw);
            for (const name of slotsIn(raw)) expect(name === "A" || name === "B" || name in s.slots, `${s.id}: ${name}`).toBe(true);
            // Fixed text: every kanji outside a placeholder has a reading.
            expect(bareKanji(ja.replace(/\{[^}]*\}/g, "")), `${s.id}: ${ja}`).toEqual([]);
            for (const p of ex.points) expect(lessonOfPoint(p), `${s.id} ${p}`).toBeLessThanOrEqual(s.lesson);
          }
        }
      }
      for (const q of s.questions ?? []) expect(q.slot in s.slots, `${s.id}: ${q.slot}`).toBe(true);
    }
  });

  it("covers every lesson 1–25 with at least two scenes", () => {
    for (const n of LESSONS) {
      expect(canGenerate([n]), `lesson ${n}`).toBe(true);
      expect(scenesFor([n]).length, `lesson ${n}`).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("generateConvo", () => {
  it("makes correct conversations for every lesson and length", () => {
    for (const n of LESSONS) {
      for (const length of LENGTHS) {
        for (let seed = 1; seed <= 12; seed++) {
          const c = generateConvo({ lessons: [n], length, seed: seed * 101 + n });
          expect(c, `lesson ${n} ${length}`).not.toBeNull();
          check(c!, [n]);
        }
      }
    }
  });

  it("makes correct conversations for lesson ranges and mixes", () => {
    const sets = [[1, 2, 3], [4, 5, 6], [1, 5, 9, 13], [10, 11, 12, 13, 14, 15], [16, 17, 18], [20, 21, 22, 23, 24, 25], LESSONS, [3, 25], [7, 19]];
    for (const lessons of sets) {
      for (const length of LENGTHS) {
        for (let seed = 1; seed <= 20; seed++) {
          const c = generateConvo({ lessons, length, seed });
          expect(c).not.toBeNull();
          check(c!, lessons);
        }
      }
    }
  });

  it("gets longer with the length chosen", () => {
    const avg = (length: ConvoLength) => {
      let total = 0;
      for (let seed = 0; seed < 40; seed++) total += generateConvo({ lessons: [4, 5, 6, 7, 8], length, seed })!.lines.length;
      return total / 40;
    };
    const [s, m, l] = LENGTHS.map(avg);
    expect(s).toBeGreaterThanOrEqual(6);
    expect(m).toBeGreaterThan(s + 3);
    expect(l).toBeGreaterThan(m + 3);
  });

  it("never repeats a conversation", () => {
    for (const lessons of [[6], [1, 2, 3], [15, 16, 17]]) {
      const seen: string[] = [];
      const texts = new Set<string>();
      for (let i = 0; i < 150; i++) {
        const c = generateConvo({ lessons, length: "medium", seed: i * 7 + 3, avoid: seen })!;
        expect(seen).not.toContain(c.fingerprint);
        seen.push(c.fingerprint);
        texts.add(c.lines.map((l) => l.ja).join("\n"));
      }
      expect(texts.size).toBe(150);
    }
  });

  it("is reproducible from the seed", () => {
    const a = generateConvo({ lessons: [9, 10], length: "long", seed: 42 });
    const b = generateConvo({ lessons: [9, 10], length: "long", seed: 42 });
    expect(a).toEqual(b);
  });
});
