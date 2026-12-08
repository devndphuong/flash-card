"use client";
import React, { useEffect, useState } from "react";
import { Eye, EyeOff, Volume2 } from "lucide-react";
import type { Example } from "@/lib/decks";
import { loadExamples } from "@/lib/dataClient";
import { canSpeak, speakJapanese } from "@/lib/speech";
import { useSettings } from "./hooks";

/** Example sentences from Tatoeba for a word, loaded on demand. */
const Examples: React.FC<{
  word: string;
  limit?: number;
  className?: string;
}> = ({ word, limit = 2, className }) => {
  const [examples, setExamples] = useState<{
    word: string;
    list: Example[];
  } | null>(null);
  const [settings] = useSettings();
  // Sentences whose translation the learner toggled away from the default.
  const [toggled, setToggled] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let cancelled = false;
    loadExamples()
      .then((all) => !cancelled && setExamples({ word, list: all[word] ?? [] }))
      .catch(() => !cancelled && setExamples({ word, list: [] }));
    return () => {
      cancelled = true;
    };
  }, [word]);

  const list = examples?.word === word ? examples.list.slice(0, limit) : [];
  if (list.length === 0) return null;

  return (
    <ul className={`space-y-2 text-left ${className ?? ""}`} aria-label="Câu ví dụ">
      {list.map(([ja, tr, lang]) => {
        const shown = settings.showExampleMeaning !== toggled.has(ja);
        const toggle = () =>
          setToggled((prev) => {
            const next = new Set(prev);
            if (next.has(ja)) next.delete(ja);
            else next.add(ja);
            return next;
          });
        return (
          <li key={ja} className="rounded-xl bg-surface-2/70 px-3 py-2">
            <div className="flex items-start gap-2">
              <p className="flex-1 font-jp text-base leading-relaxed" lang="ja">
                {ja}
              </p>
              {canSpeak() && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakJapanese(ja);
                  }}
                  className="shrink-0 rounded-lg p-1 text-muted hover:text-brand cursor-pointer"
                  aria-label="Nghe câu ví dụ"
                >
                  <Volume2 className="size-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggle();
              }}
              aria-expanded={shown}
              aria-label={shown ? "Ẩn nghĩa câu ví dụ" : "Hiện nghĩa câu ví dụ"}
              className="mt-0.5 flex w-full items-start gap-1.5 rounded-lg text-left text-sm text-muted hover:text-fg cursor-pointer"
            >
              {shown ? <EyeOff className="mt-0.5 size-3.5 shrink-0" /> : <Eye className="mt-0.5 size-3.5 shrink-0" />}
              {shown ? (
                <span className="animate-fade-in">
                  {tr}
                  {lang === "eng" && <span className="ml-1 text-[10px] uppercase opacity-70">EN</span>}
                </span>
              ) : (
                <span className="italic opacity-80">Xem nghĩa</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
};

export default Examples;
