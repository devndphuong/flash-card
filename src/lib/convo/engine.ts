import { LEXICON, type Word } from "@/data/convo/lexicon";
import { SCENES } from "@/data/convo/scenes";
import { ADJ_FORMS, VERB_FORMS, conjugate, conjugateAdj, type AdjForm, type VerbForm } from "./conjugate";
import { age, clock, hours, people, price, things, times, type Phrase } from "./numbers";
import { annotate } from "./ruby";
import type {
  ChoiceDef,
  Convo,
  ConvoLength,
  ConvoLine,
  ConvoQuestion,
  ExchangeDef,
  Part,
  Person,
  SceneDef,
  SlotDef,
  StepDef,
  Theme,
} from "./types";

// ===== Random =====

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

type Rand = () => number;
const pick = <T,>(r: Rand, items: readonly T[]): T => items[Math.floor(r() * items.length) % items.length];
function shuffle<T>(r: Rand, items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1)) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** Picks with weights; items with weight 0 are only used when nothing else is left. */
function weighted<T>(r: Rand, items: readonly T[], weight: (t: T) => number): T {
  const ws = items.map((t) => Math.max(0, weight(t)));
  const total = ws.reduce((a, b) => a + b, 0);
  if (total <= 0) return pick(r, items);
  let x = r() * total;
  for (let i = 0; i < items.length; i++) {
    x -= ws[i];
    if (x < 0) return items[i];
  }
  return items[items.length - 1];
}

export const lessonOfPoint = (id: string): number => Number(/^l(\d+)-/.exec(id)?.[1] ?? 0);

// ===== Context =====

export interface GenerateOptions {
  lessons: number[];
  length: ConvoLength;
  theme?: Theme | "all";
  seed: number;
  /** Fingerprints of conversations made before; none of them is made again. */
  avoid?: string[];
  /** Scene ids used recently, most recent last; they are picked less often. */
  recentScenes?: string[];
  /** Word ids used recently; other words are preferred. */
  recentWords?: string[];
}

interface Ctx {
  chosen: Set<number>;
  max: number;
  r: Rand;
  recentWords: Set<string>;
}

const LENGTHS: Record<ConvoLength, { min: number; max: number; scenes: number }> = {
  short: { min: 6, max: 10, scenes: 1 },
  medium: { min: 12, max: 16, scenes: 2 },
  long: { min: 18, max: 26, scenes: 3 },
};

// ===== Slots =====

export type SlotValue =
  | { type: "word"; word: Word }
  | { type: "phrase"; phrase: Phrase; key: string };

function hasTags(w: Word, def: Extract<SlotDef, { kind: "word" }>): boolean {
  return def.any ? def.tags.some((t) => w.tags.includes(t)) : def.tags.every((t) => w.tags.includes(t));
}

/** Words of the chosen lessons, or of earlier lessons when the chosen ones have too few. */
function pool(ctx: Ctx, match: (w: Word) => boolean): Word[] {
  const all = LEXICON.filter((w) => w.lesson <= ctx.max && match(w));
  const primary = all.filter((w) => ctx.chosen.has(w.lesson));
  return primary.length >= 2 ? primary : all;
}

const objectPool = (ctx: Ctx, verb: Word) => (verb.obj ? pool(ctx, (w) => w.kind === "n" && w.tags.includes(verb.obj!)) : []);

const NUMBER_SLOTS: Record<string, { lesson: number; make: (n: number) => Phrase; values: number[] }> = {
  price: { lesson: 3, make: price, values: [100, 150, 200, 300, 350, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000, 8000, 10000] },
  people: { lesson: 11, make: people, values: [1, 2, 3, 4, 5, 6] },
  things: { lesson: 11, make: things, values: [1, 2, 3, 4, 5] },
  hours: { lesson: 11, make: hours, values: [1, 2, 3, 4, 5, 6] },
  age: { lesson: 1, make: age, values: [18, 19, 20, 21, 22, 23, 24, 25, 28, 30] },
  times: { lesson: 11, make: times, values: [1, 2, 3, 4, 5] },
};

