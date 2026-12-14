"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, CircleStop, Ear, MessageCircle, PartyPopper, Play, RotateCcw, SkipBack, SkipForward, Volume2, Zap } from "lucide-react";
import type { Dialogue, Speaker } from "@/data/grammar";
import { estimateSpeechMs, isMixedDialogue, lessonOf, plainText, sayText } from "@/lib/grammar";
import { isRecord } from "@/lib/storage";
import { canSpeak, speakLines, stopSpeaking } from "@/lib/speech";
import { today } from "@/lib/srs";
import { useGrammarStudy, useSavedState } from "../common/hooks";
import { Button, Panel, Segmented, cx } from "../common/ui";
import { Avatar, MarkedText, type Speed, SPEEDS, Toggle, isSpeed, speakerName } from "./shared";

/**
 * line: hear a line, then repeat it in the pause.
 * continuous: speak along with the whole conversation, no pauses.
 * role: you play one speaker; the app says the other lines and leaves you time for yours.
 * blind: like role, but your lines stay hidden until you have said them.
 */
type Mode = "line" | "continuous" | "role" | "blind";
const MODES: { value: Mode; label: string; hint: string }[] = [
  { value: "line", label: "Từng câu", hint: "Nghe một câu rồi nhẩm theo trong khoảng lặng." },
  { value: "continuous", label: "Nói đuổi", hint: "Nói theo ngay khi nghe, liền một mạch cả đoạn, không dừng." },
  { value: "role", label: "Đóng vai", hint: "Bạn nói phần của một người, máy nói phần còn lại." },
  { value: "blind", label: "Đóng vai không nhìn", hint: "Như đóng vai nhưng câu của bạn bị che; nói xong máy đọc lại để bạn so." },
];

interface ShadowPrefs {
  id: string;
  line: number;
  speed: Speed;
  auto: boolean;
  hideText: boolean;
  mode: Mode;
  /** The speaker the learner plays in role modes. */
  role: Speaker;
  /** How long the learner's pause is, compared with the time the line takes. */
  gap: number;
}

const DEFAULTS: Omit<ShadowPrefs, "id" | "line"> = { speed: "0.9", auto: true, hideText: false, mode: "line", role: "B", gap: 1.25 };

const isShadowPrefs = (v: unknown): v is ShadowPrefs =>
  isRecord(v) &&
  typeof v.id === "string" &&
  Number.isInteger(v.line) &&
  isSpeed(v.speed) &&
  typeof v.auto === "boolean" &&
  typeof v.hideText === "boolean" &&
  (v.mode === undefined || MODES.some((m) => m.value === v.mode)) &&
  (v.role === undefined || v.role === "A" || v.role === "B") &&
  (v.gap === undefined || (typeof v.gap === "number" && v.gap >= 0.5 && v.gap <= 3));

type Phase = "idle" | "listening" | "turn" | "answer" | "after" | "finished";

interface Props {
  dialogues: Dialogue[];
  /** Dialogue to open, e.g. a newly generated one. */
  focusId?: string | null;
}

