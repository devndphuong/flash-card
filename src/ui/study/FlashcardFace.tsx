"use client";
import React, { useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import type { Flashcard } from "@/data/flashcard";
import { kanjiIn } from "@/lib/decks";
import type { VisibleFields } from "@/lib/storage";
import { canSpeak, speakJapanese, speechText } from "@/lib/speech";
import Examples from "../common/Examples";
import KanjiPopup from "../kanji/KanjiPopup";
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

const SWIPE_THRESHOLD = 80;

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
  const [open, setOpen] = useState<string | null>(null);
  const chars = kanjiIn(word);
  if (chars.length === 0 || (chars.length === 1 && word.length === 1)) return null;
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {chars.map((ch) => (
        <button
          key={ch}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(ch);
          }}
          className="rounded-lg border border-line bg-surface px-2 py-0.5 font-card text-xl transition hover:border-brand hover:text-brand active:scale-95 cursor-pointer"
          title={`Xem nhanh chữ ${ch}`}
          aria-label={`Xem nhanh chữ ${ch}`}
        >
          {ch}
        </button>
      ))}
      {open && <KanjiPopup ch={open} onClose={() => setOpen(null)} />}
    </div>
  );
};

const FlashcardFace: React.FC<Props> = ({ card, flipped, japaneseFirst, fields, wordClassName, onFlip, onSwipe, leaving }) => {
  // Dragging moves the card directly through its style (no React render per
  // pointer move), so it follows the finger smoothly; only the hint badge uses state.
  const cardRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number; t: number; dx: number; axis: "x" | "y" | null; id: number } | null>(null);
  const [swipeHint, setSwipeHint] = useState<"good" | "bad" | null>(null);

  const setOffset = (dx: number, animate: boolean) => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transition = animate ? "transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)" : "none";
    el.style.transform = dx ? `translateX(${dx}px) rotate(${dx / 22}deg)` : "";
  };

  const endGesture = (cancelled: boolean) => {
    const g = gesture.current;
    gesture.current = null;
    setSwipeHint(null);
    if (!g) return;
    if (g.axis === null && !cancelled) {
      onFlip();
      return;
    }
    if (g.axis === "x" && !cancelled && onSwipe) {
      const velocity = Math.abs(g.dx) / Math.max(1, performance.now() - g.t);
      if (Math.abs(g.dx) > SWIPE_THRESHOLD || (Math.abs(g.dx) > 40 && velocity > 0.5)) {
        // Hand over to the "leaving" animation, which starts from where the finger let go.
        onSwipe(g.dx > 0);
        return;
      }
    }
    setOffset(0, true);
  };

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
          if (isControl(e.target) || (e.pointerType === "mouse" && e.button !== 0)) return;
          gesture.current = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, axis: null, id: e.pointerId };
        }}
        onPointerMove={(e) => {
          const g = gesture.current;
          if (!g || g.id !== e.pointerId) return;
          const dx = e.clientX - g.x;
          const dy = e.clientY - g.y;
          if (g.axis === null) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            // Mostly vertical: leave it to scrolling. Mostly horizontal: it is a swipe.
            g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
            if (g.axis === "x") (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }
          if (g.axis !== "x" || !onSwipe) return;
          g.dx = dx;
          setOffset(dx, false);
          setSwipeHint(dx > 40 ? "good" : dx < -40 ? "bad" : null);
        }}
        onPointerUp={() => endGesture(false)}
        onPointerCancel={() => endGesture(true)}
        onLostPointerCapture={() => gesture.current?.axis === "x" && endGesture(false)}
        ref={cardRef}
        className={cx(
          // On phones the card takes what is left of the screen, so the answer buttons stay visible.
          "relative h-[clamp(15rem,calc(100dvh-23.5rem),26rem)] sm:h-[26rem] cursor-pointer touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-3xl will-change-transform",
          leaving === "good" && "card-leave-good",
          leaving === "bad" && "card-leave-bad",
        )}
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
                  "flip-face absolute inset-0 flex flex-col items-center rounded-3xl border border-line p-5 sm:p-6 shadow-card overflow-y-auto overscroll-contain touch-pan-y scrollbar-thin",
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
