import { isRecord, readJSON, writeJSON } from "./storage";

export type ThemeChoice = "system" | "light" | "dark";

export interface Settings {
  /** Answers per day the learner aims for. */
  dailyGoal: number;
  theme: ThemeChoice;
  /** Play the reading aloud when a new card or question appears. */
  autoSpeak: boolean;
  /** Play the reading again when a card is turned over. */
  speakOnFlip: boolean;
  /** Read the example sentences when the back of a card is shown. */
  speakExamples: boolean;
  /** Show the translation of example sentences right away (otherwise tap to reveal). */
  showExampleMeaning: boolean;
  /** Typeface for the word on flashcards. */
  cardFont: CardFont;
  /** Desktop sidebar shown as icons only. */
  sidebarCollapsed: boolean;
}

export type CardFont = "mincho" | "gothic" | "kyokasho";
export const CARD_FONTS: { value: CardFont; label: string }[] = [
  { value: "mincho", label: "Mincho" },
  { value: "gothic", label: "Gothic" },
  { value: "kyokasho", label: "Kyōkashotai" },
];

export const SETTINGS_KEY = "appSettings";
export const DAILY_GOAL_CHOICES = [10, 20, 30, 50, 100];

export const DEFAULT_SETTINGS: Settings = {
  dailyGoal: 20,
  theme: "system",
  autoSpeak: false,
  speakOnFlip: false,
  speakExamples: false,
  showExampleMeaning: false,
  cardFont: "mincho",
  sidebarCollapsed: false,
};

const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);

/** Keeps every known field valid, whatever was stored. */
export function normalizeSettings(value: unknown): Settings {
  const v = isRecord(value) ? value : {};
  return {
    dailyGoal:
      typeof v.dailyGoal === "number" && Number.isInteger(v.dailyGoal) && v.dailyGoal >= 1 && v.dailyGoal <= 1000
        ? v.dailyGoal
        : DEFAULT_SETTINGS.dailyGoal,
    theme: v.theme === "light" || v.theme === "dark" || v.theme === "system" ? v.theme : DEFAULT_SETTINGS.theme,
    autoSpeak: bool(v.autoSpeak, DEFAULT_SETTINGS.autoSpeak),
    speakOnFlip: bool(v.speakOnFlip, DEFAULT_SETTINGS.speakOnFlip),
    speakExamples: bool(v.speakExamples, DEFAULT_SETTINGS.speakExamples),
    showExampleMeaning: bool(v.showExampleMeaning, DEFAULT_SETTINGS.showExampleMeaning),
    cardFont: CARD_FONTS.some((f) => f.value === v.cardFont) ? (v.cardFont as CardFont) : DEFAULT_SETTINGS.cardFont,
    sidebarCollapsed: bool(v.sidebarCollapsed, DEFAULT_SETTINGS.sidebarCollapsed),
  };
}

export const loadSettings = (): Settings => normalizeSettings(readJSON(SETTINGS_KEY, (v): v is unknown => true, null));

export const saveSettings = (settings: Settings): void => writeJSON(SETTINGS_KEY, settings);
