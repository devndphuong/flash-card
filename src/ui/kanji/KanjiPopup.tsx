"use client";
import Link from "next/link";
import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Play, X } from "lucide-react";
import { hanVietLabel } from "@/lib/decks";
import { speakJapanese } from "@/lib/speech";
import { Badge, Button } from "../common/ui";
import { useKanjiMap } from "../search/wordIndex";
import StrokeWriter, { type StrokeWriterHandle } from "./StrokeWriter";

/**
 * Kanji details in a modal over the flashcard, so the learner can look a
 * character up without leaving the study session.
 */
const KanjiPopup: React.FC<{ ch: string; onClose: () => void }> = ({ ch, onClose }) => {
  const { data: map, error } = useKanjiMap();
  const writer = useRef<StrokeWriterHandle>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const info = map?.[ch];
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // While open, keys belong to the popup: Escape closes it and study shortcuts are held back.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey, true);
    closeRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Kanji ${ch}`}
      data-no-flip
    >
      <div className="absolute inset-0 bg-black/50 animate-fade-in" onClick={onClose} />
      <div className="relative max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-card scrollbar-thin sm:rounded-3xl animate-card-in">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute right-3 top-3 rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg cursor-pointer"
        >
          <X className="size-5" />
        </button>

        <div className="flex items-start gap-4 pr-8">
          <button
            type="button"
            onClick={() => info && speakJapanese(info.kun[0]?.replace(/[.-]/g, "") || info.on[0] || ch)}
            className="font-card text-7xl leading-none cursor-pointer"
            title="Phát âm"
            lang="ja"
          >
            {ch}
          </button>
          <div className="min-w-0 flex-1">
            {info ? (
              <>
                <p className="text-2xl font-bold text-brand">{hanVietLabel(info) || "—"}</p>
                <p className="font-medium">{info.mv || info.m.slice(0, 3).join(", ")}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone="muted">{info.s} nét</Badge>
                  {info.j && <Badge tone="brand">JLPT N{info.j}</Badge>}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">{error ? "Không tải được dữ liệu Kanji." : map ? "Chưa có thông tin chữ này." : "Đang tải…"}</p>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-col items-center gap-2">
          <StrokeWriter ref={writer} char={ch} size={180} mode="animate" />
          <Button size="sm" tone="secondary" onClick={() => writer.current?.animate()}>
            <Play className="size-4" /> Xem lại thứ tự nét
          </Button>
        </div>

        {info && (
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted">Âm On</dt>
            <dd className="font-jp">{info.on.join("、") || "—"}</dd>
            <dt className="text-muted">Âm Kun</dt>
            <dd className="font-jp">{info.kun.join("、") || "—"}</dd>
            <dt className="text-muted">Tiếng Anh</dt>
            <dd>{info.m.join(", ") || "—"}</dd>
          </dl>
        )}

        <Link
          href={`/kanji?k=${encodeURIComponent(ch)}`}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        >
          Mở trang Kanji đầy đủ <ExternalLink className="size-3.5" />
        </Link>
      </div>
    </div>,
    document.body,
  );
};

export default KanjiPopup;
