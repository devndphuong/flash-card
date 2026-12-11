"use client";
import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, EyeOff, Languages, ListMusic, Pause, Play, Repeat, SkipBack, SkipForward, Volume2, Shuffle } from "lucide-react";
import type { Dialogue } from "@/data/grammar";
import { lessonOf, isMixedDialogue } from "@/lib/grammar";
import { isRecord } from "@/lib/storage";
import { canSpeak, speakLines, stopSpeaking } from "@/lib/speech";
import { today } from "@/lib/srs";
import { useGrammarStudy, useSavedState } from "../common/hooks";
import { Badge, Button, Panel, Segmented, cx } from "../common/ui";
import { Avatar, MarkedText, type Speed, SPEEDS, Toggle, isSpeed, spoken } from "./shared";

interface ListenPrefs {
  id: string;
  speed: Speed;
  hideText: boolean;
  showMeaning: boolean;
  autoNext: boolean;
  repeat: boolean;
}

const isListenPrefs = (v: unknown): v is ListenPrefs =>
  isRecord(v) &&
  typeof v.id === "string" &&
  isSpeed(v.speed) &&
  typeof v.hideText === "boolean" &&
  typeof v.showMeaning === "boolean" &&
  typeof v.autoNext === "boolean" &&
  typeof v.repeat === "boolean";

interface Props {
  dialogues: Dialogue[];
  /** Dialogue to open first (from "Nghe hội thoại bài n"). */
  focusId?: string | null;
}

