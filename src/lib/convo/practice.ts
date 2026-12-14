/**
 * Exercises made from a conversation: comprehension, true or false, particles,
 * verb and adjective forms, word order, dictation and choosing the reply.
 */
import { WORD_BY_ID, type Word } from "@/data/convo/lexicon";
import { GRAMMAR_LESSONS, type Dialogue, type DialogueLine } from "@/data/grammar";
import { plainText, sayText } from "@/lib/grammar";
import { ADJ_FORMS, VERB_FORMS, conjugate, conjugateAdj, type AdjForm, type VerbForm } from "./conjugate";
import { lessonOfPoint, pointExamples, seededRandom } from "./engine";
import { stripRuby, toHiragana } from "./ruby";
import type { Convo, ConvoLine, Part } from "./types";

export type ExerciseKind = "comprehension" | "truefalse" | "particle" | "form" | "order" | "dictation" | "reply" | "pattern";

export const EXERCISE_LABEL: Record<ExerciseKind, string> = {
  comprehension: "Nghe hiểu",
  truefalse: "Đúng hay sai",
  particle: "Điền trợ từ",
  form: "Chia động từ, tính từ",
  order: "Sắp xếp câu",
  dictation: "Nghe và viết",
  reply: "Chọn câu đáp",
  pattern: "Điền mẫu câu",
};

interface Base {
  kind: ExerciseKind;
  /** Vietnamese instruction or question. */
  prompt: string;
  /** Line to read aloud before answering, if any. */
  audio?: { text: string; who: "A" | "B" };
  /** Shown after answering. */
  explain?: string;
}

/** Pick one of the options; `answer` is its index. Options may hold furigana markup. */
export interface ChoiceExercise extends Base {
  kind: "comprehension" | "truefalse" | "particle" | "form" | "reply" | "pattern";
  /** Sentence with ＿＿ where the answer goes (furigana and grammar marks allowed). */
  sentence?: string;
  /** Translation of the sentence. */
  vi?: string;
  options: string[];
  answer: number;
}

export interface OrderExercise extends Base {
  kind: "order";
  /** The pieces in the right order. */
  pieces: string[];
  /** The order they are shown in (indices into pieces). */
  shuffled: number[];
  vi: string;
}

export interface DictationExercise extends Base {
  kind: "dictation";
  /** The sentence as written (furigana markup). */
  ja: string;
  vi: string;
}

export type Exercise = ChoiceExercise | OrderExercise | DictationExercise;

type Rand = () => number;
function shuffle<T>(r: Rand, list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1)) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** Puts the right option among the others at a random place. */
function withAnswer(r: Rand, right: string, others: string[]): { options: string[]; answer: number } {
  const options = shuffle(r, [right, ...others.filter((o) => o !== right)]);
  return { options, answer: options.indexOf(right) };
}

const BLANK = "＿＿";
const isConvoLine = (l: DialogueLine): l is ConvoLine => Array.isArray((l as ConvoLine).parts);

// ===== Particles =====

