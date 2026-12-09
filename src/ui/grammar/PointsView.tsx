"use client";
import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Headphones, RotateCcw, Volume2 } from "lucide-react";
import type { GrammarPoint } from "@/data/grammar";
import { grammarProgressId, lessonOf, plainText } from "@/lib/grammar";
import { recordStudyAnswer } from "@/lib/progress";
import { canSpeak, speakJapanese, stopSpeaking } from "@/lib/speech";
import { isLearned, today } from "@/lib/srs";
import { useProgress, useSettings } from "../common/hooks";
import { Button, cx } from "../common/ui";
import { MarkedText } from "./shared";

const Stamp: React.FC<{ level: number; lesson: number }> = ({ level, lesson }) => (
  <div className="postcard-stamp shrink-0 rotate-3" aria-hidden>
    <div className="grid h-[4.5rem] w-[3.75rem] place-items-center rounded-[2px] bg-[var(--paper)] text-center">
      <div>
        <div className="font-jp text-[10px] tracking-widest postcard-muted">文法</div>
        <div className="text-xl font-black leading-none text-[var(--airmail-red)]">N{level}</div>
        <div className="mt-0.5 text-[10px] font-semibold postcard-muted">Bài {lesson}</div>
      </div>
    </div>
  </div>
);

const Postmark: React.FC<{ fresh: boolean }> = ({ fresh }) => {
  const d = new Date();
  return (
    <div className={cx("postcard-postmark pointer-events-none grid size-[4.5rem] place-items-center text-center", fresh && "animate-stamp")} aria-label="Đã thuộc">
      <div className="leading-tight">
        <div className="font-jp text-xl font-black">済</div>
        <div className="text-[9px] font-semibold">
          {d.getMonth() + 1}.{d.getDate()}
        </div>
      </div>
    </div>
  );
};

interface Props {
  points: GrammarPoint[];
  index: number;
  onIndex: (index: number) => void;
  onListenLesson: (lesson: number) => void;
}

