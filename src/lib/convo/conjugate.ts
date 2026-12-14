import { annotate } from "./ruby";

/** Verb group: 1 (五段), 2 (一段), 3 (する・来る). */
export type VerbGroup = 1 | 2 | 3;

export type VerbForm =
  | "dict"
  | "stem"
  | "masu"
  | "masen"
  | "mashita"
  | "masendeshita"
  | "mashou"
  | "nai"
  | "nakatta"
  | "te"
  | "ta"
  | "tara"
  | "temo";

export const VERB_FORMS: VerbForm[] = ["dict", "stem", "masu", "masen", "mashita", "masendeshita", "mashou", "nai", "nakatta", "te", "ta", "tara", "temo"];

export const VERB_FORM_LABEL: Record<VerbForm, string> = {
  dict: "thể từ điển",
  stem: "gốc ます",
  masu: "〜ます",
  masen: "〜ません",
  mashita: "〜ました",
  masendeshita: "〜ませんでした",
  mashou: "〜ましょう",
  nai: "thể ない",
  nakatta: "〜なかった",
  te: "thể て",
  ta: "thể た",
  tara: "〜たら",
  temo: "〜ても",
};

const I_ROW: Record<string, string> = { う: "い", く: "き", ぐ: "ぎ", す: "し", つ: "ち", ぬ: "に", ぶ: "び", む: "み", る: "り" };
const A_ROW: Record<string, string> = { う: "わ", く: "か", ぐ: "が", す: "さ", つ: "た", ぬ: "な", ぶ: "ば", む: "ま", る: "ら" };
const TE: Record<string, string> = { う: "って", つ: "って", る: "って", く: "いて", ぐ: "いで", す: "して", ぬ: "んで", ぶ: "んで", む: "んで" };

/** Changes the end of a dictionary form; works on kanji and kana spellings alike. */
function conjugateKana(dict: string, group: VerbGroup, form: VerbForm): string {
  const last = dict.slice(-1);
  let body: string;
  let stem: string;
  let nai: string;
  let te: string;
  if (group === 3) {
    if (dict.endsWith("する")) {
      body = dict.slice(0, -2);
      stem = `${body}し`;
      nai = `${body}しない`;
      te = `${body}して`;
    } else if (dict.endsWith("くる")) {
      body = dict.slice(0, -2);
      stem = `${body}き`;
      nai = `${body}こない`;
      te = `${body}きて`;
    } else {
      throw new Error(`Unknown group 3 verb: ${dict}`);
    }
  } else if (group === 2) {
    if (last !== "る") throw new Error(`Group 2 verb must end in る: ${dict}`);
    body = dict.slice(0, -1);
    stem = body;
    nai = `${body}ない`;
    te = `${body}て`;
  } else {
    body = dict.slice(0, -1);
    if (!(last in I_ROW)) throw new Error(`Group 1 verb has an odd ending: ${dict}`);
    stem = body + I_ROW[last];
    nai = dict === "ある" ? "ない" : `${body}${A_ROW[last]}ない`;
    te = /(^|[^ぁ-ん])?(い|行)く$/.test(dict) && (dict.endsWith("いく") || dict.endsWith("行く")) ? `${body}って` : body + TE[last];
  }
  const ta = te.replace(/て$/, "た").replace(/で$/, "だ");
  switch (form) {
    case "dict":
      return dict;
    case "stem":
      return stem;
    case "masu":
      return `${stem}ます`;
    case "masen":
      return `${stem}ません`;
    case "mashita":
      return `${stem}ました`;
    case "masendeshita":
      return `${stem}ませんでした`;
    case "mashou":
      return `${stem}ましょう`;
    case "nai":
      return nai;
    case "nakatta":
      return nai.replace(/ない$/, "なかった");
    case "te":
      return te;
    case "ta":
      return ta;
    case "tara":
      return `${ta}ら`;
    case "temo":
      return `${te}も`;
  }
}

export interface VerbLike {
  ja: string;
  kana: string;
  group: VerbGroup;
}

/** A verb form written with furigana, e.g. 食べました → ｜食《た》べました. */
export function conjugate(v: VerbLike, form: VerbForm): string {
  const kana = conjugateKana(v.kana, v.group, form);
  // 来る changes the reading of its kanji, so its kanji spelling is rebuilt from the kana.
  if (v.group === 3 && v.ja.endsWith("来る")) {
    const head = v.ja.slice(0, -2);
    const headKana = v.kana.slice(0, -2);
    const tail = kana.slice(headKana.length);
    return annotate(`${head}来${tail.slice(1)}`, `${headKana}${tail}`);
  }
  return annotate(conjugateKana(v.ja, v.group, form), kana);
}

/** The reading of a verb form, without kanji. */
export const conjugateReading = (v: VerbLike, form: VerbForm): string => conjugateKana(v.kana, v.group, form);

// ===== Adjectives =====

export type AdjKind = "i" | "na";
export type AdjForm =
  | "dict"
  | "attr"
  | "desu"
  | "negp"
  | "pastp"
  | "negpastp"
  | "plainneg"
  | "plainpast"
  | "te"
  | "adv"
  | "plain";

export const ADJ_FORMS: AdjForm[] = ["dict", "attr", "desu", "negp", "pastp", "negpastp", "plainneg", "plainpast", "te", "adv", "plain"];

export const ADJ_FORM_LABEL: Record<AdjForm, string> = {
  dict: "nguyên dạng",
  attr: "+ danh từ",
  desu: "〜です",
  negp: "phủ định lịch sự",
  pastp: "quá khứ lịch sự",
  negpastp: "quá khứ phủ định",
  plainneg: "phủ định thường",
  plainpast: "quá khứ thường",
  te: "thể て",
  adv: "trạng từ (〜く/〜に)",
  plain: "thể thường",
};

export interface AdjLike {
  ja: string;
  kana: string;
  adj: AdjKind;
}

function adjKana(word: string, kind: AdjKind, form: AdjForm): string {
  if (kind === "na") {
    switch (form) {
      case "dict":
        return word;
      case "attr":
        return `${word}な`;
      case "desu":
        return `${word}です`;
      case "negp":
        return `${word}じゃありません`;
      case "pastp":
        return `${word}でした`;
      case "negpastp":
        return `${word}じゃありませんでした`;
      case "plainneg":
        return `${word}じゃない`;
      case "plainpast":
        return `${word}だった`;
      case "te":
        return `${word}で`;
      case "adv":
        return `${word}に`;
      case "plain":
        return `${word}だ`;
    }
  }
  // いい conjugates from よい.
  const base = word.endsWith("いい") ? `${word.slice(0, -2)}よ` : word.slice(0, -1);
  switch (form) {
    case "dict":
    case "attr":
    case "plain":
      return word;
    case "desu":
      return `${word}です`;
    case "negp":
      return `${base}くないです`;
    case "pastp":
      return `${base}かったです`;
    case "negpastp":
      return `${base}くなかったです`;
    case "plainneg":
      return `${base}くない`;
    case "plainpast":
      return `${base}かった`;
    case "te":
      return `${base}くて`;
    case "adv":
      return `${base}く`;
  }
}

export function conjugateAdj(a: AdjLike, form: AdjForm): string {
  return annotate(adjKana(a.ja, a.adj, form), adjKana(a.kana, a.adj, form));
}
