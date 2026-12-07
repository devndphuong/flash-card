import type { Flashcard } from "@/data/flashcard";

export interface Chapter {
  id: number;
  chapTer: string;
  dataFlashCard: Flashcard[];
}

/**
 * Keeps only ids of existing chapters, without duplicates, in their saved order.
 * Falls back to the first chapter so a page never starts with an empty deck.
 */
export function sanitizeChapterIds(saved: unknown, chapters: Chapter[]): number[] {
  const valid = new Set(chapters.map((c) => c.id));
  const ids = Array.isArray(saved)
    ? [...new Set(saved.filter((id): id is number => typeof id === "number" && valid.has(id)))]
    : [];
  if (ids.length === 0 && chapters.length > 0) return [chapters[0].id];
  return ids;
}

/** Adds or removes a chapter; the last selected chapter cannot be removed. */
export function toggleChapterId(selected: number[], id: number): number[] {
  if (!selected.includes(id)) return [...selected, id];
  if (selected.length <= 1) return selected;
  return selected.filter((x) => x !== id);
}

/** Cards of the selected chapters, in selection order, tagged with their chapter. */
export function deckForChapters(chapters: Chapter[], ids: number[]): Flashcard[] {
  return ids.flatMap((id) => {
    const chapter = chapters.find((c) => c.id === id);
    return chapter ? chapter.dataFlashCard.map((card) => ({ ...card, idChapter: id })) : [];
  });
}