const PARTICLES = ["から", "まで", "より", "を", "に", "で", "へ", "と", "が", "は", "も", "の", "や"];
/** Particles that could both be right in many sentences; never offered against each other. */
const CLASHES = [["へ", "に"], ["は", "が", "も"], ["と", "や"], ["で", "に"]];
const PARTICLE_RE = /^(\[?)(から|まで|より|を|に|で|へ|と|が|は|も|の|や)/;

/** A particle that follows a word put into the sentence, e.g. {food}を. */
function particleBlanks(line: ConvoLine): { before: string; particle: string; after: string }[] {
  const out: { before: string; particle: string; after: string }[] = [];
  line.parts.forEach((part, i) => {
    const prev = line.parts[i - 1];
    if (i === 0 || part.slot || !prev?.slot) return;
    const m = PARTICLE_RE.exec(part.text);
    if (!m) return;
    const rest = part.text.slice(m[0].length);
    // です, でした, では… are not the particle で; には, とは… are left whole.
    if (m[2] === "で" && /^[すし]/.test(rest)) return;
    if (m[2] === "に" && /^は/.test(rest)) return;
    const before = line.parts.slice(0, i).map((p) => p.text).join("");
    const after = line.parts.slice(i + 1).map((p) => p.text).join("");
    out.push({ before: before + m[1], particle: m[2], after: rest + after });
  });
  return out;
}

// ===== Forms =====

function formOptions(word: Word, form: string): { right: string; others: string[] } | null {
  if (word.kind === "n") return null;
  if (word.kind === "ai" || word.kind === "ana") {
    const adj = { ja: word.ja, kana: word.kana, adj: word.kind === "ai" ? ("i" as const) : ("na" as const) };
    const right = conjugateAdj(adj, form as AdjForm);
    const others = [...new Set(ADJ_FORMS.map((f) => conjugateAdj(adj, f)))].filter((t) => stripRuby(t) !== stripRuby(right));
    return { right, others };
  }
  const verb = { ja: word.ja, kana: word.kana, group: Number(word.kind[1]) as 1 | 2 | 3 };
  const right = conjugate(verb, form as VerbForm);
  const others = [...new Set(VERB_FORMS.filter((f) => f !== "stem").map((f) => conjugate(verb, f)))].filter((t) => stripRuby(t) !== stripRuby(right));
  return { right, others };
}

// ===== Word order =====

/** The sentence cut into pieces: words put in, and the fixed text cut at punctuation and particles. */
export function orderPieces(line: DialogueLine): string[] {
  const texts = isConvoLine(line) ? line.parts.map((p) => plainText(p.text)) : [plainText(line.ja)];
  const pieces: string[] = [];
  for (const t of texts) {
    for (const bit of t.split(/(?<=[、。？！])|(?<=[をにでへとがはも](?=[^ぁ-ゖー]))/)) if (bit) pieces.push(bit);
  }
  // Glue punctuation-only bits and very short ones to the piece before.
  const merged: string[] = [];
  for (const p of pieces) {
    if (merged.length > 0 && (/^[、。？！ー〜]+$/.test(p) || [...p].length === 1)) merged[merged.length - 1] += p;
    else merged.push(p);
  }
  // At most 7 pieces: join the two shortest neighbours until it fits.
  while (merged.length > 7) {
    let at = 0;
    for (let i = 1; i < merged.length - 1; i++) if (merged[i].length + merged[i + 1].length < merged[at].length + merged[at + 1].length) at = i;
    merged.splice(at, 2, merged[at] + merged[at + 1]);
  }
  return merged;
}

// ===== Dictation =====

/** Text compared in dictation: kana only, no punctuation or spaces. */
export const dictationKey = (s: string): string => toHiragana(s).replace(/[\s、。，．,.!?！？「」『』…・〜ー～-]/g, "");

/** Whether the answer typed matches the sentence, written in kana or as in the text. */
export function checkDictation(ja: string, typed: string): boolean {
  const t = dictationKey(typed);
  return t.length > 0 && (t === dictationKey(sayText(ja)) || t === dictationKey(plainText(ja)));
}

/** Character diff of the typed answer against the kana reading: which characters match. */
export function diffChars(expected: string, typed: string): { ch: string; ok: boolean }[] {
  const a = [...expected];
  const b = [...typed];
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: { ch: string; ok: boolean }[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length) {
    if (j < b.length && a[i] === b[j]) {
      out.push({ ch: a[i], ok: true });
      i++;
      j++;
    } else if (j < b.length && dp[i][j + 1] >= dp[i + 1][j]) j++;
    else {
      out.push({ ch: a[i], ok: false });
      i++;
    }
  }
  return out;
}

// ===== Building a set =====

const say = (l: DialogueLine) => ({ text: sayText(l.ja), who: l.who });

/**
 * A practice set for a conversation (generated or from a lesson), in a
 * varied order. The same seed gives the same set.
 */
export function buildPractice(d: Dialogue | Convo, seed: number, count = 12): Exercise[] {
  const r = seededRandom(seed);
  const lines = d.lines;
  const convo = "questions" in d ? (d as Convo) : null;
  const pools: Record<ExerciseKind, Exercise[]> = { comprehension: [], truefalse: [], particle: [], form: [], order: [], dictation: [], reply: [], pattern: [] };

  for (const q of convo?.questions ?? []) {
    const { options, answer } = withAnswer(r, q.answer, q.options.slice(1));
    pools.comprehension.push({ kind: "comprehension", prompt: q.ask, options, answer, explain: `Đáp án: ${q.answer}` });
    const isTrue = r() < 0.5;
    pools.truefalse.push({
      kind: "truefalse",
      prompt: isTrue ? q.truth : q.lie,
      options: ["Đúng", "Sai"],
      answer: isTrue ? 0 : 1,
      explain: isTrue ? undefined : q.truth,
    });
  }

  lines.forEach((line, i) => {
    if (isConvoLine(line)) {
      for (const b of particleBlanks(line)) {
        const clash = CLASHES.find((g) => g.includes(b.particle)) ?? [];
        const others = shuffle(r, PARTICLES.filter((p) => p !== b.particle && !clash.includes(p))).slice(0, 3);
        const { options, answer } = withAnswer(r, b.particle, others);
        pools.particle.push({
          kind: "particle",
          prompt: "Chọn trợ từ đúng",
          sentence: `${b.before}${BLANK}${b.after}`,
          vi: line.vi,
          options,
          answer,
          audio: say(line),
          explain: `${plainText(line.ja)}`,
        });
      }
      line.parts.forEach((part: Part, at) => {
        if (!part.word || !part.form || part.form === "dict" || part.form === "attr" || part.form === "stem") return;
        const word = WORD_BY_ID.get(part.word);
        if (!word) return;
        const f = formOptions(word, part.form);
        if (!f || f.others.length < 2) return;
        const { options, answer } = withAnswer(r, f.right, shuffle(r, f.others).slice(0, 3));
        const sentence = line.parts.map((p, k) => (k === at ? BLANK : p.text)).join("");
        pools.form.push({
          kind: "form",
          prompt: `Chia “${word.ja}” (${word.vi}) cho đúng`,
          sentence,
          vi: line.vi,
          options,
          answer,
          audio: say(line),
          explain: plainText(line.ja),
        });
      });
    }
    const pieces = orderPieces(line);
    if (pieces.length >= 3) {
      let order = shuffle(r, pieces.map((_, k) => k));
      if (order.every((k, n) => k === n)) order = [...order.slice(1), order[0]];
      pools.order.push({ kind: "order", prompt: "Sắp xếp thành câu đúng", pieces, shuffled: order, vi: line.vi, audio: say(line) });
    }
    const len = [...plainText(line.ja)].length;
    if (len >= 4 && len <= 22) pools.dictation.push({ kind: "dictation", prompt: "Nghe rồi viết lại câu (gõ kana hoặc chữ Hán)", ja: line.ja, vi: line.vi, audio: say(line) });
    const next = lines[i + 1];
    if (next && next.who !== line.who && (!isConvoLine(line) || (next as ConvoLine).scene === line.scene)) {
      const others = shuffle(
        r,
        lines.filter((l, k) => k !== i + 1 && l.who === next.who && plainText(l.ja) !== plainText(next.ja)).map((l) => l.ja),
      ).slice(0, 2);
      if (others.length >= 2) {
        const { options, answer } = withAnswer(r, next.ja, others);
        pools.reply.push({ kind: "reply", prompt: "Nghe câu này rồi chọn câu đáp phù hợp", sentence: line.ja, vi: line.vi, options, answer, audio: say(line) });
      }
    }
  });

  // A share of each kind, then fill up with whatever is left.
  const plan: [ExerciseKind, number][] = [
    ["comprehension", 2],
    ["truefalse", 2],
    ["particle", 2],
    ["form", 2],
    ["order", 2],
    ["dictation", 1],
    ["reply", 2],
  ];
  const chosen: Exercise[] = [];
  const left: Exercise[] = [];
  for (const [kind, n] of plan) {
    const list = shuffle(r, pools[kind]);
    chosen.push(...list.slice(0, n));
    left.push(...list.slice(n));
  }
  const all = [...chosen, ...shuffle(r, left)].slice(0, count);
  // Questions about the content first, then the language work, mixed inside each half.
  const content = all.filter((e) => e.kind === "comprehension" || e.kind === "truefalse");
  const rest = all.filter((e) => e.kind !== "comprehension" && e.kind !== "truefalse");
  return [...shuffle(r, content), ...shuffle(r, rest)];
}


// ===== Drill of one grammar point =====

/** The marked part of a sentence, cut out: before, the part, after. */
function cutMark(ja: string): { before: string; mark: string; after: string } | null {
  const m = /\[([^\]]+)\]/.exec(ja);
  if (!m) return null;
  return { before: ja.slice(0, m.index).replace(/[[\]]/g, ""), mark: m[1], after: ja.slice(m.index + m[0].length).replace(/[[\]]/g, "") };
}

