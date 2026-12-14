import type { DialogueLine } from "@/data/grammar";

/** A person in a scene. Speaker A always has a male voice, B a female one. */
export interface Person {
  ja: string;
  kana: string;
  vi: string;
}

export type SlotDef =
  | { kind: "word"; tags: string[]; /** Word must have every tag (default) or any of them. */ any?: boolean; objOf?: string }
  | { kind: "clock"; hours?: number[]; minutes?: number[] }
  | { kind: "price"; values?: number[] }
  | { kind: "people"; values?: number[] }
  | { kind: "things"; values?: number[] }
  | { kind: "hours"; values?: number[] }
  | { kind: "age"; values?: number[] }
  | { kind: "times"; values?: number[] }
  | { kind: "phrase"; options: { ja: string; vi: string; lesson: number }[] };

/** Lines said back and forth: "A: 日本語 | tiếng Việt". */
export interface ExchangeDef {
  /** Grammar points the exchange practises, e.g. "l6-4". Empty for glue lines. */
  points: string[];
  lines: string[];
  /** Left out first when the conversation must be shorter. */
  opt?: boolean;
  /** Highest lesson whose grammar or words the fixed text relies on. */
  need?: number;
}

/** Several ways to say the same step; one that fits the chosen lessons is used. */
export interface ChoiceDef {
  any: ExchangeDef[];
  opt?: boolean;
}

export type StepDef = ExchangeDef | ChoiceDef;

export interface QuestionDef {
  slot: string;
  /** Vietnamese question, e.g. "{B} đi bằng gì?" */
  ask: string;
  /** Vietnamese statement with {x} for the value, for true/false questions. */
  state: string;
}

export interface SceneDef {
  id: string;
  /** The lesson the scene is written for. */
  lesson: number;
  theme: Theme;
  title: string;
  /** Vietnamese description of the place and situation. */
  setting: string;
  cast: { A: Person[]; B: Person[] };
  slots: Record<string, SlotDef>;
  steps: StepDef[];
  questions?: QuestionDef[];
}

export type Theme =
  | "meet"
  | "things"
  | "shopping"
  | "time"
  | "travel"
  | "invite"
  | "food"
  | "giving"
  | "talk"
  | "hobby"
  | "home"
  | "family"
  | "health"
  | "work"
  | "town";

export const THEMES: { value: Theme; label: string }[] = [
  { value: "meet", label: "Làm quen" },
  { value: "things", label: "Đồ vật" },
  { value: "shopping", label: "Mua sắm" },
  { value: "time", label: "Giờ giấc, sinh hoạt" },
  { value: "travel", label: "Đi lại, du lịch" },
  { value: "invite", label: "Rủ rê, hẹn hò" },
  { value: "food", label: "Ăn uống" },
  { value: "giving", label: "Cho nhận" },
  { value: "talk", label: "Trò chuyện" },
  { value: "hobby", label: "Sở thích" },
  { value: "home", label: "Nhà cửa" },
  { value: "family", label: "Gia đình" },
  { value: "health", label: "Sức khỏe" },
  { value: "work", label: "Học tập, công việc" },
  { value: "town", label: "Đường phố, dịch vụ" },
];

/** A piece of a generated sentence: fixed text, or a value put into a slot. */
export interface Part {
  /** With ruby and grammar marks, as in the sentence. */
  text: string;
  slot?: string;
  /** Verb or adjective form used, e.g. "te". */
  form?: string;
  /** Word id when the slot holds a word. */
  word?: string;
}

export interface ConvoLine extends DialogueLine {
  /** Name of the speaker shown in the transcript. */
  name: string;
  /** Index of the scene the line belongs to. */
  scene: number;
  parts: Part[];
}

export interface ConvoQuestion {
  ask: string;
  answer: string;
  /** Answer first; shuffle before showing. */
  options: string[];
  /** A true statement and a false one, for true/false practice. */
  truth: string;
  lie: string;
}

export type ConvoLength = "short" | "medium" | "long";

export interface Convo {
  id: string;
  lesson: number;
  title: string;
  cast: [string, string];
  lines: ConvoLine[];
  scenes: { id: string; title: string; setting: string }[];
  /** Word ids used, in order of first use. */
  vocab: string[];
  /** Grammar point ids practised. */
  points: string[];
  questions: ConvoQuestion[];
  lessons: number[];
  length: ConvoLength;
  /** What makes this conversation different from others; used to avoid repeats. */
  fingerprint: string;
  createdAt: number;
}
