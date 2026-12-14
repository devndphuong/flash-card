"use client";
import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  EyeOff,
  Languages,
  Layers,
  ListMusic,
  MapPin,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  Rewind,
  FastForward,
  SkipBack,
  SkipForward,
  Star,
  Volume2,
} from "lucide-react";
import type { Dialogue } from "@/data/grammar";
import type { ConvoLine } from "@/lib/convo/types";
import { isSaved } from "@/lib/convo/store";
import { lessonOf, isMixedDialogue, sayText } from "@/lib/grammar";
import { isRecord } from "@/lib/storage";
import { canSpeak, speakLines, stopSpeaking } from "@/lib/speech";
import { today } from "@/lib/srs";
import { useConvoStore, useGrammarStudy, useSavedState } from "../common/hooks";
import { Badge, Button, Panel, Segmented, cx } from "../common/ui";
import ConvoDetails from "./ConvoDetails";
import { Avatar, MarkedText, type Speed, SPEEDS, Toggle, isConvo, isSpeed, speakerName, spoken } from "./shared";

interface ListenPrefs {
  id: string;
  speed: Speed;
  hideText: boolean;
  showMeaning: boolean;
  autoNext: boolean;
  repeat: boolean;
  furigana: boolean;
  /** Listen three times: without text, with text, with meaning. */
  passes: boolean;
}

const DEFAULT_PREFS: Omit<ListenPrefs, "id"> = {
  speed: "0.9",
  hideText: false,
  showMeaning: false,
  autoNext: true,
  repeat: false,
  furigana: true,
  passes: false,
};

const isListenPrefs = (v: unknown): v is ListenPrefs =>
  isRecord(v) &&
  typeof v.id === "string" &&
  isSpeed(v.speed) &&
  typeof v.hideText === "boolean" &&
  typeof v.showMeaning === "boolean" &&
  typeof v.autoNext === "boolean" &&
  typeof v.repeat === "boolean" &&
  (v.furigana === undefined || typeof v.furigana === "boolean") &&
  (v.passes === undefined || typeof v.passes === "boolean");


const PASS_LABEL = ["", "Lượt 1/3: chỉ nghe", "Lượt 2/3: nghe và nhìn chữ", "Lượt 3/3: nghe, nhìn chữ và nghĩa"];

interface Props {
  dialogues: Dialogue[];
  /** Dialogue to open first (from "Nghe hội thoại bài n" or a new conversation). */
  focusId?: string | null;
  /** Opens the practice of a generated conversation. */
  onPractice?: (id: string) => void;
}

