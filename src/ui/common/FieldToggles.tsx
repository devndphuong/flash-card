"use client";
import React from "react";
import { type VisibleFields, VISIBLE_FIELD_KEYS } from "@/lib/storage";

const FIELD_LABELS: Record<keyof VisibleFields, string> = {
  word: "Kanji",
  reading: "Hiragana",
  romaji: "Romaji",
  type: "Loại từ",
};

const FieldToggles: React.FC<{ fields: VisibleFields; onChange: (next: VisibleFields) => void; className?: string }> = ({
  fields,
  onChange,
  className = "",
}) => (
  <fieldset className={className}>
    <legend className="block mb-2 font-semibold">Hiển thị:</legend>
    <div className="flex flex-wrap gap-2 text-sm">
      {VISIBLE_FIELD_KEYS.map((key) => (
        <label key={key} className="flex items-center gap-1">
          <input type="checkbox" checked={fields[key]} onChange={() => onChange({ ...fields, [key]: !fields[key] })} />
          {FIELD_LABELS[key]}
        </label>
      ))}
    </div>
  </fieldset>
);

export default FieldToggles;
