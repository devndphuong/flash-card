/** Small helpers to write conversation scenes compactly. */
import type { ChoiceDef, ExchangeDef, Person, SlotDef } from "@/lib/convo/types";

/** An exchange practising `points`: x("l6-4", "A: …|…", "B: …|…"). */
export const x = (points: string | string[], ...lines: string[]): ExchangeDef => ({
  points: Array.isArray(points) ? points : points ? [points] : [],
  lines,
});
/** Glue lines (greetings, reactions) that rely on grammar up to lesson `need`. */
export const g = (need: number, ...lines: string[]): ExchangeDef => ({ points: [], lines, need });
/** Marks an exchange as one to leave out first when the conversation must be short. */
export const opt = <T extends ExchangeDef | ChoiceDef>(e: T): T => ({ ...e, opt: true });
/** Several ways to say one step. */
export const any = (...options: ExchangeDef[]): ChoiceDef => ({ any: options });
/** Raises the lesson an exchange needs (for words written into its fixed text). */
export const need = (n: number, e: ExchangeDef): ExchangeDef => ({ ...e, need: Math.max(n, e.need ?? 0) });

export const w = (...tags: string[]): SlotDef => ({ kind: "word", tags });
export const wAny = (...tags: string[]): SlotDef => ({ kind: "word", tags, any: true });
export const objOf = (verbSlot: string, ...tags: string[]): SlotDef => ({ kind: "word", tags, objOf: verbSlot });
export const clockAt = (hours?: number[], minutes?: number[]): SlotDef => ({ kind: "clock", hours, minutes });
export const yen = (values?: number[]): SlotDef => ({ kind: "price", values });
export const phrase = (lesson: number, ...options: [ja: string, vi: string][]): SlotDef => ({
  kind: "phrase",
  options: options.map(([ja, vi]) => ({ ja, vi, lesson })),
});

const p = (ja: string, kana: string, vi: string): Person => ({ ja, kana, vi });
export const MEN: Person[] = [p("田中", "たなか", "Tanaka"), p("山田", "やまだ", "Yamada"), p("鈴木", "すずき", "Suzuki")];
export const WOMEN_VN: Person[] = [p("マイ", "マイ", "Mai"), p("リン", "リン", "Linh")];
export const WOMEN: Person[] = [...WOMEN_VN, p("木村", "きむら", "Kimura")];
export const FRIENDS = { A: MEN, B: WOMEN };
export const FRIENDS_VN = { A: MEN, B: WOMEN_VN };
export const CLERK = { A: [p("店員", "てんいん", "Nhân viên")], B: WOMEN };
export const STAFF = { A: [p("係の人", "かかりのひと", "Nhân viên")], B: WOMEN };
export const DOCTOR = { A: [p("医者", "いしゃ", "Bác sĩ")], B: WOMEN };
export const TEACHER = { A: [p("先生", "せんせい", "Thầy giáo")], B: WOMEN };
export const PASSERBY = { A: [p("男の人", "おとこのひと", "Người đi đường")], B: WOMEN };
