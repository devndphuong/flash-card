"use client";
import React, { useState } from "react";
import { BookCheck, ChevronDown, X } from "lucide-react";
import { GRAMMAR_LESSONS } from "@/data/grammar";
import { GRAMMAR_LEVEL_LESSONS, grammarProgressId, lessonOf, normalizeLessons } from "@/lib/grammar";
import { isLearned } from "@/lib/srs";
import type { ProgressStore } from "@/lib/progress";
import { Button, Segmented, cx } from "../common/ui";

interface Props {
  selected: number[];
  onChange: (lessons: number[]) => void;
  studied: number[];
  progress: ProgressStore;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Share of a lesson's grammar points marked learned, 0–1. */
const lessonDone = (n: number, progress: ProgressStore) => {
  const points = lessonOf(n)?.points ?? [];
  return points.length ? points.filter((p) => isLearned(progress.cards[grammarProgressId(p)])).length / points.length : 0;
};

const summary = (lessons: number[]) => {
  if (lessons.length === 0) return "Chưa chọn bài nào";
  if (lessons.length <= 6) return `Bài ${lessons.join(", ")}`;
  return `${lessons.length} bài (${lessons[0]}–${lessons[lessons.length - 1]})`;
};

/** Choose one or more lessons: by level, every lesson already studied, or one by one. */
const LessonPicker: React.FC<Props> = ({ selected, onChange, studied, progress, open, onOpenChange }) => {
  const [level, setLevel] = useState<"5" | "4">(() => (selected[0] && selected[0] > 25 ? "4" : "5"));
  const numbers = GRAMMAR_LEVEL_LESSONS[Number(level) as 5 | 4];
  const set = new Set(selected);
  const toggle = (n: number) => onChange(normalizeLessons(set.has(n) ? selected.filter((x) => x !== n) : [...selected, n]));
  const points = selected.reduce((s, n) => s + (lessonOf(n)?.points.length ?? 0), 0);
  const dialogues = selected.reduce((s, n) => s + (lessonOf(n)?.dialogues.length ?? 0), 0);

  return (
    <section className="rounded-2xl border border-line bg-surface shadow-card">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left cursor-pointer"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
          <BookCheck className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-muted">Bài đang học</span>
          <span className="block truncate font-semibold">{summary(selected)}</span>
        </span>
        {selected.length > 0 && (
          <span className="hidden text-xs text-muted sm:block">
            {points} mẫu · {dialogues} hội thoại
          </span>
        )}
        <ChevronDown className={cx("size-5 shrink-0 text-muted transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="space-y-3 border-t border-line px-4 pb-4 pt-3 animate-fade-in">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Cấp độ"
              value={level}
              onChange={setLevel}
              options={[
                { value: "5", label: "N5 · Bài 1–25" },
                { value: "4", label: "N4 · Bài 26–50" },
              ]}
            />
            <span className="flex-1" />
            <Button size="sm" tone="ghost" onClick={() => onChange(normalizeLessons([...selected, ...numbers]))}>
              Chọn cả N{level}
            </Button>
            <Button size="sm" tone="ghost" onClick={() => onChange(selected.filter((n) => !numbers.includes(n)))} disabled={!numbers.some((n) => set.has(n))}>
              <X className="size-4" /> Bỏ chọn
            </Button>
          </div>

          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-[repeat(13,minmax(0,1fr))]">
            {numbers.map((n) => {
              const on = set.has(n);
              const done = lessonDone(n, progress);
              const wasStudied = studied.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => toggle(n)}
                  aria-pressed={on}
                  title={`Bài ${n}: ${GRAMMAR_LESSONS[n - 1]?.title ?? ""}${wasStudied ? " (đã học)" : ""}`}
                  className={cx(
                    "relative h-11 overflow-hidden rounded-xl border text-sm font-semibold transition cursor-pointer active:scale-95",
                    on ? "border-brand bg-brand text-white shadow-card" : "border-line bg-surface-2 hover:border-brand",
                  )}
                >
                  {n}
                  {wasStudied && !on && <span className="absolute right-1 top-1 size-1.5 rounded-full bg-good" aria-hidden />}
                  <span
                    className={cx("absolute inset-x-0 bottom-0 h-1", on ? "bg-white/50" : "bg-good")}
                    style={{ width: `${Math.round(done * 100)}%` }}
                    aria-hidden
                  />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-good" /> đã học (từ vựng, ngữ pháp hoặc nghe)
            </span>
            <span className="flex-1" />
            <Button size="sm" tone="secondary" onClick={() => onChange(studied)} disabled={studied.length === 0}>
              Chọn các bài đã học ({studied.length})
            </Button>
            <Button size="sm" tone="primary" onClick={() => onOpenChange(false)} disabled={selected.length === 0}>
              Xong
            </Button>
          </div>
        </div>
      )}
    </section>
  );
};

export default LessonPicker;