/** Listen to conversations one after another, like a playlist. */
const ListenView: React.FC<Props> = ({ dialogues, focusId, onPractice }) => {
  const [stored, setPrefs] = useSavedState<ListenPrefs>("grammar:listen", () => ({ id: dialogues[0]?.id ?? "", ...DEFAULT_PREFS }), isListenPrefs);
  const prefs: ListenPrefs = { ...DEFAULT_PREFS, ...stored };
  const [study, setStudy] = useGrammarStudy();
  const [convos] = useConvoStore();
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(-1);
  /** Line the player is at: where Pause stopped, where Play goes on from. -1 at the start. */
  const [position, setPosition] = useState(-1);
  /** Line read over and over, or -1. */
  const [looping, setLooping] = useState(-1);
  /** 1–3 while listening in three passes, 0 otherwise. */
  const [pass, setPass] = useState(0);
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set());
  const [meaningToggled, setMeaningToggled] = useState<Set<number>>(() => new Set());
  const loopTimer = useRef<number | undefined>(undefined);
  const speech = canSpeak();

  const found = dialogues.findIndex((d) => d.id === prefs.id);
  const index = found >= 0 ? found : 0;
  const dialogue = dialogues[index];

  // Jump to the dialogue asked for.
  const lastFocus = useRef<string | null>(null);
  useEffect(() => {
    if (focusId && focusId !== lastFocus.current && dialogues.some((d) => d.id === focusId)) {
      lastFocus.current = focusId;
      stopSpeaking();
      window.clearTimeout(loopTimer.current);
      setPrefs((p) => ({ ...p, id: focusId }));
      // The reading that was interrupted reports nothing, so reset the player here.
      window.setTimeout(() => {
        setPlaying(false);
        setLooping(-1);
        setPass(0);
        setActive(-1);
        setPosition(-1);
        setRevealed(new Set());
      }, 0);
    }
  }, [focusId, dialogues, setPrefs]);

  // Options are read through a ref when a reading ends, so the latest choice applies.
  const latest = useRef({ prefs, index, dialogues, pass });
  useEffect(() => {
    latest.current = { prefs, index, dialogues, pass };
  });

  const reset = () => {
    setActive(-1);
    setPosition(-1);
    setRevealed(new Set());
    setMeaningToggled(new Set());
  };

  const play = (target: Dialogue, from = 0, passNo = 0) => {
    if (!target) return;
    window.clearTimeout(loopTimer.current);
    setLooping(-1);
    setPlaying(true);
    setPass(passNo);
    speakLines(spoken(target, from), {
      rate: Number(latest.current.prefs.speed),
      onLine: (i) => {
        setActive(i);
        setPosition(i);
        setRevealed((r) => new Set(r).add(i));
      },
      onEnd: (completed) => {
        setActive(-1);
        if (completed) setPosition(-1);
        if (!completed) {
          setPlaying(false);
          setPass(0);
          return;
        }
        if (passNo > 0 && passNo < 3) {
          window.setTimeout(() => play(target, 0, passNo + 1), 1400);
          return;
        }
        setPass(0);
        if (!isMixedDialogue(target.id)) setStudy((s) => ({ ...s, listened: { ...s.listened, [target.id]: today() } }));
        const { prefs: p, index: at, dialogues: list } = latest.current;
        if (p.repeat) {
          window.setTimeout(() => play(target, 0, p.passes ? 1 : 0), 900);
        } else if (p.autoNext && at < list.length - 1) {
          const next = list[at + 1];
          setPrefs((x) => ({ ...x, id: next.id }));
          reset();
          window.setTimeout(() => play(next, 0, p.passes ? 1 : 0), 1200);
        } else {
          setPlaying(false);
        }
      },
    });
  };

  /** Plays from where it was paused, or from the start. */
  const resume = () => {
    if (position >= 0 && position < dialogue.lines.length) play(dialogue, position);
    else play(dialogue, 0, prefs.passes ? 1 : 0);
  };

  /** Like the skip buttons of a video: reads the line before or after the current one, and goes on from there. */
  const jump = (delta: -1 | 1) => {
    if (!dialogue) return;
    const at = active >= 0 ? active : position;
    const target = at < 0 ? 0 : Math.min(Math.max(at + delta, 0), dialogue.lines.length - 1);
    play(dialogue, target);
  };

  /** Pauses: the next Play goes on from the line that was being read. */
  const stop = () => {
    stopSpeaking();
    window.clearTimeout(loopTimer.current);
    setPlaying(false);
    setLooping(-1);
    setPass(0);
    setActive(-1);
  };

  /** Reads one line; with `loop`, again and again with a pause until stopped. */
  const playLine = (i: number, loop = false) => {
    if (!dialogue) return;
    stopSpeaking();
    window.clearTimeout(loopTimer.current);
    setPlaying(false);
    setPass(0);
    setLooping(loop ? i : -1);
    const line = dialogue.lines[i];
    const say = () =>
      speakLines([{ text: sayText(line.ja), who: line.who }], {
        rate: Number(latest.current.prefs.speed),
        onLine: () => {
          setActive(i);
          setPosition(i);
          setRevealed((r) => new Set(r).add(i));
        },
        onEnd: (completed) => {
          if (loop && completed) {
            loopTimer.current = window.setTimeout(say, 1200);
          } else {
            setActive(-1);
            if (loop) setLooping(-1);
          }
        },
      });
    say();
  };

  const select = (i: number) => {
    const target = dialogues[(i + dialogues.length) % dialogues.length];
    const wasPlaying = playing;
    stop();
    setPrefs((p) => ({ ...p, id: target.id }));
    reset();
    if (wasPlaying) window.setTimeout(() => play(target, 0, prefs.passes ? 1 : 0), 200);
  };

  useEffect(
    () => () => {
      window.clearTimeout(loopTimer.current);
      stopSpeaking();
    },
    [],
  );

  // Space plays or pauses, ← → change the dialogue.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === " " && !t?.closest("button")) {
        e.preventDefault();
        if (playing || looping >= 0) stop();
        else resume();
      } else if (e.shiftKey && e.key === "ArrowRight") jump(1);
      else if (e.shiftKey && e.key === "ArrowLeft") jump(-1);
      else if (e.key === "ArrowRight") select(index + 1);
      else if (e.key === "ArrowLeft") select(index - 1);
    };
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  if (!dialogue) return null;
  const convo = isConvo(dialogue) ? dialogue : null;
  const listenedCount = dialogues.filter((d) => study.listened[d.id]).length;
  const lessonDialogues = dialogues.filter((d) => !isMixedDialogue(d.id)).length;
  const hideText = pass === 1 ? true : pass >= 2 ? false : prefs.hideText;
  const showMeaning = pass === 3 ? true : pass > 0 ? false : prefs.showMeaning;
  const busy = playing || looping >= 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0 space-y-3">
        {/* Player */}
        <Panel className="overflow-hidden p-0">
          <div className="flex items-center gap-3 bg-gradient-to-r from-brand to-indigo-500 px-4 py-3 text-white">
            <div className="min-w-0 flex-1">
              <p className="text-xs opacity-85">
                {convo
                  ? `Tự tạo · bài ${convo.lessons.join(", ")} · ${convo.lines.length} câu`
                  : isMixedDialogue(dialogue.id)
                    ? "Tự tạo từ các bài đã chọn"
                    : `Bài ${dialogue.lesson} · ${lessonOf(dialogue.lesson)?.title}`}{" "}
                · Đoạn {index + 1}/{dialogues.length}
              </p>
              <h2 className="truncate text-lg font-bold">{dialogue.title}</h2>
            </div>
            {study.listened[dialogue.id] && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-xs">
                <CheckCircle2 className="size-3.5" /> Đã nghe
              </span>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 px-2 pt-4 sm:gap-3">
            <Button tone="ghost" className="!size-10 !p-0 rounded-full" onClick={() => select(index - 1)} aria-label="Đoạn trước (←)" title="Đoạn trước (←)">
              <SkipBack className="size-5" />
            </Button>
            <Button
              tone="secondary"
              className="!size-12 !p-0 rounded-full"
              onClick={() => jump(-1)}
              disabled={!speech}
              aria-label="Đọc lại câu trước (Shift + ←)"
              title="Đọc lại câu trước (Shift + ←)"
            >
              <Rewind className="size-5" />
            </Button>
            <button
              type="button"
              onClick={() => (busy ? stop() : resume())}
              disabled={!speech}
              aria-label={busy ? "Tạm dừng (Space)" : position >= 0 ? "Phát tiếp (Space)" : "Phát hội thoại (Space)"}
              title={busy ? "Tạm dừng" : position >= 0 ? `Phát tiếp từ câu ${position + 1}` : "Phát từ đầu"}
              className={cx(
                "grid size-16 place-items-center rounded-full bg-brand text-white shadow-card transition hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-40",
                busy && "animate-pulse",
              )}
            >
              {busy ? <Pause className="size-7" /> : <Play className="ml-1 size-7" />}
            </button>
            <Button
              tone="secondary"
              className="!size-12 !p-0 rounded-full"
              onClick={() => jump(1)}
              disabled={!speech}
              aria-label="Đọc câu tiếp theo (Shift + →)"
              title="Đọc câu tiếp theo (Shift + →)"
            >
              <FastForward className="size-5" />
            </Button>
            <Button tone="ghost" className="!size-10 !p-0 rounded-full" onClick={() => select(index + 1)} aria-label="Đoạn sau (→)" title="Đoạn sau (→)">
              <SkipForward className="size-5" />
            </Button>
          </div>
          <div className="flex items-center justify-center gap-2 px-4 pb-4 pt-2 text-xs text-muted">
            <span className="tabular-nums">
              {active >= 0
                ? `Đang đọc câu ${active + 1}/${dialogue.lines.length}`
                : position >= 0
                  ? `Tạm dừng ở câu ${position + 1}/${dialogue.lines.length}`
                  : `${dialogue.lines.length} câu`}
            </span>
            {!busy && position >= 0 && (
              <button type="button" onClick={() => setPosition(-1)} className="font-medium text-brand cursor-pointer hover:underline">
                Về đầu
              </button>
            )}
          </div>
          {pass > 0 && <p className="-mt-2 pb-3 text-center text-sm font-semibold text-brand animate-fade-in">{PASS_LABEL[pass]}</p>}

          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-line px-3 py-3">
            <Segmented
              label="Tốc độ"
              value={prefs.speed}
              onChange={(speed) => setPrefs((p) => ({ ...p, speed }))}
              options={SPEEDS.map((s) => ({ value: s.value, label: s.label }))}
            />
            <Toggle
              on={prefs.passes}
              onChange={(passes) => setPrefs((p) => ({ ...p, passes }))}
              title="Nghe 3 lượt: lượt 1 chỉ nghe, lượt 2 nhìn chữ, lượt 3 xem cả nghĩa"
            >
              <Layers className="size-3.5" /> Nghe 3 lượt
            </Toggle>
            <Toggle on={prefs.furigana} onChange={(furigana) => setPrefs((p) => ({ ...p, furigana }))} title="Hiện cách đọc trên chữ Hán">
              <span className="font-jp text-[11px] leading-none">あ</span> Furigana
            </Toggle>
            <Toggle
              on={prefs.hideText}
              onChange={(hideText) => {
                setPrefs((p) => ({ ...p, hideText }));
                setRevealed(new Set());
              }}
              title="Che chữ Nhật, nghe xong câu nào câu đó hiện"
            >
              <EyeOff className="size-3.5" /> Che chữ
            </Toggle>
            <Toggle
              on={prefs.showMeaning}
              onChange={(showMeaning) => {
                setPrefs((p) => ({ ...p, showMeaning }));
                setMeaningToggled(new Set());
              }}
            >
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
            const hidden = hideText && !revealed.has(i);
            const meaning = showMeaning !== meaningToggled.has(i);
            const name = speakerName(dialogue, line);
            const scene = convo ? (line as ConvoLine).scene : -1;
            const sceneStart = convo && (i === 0 || (dialogue.lines[i - 1] as ConvoLine).scene !== scene);
            return (
              <React.Fragment key={i}>
                {sceneStart && convo.scenes[scene] && (
                  <div className={cx("flex items-start gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm", i > 0 && "mt-3")}>
                    <MapPin className="mt-0.5 size-4 shrink-0 text-brand" />
                    <p className="min-w-0">
                      <span className="font-semibold">
                        {convo.scenes.length > 1 && `Cảnh ${scene + 1}: `}
                        {convo.scenes[scene].title}
                      </span>
                      <span className="block text-muted">{convo.scenes[scene].setting}</span>
                    </p>
                  </div>
                )}
                <div
                  className={cx(
                    "group flex gap-2.5 rounded-2xl p-2 transition-colors",
                    right && "flex-row-reverse",
                    active === i ? "bg-brand-soft" : !busy && position === i && "ring-2 ring-brand/40",
                  )}
                >
                  <Avatar who={line.who} name={name} />
                  <div className={cx("min-w-0 max-w-[85%]", right && "text-right")}>
                    <p className="mb-0.5 font-jp text-xs text-muted">{name}</p>
                    <button
                      type="button"
                      onClick={() => play(dialogue, i)}
                      title="Nghe từ câu này đến hết"
                      className={cx(
                        "inline-block rounded-2xl px-3.5 py-2 text-left font-card text-lg leading-loose transition cursor-pointer sm:text-xl",
                        right ? "rounded-tr-sm bg-sky-500/10 dark:bg-sky-400/15" : "rounded-tl-sm bg-orange-500/10 dark:bg-orange-400/15",
                        hidden && "select-none blur-[6px]",
                      )}
                    >
                      <MarkedText source={line.ja} furigana={prefs.furigana} />
                    </button>
                    <div className={cx("mt-1 flex flex-wrap items-center gap-1 text-sm", right && "flex-row-reverse")}>
                      {speech && (
                        <>
                          <button
                            type="button"
                            onClick={() => playLine(i)}
                            aria-label="Nghe riêng câu này"
                            title="Nghe riêng câu này"
                            className="grid size-7 place-items-center rounded-full text-muted transition cursor-pointer hover:bg-surface-2 hover:text-brand"
                          >
                            <Volume2 className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => (looping === i ? stop() : playLine(i, true))}
                            aria-pressed={looping === i}
                            aria-label="Lặp câu này"
                            title="Lặp câu này nhiều lần"
                            className={cx(
                              "grid size-7 place-items-center rounded-full transition cursor-pointer hover:bg-surface-2",
                              looping === i ? "bg-brand-soft text-brand" : "text-muted hover:text-brand",
                            )}
                          >
                            <Repeat1 className="size-4" />
                          </button>
                        </>
                      )}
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
                        className="px-1 text-muted cursor-pointer hover:text-brand"
                      >
                        {meaning ? <span className="animate-fade-in">{line.vi}</span> : <span className="italic">Xem nghĩa</span>}
                      </button>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </Panel>
        {!speech && <p className="text-center text-sm text-muted">Trình duyệt này không đọc được tiếng Nhật, bạn vẫn đọc được hội thoại và nghĩa.</p>}
        <p className="hidden text-center text-xs text-muted sm:block">
          Space phát / tạm dừng · Shift + ← → câu trước / sau · ← → đổi đoạn · bấm vào một câu để nghe từ câu đó · <Repeat1 className="inline size-3" /> lặp một câu.
        </p>
        {convo && <ConvoDetails convo={convo} furigana={prefs.furigana} onPractice={onPractice ? () => onPractice(convo.id) : undefined} />}
      </div>

      {/* Playlist */}
      <Panel className="h-fit p-2 lg:sticky lg:top-6">
        <div className="flex items-center justify-between px-2 py-1.5">
          <span className="text-sm font-semibold">Danh sách</span>
          <Badge tone="good">
            <Volume2 className="size-3" /> {listenedCount}/{lessonDialogues} bài đã nghe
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
                  <span
                    className={cx(
                      "grid size-7 shrink-0 place-items-center rounded-lg text-white",
                      isSaved(convos, d.id) ? "bg-amber-500" : "bg-brand",
                    )}
                    title={isSaved(convos, d.id) ? "Đoạn đã lưu" : "Hội thoại tự tạo"}
                  >
                    {isSaved(convos, d.id) ? <Star className="size-3.5 fill-current" /> : <Shuffle className="size-3.5" />}
                  </span>
                ) : (
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface-2 text-xs font-semibold text-muted">{d.lesson}</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{d.title}</span>
                  {isConvo(d) && (
                    <span className="block truncate text-xs text-muted">
                      Bài {d.lessons.join(", ")} · {d.lines.length} câu
                    </span>
                  )}
                </span>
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
