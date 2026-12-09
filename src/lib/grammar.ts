import { GRAMMAR_LESSONS, type Dialogue, type GrammarLesson, type GrammarPoint } from "@/data/grammar";
import { isRecord, readJSON, writeJSON } from "./storage";
import { isDay } from "./srs";

export interface Segment {
  text: string;
  /** true for the part of the sentence that shows the grammar point. */
  mark: boolean;
}

/** Splits a sentence written with [marked] parts into plain and marked segments. */
export function parseMarked(source: string): Segment[] {
  const segments: Segment[] = [];
  const re = /\[([^\]]*)\]/g;
  let last = 0;
  for (let m = re.exec(source); m; m = re.exec(source)) {
    if (m.index > last) segments.push({ text: source.slice(last, m.index), mark: false });
    if (m[1]) segments.push({ text: m[1], mark: true });
    last = m.index + m[0].length;
  }
  if (last < source.length) segments.push({ text: source.slice(last), mark: false });
  return segments;
}

/** The sentence without markers, for display and speech. */
export const plainText = (source: string): string => parseMarked(source).map((s) => s.text).join("");

/** Progress id of a grammar point, kept in the shared study progress. */
export const grammarProgressId = (point: Pick<GrammarPoint, "id">): string => `grammar:${point.id}`;

export const GRAMMAR_LEVEL_LESSONS: Record<5 | 4, number[]> = {
  5: GRAMMAR_LESSONS.filter((l) => l.level === 5).map((l) => l.lesson),
  4: GRAMMAR_LESSONS.filter((l) => l.level === 4).map((l) => l.lesson),
};

export const lessonOf = (n: number): GrammarLesson | undefined => GRAMMAR_LESSONS.find((l) => l.lesson === n);

/** Lessons in course order, keeping only valid numbers and no duplicates. */
export function normalizeLessons(numbers: unknown): number[] {
  if (!Array.isArray(numbers)) return [];
  const valid = new Set(GRAMMAR_LESSONS.map((l) => l.lesson));
  return [...new Set(numbers.filter((n): n is number => typeof n === "number" && valid.has(n)))].sort((a, b) => a - b);
}

export const pointsOf = (lessons: number[]): GrammarPoint[] =>
  lessons.flatMap((n) => lessonOf(n)?.points ?? []);

export const dialoguesOf = (lessons: number[]): Dialogue[] =>
  lessons.flatMap((n) => lessonOf(n)?.dialogues ?? []);

/** Rough time a speech engine takes to read a sentence, used for the shadowing pause. */
export function estimateSpeechMs(text: string, rate = 1): number {
  const chars = [...plainText(text).replace(/[、。！？「」…・\s]/g, "")].length;
  // About 7 morae per second at normal rate; kanji usually stand for two.
  const kanji = [...text].filter((c) => /[一-鿿]/.test(c)).length;
  const morae = chars + kanji;
  return Math.round((600 + (morae / 7) * 1000) / Math.max(rate, 0.3));
}

// ===== Fill-in-the-blank quiz =====

export interface GrammarQuestion {
  id: string;
  lesson: number;
  /** Sentence with the grammar part replaced by a blank. */
  before: string;
  after: string;
  vi: string;
  answer: string;
  options: string[];
  /** Full sentence, for speech after answering. */
  sentence: string;
}

interface Candidate {
  id: string;
  lesson: number;
  ja: string;
  vi: string;
}

