"use client";
import Link from "next/link";
import React, { useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import type { Flashcard } from "@/data/flashcard";
import { kanjiIn } from "@/lib/decks";
import type { VisibleFields } from "@/lib/storage";
import { canSpeak, speakJapanese, speechText } from "@/lib/speech";
import Examples from "../common/Examples";
import { cx } from "../common/ui";

export const SpeakButton: React.FC<{ card: Flashcard; className?: string }> = ({ card, className = "" }) => {
  if (!canSpeak()) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speakJapanese(speechText(card));
      }}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={`Phát âm ${card.reading || card.word}`}
      title="Phát âm (V)"
      className={cx(
        "inline-grid size-10 place-items-center rounded-full bg-surface/80 text-muted shadow-card hover:text-brand cursor-pointer",
        className,
      )}
    >
      <Volume2 className="size-5" />
    </button>
  );
};

interface Props {
  card: Flashcard;
  flipped: boolean;
  japaneseFirst: boolean;
  fields: VisibleFields;
  wordClassName: string;
  onFlip: () => void;
  /** Swipe right = known, left = not yet. */
  onSwipe?: (known: boolean) => void;
  /** Set while the card flies off after an answer. */
  leaving?: "good" | "bad" | null;
}

/** Buttons and links inside the card keep their own clicks instead of flipping it. */
const isControl = (target: EventTarget | null) => target instanceof Element && !!target.closest("button, a, input, [data-no-flip]");

const SWIPE_THRESHOLD = 110;

const JapaneseSide: React.FC<{ card: Flashcard; fields: VisibleFields; wordClassName: string }> = ({ card, fields, wordClassName }) => (
  <div className="flex flex-col items-center gap-2 text-center">
    {fields.type && card.type && <span className="rounded-full bg-surface-2 px-3 py-0.5 text-xs font-medium text-muted">{card.type}</span>}
    {fields.word && (
      <div className={cx(wordClassName, "font-card font-semibold leading-tight break-all")} lang="ja">
        {card.word}
      </div>
    )}
    {fields.reading && card.reading && card.reading !== card.word && (
      <div className="text-xl sm:text-2xl text-brand font-medium" lang="ja">
        {card.reading}
      </div>
    )}
    {fields.romaji && card.romaji && <div className="text-sm text-muted">{card.romaji}</div>}
  </div>
);

const KanjiChips: React.FC<{ word: string }> = ({ word }) => {
  const chars = kanjiIn(word);
  if (chars.length === 0 || (chars.length === 1 && word.length === 1)) return null;
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {chars.map((ch) => (
        <Link
          key={ch}
          href={`/kanji?k=${encodeURIComponent(ch)}`}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="rounded-lg border border-line bg-surface px-2 py-0.5 font-card text-xl hover:border-brand hover:text-brand"
          title={`Xem kanji ${ch}`}
        >
          {ch}
        </Link>
      ))}
    </div>
  );
};

const FlashcardFace: React.FC<Props> = ({ card, flipped, japaneseFirst, fields, wordClassName, onFlip, onSwipe, leaving }) => {
  const [drag, setDrag] = useState(0);
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const front = japaneseFirst ? "jp" : "vi";
  const renderSide = (side: "jp" | "vi", isBack: boolean) =>
    side === "jp" ? (
      <>
        <JapaneseSide card={card} fields={isBack ? { ...fields, word: true, reading: true } : fields} wordClassName={wordClassName} />
        {isBack && (
          <div className="w-full space-y-3">
            <p className="text-lg font-semibold">{card.meaning}</p>
            <KanjiChips word={card.word} />
            <Examples word={card.word} />
          </div>
        )}
      </>
    ) : (
      <div className="flex w-full flex-col items-center gap-3 text-center">
        <p className={cx("font-semibold", isBack ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl")}>{card.meaning}</p>
        {isBack && (
          <>
            {card.reading && card.reading !== card.word && (
              <p className="text-xl text-brand font-jp" lang="ja">
                {card.reading}
              </p>
            )}
            <KanjiChips word={card.word} />
            <Examples word={card.word} />
          </>
        )}
      </div>
    );

  const swipeHint = drag > 40 ? "good" : drag < -40 ? "bad" : null;

  return (
    <div className="flip-scene mx-auto w-full max-w-xl select-none animate-card-in">
      <div
        role="button"
        tabIndex={0}
        aria-label={flipped ? "Mặt sau của thẻ. Bấm để lật lại" : "Mặt trước của thẻ. Bấm để lật"}
        onKeyDown={(e) => {
          if (e.key === "Enter" && e.target === e.currentTarget) {
            e.preventDefault();
            onFlip();
          }
        }}
        onPointerDown={(e) => {
          if (isControl(e.target)) return;
          start.current = { x: e.clientX, y: e.clientY, moved: false };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!start.current) return;
          const dx = e.clientX - start.current.x;
          if (Math.abs(dx) > 8) start.current.moved = true;
          if (onSwipe && start.current.moved) setDrag(dx);
        }}
        onPointerUp={() => {
          const s = start.current;
          start.current = null;
          if (!s) return;
          if (!s.moved) onFlip();
          else if (onSwipe && Math.abs(drag) > SWIPE_THRESHOLD) onSwipe(drag > 0);
          setDrag(0);
        }}
        onPointerCancel={() => {
          start.current = null;
          setDrag(0);
        }}
        className={cx(
          "relative h-[22rem] sm:h-[26rem] cursor-pointer touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-3xl",
          leaving === "good" && "card-leave-good",
          leaving === "bad" && "card-leave-bad",
        )}
        style={{
          transform: drag ? `translateX(${drag}px) rotate(${drag / 25}deg)` : undefined,
          transition: drag ? "none" : "transform 0.25s ease",
        }}
      >
        <div className={cx("flip-card relative h-full w-full", flipped && "is-flipped")}>
          {(["front", "back"] as const).map((face) => {
            const isBack = face === "back";
            const side = isBack ? (front === "jp" ? "vi" : "jp") : front;
            return (
              <div
                key={face}
                aria-hidden={isBack !== flipped}
                className={cx(
                  "flip-face absolute inset-0 flex flex-col items-center rounded-3xl border border-line p-6 shadow-card overflow-y-auto scrollbar-thin",
                  isBack ? "flip-back justify-start pt-10" : "justify-center",
                )}
                style={{ background: side === "jp" ? "var(--card-jp)" : "var(--card-vi)" }}
              >
                <SpeakButton card={card} className="absolute right-3 top-3" />
                {renderSide(side, isBack)}
                {!isBack && <p className="absolute bottom-4 text-xs text-muted">Chạm để lật · vuốt để chấm</p>}
              </div>
            );
          })}
        </div>
        {(swipeHint || leaving) && (
          <div
            className={cx(
              "pointer-events-none absolute top-6 rounded-xl border-2 px-3 py-1 text-lg font-bold",
              (leaving ?? swipeHint) === "good" ? "left-6 border-good text-good -rotate-12" : "right-6 border-bad text-bad rotate-12",
            )}
          >
            {(leaving ?? swipeHint) === "good" ? "ĐÃ THUỘC" : "CHƯA THUỘC"}
          </div>
        )}
      </div>
    </div>
  );
};

export default FlashcardFace;
