"use client";
import React, { useEffect, useReducer, useRef, useState } from "react";
import { ArrowLeftRight, ChevronLeft, RotateCcw, Shuffle } from "lucide-react";
import type { Flashcard } from "@/data/flashcard";
import {
  cardsWithStatus,
  countStatus,
  createSession,
  currentCard,
  isFinished,
  sessionReducer,
} from "@/lib/studySession";
import { recordAnswer, recordStudyAnswer, restoreCard } from "@/lib/progress";
import { type Grade, type SrsState, previewIntervals, today } from "@/lib/srs";
import { type GradingMode, keyToCommand } from "@/lib/shortcuts";
import type { VisibleFields } from "@/lib/storage";
import { loadExamples } from "@/lib/dataClient";
import { speakJapanese, speechText } from "@/lib/speech";
import { isSavedStudy, readSession, restoreStudy, saveStudy, writeSession } from "@/lib/savedSession";
import { useProgress, useSettings } from "../common/hooks";
import { Badge, Button, EmptyState, Kbd, Panel, ProgressBar, cx } from "../common/ui";
import FlashcardFace, { SpeakButton } from "./FlashcardFace";

interface Props {
  deck: Flashcard[];
  title: string;
  fields: VisibleFields;
  onToggleReading: () => void;
  wordClassName?: string;
  grading?: GradingMode;
  emptyMessage?: React.ReactNode;
  /** Saves the round under this key so it resumes after leaving the page. */
  storageKey?: string;
}

interface UndoSnapshot {
  previous: SrsState | undefined;
  day: string;
}

const GRADE_BUTTONS: { grade: Grade; label: string; tone: "bad" | "warn" | "good" | "primary"; key: string }[] = [
  { grade: "again", label: "Quên", tone: "bad", key: "1" },
  { grade: "hard", label: "Khó", tone: "warn", key: "2" },
  { grade: "good", label: "Nhớ", tone: "good", key: "3" },
  { grade: "easy", label: "Dễ", tone: "primary", key: "4" },
];

const formatInterval = (days: number) =>
  days === 0 ? "hôm nay" : days < 30 ? `${days} ngày` : days < 365 ? `${Math.round(days / 30)} tháng` : `${Math.round(days / 365)} năm`;

const CardList: React.FC<{ title: string; cards: Flashcard[]; tone: "good" | "bad" }> = ({ title, cards, tone }) => (
  <div className="text-left">
    <h3 className={cx("mb-2 font-semibold", tone === "good" ? "text-good" : "text-bad")}>
      {title} ({cards.length})
    </h3>
    {cards.length === 0 ? (
      <p className="text-sm text-muted">Không có từ nào.</p>
    ) : (
      <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded-xl border border-line scrollbar-thin">
        {cards.map((card) => (
          <li key={card.uniqueId} className="flex items-center gap-3 px-3 py-2 text-sm">
            <span className="min-w-16 font-jp text-lg">{card.word}</span>
            <span className="text-brand">{card.reading !== card.word ? card.reading : ""}</span>
            <span className="flex-1 text-muted">{card.meaning}</span>
            <SpeakButton card={card} className="!size-8 !shadow-none" />
          </li>
        ))}
      </ul>
    )}
  </div>
);

