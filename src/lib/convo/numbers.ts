import { annotate } from "./ruby";

/** A value written in Japanese (with ruby) and in Vietnamese. */
export interface Phrase {
  ja: string;
  vi: string;
  /** Lesson where the counter or word used here is taught. */
  lesson: number;
}

const DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
const DIGIT_KANA = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう"];

/** Kanji numeral and reading for 1 ≤ n < 100000, with the usual sound changes. */
export function numberJa(n: number): { kanji: string; kana: string } {
  if (!Number.isInteger(n) || n <= 0 || n >= 100000) throw new Error(`numberJa: ${n}`);
  let kanji = "";
  let kana = "";
  const man = Math.floor(n / 10000);
  const sen = Math.floor((n % 10000) / 1000);
  const hyaku = Math.floor((n % 1000) / 100);
  const ju = Math.floor((n % 100) / 10);
  const ichi = n % 10;
  if (man) {
    kanji += `${DIGITS[man]}万`;
    kana += `${DIGIT_KANA[man]}まん`;
  }
  if (sen) {
    kanji += sen === 1 ? "千" : `${DIGITS[sen]}千`;
    kana += sen === 1 ? "せん" : sen === 3 ? "さんぜん" : sen === 8 ? "はっせん" : `${DIGIT_KANA[sen]}せん`;
  }
  if (hyaku) {
    kanji += hyaku === 1 ? "百" : `${DIGITS[hyaku]}百`;
    kana += hyaku === 1 ? "ひゃく" : hyaku === 3 ? "さんびゃく" : hyaku === 6 ? "ろっぴゃく" : hyaku === 8 ? "はっぴゃく" : `${DIGIT_KANA[hyaku]}ひゃく`;
  }
  if (ju) {
    kanji += ju === 1 ? "十" : `${DIGITS[ju]}十`;
    kana += ju === 1 ? "じゅう" : `${DIGIT_KANA[ju]}じゅう`;
  }
  if (ichi) {
    kanji += DIGITS[ichi];
    kana += DIGIT_KANA[ichi];
  }
  return { kanji, kana };
}

const viNumber = (n: number) => n.toLocaleString("de-DE"); // 1.200

export function price(n: number): Phrase {
  const { kanji, kana } = numberJa(n);
  return { ja: annotate(`${kanji}円`, `${kana}えん`), vi: `${viNumber(n)} yên`, lesson: 3 };
}

const HOUR_KANA: Record<number, string> = { 4: "よ", 7: "しち", 9: "く" };
const MINUTES: Record<number, [string, string]> = {
  10: ["十分", "じゅっぷん"],
  15: ["十五分", "じゅうごふん"],
  20: ["二十分", "にじゅっぷん"],
  30: ["半", "はん"],
  45: ["四十五分", "よんじゅうごふん"],
};

/** A clock time such as 七時半 (しちじはん) — 7 giờ rưỡi. */
export function clock(hour: number, minute = 0): Phrase {
  const h = numberJa(hour);
  const hk = HOUR_KANA[hour] ?? h.kana;
  const [mk, mr] = minute ? MINUTES[minute] : ["", ""];
  const vi = minute === 30 ? `${hour} giờ rưỡi` : minute ? `${hour} giờ ${minute}` : `${hour} giờ`;
  return { ja: annotate(`${h.kanji}時${mk}`, `${hk}じ${mr}`), vi, lesson: 4 };
}

const PEOPLE: Record<number, string> = { 1: "ひとり", 2: "ふたり", 4: "よにん" };
export function people(n: number): Phrase {
  const { kanji, kana } = numberJa(n);
  return { ja: annotate(`${kanji}人`, PEOPLE[n] ?? `${kana}にん`), vi: `${n} người`, lesson: 11 };
}

const THINGS = ["", "ひとつ", "ふたつ", "みっつ", "よっつ", "いつつ", "むっつ", "ななつ", "やっつ", "ここのつ"];
const THINGS_KANJI = ["", "一つ", "二つ", "三つ", "四つ", "五つ", "六つ", "七つ", "八つ", "九つ"];
export function things(n: number): Phrase {
  if (n < 1 || n > 9) throw new Error(`things: ${n}`);
  return { ja: annotate(THINGS_KANJI[n], THINGS[n]), vi: `${n} cái`, lesson: 11 };
}

const SHEETS_KANA: Record<number, string> = {};
export function sheets(n: number): Phrase {
  const { kanji, kana } = numberJa(n);
  return { ja: annotate(`${kanji}枚`, SHEETS_KANA[n] ?? `${kana}まい`), vi: `${n} tờ`, lesson: 11 };
}

const HOURS_KANA: Record<number, string> = { 4: "よじかん", 7: "しちじかん", 9: "くじかん" };
export function hours(n: number): Phrase {
  const { kanji, kana } = numberJa(n);
  return { ja: annotate(`${kanji}時間`, HOURS_KANA[n] ?? `${kana}じかん`), vi: `${n} tiếng`, lesson: 11 };
}

const AGE_KANA: Record<number, string> = { 20: "はたち" };
export function age(n: number): Phrase {
  const { kanji, kana } = numberJa(n);
  const reading = AGE_KANA[n] ?? `${kana.replace(/(いち|はち|じゅう)$/, (m) => ({ いち: "いっ", はち: "はっ", じゅう: "じゅっ" })[m] ?? m)}さい`;
  return { ja: annotate(`${kanji}歳`, reading), vi: `${n} tuổi`, lesson: 1 };
}

const TIMES_KANA: Record<number, string> = { 1: "いっかい", 6: "ろっかい", 8: "はっかい", 10: "じゅっかい" };
export function times(n: number): Phrase {
  const { kanji, kana } = numberJa(n);
  return { ja: annotate(`${kanji}回`, TIMES_KANA[n] ?? `${kana}かい`), vi: `${n} lần`, lesson: 11 };
}