function phraseChoices(def: SlotDef): { key: string; phrase: Phrase }[] {
  switch (def.kind) {
    case "clock": {
      const hs = def.hours ?? [6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5];
      const ms = def.minutes ?? [0, 0, 30];
      return hs.flatMap((h) => [...new Set(ms)].map((m) => ({ key: `${h}:${m}`, phrase: clock(h, m) })));
    }
    case "phrase":
      return def.options.map((o) => ({ key: o.ja, phrase: o }));
    case "word":
      return [];
    default: {
      const spec = NUMBER_SLOTS[def.kind];
      return (def.values ?? spec.values).map((n) => ({ key: `${def.kind}${n}`, phrase: spec.make(n) }));
    }
  }
}

/** Fills every slot of a scene; a slot that cannot be filled is left out. */
function fillSlots(ctx: Ctx, scene: SceneDef): Map<string, SlotValue> {
  const values = new Map<string, SlotValue>();
  const used = new Set<string>();
  const entries = Object.entries(scene.slots);
  // Verbs first, so their objects can follow.
  entries.sort(([, a], [, b]) => Number(a.kind === "word" && !!a.objOf) - Number(b.kind === "word" && !!b.objOf));
  for (const [name, def] of entries) {
    if (def.kind === "word") {
      let choices: Word[];
      if (def.objOf) {
        const verb = values.get(def.objOf);
        if (!verb || verb.type !== "word") continue;
        choices = objectPool(ctx, verb.word).filter((w) => def.tags.length === 0 || hasTags(w, def));
      } else {
        choices = pool(ctx, (w) => hasTags(w, def));
        // A verb that takes an object needs one to be available.
        const dependents = entries.filter(([, d]) => d.kind === "word" && d.objOf === name);
        if (dependents.length > 0) choices = choices.filter((w) => objectPool(ctx, w).length > 0);
      }
      choices = choices.filter((w) => !used.has(w.id));
      if (choices.length === 0) continue;
      const w = weighted(ctx.r, choices, (c) => (ctx.recentWords.has(c.id) ? 1 : 4) * (ctx.chosen.has(c.lesson) ? 3 : 1));
      used.add(w.id);
      values.set(name, { type: "word", word: w });
    } else {
      const lesson = def.kind === "clock" ? 4 : def.kind === "phrase" ? 0 : NUMBER_SLOTS[def.kind].lesson;
      const choices = phraseChoices(def).filter((c) => c.phrase.lesson <= ctx.max && !used.has(c.key));
      if (choices.length === 0 || lesson > ctx.max) continue;
      const c = pick(ctx.r, choices);
      used.add(c.key);
      values.set(name, { type: "phrase", phrase: c.phrase, key: c.key });
    }
  }
  return values;
}

// ===== Templates =====

const PLACEHOLDER = /\{([A-Za-z][\w]*)(?:\.([\w]+))?\}/g;

/** Slots named in a line template. */
export const slotsIn = (line: string): string[] => [...line.matchAll(PLACEHOLDER)].map((m) => m[1]);

function wordText(w: Word, form: string | undefined): { text: string; form?: string } {
  if (w.kind === "n") {
    if (form && form !== "n") throw new Error(`Noun ${w.ja} has no form ${form}`);
    return { text: annotate(w.ja, w.kana) };
  }
  if (w.kind === "ai" || w.kind === "ana") {
    const f = (form ?? "dict") as AdjForm;
    if (!ADJ_FORMS.includes(f)) throw new Error(`Unknown adjective form ${form}`);
    return { text: conjugateAdj({ ja: w.ja, kana: w.kana, adj: w.kind === "ai" ? "i" : "na" }, f), form: f };
  }
  const f = (form ?? "dict") as VerbForm;
  if (!VERB_FORMS.includes(f)) throw new Error(`Unknown verb form ${form}`);
  return { text: conjugate({ ja: w.ja, kana: w.kana, group: Number(w.kind[1]) as 1 | 2 | 3 }, f), form: f };
}

