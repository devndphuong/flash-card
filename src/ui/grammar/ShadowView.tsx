"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, CircleStop, Ear, MessageCircle, PartyPopper, Play, RotateCcw, SkipBack, SkipForward, Volume2, Zap } from "lucide-react";
import type { Dialogue } from "@/data/grammar";
import { estimateSpeechMs, isMixedDialogue, lessonOf, plainText } from "@/lib/grammar";
import { isRecord } from "@/lib/storage";
import { canSpeak, speakLines, stopSpeaking } from "@/lib/speech";
import { today } from "@/lib/srs";
import { useGrammarStudy, useSavedState } from "../common/hooks";
import { Button, Panel, Segmented, cx } from "../common/ui";
import { Avatar, MarkedText, PITCH, type Speed, SPEEDS, Toggle, isSpeed } from "./shared";

interface ShadowPrefs {
  id: string;
  line: number;
  speed: Speed;
  auto: boolean;
  hideText: boolean;
}

const isShadowPrefs = (v: unknown): v is ShadowPrefs =>
  isRecord(v) &&
  typeof v.id === "string" &&
  Number.isInteger(v.line) &&
  isSpeed(v.speed) &&
  typeof v.auto === "boolean" &&
  typeof v.hideText === "boolean";

type Phase = "idle" | "listening" | "turn" | "after" | "finished";

interface Props {
  dialogues: Dialogue[];
  /** Dialogue to open, e.g. a newly generated one. */
  focusId?: string | null;
}

