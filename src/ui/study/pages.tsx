"use client";
import React from "react";
import { allAlphabetFlashCards, allDataFlashCards } from "@/data/comon";
import StudyPage from "./StudyPage";

// Thin client wrappers: the card data is imported here (client side) instead of
// being passed from server pages as props, which would serialize it twice.

export const VocabularyStudy: React.FC = () => (
  <StudyPage
    chapters={allDataFlashCards}
    selection="single"
    storageKey="selectedChapterId"
    title="📚 Flashcard Từ vựng Tiếng Nhật"
    defaultFields={{ word: true, reading: true, romaji: false, type: true }}
  />
);

export const ReviewStudy: React.FC = () => (
  <StudyPage
    chapters={allDataFlashCards}
    selection="multi"
    storageKey="selectedChapterIds"
    pickerLabel="📝Chọn bài kiểm tra"
    title="📚 Flashcard Từ vựng Tiếng Nhật"
    defaultFields={{ word: true, reading: true, romaji: false, type: true }}
  />
);

export const AlphabetStudy: React.FC = () => (
  <StudyPage
    chapters={allAlphabetFlashCards}
    selection="multi"
    storageKey="selectedAlphabetIds"
    pickerLabel="📝Danh sách"
    title="あア Bảng chữ cái"
    defaultFields={{ word: true, reading: false, romaji: false, type: false }}
    wordClassName="text-7xl sm:text-9xl"
  />
);