function candidates(lessons: number[]): Candidate[] {
  const out: Candidate[] = [];
  for (const n of lessons) {
    const l = lessonOf(n);
    if (!l) continue;
    for (const p of l.points) out.push({ id: `${p.id}-ex`, lesson: n, ja: p.example.ja, vi: p.example.vi });
    for (const d of l.dialogues) d.lines.forEach((line, i) => out.push({ id: `${d.id}-${i}`, lesson: n, ja: line.ja, vi: line.vi }));
  }
  // A blank needs exactly one marked part that is not too long.
  return out.filter((c) => {
    const marks = parseMarked(c.ja).filter((s) => s.mark);
    return marks.length === 1 && [...marks[0].text].length <= 10;
  });
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Questions from the chosen lessons. Wrong options are other grammar parts of
 * the same level, so they look plausible; each question has 4 distinct options
 * (fewer only when the pool is tiny).
 */
export function buildGrammarQuiz(lessons: number[], count: number, random: () => number = Math.random): GrammarQuestion[] {
  const pool = candidates(lessons);
  const levelPool = new Map<number, string[]>();
  for (const level of [5, 4] as const) {
    const texts = candidates(GRAMMAR_LEVEL_LESSONS[level]).map((c) => parseMarked(c.ja).find((s) => s.mark)!.text);
    levelPool.set(level, [...new Set(texts)]);
  }
  return shuffled(pool, random)
    .slice(0, count)
    .map((c) => {
      const segs = parseMarked(c.ja);
      const i = segs.findIndex((s) => s.mark);
      const answer = segs[i].text;
      const level = c.lesson <= 25 ? 5 : 4;
      const others = shuffled(
        (levelPool.get(level) ?? []).filter((t) => t !== answer),
        random,
      ).slice(0, 3);
      return {
        id: c.id,
        lesson: c.lesson,
        before: segs.slice(0, i).map((s) => s.text).join(""),
        after: segs.slice(i + 1).map((s) => s.text).join(""),
        vi: c.vi,
        answer,
        options: shuffled([answer, ...others], random),
        sentence: plainText(c.ja),
      };
    });
}

// ===== Listening and shadowing record =====

export interface GrammarStudy {
  version: 1;
  /** Dialogue id → day it was last listened to in full. */
  listened: Record<string, string>;
  /** Dialogue id → day it was last shadowed to the end. */
  shadowed: Record<string, string>;
  /** Lesson → best quiz score in percent. */
  quizBest: Record<string, number>;
}

export const GRAMMAR_STUDY_KEY = "grammarStudy";
export const emptyGrammarStudy = (): GrammarStudy => ({ version: 1, listened: {}, shadowed: {}, quizBest: {} });

export function normalizeGrammarStudy(value: unknown): GrammarStudy {
  const out = emptyGrammarStudy();
  if (!isRecord(value)) return out;
  for (const key of ["listened", "shadowed"] as const) {
    const map = value[key];
    if (!isRecord(map)) continue;
    for (const [id, day] of Object.entries(map)) if (typeof day === "string" && isDay(day)) out[key][id] = day;
  }
  if (isRecord(value.quizBest)) {
    for (const [lesson, score] of Object.entries(value.quizBest)) {
      if (typeof score === "number" && Number.isFinite(score)) out.quizBest[lesson] = Math.max(0, Math.min(100, Math.round(score)));
    }
  }
  return out;
}

export const loadGrammarStudy = (): GrammarStudy => normalizeGrammarStudy(readJSON<unknown>(GRAMMAR_STUDY_KEY, (v): v is unknown => true, null));
export const saveGrammarStudy = (s: GrammarStudy): void => writeJSON(GRAMMAR_STUDY_KEY, s);

/**
 * Lessons the learner has already worked on: a grammar point learned, a
 * dialogue listened to, or vocabulary of that lesson studied (vocabulary
 * chapter n is lesson n of the same course).
 */
export function studiedLessons(progressIds: string[], study: GrammarStudy): number[] {
  const found = new Set<number>();
  for (const id of progressIds) {
    let m = /^grammar:l(\d+)-/.exec(id);
    if (m) found.add(Number(m[1]));
    m = /^(\d+)_/.exec(id);
    if (m) found.add(Number(m[1]));
  }
  for (const id of [...Object.keys(study.listened), ...Object.keys(study.shadowed)]) {
    const m = /^l(\d+)-/.exec(id);
    if (m) found.add(Number(m[1]));
  }
  for (const lesson of Object.keys(study.quizBest)) found.add(Number(lesson));
  return normalizeLessons([...found]);
}
