"use client";
import React, { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import type { GrammarPoint } from "@/data/grammar";
import { GRAMMAR_NOTES } from "@/data/grammarNotes";
import { lessonOf, plainText } from "@/lib/grammar";
import { Button } from "../common/ui";

/** A one-page summary of the grammar of the chosen lessons, ready to print or save as PDF. */
const LessonSummary: React.FC<{ points: GrammarPoint[]; onClose: () => void }> = ({ points, onClose }) => {
  const groups = useMemo(() => {
    const map = new Map<number, GrammarPoint[]>();
    for (const p of points) map.set(p.lesson, [...(map.get(p.lesson) ?? []), p]);
    return [...map.entries()];
  }, [points]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.classList.add("printing-summary");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("printing-summary");
    };
  }, [onClose]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Tóm tắt ngữ pháp" className="print-summary fixed inset-0 z-50 overflow-y-auto bg-bg/95 backdrop-blur print:static print:bg-white">
      <div className="mx-auto max-w-3xl p-4 sm:p-8 print:max-w-none print:p-0">
        <div className="mb-4 flex items-center gap-2 print:hidden">
          <h2 className="flex-1 text-lg font-bold">Tóm tắt ngữ pháp</h2>
          <Button size="sm" tone="primary" onClick={() => window.print()}>
            <Printer className="size-4" /> In / lưu PDF
          </Button>
          <Button size="sm" tone="ghost" onClick={onClose} aria-label="Đóng">
            <X className="size-5" />
          </Button>
        </div>
        <div className="space-y-6 rounded-2xl bg-surface p-5 text-fg shadow-card print:rounded-none print:p-0 print:text-black print:shadow-none">
          {groups.map(([n, list]) => (
            <section key={n} className="break-inside-avoid-page">
              <h3 className="mb-2 border-b-2 border-brand pb-1 text-base font-bold print:border-black">
                Bài {n} · {lessonOf(n)?.title}
              </h3>
              <table className="w-full text-left text-sm">
                <tbody>
                  {list.map((p) => {
                    const note = GRAMMAR_NOTES[p.id];
                    return (
                      <tr key={p.id} className="break-inside-avoid border-b border-line align-top last:border-0 print:border-gray-300">
                        <td className="w-1/3 py-2 pr-3">
                          <span className="block font-jp font-bold">{p.pattern}</span>
                          <span className="block text-xs text-muted print:text-gray-600">{p.form}</span>
                        </td>
                        <td className="py-2">
                          <span className="block font-semibold">{p.meaning}</span>
                          <span className="block font-jp">{plainText(p.example.ja)}</span>
                          <span className="block text-xs text-muted print:text-gray-600">{p.example.vi}</span>
                          {note?.mistakes?.[0] && (
                            <span className="mt-1 block text-xs">
                              <span className="text-bad">✗ {note.mistakes[0].wrong}</span> → <span className="text-good">✓ {note.mistakes[0].right}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default LessonSummary;
