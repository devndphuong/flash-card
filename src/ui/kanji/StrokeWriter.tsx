"use client";
import React, { useEffect, useImperativeHandle, useRef, useState } from "react";
import type HanziWriterType from "hanzi-writer";
import { loadStrokes } from "@/lib/dataClient";

export interface StrokeWriterHandle {
  animate: () => void;
  quiz: () => void;
  showOutline: (show: boolean) => void;
}

interface Props {
  char: string;
  size?: number;
  /** "animate": plays the stroke order; "quiz": the learner draws each stroke. */
  mode: "animate" | "quiz";
  onQuizComplete?: (mistakes: number) => void;
  onMistake?: () => void;
  className?: string;
}

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || undefined;

/**
 * Stroke order animation and handwriting practice with Hanzi Writer, using
 * AnimCJK stroke data from /strokes. Shows a message when a character has no data.
 */
const StrokeWriter = React.forwardRef<StrokeWriterHandle, Props>(function StrokeWriter(
  { char, size = 220, mode, onQuizComplete, onMistake, className },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriterType | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const callbacks = useRef({ onQuizComplete, onMistake });
  useEffect(() => {
    callbacks.current = { onQuizComplete, onMistake };
  });

  const startQuiz = () => {
    writer.current?.quiz({
      showHintAfterMisses: 2,
      onMistake: () => callbacks.current.onMistake?.(),
      onComplete: (summary) => callbacks.current.onQuizComplete?.(summary.totalMistakes),
    });
  };

  useImperativeHandle(ref, () => ({
    animate: () => writer.current?.animateCharacter(),
    quiz: startQuiz,
    showOutline: (show) => (show ? writer.current?.showOutline() : writer.current?.hideOutline()),
  }));

  useEffect(() => {
    let cancelled = false;
    const el = host.current;
    if (!el) return;
    el.innerHTML = "";
    import("hanzi-writer").then(({ default: HanziWriter }) => {
      if (cancelled) return;
      writer.current = HanziWriter.create(el, char, {
        width: size,
        height: size,
        padding: 8,
        showOutline: true,
        showCharacter: mode === "animate",
        strokeColor: css("--fg"),
        outlineColor: css("--line"),
        drawingColor: css("--brand"),
        highlightColor: css("--good"),
        radicalColor: css("--brand"),
        strokeAnimationSpeed: 1.2,
        delayBetweenStrokes: 180,
        drawingWidth: 18,
        charDataLoader: (c, onComplete, onError) => {
          loadStrokes(c).then(
            (data) => onComplete(data as Parameters<typeof onComplete>[0]),
            (err) => {
              if (!cancelled) setFailed("Chưa có dữ liệu nét viết cho chữ này.");
              onError?.(err);
            },
          );
        },
        onLoadCharDataSuccess: () => {
          if (cancelled) return;
          setFailed(null);
          if (mode === "animate") writer.current?.animateCharacter();
          else startQuiz();
        },
      });
    });
    return () => {
      cancelled = true;
      writer.current = null;
    };
  }, [char, size, mode]);

  return (
    <div className={className}>
      <div
        ref={host}
        className="mx-auto rounded-2xl bg-surface-2 touch-none"
        style={{
          width: size,
          height: size,
          backgroundImage:
            "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)",
          backgroundSize: `${size / 2}px ${size / 2}px`,
          backgroundPosition: `-1px -1px`,
        }}
        aria-label={mode === "animate" ? `Thứ tự nét chữ ${char}` : `Ô luyện viết chữ ${char}`}
        role="img"
      />
      {failed && <p className="mt-2 text-center text-sm text-muted">{failed}</p>}
    </div>
  );
});

export default StrokeWriter;