/**
 * A short drill for one grammar point: new sentences that use it, with the
 * grammar part to pick among parts of other points up to the same lesson.
 */
export function pointDrill(pointId: string, seed: number, count = 5): ChoiceExercise[] {
  const r = seededRandom(seed);
  const lesson = lessonOfPoint(pointId);
  const own = pointExamples(pointId, seed, count + 2);
  // Distractors: grammar parts of other points of this lesson and the ones before.
  const others = new Set<string>();
  for (const l of GRAMMAR_LESSONS) {
    if (l.lesson > lesson || l.lesson < lesson - 6) continue;
    for (const p of l.points) {
      if (p.id === pointId) continue;
      const c = cutMark(p.example.ja);
      if (c) others.add(c.mark);
      for (const ex of pointExamples(p.id, seed + 1, 1)) for (const line of ex.lines) {
        const m = cutMark(line.ja);
        if (m) others.add(m.mark);
      }
    }
  }
  const out: ChoiceExercise[] = [];
  const seen = new Set<string>();
  for (const ex of own) {
    for (const line of ex.lines) {
      if (out.length >= count) break;
      const c = cutMark(line.ja);
      if (!c || seen.has(stripRuby(plainText(line.ja)))) continue;
      seen.add(stripRuby(plainText(line.ja)));
      const right = stripRuby(c.mark);
      const pool = shuffle(r, [...others].filter((o) => stripRuby(o) !== right && [...stripRuby(o)].length <= [...right].length + 8));
      const distinct: string[] = [];
      for (const o of pool) if (!distinct.some((d) => stripRuby(d) === stripRuby(o))) distinct.push(o);
      if (distinct.length < 2) continue;
      const { options, answer } = withAnswer(r, c.mark, distinct.slice(0, 3));
      out.push({
        kind: "pattern",
        prompt: "Chọn phần ngữ pháp đúng",
        sentence: `${c.before}${BLANK}${c.after}`,
        vi: line.vi,
        options,
        answer,
        audio: say(line),
        explain: plainText(line.ja),
      });
      break;
    }
  }
  return out;
}