/**
 * Keeps the grammar marks of the chosen lessons and drops the others.
 * A mark is [text] (lesson of the exchange's first point) or [n:text].
 */
function resolveMarks(template: string, defaultLesson: number, chosen: Set<number>): string {
  return template.replace(/\[(?:(\d+):)?([^\]]*)\]/g, (_m, n: string | undefined, body: string) => {
    const lesson = n ? Number(n) : defaultLesson;
    return chosen.has(lesson) ? `[${body}]` : body;
  });
}

interface RenderEnv {
  values: Map<string, SlotValue>;
  A: Person;
  B: Person;
}

function renderJa(template: string, env: RenderEnv): Part[] {
  const parts: Part[] = [];
  let last = 0;
  for (const m of template.matchAll(PLACEHOLDER)) {
    if (m.index! > last) parts.push({ text: template.slice(last, m.index) });
    const [, name, form] = m;
    if (name === "A" || name === "B") {
      const p = env[name];
      parts.push({ text: annotate(p.ja, p.kana), slot: name });
    } else {
      const v = env.values.get(name);
      if (!v) throw new Error(`Slot ${name} has no value`);
      if (v.type === "word") {
        const { text, form: used } = wordText(v.word, form);
        parts.push({ text, slot: name, form: used, word: v.word.id });
      } else {
        parts.push({ text: v.phrase.ja, slot: name });
      }
    }
    last = m.index! + m[0].length;
  }
  if (last < template.length) parts.push({ text: template.slice(last) });
  return parts;
}

