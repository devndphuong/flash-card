"use client";
import React, { useState } from "react";
import type { Chapter } from "@/lib/chapters";

interface SingleProps {
  chapters: Chapter[];
  value: number;
  onChange: (id: number) => void;
}

export const ChapterSelect: React.FC<SingleProps> = ({ chapters, value, onChange }) => (
  <div className="w-full my-2">
    <label htmlFor="chapter-select" className="block mb-2 font-semibold">
      Chọn bài học:
    </label>
    <select
      id="chapter-select"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="border p-2 rounded w-full mb-4 text-sm sm:text-base"
    >
      {chapters.map((c) => (
        <option key={c.id} value={c.id}>
          {c.chapTer} ({c.dataFlashCard.length})
        </option>
      ))}
    </select>
  </div>
);

interface MultiProps {
  chapters: Chapter[];
  selected: number[];
  onToggle: (id: number) => void;
  label: string;
}

export const ChapterMultiPicker: React.FC<MultiProps> = ({ chapters, selected, onToggle, label }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-4">
      <div className="w-full my-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex items-center gap-2 font-semibold cursor-pointer text-black p-2 rounded bg-white"
        >
          <span>{label}</span>
          <span className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}>▼</span>
          <span className="text-xs bg-blue-100 px-2 py-0.5 rounded-full">{selected.length}</span>
        </button>
      </div>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          open ? "max-h-[600px] opacity-100 mt-2" : "max-h-0 opacity-0"
        }`}
      >
        <div className="flex flex-wrap gap-3">
          {chapters.map((chapter) => {
            const isSelected = selected.includes(chapter.id);
            const isLast = isSelected && selected.length === 1;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onToggle(chapter.id)}
                aria-pressed={isSelected}
                title={isLast ? "Cần chọn ít nhất một bài" : undefined}
                tabIndex={open ? 0 : -1}
                className={`px-2 py-1 rounded-md border transition-all duration-200 text-sm font-medium ${
                  isSelected
                    ? "bg-blue-500 border-blue-500 text-white shadow-md scale-105"
                    : "bg-white border-gray-300 hover:border-blue-400 hover:bg-blue-50 text-black"
                }`}
              >
                {isSelected && "✓ "}
                {chapter.chapTer}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
