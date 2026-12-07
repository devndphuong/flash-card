import type { Example, JlptLevel, JlptWord, KanjiMap, RadicalInfo } from "./decks";

/**
 * Loads the large study data (JLPT words, kanji, radicals, examples) on demand
 * from /data, once per page session. The service worker caches the files, so
 * they also work offline after the first visit.
 */
const cache = new Map<string, Promise<unknown>>();

function load<T>(path: string): Promise<T> {
  let promise = cache.get(path) as Promise<T> | undefined;
  if (!promise) {
    promise = fetch(path).then((res) => {
      if (!res.ok) throw new Error(`Không tải được ${path} (${res.status})`);
      return res.json() as Promise<T>;
    });
    // Allow a retry after a failed download (e.g. offline before the first visit).
    promise.catch(() => cache.delete(path));
    cache.set(path, promise);
  }
  return promise;
}

export const loadJlpt = (level: JlptLevel) => load<JlptWord[]>(`/data/jlpt-n${level}.json`);
export const loadKanji = () => load<KanjiMap>("/data/kanji.json");
export const loadRadicals = () => load<RadicalInfo[]>("/data/radicals.json");
export const loadExamples = () => load<Record<string, Example[]>>("/data/examples.json");

/** Stroke data for Hanzi Writer, one small file per character. */
export const loadStrokes = (ch: string) => load<unknown>(`/strokes/${ch.codePointAt(0)!.toString(16)}.json`);
