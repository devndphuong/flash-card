"use client";
import React, { useEffect, useRef, useState } from "react";
import { Check, Headphones, RotateCcw, X } from "lucide-react";
import type { Flashcard } from "@/data/flashcard";
import { recordStudyAnswer } from "@/lib/progress";
import { type QuizMode, type QuizQuestion, buildQuiz, isTypedAnswerCorrect, readingOf, scoreQuiz } from "@/lib/quiz";
import { speakJapanese, speechText } from "@/lib/speech";
import { today } from "@/lib/srs";
import { type SavedQuiz, isSavedQuiz, readSession, restoreQuestions, saveQuestions, writeSession } from "@/lib/savedSession";
import { useProgress, useSettings } from "../common/hooks";
import { Button, EmptyState, Panel, ProgressBar, ProgressRing, cx } from "../common/ui";
import { SpeakButton } from "../study/FlashcardFace";

interface Answer {
  given: string;
  correct: boolean;
}

interface Phase {
  name: "playing" | "done";
  questions: QuizQuestion[];
  answers: Answer[];
  /** Answer to the current question, before "next" is pressed. */
  pending?: Answer | null;
}

interface Props {
  cards: Flashcard[];
  mode: QuizMode;
  /** Number of questions; 0 means every card. */
  count: number;
  /** Saves the quiz under this key so it resumes after leaving the page. */
  storageKey?: string;
}

const start = (cards: Flashcard[], mode: QuizMode, count: number): Phase => ({
  name: "playing",
  questions: buildQuiz(cards, mode, count === 0 ? cards.length : count),
  answers: [],
});

/** Multiple choice (both directions), typing the reading, and listening. Every answer updates progress. */
const restore = (key: string | undefined, cards: Flashcard[]): Phase | null => {
  const saved = key ? readSession(key, isSavedQuiz) : null;
  if (!saved) return null;
  const questions = restoreQuestions(saved.questions, cards);
  if (!questions || questions.length === 0 || saved.answers.length > questions.length) return null;
  return { name: saved.name, questions, answers: saved.answers, pending: saved.pending ?? null };
};

