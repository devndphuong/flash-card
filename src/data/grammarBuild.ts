/** Types and compact builders for the grammar lessons (see grammar.ts). */

export type Speaker = "A" | "B";

export interface DialogueLine {
  who: Speaker;
  ja: string;
  vi: string;
}

export interface Sentence {
  ja: string;
  vi: string;
}

export interface GrammarPoint {
  id: string;
  lesson: number;
  /** The pattern, e.g. 〜は〜です. */
  pattern: string;
  /** Short Vietnamese meaning. */
  meaning: string;
  /** How the pattern is built. */
  form: string;
  /** When and how to use it. */
  note: string;
  example: Sentence;
}

export interface Dialogue {
  id: string;
  lesson: number;
  /** Vietnamese title of the scene. */
  title: string;
  /** Names of speaker A and B. */
  cast: [string, string];
  lines: DialogueLine[];
}

export interface GrammarLesson {
  lesson: number;
  level: 5 | 4;
  /** Vietnamese theme of the lesson. */
  title: string;
  points: GrammarPoint[];
  dialogues: Dialogue[];
}

// ===== Compact builders used by the data files =====

export type PointInput = [pattern: string, meaning: string, form: string, note: string, exampleJa: string, exampleVi: string];
export interface DialogueInput {
  title: string;
  cast?: [string, string];
  /** One line per sentence: "A: 日本語 | tiếng Việt". */
  text: string;
}

export const DEFAULT_CAST: [string, string] = ["田中", "マイ"];

export function parseDialogueText(text: string): DialogueLine[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const m = /^([AB])\s*:\s*(.+?)\s*\|\s*(.+)$/.exec(line);
      if (!m) throw new Error(`Bad dialogue line: ${line}`);
      return { who: m[1] as Speaker, ja: m[2], vi: m[3] };
    });
}

export function lesson(n: number, title: string, points: PointInput[], dialogues: DialogueInput[]): GrammarLesson {
  return {
    lesson: n,
    level: n <= 25 ? 5 : 4,
    title,
    points: points.map(([pattern, meaning, form, note, ja, vi], i) => ({
      id: `l${n}-${i + 1}`,
      lesson: n,
      pattern,
      meaning,
      form,
      note,
      example: { ja, vi },
    })),
    dialogues: dialogues.map((d, i) => ({
      id: `l${n}-d${i + 1}`,
      lesson: n,
      title: d.title,
      cast: d.cast ?? DEFAULT_CAST,
      lines: parseDialogueText(d.text),
    })),
  };
}