/** Shadowing: hear a line, then repeat it to yourself in the pause that follows. */
const ShadowView: React.FC<Props> = ({ dialogues, focusId }) => {
  const [stored, setPrefs] = useSavedState<ShadowPrefs>("grammar:shadow", () => ({ id: dialogues[0]?.id ?? "", line: 0, ...DEFAULTS }), isShadowPrefs);
  const prefs: ShadowPrefs = { ...DEFAULTS, ...stored };
  const [, setStudy] = useGrammarStudy();
  const [phase, setPhase] = useState<Phase>("idle");
  const [turnMs, setTurnMs] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const [furigana, setFurigana] = useState(true);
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
      const mode = p.mode ?? "line";
      const mine = (mode === "role" || mode === "blind") && target.who === (p.role ?? "B");
      const rate = Number(p.speed);
      // The learner's turn: about as long as the line takes, times the chosen gap.
      const turn = Math.round(estimateSpeechMs(target.ja, rate) * (p.gap ?? 1.25) + 600);
      setPrefs((x) => ({ ...x, line: at }));

      const moveOn = (auto: boolean, pause: number) => {
        const now = latest.current;
        const last = at >= now.dialogue!.lines.length - 1;
        if (last) {
          setPhase("finished");
          const id = now.dialogue!.id;
          if (!isMixedDialogue(id)) setStudy((s) => ({ ...s, shadowed: { ...s.shadowed, [id]: today() } }));
        } else if (auto) {
          timer.current = window.setTimeout(() => runNext.current(at + 1), pause);
        } else {
          setPhase("after");
        }
      };
      const say = (then: () => void) =>
        speakLines([{ text: sayText(target.ja), who: target.who }], {
          rate,
          onEnd: (completed) => (completed ? then() : setPhase("idle")),
        });

      if (mine) {
        // Your line: speak it in the pause; in the blind mode the app then says it so you can compare.
        setTurnMs(turn);
        setPhase("turn");
        timer.current = window.setTimeout(() => {
          if (mode === "blind") {
            setPhase("answer");
            say(() => moveOn(latest.current.prefs.auto, 500));
          } else {
            moveOn(latest.current.prefs.auto, 300);
          }
        }, turn);
        return;
      }
      setPhase("listening");
      if (mode === "continuous" || mode === "role" || mode === "blind") {
        // Speak along (or listen to the other speaker), then go straight on.
        say(() => moveOn(true, mode === "continuous" ? 150 : 350));
        return;
      }
      say(() => {
        setTurnMs(turn);
        setPhase("turn");
        timer.current = window.setTimeout(() => moveOn(latest.current.prefs.auto, 350), turn);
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

  const busy = phase === "listening" || phase === "turn" || phase === "answer";
  if (!dialogue || !line) return null;
  const myLine = (prefs.mode === "role" || prefs.mode === "blind") && line.who === prefs.role;
  const hidden =
    prefs.mode === "blind" && myLine
      ? phase !== "answer" && phase !== "after" && phase !== "finished"
      : prefs.hideText && !myLine && phase !== "turn" && phase !== "after" && phase !== "finished";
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

      <Panel className="space-y-3 p-3">
        <Segmented
          label="Chế độ"
          className="w-full justify-center"
          value={prefs.mode}
          onChange={(mode) => {
            halt();
            setPhase("idle");
            setPrefs((p) => ({ ...p, mode, line: 0 }));
          }}
          options={MODES.map((m) => ({ value: m.value, label: m.label }))}
        />
        <p className="text-center text-sm text-muted">{MODES.find((m) => m.value === prefs.mode)?.hint}</p>
        {(prefs.mode === "role" || prefs.mode === "blind") && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
            <span className="text-muted">Bạn nói vai</span>
            <Segmented
              label="Vai của bạn"
              value={prefs.role}
              onChange={(role) => {
                halt();
                setPhase("idle");
                setPrefs((p) => ({ ...p, role, line: 0 }));
              }}
              options={(["A", "B"] as Speaker[]).map((who) => ({
                value: who,
                label: speakerName(dialogue, dialogue.lines.find((l) => l.who === who) ?? { who, ja: "", vi: "" }),
              }))}
            />
          </div>
        )}
        {prefs.mode !== "continuous" && (
          <label className="mx-auto flex max-w-sm items-center gap-3 text-sm">
            <span className="shrink-0 text-muted">Khoảng lặng</span>
            <input
              type="range"
              min={0.8}
              max={2.5}
              step={0.1}
              value={prefs.gap}
              onChange={(e) => setPrefs((p) => ({ ...p, gap: Number(e.target.value) }))}
              className="flex-1 accent-[var(--brand)]"
              aria-label="Độ dài khoảng lặng"
            />
            <span className="w-10 shrink-0 text-right tabular-nums">{prefs.gap.toFixed(1)}×</span>
          </label>
        )}
      </Panel>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Segmented label="Tốc độ" value={prefs.speed} onChange={(speed) => setPrefs((p) => ({ ...p, speed }))} options={SPEEDS.map((s) => ({ value: s.value, label: s.label }))} />
        <Toggle on={prefs.auto} onChange={(auto) => setPrefs((p) => ({ ...p, auto }))} title="Tự chuyển câu sau khi hết lượt của bạn">
          <Zap className="size-3.5" /> Tự động
        </Toggle>
        <Toggle on={furigana} onChange={setFurigana} title="Hiện cách đọc trên chữ Hán">
          <span className="font-jp text-[11px] leading-none">あ</span> Furigana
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
              <span className="shrink-0">{speakerName(dialogue, previous)}:</span>
              <span className="truncate font-jp">{plainText(previous.ja)}</span>
            </p>
          )}
          <div className="flex items-center gap-3">
            <Avatar who={line.who} name={speakerName(dialogue, line)} />
            <span className="font-jp text-sm text-muted">{speakerName(dialogue, line)}</span>
            {myLine && <span className="rounded-full bg-good/15 px-2 py-0.5 text-xs font-semibold text-good">Vai của bạn</span>}
            <span className="ml-auto text-sm text-muted">
              Câu {lineIndex + 1}/{dialogue.lines.length}
            </span>
          </div>

          <p className={cx("mt-5 text-center font-card text-2xl leading-relaxed transition sm:text-4xl", hidden && "select-none blur-md")}>
            <MarkedText source={line.ja} furigana={furigana} />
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
                <Volume2 className="size-5 animate-pulse" /> {prefs.mode === "continuous" ? "Nói theo cùng lúc với giọng đọc!" : "Nghe kỹ…"}
              </p>
            )}
            {phase === "answer" && (
              <p className="flex items-center justify-center gap-2 font-semibold text-brand animate-fade-in">
                <Volume2 className="size-5 animate-pulse" /> So với câu đúng…
              </p>
            )}
            {phase === "turn" && (
              <div className="space-y-2 animate-fade-in">
                <p className="flex items-center justify-center gap-2 font-semibold text-good">
                  <MessageCircle className="size-5 animate-pulse" /> {myLine ? "Đến lượt bạn, nói câu của mình!" : "Đến lượt bạn, nhẩm theo!"}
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