const StudySession: React.FC<Props> = ({
  deck,
  title,
  fields,
  onToggleReading,
  wordClassName = "text-5xl sm:text-7xl",
  grading = "binary",
  emptyMessage,
  storageKey,
}) => {
  const [restored] = useState(() => (storageKey ? restoreStudy(readSession(storageKey, isSavedStudy), deck) : null));
  const [state, dispatch] = useReducer(sessionReducer, deck, (d) => restored ?? createSession(d));
  const [progress, updateProgress] = useProgress();
  const [settings] = useSettings();
  const [japaneseFirst, setJapaneseFirst] = useState(restored?.japaneseFirst ?? true);
  useEffect(() => {
    if (storageKey && deck.length > 0) writeSession(storageKey, saveStudy(state, japaneseFirst));
  }, [storageKey, state, japaneseFirst, deck.length]);
  const [showKnownList, setShowKnownList] = useState(false);
  const [showUnknownList, setShowUnknownList] = useState(true);

  const card = currentCard(state);
  const finished = isFinished(state);
  const counts = countStatus(state);

  // The answered card flies off (right = known, left = not yet) before the next one comes in.
  const [leaving, setLeaving] = useState<"good" | "bad" | null>(null);
  const leavingRef = useRef(false);
  const answer = (known: boolean, grade?: Grade) => {
    if (!card || leavingRef.current) return;
    const id = card.uniqueId;
    const day = today();
    const snapshot: UndoSnapshot = { previous: progress.cards[id], day };
    updateProgress((p) =>
      grading === "srs" ? recordAnswer(p, id, grade ?? (known ? "good" : "again"), day) : recordStudyAnswer(p, id, known, day),
    );
    leavingRef.current = true;
    setLeaving(known ? "good" : "bad");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(
      () => {
        leavingRef.current = false;
        setLeaving(null);
        dispatch({ type: "mark", known, snapshot });
      },
      reduced ? 0 : 260,
    );
  };

  const undo = () => {
    if (leavingRef.current) return;
    const last = state.history[state.history.length - 1];
    if (state.pos > 0 && last?.snapshot) {
      const { previous, day } = last.snapshot as UndoSnapshot;
      updateProgress((p) => restoreCard(p, last.cardId, previous, day));
    }
    dispatch({ type: "prev" });
  };

  // Auto-speak (Tuỳ chọn): the word when a card appears or is turned over,
  // then its example sentences when the back is shown.
  const cardId = card?.uniqueId;
  useEffect(() => {
    if (settings.autoSpeak && card) speakJapanese(speechText(card));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId]);
  const flipped = state.flipped;
  // Only a flip of the same card counts; moving to the next card also resets "flipped".
  const lastFlip = useRef({ cardId, flipped });
  useEffect(() => {
    const previous = lastFlip.current;
    lastFlip.current = { cardId, flipped };
    if (!card || previous.cardId !== cardId || previous.flipped === flipped) return;
    const backIsJapanese = !japaneseFirst;
    const showingBack = flipped;
    if (settings.speakOnFlip && (showingBack || japaneseFirst)) speakJapanese(speechText(card));
    if (settings.speakExamples && showingBack) {
      let cancelled = false;
      loadExamples()
        .then((all) => {
          if (cancelled) return;
          if (!settings.speakOnFlip && !backIsJapanese) window.speechSynthesis?.cancel();
          for (const [ja] of (all[card.word] ?? []).slice(0, 2)) speakJapanese(ja, true);
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flipped, cardId]);

  // Keyboard shortcuts read the latest render through a ref, so they never act on stale state.
  const commandsRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    commandsRef.current = (e: KeyboardEvent) => {
      const command = keyToCommand(
        {
          key: e.key,
          ctrlKey: e.ctrlKey,
          metaKey: e.metaKey,
          altKey: e.altKey,
          repeat: e.repeat,
          targetTag: (e.target as HTMLElement | null)?.tagName,
        },
        grading,
      );
      if (!command) return;
      if (command.type === "toggleReading") {
        e.preventDefault();
        onToggleReading();
        return;
      }
      if (finished) return;
      e.preventDefault();
      switch (command.type) {
        case "known":
          return answer(true);
        case "unknown":
          return answer(false);
        case "grade":
          return answer(command.grade !== "again", command.grade);
        case "shuffle":
          return dispatch({ type: "shuffle" });
        case "direction":
          return setJapaneseFirst((s) => !s);
        case "prev":
          return undo();
        case "flip":
          return dispatch({ type: "flip" });
        case "speak":
          if (card) speakJapanese(speechText(card));
          return;
      }
    };
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => commandsRef.current(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  if (deck.length === 0) {
    return <Panel>{emptyMessage ?? <EmptyState icon="🗂️" title="Không có thẻ nào để học." />}</Panel>;
  }

  const intervals = card && grading === "srs" ? previewIntervals(progress.cards[card.uniqueId]) : null;
  const done = state.order.length === 0 ? 0 : state.pos / state.order.length;

  if (finished) {
    const known = cardsWithStatus(state, "known");
    const unknown = cardsWithStatus(state, "unknown");
    const rate = counts.known + counts.unknown === 0 ? 0 : Math.round((counts.known / (counts.known + counts.unknown)) * 100);
    return (
      <Panel className="mx-auto max-w-2xl p-6 sm:p-8 text-center space-y-6">
        <div>
          <p className="text-5xl">{rate >= 80 ? "🎉" : rate >= 50 ? "💪" : "📚"}</p>
          <h2 className="mt-2 text-2xl font-bold">Hoàn tất lượt học</h2>
          <p className="text-muted text-sm">{title}</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-surface-2 p-3">
            <p className="text-xs text-muted">Tổng</p>
            <p className="text-2xl font-bold">{state.order.length}</p>
          </div>
          <div className="rounded-xl bg-good-soft p-3 text-good">
            <p className="text-xs">{grading === "srs" ? "Nhớ" : "Đã thuộc"}</p>
            <p className="text-2xl font-bold">{counts.known}</p>
          </div>
          <div className="rounded-xl bg-bad-soft p-3 text-bad">
            <p className="text-xs">{grading === "srs" ? "Quên" : "Chưa thuộc"}</p>
            <p className="text-2xl font-bold">{counts.unknown}</p>
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button tone="bad" onClick={() => dispatch({ type: "relearn", filter: "unknown" })} disabled={counts.unknown === 0}>
            Học lại từ chưa thuộc ({counts.unknown})
          </Button>
          <Button tone="good" onClick={() => dispatch({ type: "relearn", filter: "known" })} disabled={counts.known === 0}>
            Ôn từ đã thuộc ({counts.known})
          </Button>
          <Button tone="primary" onClick={() => dispatch({ type: "relearn", filter: "all" })}>
            <RotateCcw className="size-4" /> Học lại tất cả
          </Button>
        </div>
        <div className="flex flex-wrap justify-center gap-2 text-sm">
          <Button size="sm" tone="ghost" onClick={() => dispatch({ type: "restart", keepProgress: true })}>
            Giữ tiến độ, học lại từ đầu
          </Button>
          <Button size="sm" tone="ghost" onClick={() => dispatch({ type: "shuffle" })}>
            <Shuffle className="size-4" /> Xáo trộn
          </Button>
          <Button size="sm" tone="ghost" onClick={() => setShowUnknownList((s) => !s)}>
            {showUnknownList ? "Ẩn" : "Hiện"} từ chưa thuộc
          </Button>
          <Button size="sm" tone="ghost" onClick={() => setShowKnownList((s) => !s)}>
            {showKnownList ? "Ẩn" : "Hiện"} từ đã thuộc
          </Button>
        </div>
        {showUnknownList && <CardList title="Chưa thuộc" cards={unknown} tone="bad" />}
        {showKnownList && <CardList title="Đã thuộc" cards={known} tone="good" />}
      </Panel>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold">
              {state.pos + 1}/{state.order.length}
            </span>
            <Badge tone="good">✓ {counts.known}</Badge>
            <Badge tone="bad">✗ {counts.unknown}</Badge>
          </div>
          <ProgressBar value={done} className="mt-2" />
        </div>
        <div className="flex gap-1">
          <Button size="sm" tone="ghost" onClick={() => dispatch({ type: "shuffle" })} title="Xáo trộn (R)" aria-label="Xáo trộn">
            <Shuffle className="size-4" />
          </Button>
          <Button
            size="sm"
            tone="ghost"
            onClick={() => setJapaneseFirst((s) => !s)}
            title="Đổi chiều Nhật ↔ Việt (S)"
            aria-label={japaneseFirst ? "Đang hỏi Nhật → Việt. Bấm để đổi" : "Đang hỏi Việt → Nhật. Bấm để đổi"}
          >
            <ArrowLeftRight className="size-4" />
            <span className="text-xs">{japaneseFirst ? "日→VI" : "VI→日"}</span>
          </Button>
          <Button
            size="sm"
            tone="ghost"
            onClick={() => dispatch({ type: "restart", keepProgress: false })}
            disabled={state.pos === 0}
            title="Bắt đầu lại"
            aria-label="Bắt đầu lại"
          >
            <RotateCcw className="size-4" />
          </Button>
        </div>
      </div>

      {card && (
        <FlashcardFace
          key={card.uniqueId}
          card={card}
          flipped={state.flipped}
          japaneseFirst={japaneseFirst}
          fields={fields}
          wordClassName={wordClassName}
          onFlip={() => dispatch({ type: "flip" })}
          onSwipe={(known) => answer(known, known ? "good" : "again")}
          leaving={leaving}
        />
      )}

      <div className="mx-auto flex max-w-xl items-stretch gap-2">
        <Button tone="secondary" size="lg" onClick={undo} disabled={state.pos === 0} aria-label="Thẻ trước (Q)" title="Thẻ trước (Q)">
          <ChevronLeft className="size-5" />
        </Button>
        {grading === "srs" && intervals ? (
          GRADE_BUTTONS.map((b) => (
            <Button key={b.grade} tone={b.tone} size="lg" className="flex-1 !h-14 flex-col !gap-0 leading-tight" onClick={() => answer(b.grade !== "again", b.grade)}>
              <span>{b.label}</span>
              <span className="text-[11px] font-normal opacity-90">{formatInterval(intervals[b.grade])}</span>
            </Button>
          ))
        ) : (
          <>
            <Button tone="bad" size="lg" className="flex-1" onClick={() => answer(false)}>
              Chưa thuộc <Kbd>A</Kbd>
            </Button>
            <Button tone="good" size="lg" className="flex-1" onClick={() => answer(true)}>
              Đã thuộc <Kbd>D</Kbd>
            </Button>
          </>
        )}
      </div>
      <p className="hidden sm:block text-center text-xs text-muted">
        {grading === "srs" ? "1–4 chấm điểm" : "D/6 đã thuộc · A/4 chưa thuộc"} · Space lật thẻ · Q/7 quay lại · R/9 xáo trộn · S/5 đổi
        chiều · F/+ ẩn hiện Hiragana · V phát âm
      </p>
    </div>
  );
};

export default StudySession;
