/** Conjugation tables shown on the grammar points that change a verb or adjective. */
import { LEXICON, type Word } from "@/data/convo/lexicon";
import { conjugate, conjugateAdj, conjugateReading, type AdjForm, type VerbForm } from "./conjugate";
import { annotate } from "./ruby";

interface VerbRule {
  kind: "verb";
  /** Form the table starts from, as taught in the lesson. */
  from: VerbForm;
  to: VerbForm;
  /** Text added after the form, e.g. ください. */
  suffix?: string;
  /** Cut from the end of the form before the suffix, e.g. い of ない. */
  cut?: number;
}
interface AdjRule {
  kind: "adj";
  from: AdjForm;
  to: AdjForm;
  suffix?: string;
}
export type FormRule = VerbRule | AdjRule;

/** Grammar points (lessons 1–25) that are about a form, and how to make it. */
export const POINT_FORMS: Record<string, FormRule[]> = {
  "l4-2": [{ kind: "verb", from: "dict", to: "masu" }, { kind: "verb", from: "dict", to: "masen" }],
  "l4-3": [{ kind: "verb", from: "masu", to: "mashita" }, { kind: "verb", from: "masu", to: "masendeshita" }],
  "l6-5": [{ kind: "verb", from: "masu", to: "mashou" }],
  "l8-1": [{ kind: "adj", from: "dict", to: "desu" }],
  "l8-2": [{ kind: "adj", from: "desu", to: "negp" }],
  "l12-2": [{ kind: "adj", from: "desu", to: "pastp" }, { kind: "adj", from: "desu", to: "negpastp" }],
  "l13-2": [{ kind: "verb", from: "masu", to: "stem", suffix: "たいです" }],
  "l13-3": [{ kind: "verb", from: "masu", to: "stem", suffix: "に行きます" }],
  "l14-1": [{ kind: "verb", from: "masu", to: "te" }],
  "l14-2": [{ kind: "verb", from: "masu", to: "te", suffix: "ください" }],
  "l14-3": [{ kind: "verb", from: "masu", to: "te", suffix: "います" }],
  "l15-1": [{ kind: "verb", from: "masu", to: "te", suffix: "もいいです" }],
  "l15-2": [{ kind: "verb", from: "masu", to: "te", suffix: "はいけません" }],
  "l16-2": [{ kind: "adj", from: "dict", to: "te" }],
  "l16-3": [{ kind: "verb", from: "masu", to: "te", suffix: "から" }],
  "l17-1": [{ kind: "verb", from: "masu", to: "nai" }],
  "l17-2": [{ kind: "verb", from: "masu", to: "nai", suffix: "でください" }],
  "l17-3": [{ kind: "verb", from: "masu", to: "nai", cut: 1, suffix: "ければなりません" }],
  "l17-4": [{ kind: "verb", from: "masu", to: "nai", cut: 1, suffix: "くてもいいです" }],
  "l18-1": [{ kind: "verb", from: "masu", to: "dict" }],
  "l18-2": [{ kind: "verb", from: "masu", to: "dict", suffix: "ことができます" }],
  "l18-4": [{ kind: "verb", from: "masu", to: "dict", suffix: "まえに" }],
  "l19-1": [{ kind: "verb", from: "masu", to: "ta" }],
  "l19-2": [{ kind: "verb", from: "masu", to: "ta", suffix: "ことがあります" }],
  "l19-3": [{ kind: "verb", from: "masu", to: "ta", suffix: "り" }],
  "l19-4": [{ kind: "adj", from: "dict", to: "adv", suffix: "なります" }],
  "l20-1": [
    { kind: "verb", from: "masu", to: "dict" },
    { kind: "verb", from: "masen", to: "nai" },
    { kind: "verb", from: "mashita", to: "ta" },
    { kind: "verb", from: "masendeshita", to: "nakatta" },
  ],
  "l20-2": [{ kind: "adj", from: "desu", to: "plain" }, { kind: "adj", from: "negp", to: "plainneg" }, { kind: "adj", from: "pastp", to: "plainpast" }],
  "l25-1": [{ kind: "verb", from: "masu", to: "tara" }],
  "l25-3": [{ kind: "verb", from: "masu", to: "temo" }],
};

export interface FormRow {
  word: Word;
  /** Group label: nhóm 1/2/3, tính từ い/な. */
  group: string;
  from: string;
  to: string;
  /** Reading of the result, for speech. */
  reading: string;
}

const GROUP_LABEL: Record<string, string> = { v1: "Nhóm 1", v2: "Nhóm 2", v3: "Nhóm 3", ai: "Tính từ い", ana: "Tính từ な" };

// Suffix kanji get their reading here.
const SUFFIX_RUBY: Record<string, string> = { "に行きます": "に行《い》きます" };

function render(word: Word, form: string, rule: FormRule, withSuffix: boolean): { text: string; kana: string } {
  if (rule.kind === "adj") {
    const adj = { ja: word.ja, kana: word.kana, adj: word.kind === "ai" ? ("i" as const) : ("na" as const) };
    const text = conjugateAdj(adj, form as AdjForm);
    const kana = conjugateAdj({ ...adj, ja: word.kana }, form as AdjForm);
    const suffix = withSuffix ? (rule.suffix ?? "") : "";
    return { text: text + suffix, kana: kana + suffix };
  }
  const verb = { ja: word.ja, kana: word.kana, group: Number(word.kind[1]) as 1 | 2 | 3 };
  let kana = conjugateReading(verb, form as VerbForm);
  let text = conjugate(verb, form as VerbForm);
  if (withSuffix) {
    if (rule.cut) {
      kana = kana.slice(0, -rule.cut);
      // The cut letters are kana at the end of the written form too.
      text = text.slice(0, -rule.cut);
    }
    const suffix = rule.suffix ?? "";
    text += SUFFIX_RUBY[suffix] ?? suffix;
    kana += suffix.replace("行", "い");
  }
  return { text, kana };
}

/**
 * Rows of the table for a point: a few words of each group, from the lessons
 * up to the point's lesson, the same words each time for one seed.
 */
export function formTable(pointId: string, lesson: number, seed = 0): { rule: FormRule; rows: FormRow[] }[] {
  const rules = POINT_FORMS[pointId];
  if (!rules) return [];
  return rules.map((rule) => {
    const kinds = rule.kind === "verb" ? ["v1", "v1", "v2", "v2", "v3"] : ["ai", "ai", "ai", "ana", "ana"];
    const rows: FormRow[] = [];
    const used = new Set<string>();
    kinds.forEach((kind, k) => {
      const options = LEXICON.filter((w) => w.kind === kind && w.lesson <= Math.max(lesson, 6) && !used.has(w.id) && w.ja !== "ある");
      if (options.length === 0) return;
      const word = options[(seed * 7 + k * 13 + lesson) % options.length];
      used.add(word.id);
      const from = render(word, rule.from, rule, false).text;
      const { text, kana } = render(word, rule.to, rule, true);
      rows.push({ word, group: GROUP_LABEL[kind], from, to: text, reading: kana });
    });
    // いい conjugates from よい: worth showing in adjective tables.
    if (rule.kind === "adj" && rule.to !== "attr" && rule.to !== "dict") {
      const ii = LEXICON.find((w) => w.ja === "いい");
      if (ii && !used.has(ii.id)) {
        const { text, kana } = render(ii, rule.to, rule, true);
        rows.push({ word: ii, group: "Tính từ い (đặc biệt)", from: render(ii, rule.from, rule, false).text, to: text, reading: kana });
      }
    }
    return { rule, rows };
  });
}

export { annotate };