/** One postcard per grammar point: the pattern on the left, its example on the right. */
const PointsView: React.FC<Props> = ({ points, index, onIndex, onListenLesson }) => {
  const [store, setStore] = useProgress();
  const [settings] = useSettings();
  const [fresh, setFresh] = useState<string | null>(null);
  const [toggled, setToggled] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const speech = canSpeak();

  const i = Math.min(Math.max(index, 0), points.length - 1);
  const point = points[i];
  const learned = isLearned(store.cards[grammarProgressId(point)]);
  const lesson = lessonOf(point.lesson);
  const showMeaning = settings.showExampleMeaning !== (toggled === point.id);
  const learnedCount = points.filter((p) => isLearned(store.cards[grammarProgressId(p)])).length;

  const go = (next: number) => {
    window.clearTimeout(timer.current);
    stopSpeaking();
    setFresh(null);
    setToggled(null);
    onIndex((next + points.length) % points.length);
  };

  const answer = (known: boolean) => {
    setStore((s) => recordStudyAnswer(s, grammarProgressId(point), known, today()));
    if (known && !learned) {
      setFresh(point.id);
      timer.current = window.setTimeout(() => go(i + 1), 850);
    } else go(i + 1);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // ← → to move, Space or V to hear the example.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if ((e.key === " " && !t?.closest("button")) || e.key === "v" || e.key === "V") {
        e.preventDefault();
        speakJapanese(plainText(point.example.ja));
      }
    };
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-sm text-muted">
        <span>
          Mẫu <b className="text-fg">{i + 1}</b>/{points.length}
        </span>
        <span className="truncate">· Bài {point.lesson}: {lesson?.title}</span>
        <span className="ml-auto whitespace-nowrap">
          <b className="text-good">{learnedCount}</b> đã thuộc
        </span>
      </div>

      <article key={point.id} className="postcard animate-card-in" aria-label={`Bưu thiếp ngữ pháp ${point.pattern}`}>
        <div className="postcard-paper relative grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <section className="relative border-b border-dashed postcard-divider p-5 sm:p-6 md:border-b-0 md:border-r">
            <div className="flex items-start justify-between gap-3">
              <div className="font-jp text-xs tracking-[0.3em] postcard-muted">郵便はがき</div>
              <Stamp level={lesson?.level ?? 5} lesson={point.lesson} />
            </div>
            <h2 className="mt-2 break-words font-card text-3xl font-bold leading-tight sm:text-4xl">{point.pattern}</h2>
            <p className="mt-2 text-lg font-semibold text-[var(--airmail-blue)]">{point.meaning}</p>
            <p className="mt-3 inline-block rounded-lg border postcard-divider px-2.5 py-1 font-jp text-sm">{point.form}</p>
            <p className="mt-3 text-sm leading-relaxed postcard-muted">{point.note}</p>
            {learned && (
              <div className="absolute right-[5.25rem] top-6 sm:right-24">
                <Postmark fresh={fresh === point.id} />
              </div>
            )}
          </section>

          <section className="flex flex-col p-5 sm:p-6">
            <div className="text-xs font-semibold uppercase tracking-wide postcard-muted">Ví dụ</div>
            <div className="mt-3 flex items-start gap-2">
              <p className="flex-1 font-card text-2xl leading-relaxed sm:text-3xl">
                <MarkedText source={point.example.ja} markClassName="postcard-mark" />
              </p>
              {speech && (
                <button
                  type="button"
                  onClick={() => speakJapanese(plainText(point.example.ja))}
                  aria-label="Nghe câu ví dụ (V)"
                  className="mt-1 grid size-10 shrink-0 place-items-center rounded-full bg-[var(--airmail-blue)] text-white shadow-sm transition hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <Volume2 className="size-5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToggled((t) => (t === point.id ? null : point.id))}
              aria-pressed={showMeaning}
              className="mt-2 inline-flex items-center gap-1.5 self-start text-sm postcard-muted cursor-pointer hover:text-[var(--airmail-blue)]"
            >
              {showMeaning ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              {showMeaning ? <span className="animate-fade-in">{point.example.vi}</span> : <span className="italic">Xem nghĩa</span>}
            </button>

            <div className="mt-auto pt-6">
              <button
                type="button"
                onClick={() => onListenLesson(point.lesson)}
                className="inline-flex items-center gap-2 rounded-xl border postcard-divider px-3 py-2 text-sm font-medium transition hover:border-[var(--airmail-blue)] hover:text-[var(--airmail-blue)] cursor-pointer"
              >
                <Headphones className="size-4" />
                Nghe hội thoại bài {point.lesson}
              </button>
            </div>
          </section>
        </div>
      </article>

      <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-10 -mx-1 grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 rounded-2xl bg-bg/90 p-1 backdrop-blur sm:gap-3 md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
        <Button size="lg" tone="ghost" className="px-3" onClick={() => go(i - 1)} aria-label="Mẫu trước">
          <ArrowLeft className="size-5" />
        </Button>
        <Button size="lg" tone="bad" className="whitespace-nowrap px-2" onClick={() => answer(false)}>
          <RotateCcw className="size-5 shrink-0" /> Ôn lại
        </Button>
        <Button size="lg" tone="good" className="whitespace-nowrap px-2" onClick={() => answer(true)} disabled={fresh === point.id}>
          <Check className="size-5 shrink-0" /> Đã thuộc
        </Button>
        <Button size="lg" tone="ghost" className="px-3" onClick={() => go(i + 1)} aria-label="Mẫu sau">
          <ArrowRight className="size-5" />
        </Button>
      </div>
      <p className="hidden text-center text-xs text-muted sm:block">Phím ← → để chuyển mẫu, Space hoặc V để nghe ví dụ.</p>
    </div>
  );
};

export default PointsView;
