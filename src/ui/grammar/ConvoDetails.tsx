"use client";
import React, { useMemo } from "react";
import { BookOpenText, Dumbbell, Star, Volume2 } from "lucide-react";
import { WORD_BY_ID } from "@/data/convo/lexicon";
import { GRAMMAR_LESSONS } from "@/data/grammar";
import { annotate } from "@/lib/convo/ruby";
import { isSaved, toggleSaved } from "@/lib/convo/store";
import type { Convo } from "@/lib/convo/types";
import { canSpeak, speakJapanese } from "@/lib/speech";
import { useConvoStore } from "../common/hooks";
import { Badge, Button, Panel } from "../common/ui";
import { RubyText } from "./shared";

const POINT_BY_ID = new Map(GRAMMAR_LESSONS.flatMap((l) => l.points).map((p) => [p.id, p]));

/** Words and grammar of a generated conversation, with save and practice actions. */
const ConvoDetails: React.FC<{ convo: Convo; furigana: boolean; onPractice?: () => void }> = ({ convo, furigana, onPractice }) => {
  const [store, setStore] = useConvoStore();
  const saved = isSaved(store, convo.id);
  const words = useMemo(() => convo.vocab.map((id) => WORD_BY_ID.get(id)).filter((w) => !!w), [convo.vocab]);
  const points = useMemo(() => convo.points.map((id) => POINT_BY_ID.get(id)).filter((p) => !!p), [convo.points]);
  const speech = canSpeak();

  return (
    <Panel className="space-y-4 p-4">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" tone={saved ? "primary" : "secondary"} onClick={() => setStore((s) => toggleSaved(s, convo))} aria-pressed={saved}>
          <Star className={saved ? "size-4 fill-current" : "size-4"} /> {saved ? "Đã lưu" : "Lưu đoạn này"}
        </Button>
        {onPractice && (
          <Button size="sm" tone="secondary" onClick={onPractice}>
            <Dumbbell className="size-4" /> Luyện đoạn này
          </Button>
        )}
      </div>

      {points.length > 0 && (
        <section>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <BookOpenText className="size-4 text-brand" /> Mẫu câu trong đoạn ({points.length})
          </h3>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {points.map((p) => (
              <li key={p.id} className="rounded-xl bg-surface-2 px-3 py-2 text-sm">
                <span className="font-jp font-semibold">{p.pattern}</span>
                <span className="ml-2 text-xs text-muted">Bài {p.lesson}</span>
                <span className="block text-muted">{p.meaning}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {words.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold">Từ vựng trong đoạn ({words.length})</h3>
          <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {words.map((w) => (
              <li key={w.id}>
                <button
                  type="button"
                  disabled={!speech}
                  onClick={() => speakJapanese(w.kana)}
                  className="flex w-full items-center gap-2 rounded-xl border border-line px-3 py-2 text-left text-sm transition cursor-pointer hover:border-brand disabled:cursor-default"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-jp text-base">
                      <RubyText source={annotate(w.ja, w.kana)} furigana={furigana} />
                    </span>
                    <span className="block truncate text-muted">{w.vi}</span>
                  </span>
                  <Badge tone="muted">Bài {w.lesson}</Badge>
                  {speech && <Volume2 className="size-4 shrink-0 text-muted" />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Panel>
  );
};

export default ConvoDetails;