function renderVi(template: string, env: RenderEnv): string {
  const text = template.replace(PLACEHOLDER, (m, name: string) => {
    if (name === "x") return m;
    if (name === "A" || name === "B") return env[name].vi;
    const v = env.values.get(name);
    if (!v) throw new Error(`Slot ${name} has no value`);
    return v.type === "word" ? v.word.vi : v.phrase.vi;
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const LINE = /^([AB])\s*:\s*(.+?)\s*\|\s*(.+)$/;
export function parseLine(line: string): { who: "A" | "B"; ja: string; vi: string } {
  const m = LINE.exec(line.trim());
  if (!m) throw new Error(`Bad line: ${line}`);
  return { who: m[1] as "A" | "B", ja: m[2], vi: m[3] };
}

// ===== Exchanges =====

const isChoice = (s: StepDef): s is ChoiceDef => "any" in s;

interface Usable {
  ex: ExchangeDef;
  focus: string[];
  opt: boolean;
  index: number;
}

function usable(ctx: Ctx, ex: ExchangeDef, values: Map<string, SlotValue>): boolean {
  if ((ex.need ?? 0) > ctx.max) return false;
  if (ex.points.some((p) => lessonOfPoint(p) > ctx.max)) return false;
  return ex.lines.every((l) => slotsIn(l).every((s) => s === "A" || s === "B" || values.has(s)));
}

function usableSteps(ctx: Ctx, scene: SceneDef, values: Map<string, SlotValue>): Usable[] {
  const out: Usable[] = [];
  scene.steps.forEach((step, index) => {
    const options = isChoice(step) ? step.any : [step];
    const fits = options.filter((ex) => usable(ctx, ex, values));
    if (fits.length === 0) return;
    // Prefer a way of saying it that practises a chosen lesson.
    const focused = fits.filter((ex) => ex.points.some((p) => ctx.chosen.has(lessonOfPoint(p))));
    const ex = pick(ctx.r, focused.length > 0 ? focused : fits);
    out.push({
      ex,
      focus: ex.points.filter((p) => ctx.chosen.has(lessonOfPoint(p))),
      opt: !!(isChoice(step) ? step.opt : step.opt) || !!ex.opt,
      index,
    });
  });
  return out;
}

/** Steps to keep so the scene fits `budget` lines: optional ones go first, then unfocused middle ones. */
function trim(ctx: Ctx, steps: Usable[], budget: number): Usable[] {
  let kept = [...steps];
  const size = (list: Usable[]) => list.reduce((n, s) => n + s.ex.lines.length, 0);
  const dropOrder = [
    ...shuffle(ctx.r, kept.filter((s) => s.opt && s.focus.length === 0)),
    ...shuffle(ctx.r, kept.filter((s) => s.opt && s.focus.length > 0)),
    ...shuffle(ctx.r, kept.slice(1, -1).filter((s) => !s.opt && s.focus.length === 0)),
    ...shuffle(ctx.r, kept.slice(1, -1).filter((s) => !s.opt && s.focus.length > 0)),
  ];
  for (const s of dropOrder) {
    if (size(kept) <= budget) break;
    if (kept.filter((k) => k.focus.length > 0).length <= 2 && s.focus.length > 0) continue;
    kept = kept.filter((k) => k !== s);
  }
  return kept;
}

// ===== Scenes =====

export const FOCUS_MIN = 2;

/** How many steps of a scene practise the chosen lessons (a quick estimate, before slots are filled). */
function sceneFocus(scene: SceneDef, chosen: Set<number>, max: number): number {
  if (scene.lesson > max) return 0;
  return scene.steps.filter((s) =>
    (isChoice(s) ? s.any : [s]).some(
      (ex) => ex.points.some((p) => chosen.has(lessonOfPoint(p))) && ex.points.every((p) => lessonOfPoint(p) <= max) && (ex.need ?? 0) <= max,
    ),
  ).length;
}

export function scenesFor(lessons: number[], theme: Theme | "all" = "all"): SceneDef[] {
  const chosen = new Set(lessons);
  const max = Math.max(0, ...lessons);
  return SCENES.filter((s) => (theme === "all" || s.theme === theme) && sceneFocus(s, chosen, max) >= FOCUS_MIN);
}

interface RenderedScene {
  scene: SceneDef;
  lines: ConvoLine[];
  focus: string[];
  vocab: string[];
  questions: ConvoQuestion[];
  setting: string;
  key: string;
}

function questionOptions(ctx: Ctx, def: SlotDef, value: SlotValue): string[] {
  const label = (v: SlotValue) => (v.type === "word" ? `${v.word.ja}（${v.word.vi}）` : v.phrase.vi);
  const right = label(value);
  let others: string[];
  if (value.type === "word" && def.kind === "word") {
    const tag = def.objOf ? value.word.tags.find((t) => LEXICON.some((w) => w !== value.word && w.tags.includes(t))) : undefined;
    const match = (w: Word) => w.id !== value.word.id && w.kind === value.word.kind && (def.objOf ? !!tag && w.tags.includes(tag) : hasTags(w, def));
    const near = LEXICON.filter((w) => w.lesson <= ctx.max && match(w));
    others = (near.length >= 3 ? near : LEXICON.filter(match)).map((w) => `${w.ja}（${w.vi}）`);
  } else {
    others = phraseChoices(def).map((c) => c.phrase.vi);
  }
  // Distinct in meaning too, so a true/false statement never matches the truth by accident.
  const meaning = (o: string) => /（(.*)）$/.exec(o)?.[1] ?? o;
  const seen = new Set([meaning(right)]);
  const unique = others.filter((o) => {
    const m = meaning(o);
    if (seen.has(m)) return false;
    seen.add(m);
    return true;
  });
  return [right, ...shuffle(ctx.r, unique).slice(0, 3)];
}

function renderScene(ctx: Ctx, scene: SceneDef, budget: number, sceneIndex: number, cast: { A: Person; B: Person }): RenderedScene | null {
  const values = fillSlots(ctx, scene);
  const steps = trim(ctx, usableSteps(ctx, scene, values), budget);
  const focus = [...new Set(steps.flatMap((s) => s.focus))];
  if (steps.filter((s) => s.focus.length > 0).length < FOCUS_MIN) return null;
  const env: RenderEnv = { values, A: cast.A, B: cast.B };
  const lines: ConvoLine[] = [];
  const usedSlots = new Set<string>();
  for (const s of steps) {
    const first = s.ex.points[0] ? lessonOfPoint(s.ex.points[0]) : -1;
    for (const raw of s.ex.lines) {
      const { who, ja, vi } = parseLine(raw);
      const parts = renderJa(resolveMarks(ja, first, ctx.chosen), env);
      slotsIn(ja).forEach((n) => usedSlots.add(n));
      lines.push({ who, ja: parts.map((p) => p.text).join(""), vi: renderVi(vi, env), name: env[who].ja, scene: sceneIndex, parts });
    }
  }
  const vocab: string[] = [];
  for (const l of lines) for (const p of l.parts) if (p.word && !vocab.includes(p.word)) vocab.push(p.word);
  const questions: ConvoQuestion[] = [];
  for (const q of scene.questions ?? []) {
    const v = values.get(q.slot);
    if (!v || !usedSlots.has(q.slot)) continue;
    const named = slotsIn(q.ask + q.state).filter((n) => n !== "x" && n !== "A" && n !== "B");
    if (named.some((n) => !values.has(n))) continue;
    const options = questionOptions(ctx, scene.slots[q.slot], v);
    if (options.length < 3) continue;
    const vi = (o: string) => (/（(.*)）$/.exec(o)?.[1] ?? o);
    questions.push({
      ask: renderVi(q.ask, env),
      answer: options[0],
      options,
      truth: renderVi(q.state, env).replace("{x}", vi(options[0])),
      lie: renderVi(q.state, env).replace("{x}", vi(options[1])),
    });
  }
  const key = `${scene.id}:${[...values.entries()].map(([k, v]) => `${k}=${v.type === "word" ? v.word.id : v.key}`).join(",")}:${steps.map((s) => s.index).join(".")}`;
  return { scene, lines, focus, vocab, questions, setting: renderVi(scene.setting, env), key };
}

// ===== Conversation =====

function hash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

/** One attempt at a conversation; null when no scene fits the lessons. */
function attempt(opts: GenerateOptions, seed: number): Convo | null {
  const lessons = [...new Set(opts.lessons)].sort((a, b) => a - b);
  const ctx: Ctx = { chosen: new Set(lessons), max: Math.max(0, ...lessons), r: seededRandom(seed), recentWords: new Set(opts.recentWords ?? []) };
  const target = LENGTHS[opts.length];
  const recent = opts.recentScenes ?? [];
  let candidates = scenesFor(lessons, opts.theme);
  if (candidates.length === 0 && opts.theme && opts.theme !== "all") candidates = scenesFor(lessons, "all");
  if (candidates.length === 0) return null;

  const rendered: RenderedScene[] = [];
  const covered = new Set<number>();
  let total = 0;
  while (rendered.length < target.scenes && total < target.min && candidates.length > 0) {
    const left = target.max - total;
    const scenesLeft = target.scenes - rendered.length;
    const budget = Math.max(6, Math.ceil(left / scenesLeft) + 2);
    const scene = weighted(ctx.r, candidates, (s) => {
      const focus = sceneFocus(s, ctx.chosen, ctx.max);
      const at = recent.lastIndexOf(s.id);
      const freshness = at < 0 ? 1 : 0.15 + (0.85 * (recent.length - at)) / Math.max(recent.length, 8);
      const newLesson = ctx.chosen.has(s.lesson) && !covered.has(s.lesson) ? 2 : 1;
      return Math.sqrt(focus) * freshness * newLesson;
    });
    candidates = candidates.filter((s) => s !== scene);
    const castA = pick(ctx.r, scene.cast.A);
    const castB = pick(ctx.r, scene.cast.B);
    const r = renderScene(ctx, scene, Math.min(budget, left), rendered.length, { A: castA, B: castB });
    if (!r || r.lines.length < 4) continue;
    rendered.push(r);
    covered.add(scene.lesson);
    total += r.lines.length;
  }
  if (rendered.length === 0) return null;

  const lines = rendered.flatMap((r) => r.lines);
  const fingerprint = hash(rendered.map((r) => r.key).join("|"));
  const firstA = lines.find((l) => l.who === "A")?.name ?? rendered[0].scene.cast.A[0].ja;
  const firstB = lines.find((l) => l.who === "B")?.name ?? rendered[0].scene.cast.B[0].ja;
  return {
    id: `gen-${fingerprint}`,
    lesson: lessons[0],
    title: rendered.map((r) => r.scene.title).join(" · "),
    cast: [firstA, firstB],
    lines,
    scenes: rendered.map((r) => ({ id: r.scene.id, title: r.scene.title, setting: r.setting })),
    vocab: [...new Set(rendered.flatMap((r) => r.vocab))],
    points: [...new Set(rendered.flatMap((r) => r.focus))].sort(
      (a, b) => lessonOfPoint(a) - lessonOfPoint(b) || Number(a.split("-")[1]) - Number(b.split("-")[1]),
    ),
    questions: rendered.flatMap((r) => r.questions),
    lessons,
    length: opts.length,
    fingerprint,
    createdAt: 0,
  };
}

/**
 * A new conversation for the chosen lessons. Tries several seeds so the
 * result is not one of `avoid`; returns null when the lessons have no scene.
 */
export function generateConvo(opts: GenerateOptions): Convo | null {
  const avoid = new Set(opts.avoid ?? []);
  let fallback: Convo | null = null;
  for (let i = 0; i < 40; i++) {
    const c = attempt(opts, (opts.seed + i * 7919) >>> 0);
    if (!c) return fallback;
    if (!avoid.has(c.fingerprint)) return c;
    fallback ??= c;
  }
  return fallback;
}

/** Whether any generated conversation exists for these lessons. */
export const canGenerate = (lessons: number[]): boolean => lessons.length > 0 && scenesFor(lessons).length > 0;

// ===== Examples of one grammar point =====

export interface PointExample {
  /** Scene the example comes from. */
  scene: string;
  title: string;
  lines: ConvoLine[];
}

/** Exchanges of all scenes that practise a grammar point. */
function exchangesWith(pointId: string): { scene: SceneDef; ex: ExchangeDef }[] {
  const out: { scene: SceneDef; ex: ExchangeDef }[] = [];
  for (const scene of SCENES) {
    for (const step of scene.steps) for (const ex of isChoice(step) ? step.any : [step]) if (ex.points.includes(pointId)) out.push({ scene, ex });
  }
  return out;
}

/** Whether new examples can be made for a grammar point. */
export const hasExamples = (pointId: string): boolean => exchangesWith(pointId).length > 0;

/**
 * Short new dialogues (two to four lines) that use a grammar point, with
 * words up to the point's lesson; a new seed gives other words and scenes.
 */
export function pointExamples(pointId: string, seed: number, count = 3): PointExample[] {
  const lesson = lessonOfPoint(pointId);
  const r = seededRandom(seed);
  const ctx: Ctx = { chosen: new Set([lesson]), max: lesson, r, recentWords: new Set() };
  const out: PointExample[] = [];
  const seen = new Set<string>();
  // Different exchanges first; the same one again only with other words.
  const candidates = shuffle(r, exchangesWith(pointId));
  for (let round = 0; round < 3 && out.length < count; round++) {
    for (const { scene, ex } of candidates) {
      if (out.length >= count) break;
      if (scene.lesson > lesson) continue;
      const values = fillSlots(ctx, scene);
      if (!usable(ctx, ex, values)) continue;
      const env: RenderEnv = { values, A: pick(r, scene.cast.A), B: pick(r, scene.cast.B) };
      const first = ex.points[0] ? lessonOfPoint(ex.points[0]) : -1;
      const lines = ex.lines.map((raw) => {
        const { who, ja, vi } = parseLine(raw);
        const parts = renderJa(resolveMarks(ja, first, ctx.chosen), env);
        return { who, ja: parts.map((p) => p.text).join(""), vi: renderVi(vi, env), name: env[who].ja, scene: 0, parts };
      });
      const key = lines.map((l) => l.ja).join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ scene: scene.id, title: scene.title, lines });
    }
  }
  return out;
}
