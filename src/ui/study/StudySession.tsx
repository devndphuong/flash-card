"use client";
import React, { useEffect, useReducer, useRef, useState } from "react";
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
import { speakJapanese, speechText } from "@/lib/speech";
import { useProgress } from "../common/hooks";
import FlashcardFace, { SpeakButton } from "./FlashcardFace";

interface Props {
  deck: Flashcard[];
  title: string;
  fields: VisibleFields;
  onToggleReading: () => void;
  wordClassName?: string;
  grading?: GradingMode;
  emptyMessage?: React.ReactNode;
}

interface UndoSnapshot {
  previous: SrsState | undefined;
  day: string;
}

const GRADE_BUTTONS: { grade: Grade; label: string; color: string; key: string }[] = [
  { grade: "again", label: "Quên", color: "bg-red-600", key: "1" },
  { grade: "hard", label: "Khó", color: "bg-orange-500", key: "2" },
  { grade: "good", label: "Nhớ", color: "bg-green-600", key: "3" },
  { grade: "easy", label: "Dễ", color: "bg-blue-600", key: "4" },
];

const formatInterval = (days: number) => (days === 0 ? "hôm nay" : days === 1 ? "1 ngày" : `${days} ngày`);

const CardList: React.FC<{ title: string; cards: Flashcard[]; tone: string }> = ({ title, cards, tone }) => (
  <div className="mt-4 text-left">
    <h3 className={`font-semibold mb-2 ${tone}`}>
      {title} ({cards.length})
    </h3>
    {cards.length === 0 ? (
      <p className="text-sm text-gray-500">Không có từ nào.</p>
    ) : (
      <ul className="divide-y border rounded-lg max-h-72 overflow-y-auto">
        {cards.map((card) => (
          <li key={card.uniqueId} className="flex items-center gap-3 px-3 py-2 text-sm">
            <span className="font-jp text-lg min-w-16">{card.word}</span>
            <span className="text-blue-700">{card.reading}</span>
            <span className="flex-1 text-gray-700">{card.meaning}</span>
            <SpeakButton card={card} className="!px-2 !py-1 !text-sm" />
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
  wordClassName = "text-4xl sm:text-7xl",
  grading = "binary",
  emptyMessage,
}) => {
  const [state, dispatch] = useReducer(sessionReducer, deck, createSession);
  const [progress, updateProgress] = useProgress();
  const [japaneseFirst, setJapaneseFirst] = useState(true);
  const [showKnownList, setShowKnownList] = useState(true);
  const [showUnknownList, setShowUnknownList] = useState(true);

  const card = currentCard(state);
  const finished = isFinished(state);
  const counts = countStatus(state);

  const answer = (known: boolean, grade?: Grade) => {
    if (!card) return;
    const id = card.uniqueId;
    const day = today();
    const snapshot: UndoSnapshot = { previous: progress.cards[id], day };
    updateProgress((p) =>
      grading === "srs" ? recordAnswer(p, id, grade ?? (known ? "good" : "again"), day) : recordStudyAnswer(p, id, known, day),
    );
    dispatch({ type: "mark", known, snapshot });
  };

  const undo = () => {
    const last = state.history[state.history.length - 1];
    if (state.pos > 0 && last?.snapshot) {
      const { previous, day } = last.snapshot as UndoSnapshot;
      updateProgress((p) => restoreCard(p, last.cardId, previous, day));
    }
    dispatch({ type: "prev" });
  };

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
    return (
      <div className="bg-white rounded-xl shadow-1 px-4 py-12 text-black text-center">
        {emptyMessage ?? <p>Không có thẻ nào để học.</p>}
      </div>
    );
  }

  const intervals = card && grading === "srs" ? previewIntervals(progress.cards[card.uniqueId]) : null;
  const percent = state.order.length === 0 ? 0 : Math.round((state.pos / state.order.length) * 100);
  const knownCards = cardsWithStatus(state, "known");
  const unknownCards = cardsWithStatus(state, "unknown");

  const summary = (
    <div className="max-w-[720px] mx-auto p-5 sm:p-6 bg-white rounded-2xl shadow-lg text-center">
      <h2 className="text-2xl font-bold mb-4">🎉 Hoàn tất lượt học</h2>
      <div className="grid grid-cols-3 gap-3 mb-6 text-sm sm:text-base">
        <div className="bg-gray-100 rounded-lg p-3">
          <p className="text-gray-500">Tổng</p>
          <p className="font-bold text-lg">{state.deck.length}</p>
        </div>
        <div className="bg-green-100 rounded-lg p-3">
          <p className="text-green-600">{grading === "srs" ? "Nhớ" : "Đã thuộc"}</p>
          <p className="font-bold text-lg">{counts.known}</p>
        </div>
        <div className="bg-red-100 rounded-lg p-3">
          <p className="text-red-600">{grading === "srs" ? "Quên" : "Chưa thuộc"}</p>
          <p className="font-bold text-lg">{counts.unknown}</p>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2 mb-6">
        <button
          onClick={() => dispatch({ type: "relearn", filter: "all" })}
          className="cursor-pointer px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
        >
          🔁 Học lại tất cả ({state.deck.length})
        </button>
        <button
          onClick={() => dispatch({ type: "relearn", filter: "known" })}
          disabled={counts.known === 0}
          className="cursor-pointer px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          ✅ Đã thuộc ({counts.known})
        </button>
        <button
          onClick={() => dispatch({ type: "relearn", filter: "unknown" })}
          disabled={counts.unknown === 0}
          className="cursor-pointer px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          ❌ Chưa thuộc ({counts.unknown})
        </button>
      </div>

      <div className="flex flex-wrap justify-center gap-2 mb-4">
        <button
          onClick={() => dispatch({ type: "restart", keepProgress: false })}
          className="cursor-pointer px-3 py-2 bg-gray-500 text-white rounded-md text-sm"
        >
          Reset (Xóa tiến độ)
        </button>
        <button
          onClick={() => dispatch({ type: "restart", keepProgress: true })}
          className="cursor-pointer px-3 py-2 bg-yellow-500 text-white rounded-md text-sm"
        >
          Giữ tiến độ
        </button>
        <button
          onClick={() => dispatch({ type: "shuffle" })}
          className="cursor-pointer px-3 py-2 bg-purple-500 text-white rounded-md text-sm"
        >
          Xáo trộn
        </button>
      </div>

      <div className="flex justify-center gap-3 text-sm">
        <button onClick={() => setShowKnownList((s) => !s)} className="cursor-pointer px-3 py-1 border rounded-md">
          {showKnownList ? "Ẩn" : "Hiện"} đã thuộc
        </button>
        <button onClick={() => setShowUnknownList((s) => !s)} className="cursor-pointer px-3 py-1 border rounded-md">
          {showUnknownList ? "Ẩn" : "Hiện"} chưa thuộc
        </button>
      </div>
      {showUnknownList && <CardList title="❌ Chưa thuộc" cards={unknownCards} tone="text-red-600" />}
      {showKnownList && <CardList title="✅ Đã thuộc" cards={knownCards} tone="text-green-600" />}
    </div>
  );

  return (
    <div className="bg-white rounded-xl shadow-1 px-3 sm:px-4 py-6 sm:py-12 text-black">
      <div className="text-center">
        <div className="mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-black">{title}</h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-2">
            Thẻ {Math.min(state.pos + 1, state.order.length)}/{state.order.length} • Đã thuộc: {counts.known} • Chưa
            thuộc: {counts.unknown}
          </p>
          <div
            className="mx-auto mt-2 h-1.5 w-full max-w-md bg-gray-200 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full bg-green-500 transition-all" style={{ width: `${percent}%` }} />
          </div>

          {!finished && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => dispatch({ type: "shuffle" })}
                className="cursor-pointer px-3 py-2 bg-purple-500 text-white rounded-md text-sm sm:text-base"
              >
                Xáo trộn
              </button>
              <button
                onClick={() => setJapaneseFirst((s) => !s)}
                className="cursor-pointer px-3 py-2 bg-indigo-500 text-white rounded-md text-sm sm:text-base"
              >
                Hiển thị: {japaneseFirst ? "🇯🇵 → 🇻🇳" : "🇻🇳 → 🇯🇵"}
              </button>
              <button
                onClick={() => dispatch({ type: "restart", keepProgress: false })}
                disabled={state.pos === 0}
                className="cursor-pointer px-3 py-2 bg-red-500 text-white rounded-md text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Bắt đầu lại
              </button>
            </div>
          )}
        </div>

        {card && (
          <FlashcardFace
            card={card}
            flipped={state.flipped}
            japaneseFirst={japaneseFirst}
            fields={fields}
            wordClassName={wordClassName}
            onFlip={() => dispatch({ type: "flip" })}
          />
        )}

        {!finished ? (
          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-wrap justify-center gap-2 sm:gap-4">
              <button
                onClick={undo}
                disabled={state.pos === 0}
                className="cursor-pointer px-4 py-2 bg-gray-500 text-white rounded-md text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Prev
              </button>
              {grading === "srs" && intervals ? (
                GRADE_BUTTONS.map((b) => (
                  <button
                    key={b.grade}
                    onClick={() => answer(b.grade !== "again", b.grade)}
                    className={`cursor-pointer px-4 py-2 ${b.color} text-white rounded-md text-sm sm:text-base leading-tight`}
                  >
                    {b.label}
                    <span className="block text-[11px] opacity-90">
                      {formatInterval(intervals[b.grade])} · phím {b.key}
                    </span>
                  </button>
                ))
              ) : (
                <>
                  <button
                    onClick={() => answer(false)}
                    className="cursor-pointer px-4 py-2 bg-red-600 text-white rounded-md text-sm sm:text-base"
                  >
                    Chưa thuộc
                  </button>
                  <button
                    onClick={() => answer(true)}
                    className="cursor-pointer px-4 py-2 bg-green-600 text-white rounded-md text-sm sm:text-base"
                  >
                    Đã thuộc
                  </button>
                </>
              )}
            </div>
            <p className="hidden sm:block text-xs text-gray-500">
              Phím tắt: {grading === "srs" ? "1–4 chấm điểm" : "D/6 đã thuộc • A/4 chưa thuộc"} • Space lật thẻ • Q/7
              quay lại • R/9 xáo trộn • S/5 đổi chiều • F/+ ẩn hiện Hiragana • V phát âm
            </p>
          </div>
        ) : (
          <div className="mt-4">{summary}</div>
        )}
      </div>
    </div>
  );
};

export default StudySession;