const QuizRunner: React.FC<Props> = ({ cards, mode, count, storageKey }) => {
  const [phase, setPhase] = useState<Phase>(() => restore(storageKey, cards) ?? start(cards, mode, count));
  const [, updateProgress] = useProgress();
  useEffect(() => {
    if (!storageKey || phase.questions.length === 0) return;
    const saved: SavedQuiz = { name: phase.name, questions: saveQuestions(phase.questions), answers: phase.answers, pending: phase.pending ?? null };
    writeSession(storageKey, saved);
  }, [storageKey, phase]);

  if (phase.questions.length === 0) {
    return (
      <Panel>
        <EmptyState icon="🗂️" title="Bộ thẻ trống" />
      </Panel>
    );
  }

  const { questions, answers } = phase;

  if (phase.name === "done") {
    const score = scoreQuiz(answers.map((a) => a.correct));
    const wrong = questions.filter((_, i) => !answers[i]?.correct);
    return (
      <Panel className="mx-auto max-w-2xl space-y-6 p-6 text-center sm:p-8">
        <ProgressRing value={score.percent / 100} size={140} label={`Đúng ${score.percent}%`}>
          <div>
            <p className="text-3xl font-bold">{score.percent}%</p>
            <p className="text-xs text-muted">
              {score.correct}/{score.total} câu
            </p>
          </div>
        </ProgressRing>
        <p className="text-lg font-semibold">{score.percent >= 80 ? "Xuất sắc! 🎉" : score.percent >= 50 ? "Khá lắm, cố thêm chút nữa 💪" : "Ôn lại rồi thử tiếp nhé 📚"}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button tone="bad" disabled={wrong.length === 0} onClick={() => setPhase(start(wrong.map((q) => q.card), mode, 0))}>
            Làm lại câu sai ({wrong.length})
          </Button>
          <Button tone="primary" onClick={() => setPhase(start(cards, mode, count))}>
            <RotateCcw className="size-4" /> Làm bài mới
          </Button>
        </div>
        {wrong.length > 0 && (
          <ul className="divide-y divide-line rounded-xl border border-line text-left">
            {wrong.map((q) => {
              const given = answers[questions.indexOf(q)]?.given;
              return (
                <li key={q.card.uniqueId} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <span className="min-w-16 font-jp text-lg">{q.card.word}</span>
                  <span className="flex-1">
                    <span className="text-brand">{readingOf(q.card)}</span> — {q.card.meaning}
                    {given && <span className="block text-bad">Bạn trả lời: {given}</span>}
                  </span>
                  <SpeakButton card={q.card} className="!size-8 !shadow-none" />
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    );
  }

  const current = answers.length;
  return (
    <QuestionView
      key={current}
      question={questions[current]}
      number={current + 1}
      total={questions.length}
      mode={mode}
      pending={phase.pending ?? null}
      onAnswered={(answer) => {
        updateProgress((p) => recordStudyAnswer(p, questions[current].card.uniqueId, answer.correct, today()));
        setPhase((p) => ({ ...p, pending: answer }));
      }}
      onNext={(answer) => {
        const next = [...answers, answer];
        setPhase({ name: next.length >= questions.length ? "done" : "playing", questions, answers: next, pending: null });
      }}
    />
  );
};

interface QuestionProps {
  question: QuizQuestion;
  number: number;
  total: number;
  mode: QuizMode;
  pending: Answer | null;
  onAnswered: (answer: Answer) => void;
  onNext: (answer: Answer) => void;
}

const QuestionView: React.FC<QuestionProps> = ({ question, number, total, mode, pending, onAnswered, onNext }) => {
  const [answer, setAnswer] = useState<Answer | null>(pending);
  const [typed, setTyped] = useState(pending && mode === "typing" ? pending.given : "");
  const nextRef = useRef<HTMLButtonElement>(null);
  const { card } = question;
  const say = () => speakJapanese(speechText(card));

  const [settings] = useSettings();
  // Listening questions play the word as soon as they appear; with auto-speak on, so do
  // questions that show the Japanese word (never the Việt → Nhật ones, that would give the answer away).
  useEffect(() => {
    if (mode === "listen" || (settings.autoSpeak && mode !== "vi-jp")) say();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (given: string, correct: boolean) => {
    if (answer) return;
    const result = { given, correct };
    setAnswer(result);
    onAnswered(result);
    if (mode !== "listen" && !(settings.autoSpeak && mode !== "vi-jp")) say();
    setTimeout(() => nextRef.current?.focus(), 0);
  };

  // 1–4 pick an option.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.tagName === "INPUT" || e.ctrlKey || e.metaKey || e.altKey) return;
      const i = Number(e.key) - 1;
      if (!answer && i >= 0 && i < question.options.length) {
        e.preventDefault();
        const option = question.options[i];
        submit(option, option === question.answer);
      } else if (mode === "listen" && (e.key === "v" || e.key === "V")) {
        say();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="mx-auto max-w-2xl space-y-5 animate-card-in">
      <div>
        <div className="flex justify-between text-sm text-muted">
          <span>
            Câu <b className="text-fg">{number}</b>/{total}
          </span>
        </div>
        <ProgressBar value={(number - 1) / total} className="mt-2" />
      </div>

      <Panel className="relative overflow-hidden px-4 py-10 text-center bg-[image:var(--card-jp)]">
        {mode === "listen" ? (
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={say}
              className="grid size-24 place-items-center rounded-full bg-brand text-white shadow-card transition hover:scale-105 active:scale-95 cursor-pointer"
              aria-label="Nghe lại (V)"
            >
              <Headphones className="size-10" />
            </button>
            <p className="text-sm text-muted">Nghe và chọn từ đúng · bấm để nghe lại (V)</p>
            {answer && <p className="font-jp text-2xl">{readingOf(card)}</p>}
          </div>
        ) : (
          <>
            {mode !== "vi-jp" && <SpeakButton card={card} className="absolute right-3 top-3" />}
            <p className={mode === "vi-jp" ? "text-2xl font-semibold sm:text-4xl" : "font-card text-5xl sm:text-7xl"}>
              {mode === "vi-jp" ? card.meaning : card.word}
            </p>
            {mode === "typing" && <p className="mt-3 text-muted">{card.meaning}</p>}
          </>
        )}
      </Panel>

      {mode === "typing" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!answer && typed.trim()) submit(typed, isTypedAnswerCorrect(card, typed));
          }}
          className="flex gap-2"
        >
          <input
            autoFocus
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={!!answer}
            aria-label="Cách đọc"
            placeholder="Gõ hiragana hoặc romaji…"
            lang="ja"
            autoComplete="off"
            autoCapitalize="off"
            className={cx(
              "h-12 flex-1 rounded-xl border-2 bg-surface px-4 text-lg outline-none transition focus:border-brand",
              answer ? (answer.correct ? "border-good" : "border-bad") : "border-line",
            )}
          />
          <Button type="submit" tone="primary" size="lg" disabled={!!answer || typed.trim() === ""}>
            Trả lời
          </Button>
        </form>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {question.options.map((option, i) => {
            const isRight = option === question.answer;
            const chosen = answer?.given === option;
            return (
              <button
                key={option}
                type="button"
                disabled={!!answer}
                onClick={() => submit(option, isRight)}
                className={cx(
                  "flex min-h-14 items-center gap-3 rounded-xl border-2 bg-surface p-3 text-left transition cursor-pointer disabled:cursor-default",
                  !answer && "border-line hover:-translate-y-0.5 hover:border-brand hover:shadow-card",
                  answer && isRight && "border-good bg-good-soft animate-pop",
                  answer && !isRight && chosen && "border-bad bg-bad-soft",
                  answer && !isRight && !chosen && "border-line opacity-50",
                  mode !== "jp-vi" && "font-jp text-xl",
                )}
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-md bg-surface-2 text-xs font-sans text-muted">{i + 1}</span>
                <span className="flex-1">{option}</span>
                {answer && isRight && <Check className="size-5 text-good" />}
                {answer && chosen && !isRight && <X className="size-5 text-bad" />}
              </button>
            );
          })}
        </div>
      )}

      {answer && (
        <Panel className={cx("flex flex-wrap items-center gap-3 p-4 animate-fade-up", answer.correct ? "border-good" : "border-bad")}>
          <div className="min-w-0 flex-1">
            <p className={cx("font-semibold", answer.correct ? "text-good" : "text-bad")}>{answer.correct ? "✓ Chính xác!" : "✗ Chưa đúng"}</p>
            <p className="text-sm">
              <span className="font-jp text-lg">{card.word}</span> · <span className="text-brand">{readingOf(card)}</span> · {card.romaji} —{" "}
              {card.meaning}
            </p>
          </div>
          <Button ref={nextRef} tone="primary" onClick={() => onNext(answer)}>
            {number >= total ? "Xem kết quả" : "Câu tiếp (Enter)"}
          </Button>
        </Panel>
      )}
    </div>
  );
};

export default QuizRunner;
