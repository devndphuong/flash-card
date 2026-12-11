import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { GRAMMAR_LESSONS } from "@/data/grammar";
import {
  buildGrammarQuiz,
  estimateSpeechMs,
  grammarProgressId,
  normalizeGrammarStudy,
  normalizeLessons,
  parseMarked,
  plainText,
  studiedLessons,
} from "./grammar";
import { fingerprint, sessionsToEvict } from "./savedSession";

describe("grammar data", () => {
  it("has lessons 1–50, N5 = 1–25 and N4 = 26–50", () => {
    expect(GRAMMAR_LESSONS.map((l) => l.lesson)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    for (const l of GRAMMAR_LESSONS) expect(l.level).toBe(l.lesson <= 25 ? 5 : 4);
  });

  it("has several points and at least two dialogues per lesson, all well formed", () => {
    const ids = new Set<string>();
    for (const l of GRAMMAR_LESSONS) {
      expect(l.points.length).toBeGreaterThanOrEqual(3);
      expect(l.dialogues.length).toBeGreaterThanOrEqual(2);
      for (const p of l.points) {
        ids.add(grammarProgressId(p));
        expect(p.example.ja.split("[").length).toBe(p.example.ja.split("]").length);
        expect(p.meaning.trim()).not.toBe("");
      }
      for (const d of l.dialogues) {
        ids.add(d.id);
        expect(d.lines.length).toBeGreaterThanOrEqual(4);
        expect(d.lines.some((line) => parseMarked(line.ja).some((s) => s.mark))).toBe(true);
        for (const line of d.lines) {
          expect(line.ja.split("[").length).toBe(line.ja.split("]").length);
          expect(line.vi.trim()).not.toBe("");
        }
      }
    }
    const total = GRAMMAR_LESSONS.reduce((n, l) => n + l.points.length + l.dialogues.length, 0);
    expect(ids.size).toBe(total);
  });
});

describe("marked text", () => {
  it("removing the markers keeps every other character in order", () => {
    const piece = fc.string().map((s) => s.replace(/[[\]]/g, ""));
    fc.assert(
      fc.property(fc.array(fc.tuple(piece, fc.boolean())), (parts) => {
        const source = parts.map(([t, m]) => (m ? `[${t}]` : t)).join("");
        expect(plainText(source)).toBe(parts.map(([t]) => t).join(""));
        expect(parseMarked(source).every((s) => s.text.length > 0)).toBe(true);
      }),
    );
  });

  it("speech time grows with the sentence", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 30 }), fc.string({ minLength: 1, maxLength: 30 }), (a, b) => {
        expect(estimateSpeechMs(a + "あ" + b)).toBeGreaterThan(estimateSpeechMs(a) - 1);
      }),
    );
  });
});

describe("grammar quiz", () => {
  it("every question has the answer among distinct options and rebuilds the sentence", () => {
    const lessonArb = fc.uniqueArray(fc.integer({ min: 1, max: 50 }), { minLength: 1, maxLength: 6 });
    fc.assert(
      fc.property(lessonArb, fc.integer({ min: 1, max: 20 }), fc.integer(), (lessons, count, seed) => {
        let x = seed >>> 0;
        const random = () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296);
        const quiz = buildGrammarQuiz(lessons, count, random);
        expect(quiz.length).toBeLessThanOrEqual(count);
        expect(quiz.length).toBeGreaterThan(0);
        for (const q of quiz) {
          expect(lessons).toContain(q.lesson);
          expect(q.options).toContain(q.answer);
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.options.length).toBe(4);
          expect(q.before + q.answer + q.after).toBe(q.sentence);
        }
      }),
      { numRuns: 60 },
    );
  });
});

describe("study record", () => {
  it("normalizing keeps only valid entries and is idempotent", () => {
    fc.assert(
      fc.property(fc.anything(), (v) => {
        const s = normalizeGrammarStudy(v);
        expect(normalizeGrammarStudy(JSON.parse(JSON.stringify(s)))).toEqual(s);
      }),
    );
  });

  it("finds studied lessons from grammar, vocabulary and listening", () => {
    const study = normalizeGrammarStudy({ listened: { "l7-d1": "2026-12-01" }, quizBest: { "30": 80 } });
    expect(studiedLessons(["grammar:l3-1", "12_5", "jlpt:x|y"], study)).toEqual([3, 7, 12, 30]);
    expect(normalizeLessons([5, 5, 99, "1", 2])).toEqual([2, 5]);
  });
});

describe("saved sessions", () => {
  it("fingerprint tells decks apart and is stable", () => {
    fc.assert(
      fc.property(fc.array(fc.string()), fc.string(), (a, extra) => {
        expect(fingerprint(a)).toBe(fingerprint([...a]));
        // The count is part of the fingerprint, so adding a card always changes it.
        expect(fingerprint([...a, extra])).not.toBe(fingerprint(a));
      }),
    );
    expect(fingerprint(["a", "b"])).not.toBe(fingerprint(["b", "a"]));
  });

  it("evicts the oldest sessions beyond the limit", () => {
    fc.assert(
      fc.property(fc.dictionary(fc.string({ minLength: 1 }), fc.nat()), fc.integer({ min: 0, max: 10 }), (index, max) => {
        const evicted = sessionsToEvict(index, max);
        const kept = Object.keys(index).filter((k) => !evicted.includes(k));
        expect(kept.length).toBe(Math.min(max, Object.keys(index).length));
        for (const k of kept) for (const e of evicted) expect(index[k]).toBeGreaterThanOrEqual(index[e]);
      }),
    );
  });
});

describe("mixed dialogues", () => {
  const lessonsArb = fc.uniqueArray(fc.integer({ min: 1, max: 50 }), { minLength: 1, maxLength: 8 });
  it("only uses lines from the chosen lessons, besides greeting and goodbye", async () => {
    const { mixDialogue, dialoguesOf } = await import("./grammar");
    fc.assert(
      fc.property(lessonsArb, fc.integer(), (lessons, seed) => {
        const d = mixDialogue(lessons, seed);
        if (!d) return;
        const allowed = new Set(dialoguesOf(lessons).flatMap((x) => x.lines.map((l) => l.ja)));
        const middle = d.lines.slice(2, -2);
        expect(middle.length).toBeGreaterThanOrEqual(2);
        for (const line of middle) expect(allowed.has(line.ja)).toBe(true);
      }),
    );
  });
  it("is the same for the same seed and covers every chosen lesson when few are chosen", async () => {
    const { mixDialogue, exchangesOf } = await import("./grammar");
    fc.assert(
      fc.property(fc.uniqueArray(fc.integer({ min: 1, max: 50 }), { minLength: 1, maxLength: 4 }), fc.integer(), (lessons, seed) => {
        expect(mixDialogue(lessons, seed)).toEqual(mixDialogue(lessons, seed));
        const d = mixDialogue(lessons, seed);
        if (!d) return;
        const text = new Set(d.lines.map((l) => l.ja));
        for (const n of lessons) {
          const ex = exchangesOf(n);
          if (ex.length) expect(ex.some((e) => e.lines.every((l) => text.has(l.ja)))).toBe(true);
        }
      }),
    );
  });
});
