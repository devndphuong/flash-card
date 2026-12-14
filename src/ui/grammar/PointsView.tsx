"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BellRing, Check, CheckCircle2, Eye, EyeOff, GalleryHorizontal, Headphones, LayoutGrid, List, MessagesSquare, Printer, RotateCcw, Volume2 } from "lucide-react";
import type { GrammarPoint } from "@/data/grammar";
import { dialogueUses, grammarProgressId, lessonOf, plainText, sayText } from "@/lib/grammar";
import { recordStudyAnswer } from "@/lib/progress";
import { canSpeak, speakJapanese, speakLines, stopSpeaking } from "@/lib/speech";
import { isDue, isLearned, today } from "@/lib/srs";
import { useProgress, useSavedState, useSettings } from "../common/hooks";
import { Button, Panel, Segmented, cx } from "../common/ui";
import LessonSummary from "./LessonSummary";
import PointExtras from "./PointExtras";
import { Avatar, MarkedText } from "./shared";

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

type Mode = "card" | "list" | "grid";
const isMode = (v: unknown): v is Mode => v === "card" || v === "list" || v === "grid";

/** All points of the chosen lessons at a glance, grouped by lesson, as a list or a grid. */
const Overview: React.FC<{ points: GrammarPoint[]; mode: "list" | "grid"; isDone: (p: GrammarPoint) => boolean; onOpen: (i: number) => void }> = ({
  points,
  mode,
  isDone,
  onOpen,
}) => {
  const groups = useMemo(() => {
    const map = new Map<number, { point: GrammarPoint; index: number }[]>();
    points.forEach((point, index) => map.set(point.lesson, [...(map.get(point.lesson) ?? []), { point, index }]));
    return [...map.entries()];
  }, [points]);

  return (
    <div className="space-y-5">
      {groups.map(([n, items]) => {
        const done = items.filter((x) => isDone(x.point)).length;
        return (
          <section key={n} aria-labelledby={`lesson-${n}`}>
            <div className="mb-2 flex items-baseline gap-2 px-1">
              <h3 id={`lesson-${n}`} className="font-bold">
                Bài {n} <span className="font-normal text-muted">· {lessonOf(n)?.title}</span>
              </h3>
              <span className="ml-auto shrink-0 text-xs text-muted">
                {done}/{items.length} đã thuộc
              </span>
            </div>
            {mode === "list" ? (
              <Panel className="divide-y divide-line overflow-hidden p-0">
                {items.map(({ point, index }, k) => (
                  <button
                    key={point.id}
                    type="button"
                    onClick={() => onOpen(index)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-surface-2 cursor-pointer"
                  >
                    <span className="w-6 shrink-0 text-xs text-muted tabular-nums">{k + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-jp font-semibold">{point.pattern}</span>
                      <span className="block text-sm text-muted">{point.meaning}</span>
                    </span>
                    <span className="hidden max-w-[40%] truncate font-jp text-sm text-muted sm:block">{plainText(point.example.ja)}</span>
                    {isDone(point) ? <CheckCircle2 className="size-5 shrink-0 text-good" aria-label="Đã thuộc" /> : <span className="size-5 shrink-0" />}
                  </button>
                ))}
              </Panel>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {items.map(({ point, index }) => (
                  <button
                    key={point.id}
                    type="button"
                    onClick={() => onOpen(index)}
                    className={cx(
                      "relative flex min-h-28 flex-col rounded-2xl border-2 bg-surface p-3 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-card active:scale-[0.98] cursor-pointer",
                      isDone(point) ? "border-good/40" : "border-line",
                    )}
                  >
                    {isDone(point) && <CheckCircle2 className="absolute right-2 top-2 size-4 text-good" aria-label="Đã thuộc" />}
                    <span className="pr-5 font-jp text-base font-bold leading-snug break-words">{point.pattern}</span>
                    <span className="mt-1 text-xs text-muted">{point.meaning}</span>
                    <span className="mt-auto pt-2 font-jp text-[11px] text-muted line-clamp-1">{point.form}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};

/** Lines of the lesson dialogues where this point is used. */
const InDialogue: React.FC<{ point: GrammarPoint; speech: boolean; onListenLesson: (lesson: number) => void }> = ({ point, speech, onListenLesson }) => {
  const uses = useMemo(() => dialogueUses(point), [point]);
  return (
    <div className="mt-5 border-t border-dashed postcard-divider pt-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide postcard-muted">
        <MessagesSquare className="size-4" /> Trong hội thoại
      </div>
      {uses.length === 0 ? (
        <p className="mt-2 text-sm postcard-muted">Mẫu này chưa có trong hội thoại của bài.</p>
      ) : (
        <div className="mt-2 space-y-3">
          {uses.map(({ dialogue, lines, focus }) => (
            <div key={dialogue.id} className="space-y-1.5">
              {lines.map((line, k) => (
                <div key={k} className={cx("flex items-start gap-2", line.who === "B" && "flex-row-reverse text-right")}>
                  <Avatar who={line.who} name={line.who === "A" ? dialogue.cast[0] : dialogue.cast[1]} className="size-7 text-xs" />
                  <p
                    className={cx(
                      "min-w-0 rounded-2xl px-3 py-1.5 font-jp text-sm leading-relaxed",
                      line.who === "A" ? "rounded-tl-sm bg-orange-500/10" : "rounded-tr-sm bg-sky-500/10",
                      k !== focus && "opacity-75",
                    )}
                  >
                    <MarkedText source={line.ja} markClassName="postcard-mark" />
                    <span className="block font-sans text-xs postcard-muted">{line.vi}</span>
                  </p>
                </div>
              ))}
              {speech && (
                <button
                  type="button"
                  onClick={() => speakLines(lines.map((l) => ({ text: sayText(l.ja), who: l.who })), {})}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--airmail-blue)] hover:underline cursor-pointer"
                >
                  <Volume2 className="size-3.5" /> Nghe đoạn này · {dialogue.title}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => onListenLesson(point.lesson)}
        className="mt-4 inline-flex items-center gap-2 rounded-xl border postcard-divider px-3 py-2 text-sm font-medium transition hover:border-[var(--airmail-blue)] hover:text-[var(--airmail-blue)] cursor-pointer"
      >
        <Headphones className="size-4" />
        Nghe cả hội thoại bài {point.lesson}
      </button>
    </div>
  );
};

/** One postcard per grammar point: the pattern on the left, its example on the right. */
const PointsView: React.FC<Props> = ({ points, index, onIndex, onListenLesson }) => {
  const [mode, setMode] = useSavedState<Mode>("grammar:pointsMode", () => "card", isMode);
  const [store, setStore] = useProgress();
  const [settings] = useSettings();
  const [fresh, setFresh] = useState<string | null>(null);
  const [toggled, setToggled] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const speech = canSpeak();

  const [dueOnly, setDueOnly] = useState(false);
  const [dueAt, setDueAt] = useState(0);
  const [summary, setSummary] = useState(false);
  const day = today();
  const due = points.filter((p) => {
    const st = store.cards[grammarProgressId(p)];
    return !!st && isDue(st, day);
  });
  // Reviewing due points walks through them only; otherwise through all points.
  const list = dueOnly ? due : points;
  const i = Math.min(Math.max(dueOnly ? dueAt : index, 0), Math.max(list.length - 1, 0));
  const point = list[i] ?? points[0];
  const learned = isLearned(store.cards[grammarProgressId(point)]);
  const lesson = lessonOf(point.lesson);
  const showMeaning = settings.showExampleMeaning !== (toggled === point.id);
  const learnedCount = points.filter((p) => isLearned(store.cards[grammarProgressId(p)])).length;

  const go = (next: number) => {
    window.clearTimeout(timer.current);
    stopSpeaking();
    setFresh(null);
    setToggled(null);
    if (dueOnly) setDueAt(list.length > 0 ? (next + list.length) % list.length : 0);
    else onIndex((next + points.length) % points.length);
  };

  const answer = (known: boolean) => {
    setStore((s) => recordStudyAnswer(s, grammarProgressId(point), known, today()));
    // A due point answered "known" leaves the due list, so the next one moves into its place.
    const next = dueOnly && known ? i : i + 1;
    if (known && !learned) {
      setFresh(point.id);
      timer.current = window.setTimeout(() => go(next), 850);
    } else go(next);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // ← → to move, Space or V to hear the example.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      const t = e.target as HTMLElement | null;
      if (mode !== "card" || e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if ((e.key === " " && !t?.closest("button")) || e.key === "v" || e.key === "V") {
        e.preventDefault();
        speakJapanese(sayText(point.example.ja));
      }
    };
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const tools = (
    <div className="flex flex-wrap gap-2">
      <Button
        size="sm"
        tone={dueOnly ? "primary" : "secondary"}
        aria-pressed={dueOnly}
        disabled={!dueOnly && due.length === 0}
        onClick={() => {
          stopSpeaking();
          setDueAt(0);
          setDueOnly((d) => !d);
          setMode("card");
        }}
        title="Các mẫu đã học đến hạn ôn lại hôm nay"
      >
        <BellRing className="size-4" /> {dueOnly ? "Thoát ôn tập" : `Ôn mẫu đến hạn (${due.length})`}
      </Button>
      <Button size="sm" tone="secondary" onClick={() => setSummary(true)}>
        <Printer className="size-4" /> Tóm tắt để in
      </Button>
      {summary && <LessonSummary points={points} onClose={() => setSummary(false)} />}
    </div>
  );

  const switcher = (
    <Segmented
      label="Cách xem"
      value={mode}
      onChange={(m) => {
        stopSpeaking();
        setMode(m);
      }}
      options={[
        { value: "card", label: <span className="inline-flex items-center gap-1.5"><GalleryHorizontal className="size-4" /> Thẻ</span> },
        { value: "list", label: <span className="inline-flex items-center gap-1.5"><List className="size-4" /> Danh sách</span> },
        { value: "grid", label: <span className="inline-flex items-center gap-1.5"><LayoutGrid className="size-4" /> Lưới</span> },
      ]}
    />
  );

  if (mode !== "card")
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          {switcher}
          {tools}
          <span className="ml-auto text-sm text-muted">
            {points.length} mẫu · <b className="text-good">{learnedCount}</b> đã thuộc
          </span>
        </div>
        <Overview
          points={points}
          mode={mode}
          isDone={(p) => isLearned(store.cards[grammarProgressId(p)])}
          onOpen={(k) => {
            onIndex(k);
            setMode("card");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </div>
    );

  if (dueOnly && due.length === 0)
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          {switcher}
          {tools}
        </div>
        <Panel className="space-y-3 p-6 text-center">
          <CheckCircle2 className="mx-auto size-12 text-good" />
          <p className="text-lg font-bold">Đã ôn hết các mẫu đến hạn hôm nay!</p>
          <Button tone="primary" onClick={() => setDueOnly(false)}>
            Xem tất cả mẫu
          </Button>
        </Panel>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {switcher}
        {tools}
      </div>
      <div className="flex items-center gap-3 text-sm text-muted">
        <span>
          {dueOnly ? "Ôn tập" : "Mẫu"} <b className="text-fg">{i + 1}</b>/{list.length}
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
                  onClick={() => speakJapanese(sayText(point.example.ja))}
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

            <InDialogue point={point} speech={speech} onListenLesson={onListenLesson} />
          </section>
        </div>
      </article>

      <PointExtras key={point.id} point={point} />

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
