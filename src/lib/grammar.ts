import { DEFAULT_CAST, GRAMMAR_LESSONS, type Dialogue, type DialogueLine, type GrammarLesson, type GrammarPoint } from "@/data/grammar";
import { isRecord, readJSON, writeJSON } from "./storage";
import { isDay } from "./srs";
import { rubyToKana, stripRuby } from "./convo/ruby";
import { pointExamples } from "./convo/engine";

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

const unmarked = (source: string): string => parseMarked(source).map((s) => s.text).join("");

/** The sentence as it is written: without grammar markers or furigana. */
export const plainText = (source: string): string => stripRuby(unmarked(source));

/**
 * What the speech engine should read: words with furigana are replaced by
 * their reading, so kanji such as 何 (なに / なん) are never misread.
 */
export const sayText = (source: string): string => rubyToKana(unmarked(source));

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
/** The grammar parts marked in a sentence, e.g. ["は", "です"]. */
export const markedParts = (source: string): string[] => parseMarked(source).filter((s) => s.mark).map((s) => s.text);

/** A few lines from the lesson dialogues where a grammar point is used, with the line before or after for context. */
export interface PointInDialogue {
  dialogue: Dialogue;
  lines: DialogueLine[];
  /** Index in `lines` of the line that uses the point. */
  focus: number;
}

export function dialogueUses(point: GrammarPoint, max = 2): PointInDialogue[] {
  const wanted = new Set(markedParts(point.example.ja));
  const out: PointInDialogue[] = [];
  for (const dialogue of lessonOf(point.lesson)?.dialogues ?? []) {
    const at = dialogue.lines.findIndex((l) => markedParts(l.ja).some((m) => wanted.has(m)));
    if (at < 0) continue;
    // A question gets its answer; an answer gets the question before it.
    const start = at > 0 && !/[か？?]\s*[。]?\s*$/.test(plainText(dialogue.lines[at].ja).trim()) ? at - 1 : at;
    const lines = dialogue.lines.slice(start, Math.min(start + 2, dialogue.lines.length));
    out.push({ dialogue, lines, focus: at - start });
    if (out.length >= max) break;
  }
  return out;
}

/* ---------- Mixed dialogues ---------- */

/** Small deterministic random generator, so a mixed dialogue can be rebuilt from its seed. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A question and its answer (plus the reply when the answer asks back), from one lesson's dialogues. */
export interface Exchange {
  lesson: number;
  lines: DialogueLine[];
}

const isQuestion = (ja: string) => /[か？?]\s*[。]?\s*$/.test(plainText(ja).trim());
const hasGrammar = (ja: string) => parseMarked(ja).some((s) => s.mark);
/** Lines that only make sense right after something else was said. */
const leansOnContext = (ja: string) => {
  const t = plainText(ja).trim();
  // "天気は？" and similar follow-ups need the earlier topic.
  if (/は[？?]$/.test(t) && t.length <= 12) return true;
  return /^(それが|そうですか|そうですね|じゃ|では|でも|で、|ええ|はい|いいえ|あ、|え、|じゃあ|いいですね|ほかに|どこでなくした)/.test(t);
};

/**
 * Self-contained question-and-answer exchanges from one lesson's dialogues, so
 * exchanges from different lessons can follow each other in a new conversation.
 */
export function exchangesOf(lesson: number): Exchange[] {
  const out: Exchange[] = [];
  for (const d of lessonOf(lesson)?.dialogues ?? []) {
    // Only the usual two speakers, so names stay right when exchanges are mixed.
    if (d.cast[0] !== DEFAULT_CAST[0] || d.cast[1] !== DEFAULT_CAST[1]) continue;
    for (let i = 0; i + 1 < d.lines.length; i++) {
      const q = d.lines[i];
      const a = d.lines[i + 1];
      if (q.who === a.who || !isQuestion(q.ja) || leansOnContext(q.ja)) continue;
      const lines = [q, a];
      // An answer that asks back gets its reply too.
      if (isQuestion(a.ja)) {
        const reply = d.lines[i + 2];
        if (!reply || reply.who !== q.who || isQuestion(reply.ja)) continue;
        lines.push(reply);
      }
      if (!lines.some((l) => hasGrammar(l.ja))) continue;
      out.push({ lesson, lines });
      i += lines.length - 1; // exchanges never share a line
    }
  }
  return out;
}