/** Listen to the lesson dialogues one after another, like a playlist. */
const ListenView: React.FC<Props> = ({ dialogues, focusId }) => {
  const [prefs, setPrefs] = useSavedState<ListenPrefs>(
    "grammar:listen",
    () => ({ id: dialogues[0]?.id ?? "", speed: "0.9", hideText: false, showMeaning: false, autoNext: true, repeat: false }),
    isListenPrefs,
  );
  const [study, setStudy] = useGrammarStudy();
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(-1);
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set());
  const [meaningToggled, setMeaningToggled] = useState<Set<number>>(() => new Set());
  const speech = canSpeak();

  const found = dialogues.findIndex((d) => d.id === prefs.id);
  const index = found >= 0 ? found : 0;
  const dialogue = dialogues[index];

  // Jump to the dialogue asked for from a grammar postcard.
  const lastFocus = useRef<string | null>(null);
  useEffect(() => {
    if (focusId && focusId !== lastFocus.current && dialogues.some((d) => d.id === focusId)) {
      lastFocus.current = focusId;
      stopSpeaking();
      setPrefs((p) => ({ ...p, id: focusId }));
    }
  }, [focusId, dialogues, setPrefs]);

  // Options are read through a ref when a reading ends, so the latest choice applies.
  const latest = useRef({ prefs, index, dialogues });
  useEffect(() => {
    latest.current = { prefs, index, dialogues };
  });

  const reset = () => {
    setActive(-1);
    setRevealed(new Set());
    setMeaningToggled(new Set());
  };

  const play = (target: Dialogue, from = 0) => {
    if (!target) return;
    setPlaying(true);
    speakLines(spoken(target, from), {
      rate: Number(latest.current.prefs.speed),
      onLine: (i) => {
        setActive(i);
        setRevealed((r) => new Set(r).add(i));
      },
      onEnd: (completed) => {
        setActive(-1);
        if (!completed) {
          setPlaying(false);
          return;
        }
        if (!isMixedDialogue(target.id)) setStudy((s) => ({ ...s, listened: { ...s.listened, [target.id]: today() } }));
        const { prefs: p, index: at, dialogues: list } = latest.current;
        if (p.repeat) {
          window.setTimeout(() => play(target), 900);
        } else if (p.autoNext && at < list.length - 1) {
          const next = list[at + 1];
          setPrefs((x) => ({ ...x, id: next.id }));
          reset();
          window.setTimeout(() => play(next), 1200);
        } else {
          setPlaying(false);
        }
      },
    });
  };

  const stop = () => {
    stopSpeaking();
    setPlaying(false);
    setActive(-1);
  };

  const select = (i: number) => {
    const target = dialogues[(i + dialogues.length) % dialogues.length];
    const wasPlaying = playing;
    stopSpeaking();
    setPrefs((p) => ({ ...p, id: target.id }));
    reset();
    if (wasPlaying) window.setTimeout(() => play(target), 200);
    else setPlaying(false);
  };

  useEffect(() => () => stopSpeaking(), []);

  // Space plays or pauses, ← → change the dialogue.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === " " && !t?.closest("button")) {
        e.preventDefault();
        if (playing) stop();
        else play(dialogue);
      } else if (e.key === "ArrowRight") select(index + 1);
      else if (e.key === "ArrowLeft") select(index - 1);
    };
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  if (!dialogue) return null;
  const [nameA, nameB] = dialogue.cast;
  const listenedCount = dialogues.filter((d) => study.listened[d.id]).length;
  const lessonDialogues = dialogues.filter((d) => !isMixedDialogue(d.id)).length;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0 space-y-3">
        {/* Player */}
        <Panel className="overflow-hidden p-0">
          <div className="flex items-center gap-3 bg-gradient-to-r from-brand to-indigo-500 px-4 py-3 text-white">
            <div className="min-w-0 flex-1">
              <p className="text-xs opacity-85">
                {isMixedDialogue(dialogue.id) ? "Tự tạo từ các bài đã chọn" : `Bài ${dialogue.lesson} · ${lessonOf(dialogue.lesson)?.title}`} · Đoạn {index + 1}/
                {dialogues.length}
              </p>
              <h2 className="truncate text-lg font-bold">{dialogue.title}</h2>
            </div>
            {study.listened[dialogue.id] && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-xs">
                <CheckCircle2 className="size-3.5" /> Đã nghe
              </span>
            )}
          </div>

          <div className="flex items-center justify-center gap-3 px-4 py-4">
            <Button tone="ghost" className="!size-11 !p-0 rounded-full" onClick={() => select(index - 1)} aria-label="Đoạn trước (←)">
              <SkipBack className="size-5" />
            </Button>
            <button
              type="button"
              onClick={() => (playing ? stop() : play(dialogue))}
              disabled={!speech}
              aria-label={playing ? "Dừng (Space)" : "Phát hội thoại (Space)"}
              className={cx(
                "grid size-16 place-items-center rounded-full bg-brand text-white shadow-card transition hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-40",
                playing && "animate-pulse",
              )}
            >
              {playing ? <Pause className="size-7" /> : <Play className="ml-1 size-7" />}
            </button>
            <Button tone="ghost" className="!size-11 !p-0 rounded-full" onClick={() => select(index + 1)} aria-label="Đoạn sau (→)">
              <SkipForward className="size-5" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-line px-3 py-3">
            <Segmented
              label="Tốc độ"
              value={prefs.speed}
              onChange={(speed) => setPrefs((p) => ({ ...p, speed }))}
              options={SPEEDS.map((s) => ({ value: s.value, label: s.label }))}
            />
            <Toggle on={prefs.hideText} onChange={(hideText) => { setPrefs((p) => ({ ...p, hideText })); setRevealed(new Set()); }} title="Che chữ Nhật, nghe xong câu nào câu đó hiện">
              <EyeOff className="size-3.5" /> Che chữ
            </Toggle>
            <Toggle on={prefs.showMeaning} onChange={(showMeaning) => { setPrefs((p) => ({ ...p, showMeaning })); setMeaningToggled(new Set()); }}>
              <Languages className="size-3.5" /> Nghĩa
            </Toggle>
            <Toggle on={prefs.autoNext} onChange={(autoNext) => setPrefs((p) => ({ ...p, autoNext }))} title="Nghe xong tự chuyển sang đoạn tiếp theo">
              <ListMusic className="size-3.5" /> Tự chuyển
            </Toggle>
            <Toggle on={prefs.repeat} onChange={(repeat) => setPrefs((p) => ({ ...p, repeat }))} title="Lặp lại đoạn này">
              <Repeat className="size-3.5" /> Lặp lại
            </Toggle>
          </div>
        </Panel>

        {/* Transcript */}
        <Panel key={dialogue.id} className="space-y-1 p-3 sm:p-4 animate-fade-up">
          {dialogue.lines.map((line, i) => {
            const right = line.who === "B";
            const hidden = prefs.hideText && !revealed.has(i);
            const meaning = prefs.showMeaning !== meaningToggled.has(i);
            return (
              <div
                key={i}
                className={cx(
                  "flex gap-2.5 rounded-2xl p-2 transition-colors",
                  right && "flex-row-reverse",
                  active === i && "bg-brand-soft",
                )}
              >
                <Avatar who={line.who} name={line.who === "A" ? nameA : nameB} />
                <div className={cx("min-w-0 max-w-[85%]", right && "text-right")}>
                  <p className="mb-0.5 font-jp text-xs text-muted">{line.who === "A" ? nameA : nameB}</p>
                  <button
                    type="button"
                    onClick={() => play(dialogue, i)}
                    title="Nghe từ câu này"
                    className={cx(
                      "inline-block rounded-2xl px-3.5 py-2 text-left font-card text-lg leading-relaxed transition cursor-pointer sm:text-xl",
                      right ? "rounded-tr-sm bg-sky-500/10 dark:bg-sky-400/15" : "rounded-tl-sm bg-orange-500/10 dark:bg-orange-400/15",
                      hidden && "select-none blur-[6px]",
                    )}
                  >
                    <MarkedText source={line.ja} />
                  </button>
                  <div className={cx("mt-1 flex items-center gap-1.5 text-sm", right && "justify-end")}>
                    <button
                      type="button"
                      onClick={() =>
                        setMeaningToggled((s) => {
                          const n = new Set(s);
                          if (n.has(i)) n.delete(i);
                          else n.add(i);
                          return n;
                        })
                      }
                      className="text-muted cursor-pointer hover:text-brand"
                    >
                      {meaning ? <span className="animate-fade-in">{line.vi}</span> : <span className="italic">Xem nghĩa</span>}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </Panel>
        {!speech && <p className="text-center text-sm text-muted">Trình duyệt này không đọc được tiếng Nhật, bạn vẫn đọc được hội thoại và nghĩa.</p>}
        <p className="hidden text-center text-xs text-muted sm:block">Space phát / dừng · ← → đổi đoạn · bấm vào một câu để nghe từ câu đó.</p>
      </div>

      {/* Playlist */}
      <Panel className="h-fit p-2 lg:sticky lg:top-6">
        <div className="flex items-center justify-between px-2 py-1.5">
          <span className="text-sm font-semibold">Danh sách</span>
          <Badge tone="good">
            <Volume2 className="size-3" /> {listenedCount}/{lessonDialogues} đã nghe
          </Badge>
        </div>
        <ol className="max-h-72 space-y-0.5 overflow-y-auto scrollbar-thin lg:max-h-[60vh]">
          {dialogues.map((d, i) => (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => select(i)}
                aria-current={i === index ? "true" : undefined}
                className={cx(
                  "flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm transition cursor-pointer",
                  i === index ? "bg-brand-soft text-brand" : "hover:bg-surface-2",
                )}
              >
                {isMixedDialogue(d.id) ? (
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand text-white" title="Hội thoại tự tạo">
                    <Shuffle className="size-3.5" />
                  </span>
                ) : (
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface-2 text-xs font-semibold text-muted">{d.lesson}</span>
                )}
                <span className="min-w-0 flex-1 truncate">{d.title}</span>
                {study.listened[d.id] && <CheckCircle2 className="size-4 shrink-0 text-good" aria-label="Đã nghe" />}
              </button>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
};

export default ListenView;
