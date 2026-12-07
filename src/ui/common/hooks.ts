"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { type ProgressStore, loadProgress, saveProgress } from "@/lib/progress";

const noopSubscribe = () => () => {};

/** false during server render and hydration, true afterwards (no artificial delay). */
export const useHydrated = (): boolean =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

/**
 * Learning progress backed by localStorage. Must be used below <ClientOnly>,
 * because the initial value is read from storage synchronously.
 */
export function useProgress(): [ProgressStore, (update: (prev: ProgressStore) => ProgressStore) => void] {
  const [store, setStore] = useState<ProgressStore>(loadProgress);

  useEffect(() => {
    saveProgress(store);
  }, [store]);

  const update = useCallback((fn: (prev: ProgressStore) => ProgressStore) => setStore(fn), []);
  return [store, update];
}
