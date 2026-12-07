"use client";
import React, { useMemo, useState } from "react";
import { type Chapter, deckForChapters, sanitizeChapterIds, toggleChapterId } from "@/lib/chapters";
import { type VisibleFields, readJSON, readVisibleFields, writeJSON } from "@/lib/storage";
import ClientOnly from "../common/ClientOnly";
import NavBar from "../common/NavBar";
import FieldToggles from "../common/FieldToggles";
import { ChapterMultiPicker, ChapterSelect } from "../common/ChapterPicker";
import StudySession from "./StudySession";

export interface StudyPageProps {
  chapters: Chapter[];
  /** "single": one chapter from a dropdown; "multi": any number of chapters. */
  selection: "single" | "multi";
  /** localStorage key that remembers the selected chapter(s). */
  storageKey: string;
  pickerLabel?: string;
  title: string;
  defaultFields: VisibleFields;
  wordClassName?: string;
}

/** Fields shown after pressing "Reset". */
const RESET_FIELDS: VisibleFields = { word: true, reading: false, romaji: false, type: false };

const isAnything = (v: unknown): v is unknown => true;

function readSelection(props: StudyPageProps): number[] {
  const saved = readJSON(props.storageKey, isAnything, null);
  // The single-chapter page has always stored one id, the multi pages an array.
  return sanitizeChapterIds(Array.isArray(saved) ? saved : [saved], props.chapters).slice(
    0,
    props.selection === "single" ? 1 : undefined,
  );
}

const StudyPageContent: React.FC<StudyPageProps> = (props) => {
  const { chapters, selection, storageKey, title, defaultFields, wordClassName, pickerLabel } = props;
  const [selectedIds, setSelectedIds] = useState<number[]>(() => readSelection(props));
  const [fields, setFields] = useState<VisibleFields>(() => readVisibleFields(defaultFields));
  // Incremented by "Reset" to start a fresh session with the same deck.
  const [resetCount, setResetCount] = useState(0);

  const deck = useMemo(() => deckForChapters(chapters, selectedIds), [chapters, selectedIds]);

  const updateSelection = (ids: number[]) => {
    setSelectedIds(ids);
    writeJSON(storageKey, selection === "single" ? ids[0] : ids);
  };

  const updateFields = (next: VisibleFields) => {
    setFields(next);
    writeJSON("visibleFields", next);
  };

  return (
    <section className="overflow-hidden p-3 sm:p-[22px] min-h-[90vh] flex flex-col sm:flex-row">
      <div className="w-full sm:w-[30%] mx-auto mb-6 text-left">
        <NavBar />

        {selection === "single" ? (
          <ChapterSelect chapters={chapters} value={selectedIds[0]} onChange={(id) => updateSelection([id])} />
        ) : (
          <ChapterMultiPicker
            chapters={chapters}
            selected={selectedIds}
            onToggle={(id) => updateSelection(toggleChapterId(selectedIds, id))}
            label={pickerLabel ?? "Chọn bài"}
          />
        )}

        <FieldToggles fields={fields} onChange={updateFields} className="mb-4 mt-2" />

        <div className="flex-wrap gap-2 mt-2 hidden sm:flex">
          <button
            onClick={() => {
              updateFields(RESET_FIELDS);
              setResetCount((n) => n + 1);
            }}
            className="cursor-pointer px-3 py-2 bg-red-500 text-white rounded-md text-xl font-bold sm:text-base"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="w-full sm:w-[70%] mx-auto p-2 sm:p-4 m-0 sm:m-4">
        <StudySession
          key={`${selectedIds.join(",")}#${resetCount}`}
          deck={deck}
          title={title}
          fields={fields}
          wordClassName={wordClassName}
          onToggleReading={() => updateFields({ ...fields, reading: !fields.reading })}
        />
      </div>
    </section>
  );
};

const StudyPage: React.FC<StudyPageProps> = (props) => (
  <ClientOnly>
    <StudyPageContent {...props} />
  </ClientOnly>
);

export default StudyPage;
