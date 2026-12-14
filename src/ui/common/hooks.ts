"use client";
import type React from "react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { readSession, writeSession } from "@/lib/savedSession";
import { type GrammarStudy, GRAMMAR_STUDY_KEY, emptyGrammarStudy, loadGrammarStudy, saveGrammarStudy } from "@/lib/grammar";
import { type ConvoStore, CONVO_STORE_KEY, emptyConvoStore, loadConvoStore, saveConvoStore } from "@/lib/convo/store";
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
export function createPersistentStore<T>(key: string, load: () => T, save: (value: T) => void, serverValue: T) {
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
  return { get, set, subscribe, useValue };
}

const SERVER_PROGRESS = emptyProgress();

export const progressStore = createPersistentStore<ProgressStore>(PROGRESS_KEY, loadProgress, saveProgress, SERVER_PROGRESS);
export const settingsStore = createPersistentStore<Settings>(SETTINGS_KEY, loadSettings, saveSettings, DEFAULT_SETTINGS);

/** Learning progress shared across the app. */
export const useProgress = progressStore.useValue;
/** App settings (daily goal, theme, auto-speak). */
export const useSettings = settingsStore.useValue;

/**
 * useState that survives leaving the page: the value is restored from the
 * saved session `key` when it passes `isValid`, and saved after each change.
 * Use it only in components that render on the client after hydration.
 */
export function useSavedState<T>(
  key: string,
  initial: () => T,
  isValid: (value: unknown) => value is T,
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => readSession(key, isValid) ?? initial());
  const first = useRef(true);
  useEffect(() => {
    // Skip the first render: restoring a session must not refresh its timestamp twice.
    if (first.current) {
      first.current = false;
      return;
    }
    writeSession(key, value);
  }, [key, value]);
  return [value, setValue];
}

const SERVER_GRAMMAR_STUDY = emptyGrammarStudy();
export const grammarStudyStore = createPersistentStore<GrammarStudy>(GRAMMAR_STUDY_KEY, loadGrammarStudy, saveGrammarStudy, SERVER_GRAMMAR_STUDY);
/** Dialogues listened to and shadowed, and best grammar quiz scores. */
export const useGrammarStudy = grammarStudyStore.useValue;

const SERVER_CONVO_STORE = emptyConvoStore();
export const convoStore = createPersistentStore<ConvoStore>(CONVO_STORE_KEY, loadConvoStore, saveConvoStore, SERVER_CONVO_STORE);
/** Generated conversations: the current one, saved ones and what was used before. */
export const useConvoStore = convoStore.useValue;
