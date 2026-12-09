"use client";
import Link from "next/link";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, Play, RotateCcw, Shuffle } from "lucide-react";
import type { Flashcard } from "@/data/flashcard";
import { type KanjiMap, hanVietLabel, kanjiIn } from "@/lib/decks";
import { loadKanji } from "@/lib/dataClient";
import { recordStudyAnswer } from "@/lib/progress";
import { today } from "@/lib/srs";
import { readSession, writeSession } from "@/lib/savedSession";
import { isRecord } from "@/lib/storage";
import { fisherYatesShuffle } from "@/utils/handle";
import StrokeWriter, { type StrokeWriterHandle } from "../kanji/StrokeWriter";
import { useProgress } from "../common/hooks";
import { Badge, Button, EmptyState, Panel, ProgressBar, cx } from "../common/ui";

type Result = "good" | "bad";

/** Draw every kanji of the deck stroke by stroke; few mistakes count as known. */
interface SavedWriting {
  chars: string[];
  pos: number;
  results: Record<string, Result>;
}

const isSavedWriting = (v: unknown): v is SavedWriting =>
  isRecord(v) &&
  Array.isArray(v.chars) &&
  v.chars.every((c) => typeof c === "string") &&
  Number.isInteger(v.pos) &&
  isRecord(v.results);

const WritingPractice: React.FC<{ cards: Flashcard[]; storageKey?: string }> = ({ cards, storageKey }) => {
  const initial = useMemo(() => kanjiIn(cards.map((c) => c.word).join("")), [cards]);
  // Resume the drill if it was saved for the same set of kanji.
  const [restored] = useState(() => {
    const saved = storageKey ? readSession(storageKey, isSavedWriting) : null;
    const same = saved && saved.chars.length === initial.length && [...saved.chars].sort().join("") === [...initial].sort().join("");
    return same ? saved : null;
  });
  const [chars, setChars] = useState(restored?.chars ?? initial);
  const [pos, setPos] = useState(restored ? Math.min(Math.max(restored.pos, 0), Math.max(initial.length - 1, 0)) : 0);
  const [results, setResults] = useState<Record<string, Result>>(restored?.results ?? {});
  useEffect(() => {
    if (storageKey && chars.length > 0) writeSession(storageKey, { chars, pos, results } satisfies SavedWriting);
  }, [storageKey, chars, pos, results]);
  const [map, setMap] = useState<KanjiMap | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [, updateProgress] = useProgress();
  const writer = useRef<StrokeWriterHandle>(null);
  const [outline, setOutline] = useState(true);

  useEffect(() => {
    loadKanji().then(setMap, () => setMap({}));
  }, []);

  if (chars.length === 0) {
    return (
      <Panel>
        <EmptyState icon="✍️" title="Bộ thẻ này không có chữ Kanji">
          Chọn bộ thẻ Kanji hoặc bài học có Kanji để luyện viết.
        </EmptyState>
      </Panel>
    );
  }

  const ch = chars[Math.min(pos, chars.length - 1)];
  const info = map?.[ch];
  const words = cards.filter((c) => c.word.includes(ch) && c.word !== ch).slice(0, 4);
  const done = Object.keys(results).length;
  const good = Object.values(results).filter((r) => r === "good").length;

  const go = (next: number) => {
    setPos((next + chars.length) % chars.length);
    setAttempt(0);
    setMistakes(0);
    setOutline(true);
  };

  const onComplete = (total: number) => {
    const known = total <= 2;
    setResults((r) => ({ ...r, [ch]: known ? "good" : "bad" }));
    updateProgress((p) => recordStudyAnswer(p, `kanji:${ch}`, known, today()));
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <Panel className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">
            {pos + 1}/{chars.length}
          </span>
          <Badge tone="good">✓ {good}</Badge>
          <Badge tone="bad">✗ {done - good}</Badge>
          <span className="flex-1" />
          <Button
            size="sm"
            tone="ghost"
            onClick={() => {
              setChars(fisherYatesShuffle(chars));
              go(0);
            }}
            aria-label="Xáo trộn"
          >
            <Shuffle className="size-4" />
          </Button>
        </div>
        <ProgressBar value={done / chars.length} />
        <div className="flex flex-col items-center gap-3">
          <StrokeWriter
            key={`${ch}#${attempt}`}
            ref={writer}
            char={ch}
            mode="quiz"
            size={280}
            onMistake={() => setMistakes((m) => m + 1)}
            onQuizComplete={onComplete}
          />
          <p className="text-sm text-muted" aria-live="polite">
            {results[ch] && attempt >= 0
              ? results[ch] === "good"
                ? "🎉 Viết đúng! Sang chữ tiếp theo nhé."
                : "Còn sai vài nét. Xem lại thứ tự nét rồi viết lại."
              : `Viết từng nét theo đúng thứ tự · sai ${mistakes} lần`}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button tone="secondary" onClick={() => go(pos - 1)} aria-label="Chữ trước">
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              tone="secondary"
              onClick={() => {
                setOutline((o) => !o);
                writer.current?.showOutline(!outline);
              }}
            >
              <Eye className="size-4" /> {outline ? "Ẩn nét mờ" : "Hiện nét mờ"}
            </Button>
            <Button
              tone="secondary"
              onClick={() => {
                setMistakes(0);
                setAttempt((a) => a + 1);
              }}
            >
              <RotateCcw className="size-4" /> Viết lại
            </Button>
            <Button tone="primary" onClick={() => go(pos + 1)}>
              Chữ tiếp <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </Panel>

      <Panel className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start gap-4">
          <span className="font-jp text-6xl leading-none">{ch}</span>
          <div className="min-w-0">
            {info ? (
              <>
                <p className="text-lg font-bold text-brand">{hanVietLabel(info) || "—"}</p>
                <p className="text-sm">{info.mv || info.m.slice(0, 3).join(", ")}</p>
                <p className="mt-1 text-xs text-muted">
                  {info.s} nét{info.j ? ` · N${info.j}` : ""}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted">{map ? "Không có thông tin." : "Đang tải…"}</p>
            )}
          </div>
        </div>
        {info && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="text-muted">On</dt>
            <dd className="font-jp">{info.on.join("、") || "—"}</dd>
            <dt className="text-muted">Kun</dt>
            <dd className="font-jp">{info.kun.join("、") || "—"}</dd>
          </dl>
        )}
        <Button tone="ghost" size="sm" onClick={() => writer.current?.animate()}>
          <Play className="size-4" /> Xem thứ tự nét (ô bên trái)
        </Button>
        {words.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Từ trong bộ thẻ</p>
            <ul className="space-y-1 text-sm">
              {words.map((w) => (
                <li key={w.uniqueId}>
                  <span className="font-jp">{w.word}</span> <span className="text-brand">{w.reading}</span> — {w.meaning}
                </li>
              ))}
            </ul>
          </div>
        )}
        <Link href={`/kanji?k=${encodeURIComponent(ch)}`} className="text-sm font-medium text-brand hover:underline">
          Xem chi tiết chữ {ch} →
        </Link>
        <div className="flex flex-wrap gap-1 border-t border-line pt-3">
          {chars.map((c, i) => (
            <button
              key={c}
              type="button"
              onClick={() => go(i)}
              className={cx(
                "grid size-8 place-items-center rounded-lg font-jp text-sm cursor-pointer",
                i === pos ? "bg-brand text-white" : results[c] === "good" ? "bg-good-soft text-good" : results[c] === "bad" ? "bg-bad-soft text-bad" : "bg-surface-2",
              )}
              aria-label={`Chữ ${c}`}
            >
              {c}
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
};

export default WritingPractice;
