"use client";
import React, { useEffect, useRef } from "react";
import { Check, RotateCcw, Volume2, X } from "lucide-react";
import { type GrammarQuestion, buildGrammarQuiz } from "@/lib/grammar";
import { isRecord } from "@/lib/storage";
import { canSpeak, speakJapanese } from "@/lib/speech";
import { useGrammarStudy, useSavedState } from "../common/hooks";
import { Button, Panel, ProgressBar, ProgressRing, Segmented, cx } from "../common/ui";

interface QuizState {
  count: number;
  questions: GrammarQuestion[];
  /** Option chosen for each answered question. */
  answers: string[];
}

const isQuestion = (q: unknown): q is GrammarQuestion =>
  isRecord(q) &&
  ["id", "before", "after", "vi", "answer", "sentence"].every((k) => typeof q[k] === "string") &&
  typeof q.lesson === "number" &&
  Array.isArray(q.options) &&
  q.options.every((o) => typeof o === "string");

const isQuizState = (v: unknown): v is QuizState =>
  isRecord(v) &&
  typeof v.count === "number" &&
  Array.isArray(v.questions) &&
  v.questions.length > 0 &&
  v.questions.every(isQuestion) &&
  Array.isArray(v.answers) &&
  v.answers.every((a) => typeof a === "string") &&
  v.answers.length <= v.questions.length;

const COUNTS = ["10", "20", "30"] as const;

