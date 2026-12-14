"use client";
import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Dumbbell, PartyPopper, RotateCcw, Shuffle, Volume2, X } from "lucide-react";
import type { Dialogue } from "@/data/grammar";
import { EXERCISE_LABEL, buildPractice, checkDictation, diffChars, dictationKey, type Exercise } from "@/lib/convo/practice";
import { isMixedDialogue, lessonOf, plainText, sayText } from "@/lib/grammar";
import { canSpeak, speakLines, stopSpeaking } from "@/lib/speech";
import { Badge, Button, EmptyState, Panel, ProgressBar, cx } from "../common/ui";
import { MarkedText, Toggle } from "./shared";

interface Props {
  dialogues: Dialogue[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const optionLetter = (i: number) => String.fromCharCode(65 + i);

/** Exercises on one conversation, after listening to it. */
const PracticeView: React.FC<Props> = ({ dialogues, selectedId, onSelect }) => {
  const dialogue = dialogues.find((d) => d.id === selectedId) ?? dialogues[0];
  const [seed, setSeed] = useState(1);
  const [furigana, setFurigana] = useState(true);
  const exercises = useMemo(() => (dialogue ? buildPractice(dialogue, seed) : []), [dialogue, seed]);
  useEffect(() => () => stopSpeaking(), []);

  if (!dialogue) {
    return (
      <Panel>
        <EmptyState icon="🧩" title="Chưa có đoạn hội thoại nào">
          Hãy tạo một đoạn hội thoại ở mục Nghe trước.
        </EmptyState>
      </Panel>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Panel className="flex flex-wrap items-center gap-2 p-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
          <Dumbbell className="size-5" />
        </span>
        <label className="min-w-0 flex-1">
          <span className="block text-xs text-muted">Luyện tập theo đoạn hội thoại</span>
          <select
            value={dialogue.id}
            onChange={(e) => onSelect(e.target.value)}
            className="mt-0.5 w-full truncate rounded-lg border border-line bg-surface px-2 py-1.5 text-sm font-semibold"
          >
            {dialogues.map((d) => (
              <option key={d.id} value={d.id}>
                {isMixedDialogue(d.id) ? "★ " : `Bài ${d.lesson} · `}
                {d.title}
              </option>
            ))}
          </select>
        </label>
        <div className="flex w-full gap-2 sm:w-auto">
          <Toggle on={furigana} onChange={setFurigana} title="Hiện cách đọc trên chữ Hán">
            <span className="font-jp text-[11px] leading-none">あ</span> Furigana
          </Toggle>
          <Button
            size="sm"
            tone="secondary"
            onClick={() => {
              stopSpeaking();
              setSeed((x) => x + 1);
            }}
          >
            <Shuffle className="size-4" /> Bộ bài khác
          </Button>
        </div>
      </Panel>

      {exercises.length === 0 ? (
        <Panel>
          <EmptyState icon="🧩" title="Đoạn này quá ngắn để luyện tập">
            Hãy chọn một đoạn khác, hoặc tạo đoạn hội thoại dài hơn.
          </EmptyState>
        </Panel>
      ) : (
        <ExerciseSession key={`${dialogue.id}|${seed}`} exercises={exercises} furigana={furigana} onNewSet={() => setSeed((x) => x + 1)} />
      )}
      {!isMixedDialogue(dialogue.id) && (
        <p className="text-center text-xs text-muted">
          Đoạn hội thoại của bài {dialogue.lesson} · {lessonOf(dialogue.lesson)?.title}
        </p>
      )}
    </div>
  );
};

/** One run through a set of exercises; a new set is a new session. */
export const ExerciseSession: React.FC<{ exercises: Exercise[]; furigana: boolean; onNewSet: () => void; newSetLabel?: string }> = ({
  exercises,
  furigana,
  onNewSet,
  newSetLabel = "Bộ bài khác",
}) => {
  const [at, setAt] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [done, setDone] = useState<boolean | null>(null);
  const exercise = exercises[at] as Exercise | undefined;
  const score = results.filter(Boolean).length;
  const answer = (ok: boolean) => {
    setDone(ok);
    setResults((r) => [...r, ok]);
  };
  const next = () => {
    stopSpeaking();
    setDone(null);
    setAt((a) => a + 1);
  };
  const again = () => {
    stopSpeaking();
    setAt(0);
    setResults([]);
    setDone(null);
  };

  if (!exercise) {
    return (
      <Panel className="space-y-4 p-6 text-center animate-card-in">
        <PartyPopper className="mx-auto size-12 text-brand" />
        <div>
          <h3 className="text-xl font-bold">
            Đúng {score}/{exercises.length} câu
          </h3>
          <p className="text-sm text-muted">
            {score === exercises.length
              ? "Tuyệt vời, không sai câu nào!"
              : score >= exercises.length * 0.7
                ? "Rất tốt! Nghe lại đoạn hội thoại rồi thử bộ bài khác nhé."
                : "Hãy nghe lại đoạn hội thoại vài lần, rồi làm lại."}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-1">
          {results.map((ok, i) => (
            <span key={i} className={cx("size-3 rounded-full", ok ? "bg-good" : "bg-bad")} title={`Câu ${i + 1}: ${ok ? "đúng" : "sai"}`} />
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button tone="secondary" onClick={again}>
            <RotateCcw className="size-4" /> Làm lại
          </Button>
          <Button tone="primary" onClick={onNewSet}>
            <Shuffle className="size-4" /> {newSetLabel}
          </Button>
        </div>
      </Panel>
    );
  }

  return (
    <>
      <div className="flex items-center gap-3 px-1">
        <ProgressBar value={at / exercises.length} className="flex-1" />
        <span className="text-sm tabular-nums text-muted">
          {at + 1}/{exercises.length}
        </span>
      </div>
      <ExerciseCard key={at} exercise={exercise} furigana={furigana} done={done} onAnswer={answer} />
      {done !== null && (
        <div className="flex justify-center">
          <Button size="lg" tone="primary" className="min-w-40" onClick={next} autoFocus>
            {at === exercises.length - 1 ? "Xem kết quả" : "Câu tiếp"} <ArrowRight className="size-5" />
          </Button>
        </div>
      )}
    </>
  );
};

const ExerciseCard: React.FC<{ exercise: Exercise; furigana: boolean; done: boolean | null; onAnswer: (ok: boolean) => void }> = ({
  exercise: e,
  furigana,
  done,
  onAnswer,
}) => {
  const speech = canSpeak();
  const listen = () => e.audio && speakLines([{ text: e.audio.text, who: e.audio.who }]);
  // Listening exercises start by reading the line.
  useEffect(() => {
    if (e.kind === "dictation" || e.kind === "reply") {
      const t = window.setTimeout(listen, 300);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Panel className="space-y-4 p-5 sm:p-6 animate-card-in">
      <div className="flex items-center gap-2">
        <Badge tone="brand">{EXERCISE_LABEL[e.kind]}</Badge>
        {e.audio && speech && (
          <Button size="sm" tone="ghost" className="ml-auto" onClick={listen}>
            <Volume2 className="size-4" /> Nghe
          </Button>
        )}
      </div>
      <p className="text-lg font-semibold">{e.prompt}</p>
      {e.kind === "order" ? (
        <OrderTask exercise={e} done={done} onAnswer={onAnswer} />
      ) : e.kind === "dictation" ? (
        <DictationTask exercise={e} furigana={furigana} done={done} onAnswer={onAnswer} />
      ) : (
        <ChoiceTask exercise={e} furigana={furigana} done={done} onAnswer={onAnswer} />
      )}
      {done !== null && e.explain && <p className="rounded-xl bg-surface-2 px-3 py-2 text-sm animate-fade-in">{e.explain}</p>}
    </Panel>
  );
};

const ChoiceTask: React.FC<{ exercise: Extract<Exercise, { options: string[] }>; furigana: boolean; done: boolean | null; onAnswer: (ok: boolean) => void }> = ({
  exercise: e,
  furigana,
  done,
  onAnswer,
}) => {
  const [chosen, setChosen] = useState(-1);
  const japanese = e.kind === "particle" || e.kind === "form" || e.kind === "reply" || e.kind === "pattern";
  return (
    <div className="space-y-3">
      {e.sentence && (
        <div className="rounded-2xl bg-surface-2 px-4 py-3">
          <p className="font-card text-xl leading-loose sm:text-2xl">
            <MarkedText source={e.sentence} furigana={furigana} />
          </p>
          {e.vi && done !== null && <p className="mt-1 text-sm text-muted">{e.vi}</p>}
        </div>
      )}
      <div className={cx("grid gap-2", e.options.length === 2 ? "grid-cols-2" : "sm:grid-cols-2")}>
        {e.options.map((o, i) => {
          const right = done !== null && i === e.answer;
          const wrong = done !== null && i === chosen && i !== e.answer;
          return (
            <button
              key={i}
              type="button"
              disabled={done !== null}
              onClick={() => {
                setChosen(i);
                onAnswer(i === e.answer);
              }}
              className={cx(
                "flex min-h-12 items-center gap-3 rounded-xl border-2 px-3 py-2 text-left transition cursor-pointer disabled:cursor-default",
                right ? "border-good bg-good/10" : wrong ? "border-bad bg-bad/10" : "border-line hover:border-brand",
              )}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface-2 text-xs font-bold text-muted">{optionLetter(i)}</span>
              <span className={cx("min-w-0 flex-1", japanese && "font-card text-lg")}>
                {japanese ? <MarkedText source={o} furigana={furigana} /> : o}
              </span>
              {right && <Check className="size-5 shrink-0 text-good" />}
              {wrong && <X className="size-5 shrink-0 text-bad" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const OrderTask: React.FC<{ exercise: Extract<Exercise, { kind: "order" }>; done: boolean | null; onAnswer: (ok: boolean) => void }> = ({ exercise: e, done, onAnswer }) => {
  const [picked, setPicked] = useState<number[]>([]);
  const answer = picked.map((k) => e.pieces[k]).join("");
  const target = e.pieces.join("");
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">{e.vi}</p>
      <div
        className={cx(
          "flex min-h-14 flex-wrap items-center gap-1.5 rounded-2xl border-2 border-dashed px-3 py-2",
          done === null ? "border-line" : done ? "border-good bg-good/10" : "border-bad bg-bad/10",
        )}
      >
        {picked.length === 0 && <span className="text-sm text-muted">Bấm các mảnh bên dưới theo đúng thứ tự…</span>}
        {picked.map((k, n) => (
          <button
            key={n}
            type="button"
            disabled={done !== null}
            onClick={() => setPicked((p) => p.filter((_, x) => x !== n))}
            className="rounded-lg bg-brand px-2.5 py-1 font-card text-lg text-white transition cursor-pointer disabled:cursor-default"
          >
            {e.pieces[k]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {e.shuffled.map((k) => (
          <button
            key={k}
            type="button"
            disabled={done !== null || picked.includes(k)}
            onClick={() => setPicked((p) => [...p, k])}
            className="rounded-lg border border-line bg-surface px-2.5 py-1 font-card text-lg transition cursor-pointer hover:border-brand disabled:opacity-30 disabled:cursor-default"
          >
            {e.pieces[k]}
          </button>
        ))}
      </div>
      {done === null ? (
        <div className="flex gap-2">
          <Button tone="ghost" size="sm" onClick={() => setPicked([])} disabled={picked.length === 0}>
            <RotateCcw className="size-4" /> Xóa
          </Button>
          <Button tone="primary" size="sm" className="ml-auto" disabled={picked.length !== e.pieces.length} onClick={() => onAnswer(answer === target)}>
            <Check className="size-4" /> Kiểm tra
          </Button>
        </div>
      ) : (
        !done && <p className="font-card text-lg">Đáp án: {target}</p>
      )}
    </div>
  );
};

const DictationTask: React.FC<{ exercise: Extract<Exercise, { kind: "dictation" }>; furigana: boolean; done: boolean | null; onAnswer: (ok: boolean) => void }> = ({
  exercise: e,
  furigana,
  done,
  onAnswer,
}) => {
  const [typed, setTyped] = useState("");
  const expected = dictationKey(sayText(e.ja));
  const asWritten = dictationKey(plainText(e.ja));
  const t = dictationKey(typed);
  const diff = useMemo(() => diffChars(expected, t), [expected, t]);
  return (
    <form
      className="space-y-3"
      onSubmit={(ev) => {
        ev.preventDefault();
        if (done === null && typed.trim()) onAnswer(checkDictation(e.ja, typed));
      }}
    >
      <input
        lang="ja"
        value={typed}
        onChange={(ev) => setTyped(ev.target.value)}
        disabled={done !== null}
        autoComplete="off"
        placeholder="Gõ câu bạn nghe được…"
        className="w-full rounded-xl border-2 border-line bg-surface px-3 py-2.5 font-card text-xl outline-none focus:border-brand"
      />
      {done === null ? (
        <Button type="submit" tone="primary" size="sm" disabled={!typed.trim()}>
          <Check className="size-4" /> Kiểm tra
        </Button>
      ) : (
        <div className="space-y-2 animate-fade-in">
          {!done && t !== asWritten && (
            <p className="font-card text-xl tracking-wide" aria-label="So sánh với cách đọc">
              {diff.map((c, i) => (
                <span key={i} className={c.ok ? "text-good" : "rounded bg-bad/15 text-bad underline"}>
                  {c.ch}
                </span>
              ))}
            </p>
          )}
          <p className="font-card text-xl">
            <MarkedText source={e.ja} furigana={furigana} />
          </p>
          <p className="text-sm text-muted">{e.vi}</p>
        </div>
      )}
    </form>
  );
};

export default PracticeView;
