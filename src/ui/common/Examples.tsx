"use client";
import React, { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import type { Example } from "@/lib/decks";
import { loadExamples } from "@/lib/dataClient";
import { canSpeak, speakJapanese } from "@/lib/speech";

/** Example sentences from Tatoeba for a word, loaded on demand. */
const Examples: React.FC<{ word: string; limit?: number; className?: string }> = ({ word, limit = 2, className }) => {
  const [examples, setExamples] = useState<{ word: string; list: Example[] } | null>(null);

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
      {list.map(([ja, tr, lang]) => (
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
          <p className="text-sm text-muted">
            {tr}
            {lang === "eng" && <span className="ml-1 text-[10px] uppercase opacity-70">EN</span>}
          </p>
        </li>
      ))}
    </ul>
  );
};

export default Examples;