/** Shadowing: hear a line, then repeat it to yourself in the pause that follows. */
const ShadowView: React.FC<Props> = ({ dialogues, focusId }) => {
  const [prefs, setPrefs] = useSavedState<ShadowPrefs>(
    "grammar:shadow",
    () => ({ id: dialogues[0]?.id ?? "", line: 0, speed: "0.9", auto: true, hideText: false }),
    isShadowPrefs,
  );
  const [, setStudy] = useGrammarStudy();
  const [phase, setPhase] = useState<Phase>("idle");
  const [turnMs, setTurnMs] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const speech = canSpeak();

  const lastFocus = useRef<string | null>(null);
  useEffect(() => {
    if (focusId && focusId !== lastFocus.current && dialogues.some((d) => d.id === focusId)) {
      lastFocus.current = focusId;
      stopSpeaking();
      setPrefs((p) => ({ ...p, id: focusId, line: 0 }));
    }
  }, [focusId, dialogues, setPrefs]);

  const found = dialogues.findIndex((d) => d.id === prefs.id);
  const dIndex = found >= 0 ? found : 0;
  const dialogue = dialogues[dIndex];
  const lineIndex = dialogue ? Math.min(Math.max(prefs.line, 0), dialogue.lines.length - 1) : 0;
  const line = dialogue?.lines[lineIndex];

  const latest = useRef({ prefs, dialogue, lineIndex });
  useEffect(() => {
    latest.current = { prefs, dialogue, lineIndex };
  });
  // The next line is started from a timer, through this ref.
  const runNext = useRef<(at: number) => void>(() => {});

  const halt = useCallback(() => {
    window.clearTimeout(timer.current);
    stopSpeaking();
  }, []);

  const runLine = useCallback(
    (at: number) => {
      const { prefs: p, dialogue: d } = latest.current;
      if (!d) return;
      halt();
      const target = d.lines[at];
      setPrefs((x) => ({ ...x, line: at }));
      setPhase("listening");
      speakLines([{ text: plainText(target.ja), pitch: PITCH[target.who] }], {
        rate: Number(p.speed),
        onEnd: (completed) => {
          if (!completed) {
            setPhase("idle");
            return;
          }
          // The learner's turn: about as long as the line took, plus a little to breathe.
          const ms = Math.round(estimateSpeechMs(target.ja, Number(p.speed)) * 1.25 + 700);
          setTurnMs(ms);
          setPhase("turn");
          timer.current = window.setTimeout(() => {
            const now = latest.current;
            const last = at >= now.dialogue!.lines.length - 1;
            if (last) {
              setPhase("finished");
              const id = now.dialogue!.id;
              if (!isMixedDialogue(id)) setStudy((s) => ({ ...s, shadowed: { ...s.shadowed, [id]: today() } }));
            } else if (now.prefs.auto) {
              timer.current = window.setTimeout(() => runNext.current(at + 1), 350);
            } else {
              setPhase("after");
            }
          }, ms);
        },
      });
    },
    [halt, setPrefs, setStudy],
  );
  useEffect(() => {
    runNext.current = runLine;
  }, [runLine]);

  const stopAll = () => {
    halt();
    setPhase("idle");
  };

  const selectDialogue = (i: number) => {
    halt();
    const target = dialogues[(i + dialogues.length) % dialogues.length];
    setPrefs((p) => ({ ...p, id: target.id, line: 0 }));
    setPhase("idle");
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);
  const start = () => {
    runLine(phase === "after" ? Math.min(lineIndex + 1, dialogue.lines.length - 1) : lineIndex);
  };
  const jumpTo = (i: number) => {
    if (busy) return runLine(i);
    halt();
    setPrefs((p) => ({ ...p, line: i }));
    setPhase("idle");
  };

  const busy = phase === "listening" || phase === "turn";
  if (!dialogue || !line) return null;
  const [nameA, nameB] = dialogue.cast;
  const hidden = prefs.hideText && phase !== "turn" && phase !== "after" && phase !== "finished";
  const previous = lineIndex > 0 ? dialogue.lines[lineIndex - 1] : null;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Panel className="flex flex-wrap items-center gap-2 p-3">
        <Button size="sm" tone="ghost" onClick={() => selectDialogue(dIndex - 1)} aria-label="Đoạn trước">
          <SkipBack className="size-4" />
        </Button>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-sm font-semibold">{dialogue.title}</p>
          <p className="text-xs text-muted">
            {isMixedDialogue(dialogue.id) ? "Tự tạo từ các bài đã chọn" : `Bài ${dialogue.lesson} · ${lessonOf(dialogue.lesson)?.title}`} · Đoạn {dIndex + 1}/
            {dialogues.length}
          </p>
        </div>
        <Button size="sm" tone="ghost" onClick={() => selectDialogue(dIndex + 1)} aria-label="Đoạn sau">
          <SkipForward className="size-4" />
        </Button>
      </Panel>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Segmented label="Tốc độ" value={prefs.speed} onChange={(speed) => setPrefs((p) => ({ ...p, speed }))} options={SPEEDS.map((s) => ({ value: s.value, label: s.label }))} />
        <Toggle on={prefs.auto} onChange={(auto) => setPrefs((p) => ({ ...p, auto }))} title="Tự chuyển câu sau khi hết lượt của bạn">
          <Zap className="size-3.5" /> Tự động
        </Toggle>
        <Toggle on={prefs.hideText} onChange={(hideText) => setPrefs((p) => ({ ...p, hideText }))} title="Chỉ hiện chữ khi đến lượt bạn nói">
          <Ear className="size-3.5" /> Nghe trước, xem sau
        </Toggle>
      </div>

      {/* Line steps */}
      <div className="flex justify-center gap-1.5" aria-label={`Câu ${lineIndex + 1}/${dialogue.lines.length}`}>
        {dialogue.lines.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => jumpTo(i)}
            aria-label={`Câu ${i + 1}`}
            className={cx(
              "h-2 rounded-full transition-all cursor-pointer",
              i === lineIndex ? "w-8 bg-brand" : i < lineIndex || phase === "finished" ? "w-2 bg-good" : "w-2 bg-line",
            )}
          />
        ))}
      </div>

      {phase === "finished" ? (
        <Panel className="space-y-4 p-6 text-center animate-card-in">
          <PartyPopper className="mx-auto size-12 text-brand" />
          <div>
            <h3 className="text-xl font-bold">Hoàn thành đoạn hội thoại!</h3>
            <p className="text-sm text-muted">Bạn đã nhẩm theo {dialogue.lines.length} câu. Thử lại nhanh hơn hoặc che chữ để nhớ sâu hơn.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button tone="secondary" onClick={() => runLine(0)}>
              <RotateCcw className="size-4" /> Làm lại
            </Button>
            <Button tone="primary" onClick={() => selectDialogue(dIndex + 1)}>
              Đoạn tiếp theo <ArrowRight className="size-4" />
            </Button>
          </div>
        </Panel>
      ) : (
        <Panel key={`${dialogue.id}-${lineIndex}`} className="relative overflow-hidden p-5 sm:p-8 animate-card-in">
          {previous && (
            <p className="mb-4 flex items-center gap-2 truncate rounded-xl bg-surface-2 px-3 py-2 text-sm text-muted">
              <MessageCircle className="size-4 shrink-0" />
              <span className="shrink-0">{previous.who === "A" ? nameA : nameB}:</span>
              <span className="truncate font-jp">{plainText(previous.ja)}</span>
            </p>
          )}
          <div className="flex items-center gap-3">
            <Avatar who={line.who} name={line.who === "A" ? nameA : nameB} />
            <span className="font-jp text-sm text-muted">{line.who === "A" ? nameA : nameB}</span>
            <span className="ml-auto text-sm text-muted">
              Câu {lineIndex + 1}/{dialogue.lines.length}
            </span>
          </div>

          <p className={cx("mt-5 text-center font-card text-2xl leading-relaxed transition sm:text-4xl", hidden && "select-none blur-md")}>
            <MarkedText source={line.ja} />
          </p>
          <button
            type="button"
            onClick={() => setShowMeaning((s) => !s)}
            className="mx-auto mt-3 block text-center text-sm text-muted cursor-pointer hover:text-brand"
          >
            {showMeaning ? line.vi : <span className="italic">Xem nghĩa</span>}
          </button>

          <div className="mt-6 min-h-16">
            {phase === "listening" && (
              <p className="flex items-center justify-center gap-2 font-semibold text-brand animate-fade-in">
                <Volume2 className="size-5 animate-pulse" /> Nghe kỹ…
              </p>
            )}
            {phase === "turn" && (
              <div className="space-y-2 animate-fade-in">
                <p className="flex items-center justify-center gap-2 font-semibold text-good">
                  <MessageCircle className="size-5 animate-pulse" /> Đến lượt bạn, nhẩm theo!
                </p>
                <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <div key={`${lineIndex}-${turnMs}`} className="shadow-countdown h-full rounded-full bg-good" style={{ animationDuration: `${turnMs}ms` }} />
                </div>
              </div>
            )}
            {(phase === "idle" || phase === "after") && (
              <div className="flex flex-wrap justify-center gap-2">
                {phase === "after" && (
                  <Button tone="secondary" onClick={() => runLine(lineIndex)}>
                    <RotateCcw className="size-4" /> Nhẩm lại câu này
                  </Button>
                )}
              </div>
            )}
          </div>
        </Panel>
      )}

      {phase !== "finished" && (
        <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-10 -mx-1 flex justify-center gap-2 rounded-2xl bg-bg/90 p-1 backdrop-blur md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
          {busy ? (
            <Button size="lg" tone="secondary" className="min-w-40" onClick={stopAll}>
              <CircleStop className="size-5" /> Dừng
            </Button>
          ) : (
            <Button size="lg" tone="primary" className="min-w-40" onClick={start} disabled={!speech}>
              <Play className="size-5" /> {phase === "after" ? "Câu tiếp" : lineIndex === 0 ? "Bắt đầu" : "Tiếp tục"}
            </Button>
          )}
        </div>
      )}
      <p className="text-center text-xs text-muted">
        Shadowing: nghe một câu rồi nhẩm theo ngay trong khoảng lặng, bắt chước cả ngữ điệu. Bật “Nghe trước, xem sau” để luyện tai kỹ hơn.
      </p>
    </div>
  );
};

export default ShadowView;
