import { GRAMMAR, type GrammarPoint } from "@/data/grammar";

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

/** Progress id of a grammar postcard, kept in the shared study progress. */
export const grammarProgressId = (point: Pick<GrammarPoint, "id">): string => `grammar:${point.id}`;

export const grammarByLevel = (level: 4 | 5): GrammarPoint[] => GRAMMAR.filter((p) => p.level === level);
