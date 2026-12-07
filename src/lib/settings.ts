import { isRecord, readJSON, writeJSON } from "./storage";

export type ThemeChoice = "system" | "light" | "dark";

export interface Settings {
  /** Answers per day the learner aims for. */
  dailyGoal: number;
  theme: ThemeChoice;
  /** Play the reading aloud when a new card appears. */
  autoSpeak: boolean;
}

export const SETTINGS_KEY = "appSettings";
export const DAILY_GOAL_CHOICES = [10, 20, 30, 50, 100];

export const DEFAULT_SETTINGS: Settings = { dailyGoal: 20, theme: "system", autoSpeak: false };

/** Keeps every known field valid, whatever was stored. */
export function normalizeSettings(value: unknown): Settings {
  const v = isRecord(value) ? value : {};
  return {
    dailyGoal:
      typeof v.dailyGoal === "number" && Number.isInteger(v.dailyGoal) && v.dailyGoal >= 1 && v.dailyGoal <= 1000
        ? v.dailyGoal
        : DEFAULT_SETTINGS.dailyGoal,
    theme: v.theme === "light" || v.theme === "dark" || v.theme === "system" ? v.theme : DEFAULT_SETTINGS.theme,
    autoSpeak: typeof v.autoSpeak === "boolean" ? v.autoSpeak : DEFAULT_SETTINGS.autoSpeak,
  };
}

export const loadSettings = (): Settings => normalizeSettings(readJSON(SETTINGS_KEY, (v): v is unknown => true, null));

export const saveSettings = (settings: Settings): void => writeJSON(SETTINGS_KEY, settings);