const OPENERS: [DialogueLine, DialogueLine][] = [
  [
    { who: "A", ja: "マイさん、こんにちは。", vi: "Chào Mai." },
    { who: "B", ja: "あ、田中さん、こんにちは。", vi: "A, chào anh Tanaka." },
  ],
  [
    { who: "B", ja: "田中さん、おはようございます。", vi: "Anh Tanaka, chào buổi sáng." },
    { who: "A", ja: "おはようございます、マイさん。", vi: "Chào buổi sáng, Mai." },
  ],
  [
    { who: "A", ja: "こんばんは、マイさん。", vi: "Chào buổi tối, Mai." },
    { who: "B", ja: "こんばんは。", vi: "Chào anh." },
  ],
];
const CLOSERS: [DialogueLine, DialogueLine][] = [
  [
    { who: "A", ja: "じゃ、また。", vi: "Vậy hẹn gặp lại nhé." },
    { who: "B", ja: "はい、また。", vi: "Vâng, hẹn gặp lại." },
  ],
  [
    { who: "B", ja: "じゃ、また あした。", vi: "Vậy mai gặp lại nhé." },
    { who: "A", ja: "ええ、また あした。", vi: "Ừ, mai gặp lại." },
  ],
  [
    { who: "A", ja: "ありがとうございました。", vi: "Cảm ơn bạn nhé." },
    { who: "B", ja: "いいえ。じゃ、また。", vi: "Không có gì. Hẹn gặp lại." },
  ],
];

export const MIX_PREFIX = "mix-";
/** Made by the app (not a lesson dialogue): not counted as a lesson listened to. */
export const isMixedDialogue = (id: string) => id.startsWith(MIX_PREFIX) || id.startsWith("gen-");

/**
 * A new conversation between the same two people, built only from the chosen
 * lessons: a greeting, question-and-answer exchanges from every chosen lesson
 * (in lesson order, at most `maxExchanges`), then a goodbye.
 */
export function mixDialogue(lessons: number[], seed: number, maxExchanges = 6): Dialogue | null {
  const random = seededRandom(seed);
  const pick = <T,>(items: T[]): T => items[Math.floor(random() * items.length) % items.length];
  const shuffle = <T,>(items: T[]): T[] => {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1)) % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const pools = new Map(lessons.map((n) => [n, shuffle(exchangesOf(n))] as const));
  const usable = lessons.filter((n) => (pools.get(n)?.length ?? 0) > 0);
  if (usable.length === 0) return null;

  // Spread the exchanges over the lessons: every lesson once (or a random few if there are many), then more.
  const chosen: Exchange[] = [];
  const order = usable.length > maxExchanges ? shuffle(usable).slice(0, maxExchanges) : usable;
  let round = 0;
  while (chosen.length < maxExchanges) {
    let added = false;
    for (const n of order) {
      const ex = pools.get(n)![round];
      if (ex && chosen.length < maxExchanges) {
        chosen.push(ex);
        added = true;
      }
    }
    if (!added) break;
    round++;
  }
  chosen.sort((x, y) => x.lesson - y.lesson);

  const lines: DialogueLine[] = [...pick(OPENERS)];
  for (const ex of chosen) lines.push(...ex.lines);
  lines.push(...pick(CLOSERS));
  const sorted = [...lessons].sort((a, b) => a - b);
  return {
    id: `${MIX_PREFIX}${seed}`,
    lesson: sorted[0],
    title: `Hội thoại tổng hợp ${sorted.length > 1 ? `bài ${sorted.join(", ")}` : `bài ${sorted[0]}`}`,
    cast: [...DEFAULT_CAST] as [string, string],
    lines,
  };
}

export function estimateSpeechMs(text: string, rate = 1): number {
  const chars = [...sayText(text).replace(/[、。！？「」…・\s]/g, "")].length;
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

function candidates(lessons: number[], generatedSeed?: number): Candidate[] {
  const out: Candidate[] = [];
  for (const n of lessons) {
    const l = lessonOf(n);
    if (!l) continue;
    for (const p of l.points) {
      out.push({ id: `${p.id}-ex`, lesson: n, ja: p.example.ja, vi: p.example.vi });
      // New sentences made for the point, so the test is not always the same.
      if (generatedSeed !== undefined && n <= 25) {
        pointExamples(p.id, generatedSeed + n * 31, 2).forEach((ex, k) =>
          ex.lines.forEach((line, i) => out.push({ id: `${p.id}-gen${k}-${i}`, lesson: n, ja: line.ja, vi: line.vi })),
        );
      }
    }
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
  const pool = candidates(lessons, Math.floor(random() * 1e9));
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
      const answer = stripRuby(segs[i].text);
      const level = c.lesson <= 25 ? 5 : 4;
      const others = shuffled(
        (levelPool.get(level) ?? []).filter((t) => t !== answer),
        random,
      ).slice(0, 3);
      return {
        id: c.id,
        lesson: c.lesson,
        before: stripRuby(segs.slice(0, i).map((s) => s.text).join("")),
        after: stripRuby(segs.slice(i + 1).map((s) => s.text).join("")),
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