/** Fill in the blank: pick the grammar that completes a sentence from the chosen lessons. */
const QuizView: React.FC<{ lessons: number[] }> = ({ lessons }) => {
  const key = `grammar:quiz:${lessons.join(",")}`;
  const [quiz, setQuiz] = useSavedState<QuizState>(key, () => ({ count: 10, questions: buildGrammarQuiz(lessons, 10), answers: [] }), isQuizState);
  const [, setStudy] = useGrammarStudy();
  const nextRef = useRef<HTMLButtonElement>(null);

  const restart = (count = quiz.count, only?: GrammarQuestion[]) =>
    setQuiz({ count, questions: only ? shuffle(only) : buildGrammarQuiz(lessons, count), answers: [] });

  const current = quiz.answers.length;
  const done = current >= quiz.questions.length;
  const q = quiz.questions[Math.min(current, quiz.questions.length - 1)];
  const [pending, setPending] = React.useState<string | null>(null);

  const choose = (option: string) => {
    if (pending !== null) return;
    setPending(option);
    if (canSpeak()) speakJapanese(q.sentence);
    setTimeout(() => nextRef.current?.focus(), 0);
  };

  const next = () => {
    if (pending === null) return;
    const answers = [...quiz.answers, pending];
    setPending(null);
    setQuiz({ ...quiz, answers });
    if (answers.length >= quiz.questions.length) {
      // Best score per lesson, from the questions of that lesson.
      const byLesson = new Map<number, { right: number; total: number }>();
      quiz.questions.forEach((question, i) => {
        const r = byLesson.get(question.lesson) ?? { right: 0, total: 0 };
        r.total++;
        if (answers[i] === question.answer) r.right++;
        byLesson.set(question.lesson, r);
      });
      setStudy((s) => {
        const quizBest = { ...s.quizBest };
        for (const [lesson, r] of byLesson) quizBest[lesson] = Math.max(quizBest[lesson] ?? 0, Math.round((r.right / r.total) * 100));
        return { ...s, quizBest };
      });
    }
  };

  // 1–4 choose, Enter goes on.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key) - 1;
      if (pending === null && n >= 0 && n < q.options.length) {
        e.preventDefault();
        choose(q.options[n]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (done) {
    const right = quiz.questions.filter((question, i) => quiz.answers[i] === question.answer).length;
    const percent = Math.round((right / quiz.questions.length) * 100);
    const wrong = quiz.questions.filter((question, i) => quiz.answers[i] !== question.answer);
    return (
      <Panel className="mx-auto max-w-2xl space-y-6 p-6 text-center sm:p-8 animate-card-in">
        <ProgressRing value={percent / 100} size={140} label={`Đúng ${percent}%`}>
          <div>
            <p className="text-3xl font-bold">{percent}%</p>
            <p className="text-xs text-muted">
              {right}/{quiz.questions.length} câu
            </p>
          </div>
        </ProgressRing>
        <p className="text-lg font-semibold">{percent >= 80 ? "Xuất sắc! 🎉" : percent >= 50 ? "Khá lắm, cố thêm chút nữa 💪" : "Ôn lại mẫu câu rồi thử tiếp nhé 📚"}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button tone="bad" disabled={wrong.length === 0} onClick={() => restart(quiz.count, wrong)}>
            Làm lại câu sai ({wrong.length})
          </Button>
          <Button tone="primary" onClick={() => restart()}>
            <RotateCcw className="size-4" /> Làm bài mới
          </Button>
        </div>
        {wrong.length > 0 && (
          <ul className="divide-y divide-line rounded-xl border border-line text-left">
            {wrong.map((w) => (
              <li key={w.id} className="px-3 py-2 text-sm">
                <p className="font-jp text-base">
                  {w.before}
                  <mark className="grammar-mark">{w.answer}</mark>
                  {w.after}
                </p>
                <p className="text-muted">
                  Bài {w.lesson} · {w.vi}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    );
  }

  const answered = pending !== null;
  const correct = pending === q.answer;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted">
          Câu <b className="text-fg">{current + 1}</b>/{quiz.questions.length}
        </span>
        <span className="flex-1" />
        <Segmented
          label="Số câu"
          value={String(quiz.count) as (typeof COUNTS)[number]}
          onChange={(c) => restart(Number(c))}
          options={COUNTS.map((c) => ({ value: c, label: `${c} câu` }))}
        />
      </div>
      <ProgressBar value={current / quiz.questions.length} />

      <Panel key={q.id + current} className="px-4 py-8 text-center animate-card-in sm:px-8">
        <p className="mb-1 text-xs text-muted">Bài {q.lesson} · Chọn mẫu ngữ pháp đúng</p>
        <p className="font-card text-2xl leading-relaxed sm:text-3xl">
          {q.before}
          <span
            className={cx(
              "mx-1 inline-block min-w-16 rounded-lg border-b-2 px-2 transition",
              !answered && "border-brand text-transparent",
              answered && correct && "border-good bg-good-soft text-good",
              answered && !correct && "border-bad bg-bad-soft text-bad",
            )}
          >
            {answered ? q.answer : "＿＿"}
          </span>
          {q.after}
        </p>
        <p className="mt-3 text-sm text-muted">{q.vi}</p>
      </Panel>

      <div className="grid gap-2 sm:grid-cols-2">
        {q.options.map((option, i) => {
          const isRight = option === q.answer;
          const chosen = pending === option;
          return (
            <button
              key={option}
              type="button"
              disabled={answered}
              onClick={() => choose(option)}
              className={cx(
                "flex min-h-14 items-center gap-3 rounded-xl border-2 bg-surface p-3 text-left font-jp text-lg transition cursor-pointer disabled:cursor-default",
                !answered && "border-line hover:-translate-y-0.5 hover:border-brand hover:shadow-card",
                answered && isRight && "border-good bg-good-soft animate-pop",
                answered && !isRight && chosen && "border-bad bg-bad-soft",
                answered && !isRight && !chosen && "border-line opacity-50",
              )}
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-surface-2 font-sans text-xs text-muted">{i + 1}</span>
              <span className="flex-1">{option}</span>
              {answered && isRight && <Check className="size-5 text-good" />}
              {answered && chosen && !isRight && <X className="size-5 text-bad" />}
            </button>
          );
        })}
      </div>

      {answered && (
        <Panel className={cx("flex flex-wrap items-center gap-3 p-4 animate-fade-up", correct ? "border-good" : "border-bad")}>
          <div className="min-w-0 flex-1">
            <p className={cx("font-semibold", correct ? "text-good" : "text-bad")}>{correct ? "✓ Chính xác!" : "✗ Chưa đúng"}</p>
            <p className="font-jp">{q.sentence}</p>
          </div>
          {canSpeak() && (
            <Button tone="ghost" onClick={() => speakJapanese(q.sentence)} aria-label="Nghe lại câu">
              <Volume2 className="size-4" />
            </Button>
          )}
          <Button ref={nextRef} tone="primary" onClick={next}>
            {current + 1 >= quiz.questions.length ? "Xem kết quả" : "Câu tiếp (Enter)"}
          </Button>
        </Panel>
      )}
    </div>
  );
};

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default QuizView;
