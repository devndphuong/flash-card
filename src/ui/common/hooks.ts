"use client";
import { useSyncExternalStore } from "react";
import { type ProgressStore, PROGRESS_KEY, emptyProgress, loadProgress, saveProgress } from "@/lib/progress";
import { type Settings, DEFAULT_SETTINGS, SETTINGS_KEY, loadSettings, saveSettings } from "@/lib/settings";

const noopSubscribe = () => () => {};

/** false during server render and hydration, true afterwards (no artificial delay). */
export const useHydrated = (): boolean =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

/**
 * A value persisted in localStorage and shared by every component that reads
 * it, so the home page, flashcards and statistics always agree. Changes made
 * in another tab are picked up through the "storage" event.
 */
function createPersistentStore<T>(key: string, load: () => T, save: (value: T) => void, serverValue: T) {
  let value: T | undefined;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  const get = (): T => {
    if (value === undefined) value = load();
    return value;
  };

  const set = (update: (prev: T) => T) => {
    value = update(get());
    save(value);
    emit();
  };

  const onStorage = (e: StorageEvent) => {
    if (e.key === key || e.key === null) {
      value = undefined;
      emit();
    }
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    if (listeners.size === 1) window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  };

  const useValue = (): [T, (update: (prev: T) => T) => void] => [
    useSyncExternalStore(subscribe, get, () => serverValue),
    set,
  ];
  return { get, set, useValue };
}

const SERVER_PROGRESS = emptyProgress();

export const progressStore = createPersistentStore<ProgressStore>(PROGRESS_KEY, loadProgress, saveProgress, SERVER_PROGRESS);
export const settingsStore = createPersistentStore<Settings>(SETTINGS_KEY, loadSettings, saveSettings, DEFAULT_SETTINGS);

/** Learning progress shared across the app. */
export const useProgress = progressStore.useValue;
/** App settings (daily goal, theme, auto-speak). */
export const useSettings = settingsStore.useValue;
