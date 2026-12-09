"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, CircleStop, Ear, Mic, PartyPopper, Play, RotateCcw, SkipBack, SkipForward, Volume2, Zap } from "lucide-react";
import type { Dialogue } from "@/data/grammar";
import { estimateSpeechMs, lessonOf, plainText } from "@/lib/grammar";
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
  record: boolean;
}

const isShadowPrefs = (v: unknown): v is ShadowPrefs =>
  isRecord(v) &&
  typeof v.id === "string" &&
  Number.isInteger(v.line) &&
  isSpeed(v.speed) &&
  typeof v.auto === "boolean" &&
  typeof v.hideText === "boolean" &&
  typeof v.record === "boolean";

type Phase = "idle" | "listening" | "turn" | "after" | "finished";

/** Records the learner's voice for each line, when the browser allows it. */
function useRecorder() {
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const [takes, setTakes] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const supported = typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";

  const ensure = useCallback(async () => {
    if (stream.current) return true;
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      setError(null);
      return true;
    } catch {
      setError("Không dùng được micro. Hãy cho phép trình duyệt dùng micro để ghi âm.");
      return false;
    }
  }, []);

  const start = useCallback((line: number) => {
    if (!stream.current) return;
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream.current);
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    rec.onstop = () => {
      const url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
      setTakes((t) => {
        if (t[line]) URL.revokeObjectURL(t[line]);
        return { ...t, [line]: url };
      });
    };
    rec.start();
    recorder.current = rec;
  }, []);

  const stop = useCallback(() => {
    if (recorder.current?.state === "recording") recorder.current.stop();
    recorder.current = null;
  }, []);

  const clear = useCallback(() => {
    setTakes((t) => {
      Object.values(t).forEach((u) => URL.revokeObjectURL(u));
      return {};
    });
  }, []);

  const release = useCallback(() => {
    stop();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, [stop]);

  useEffect(() => release, [release]);

  return { supported, takes, error, ensure, start, stop, clear, release };
}

interface Props {
  dialogues: Dialogue[];
}

/** Shadowing: hear a line, then say it yourself in the pause that follows. */
const ShadowView: React.FC<Props> = ({ dialogues }) => {
  const [prefs, setPrefs] = useSavedState<ShadowPrefs>(
    "grammar:shadow",
    () => ({ id: dialogues[0]?.id ?? "", line: 0, speed: "0.9", auto: true, hideText: false, record: false }),
    isShadowPrefs,
  );
  const [, setStudy] = useGrammarStudy();
  const [phase, setPhase] = useState<Phase>("idle");
  const [turnMs, setTurnMs] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const recorder = useRecorder();
  const speech = canSpeak();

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
    recorder.stop();
  }, [recorder]);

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
          if (latest.current.prefs.record) recorder.start(at);
          timer.current = window.setTimeout(() => {
            recorder.stop();
            const now = latest.current;
            const last = at >= now.dialogue!.lines.length - 1;
            if (last) {
              setPhase("finished");
              setStudy((s) => ({ ...s, shadowed: { ...s.shadowed, [now.dialogue!.id]: today() } }));
            } else if (now.prefs.auto) {
              timer.current = window.setTimeout(() => runNext.current(at + 1), 350);
            } else {
              setPhase("after");
            }
          }, ms);
        },
      });
    },
    [halt, recorder, setPrefs, setStudy],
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
    recorder.clear();
    const target = dialogues[(i + dialogues.length) % dialogues.length];
    setPrefs((p) => ({ ...p, id: target.id, line: 0 }));
    setPhase("idle");
  };

  const toggleRecord = async (on: boolean) => {
    if (on && !(await recorder.ensure())) return;
    if (!on) recorder.release();
    setPrefs((p) => ({ ...p, record: on }));
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);
  // A saved "record" choice needs the microphone again after a reload; ask only when the learner starts.
  const start = async () => {
    if (prefs.record && !(await recorder.ensure())) setPrefs((p) => ({ ...p, record: false }));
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
  const take = recorder.takes[lineIndex];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Panel className="flex flex-wrap items-center gap-2 p-3">
        <Button size="sm" tone="ghost" onClick={() => selectDialogue(dIndex - 1)} aria-label="Đoạn trước">
          <SkipBack className="size-4" />
        </Button>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-sm font-semibold">{dialogue.title}</p>
          <p className="text-xs text-muted">
            Bài {dialogue.lesson} · {lessonOf(dialogue.lesson)?.title} · Đoạn {dIndex + 1}/{dialogues.length}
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
        {recorder.supported && (
          <Toggle on={prefs.record} onChange={toggleRecord} title="Ghi âm giọng bạn để so sánh">
            <Mic className="size-3.5" /> Ghi âm
          </Toggle>
        )}
      </div>
      {recorder.error && <p className="text-center text-sm text-bad">{recorder.error}</p>}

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
            <p className="text-sm text-muted">Bạn đã nói theo {dialogue.lines.length} câu. Thử lại nhanh hơn hoặc che chữ để nhớ sâu hơn.</p>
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
                  <Mic className={cx("size-5", prefs.record && "animate-pulse text-bad")} /> Đến lượt bạn, nói theo!
                </p>
                <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <div key={`${lineIndex}-${turnMs}`} className="shadow-countdown h-full rounded-full bg-good" style={{ animationDuration: `${turnMs}ms` }} />
                </div>
              </div>
            )}
            {(phase === "idle" || phase === "after") && (
              <div className="flex flex-wrap justify-center gap-2">
                {take && (
                  <Button tone="secondary" onClick={() => void new Audio(take).play()}>
                    <Mic className="size-4" /> Nghe giọng bạn
                  </Button>
                )}
                {phase === "after" && (
                  <Button tone="secondary" onClick={() => runLine(lineIndex)}>
                    <RotateCcw className="size-4" /> Nói lại câu này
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
        Shadowing: nghe một câu rồi nói đuổi theo ngay trong khoảng lặng, bắt chước cả ngữ điệu. Bật “Ghi âm” để nghe lại giọng mình.
      </p>
    </div>
  );
};

export default ShadowView;
