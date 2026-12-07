import { allAlphabetFlashCards, allDataFlashCards } from "@/data/comon";
import type { Flashcard } from "@/data/flashcard";
import type { Chapter } from "@/lib/chapters";

export interface ChapterGroup {
  name: string;
  chapters: Chapter[];
}

export const CHAPTER_GROUPS: ChapterGroup[] = [
  { name: "Từ vựng", chapters: allDataFlashCards },
  { name: "Bảng chữ cái", chapters: allAlphabetFlashCards },
];

/** Every card of every chapter (a word that appears in two chapters is listed twice). */
export const ALL_CARDS: Flashcard[] = CHAPTER_GROUPS.flatMap((g) => g.chapters.flatMap((c) => c.dataFlashCard));
