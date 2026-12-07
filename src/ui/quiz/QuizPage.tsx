"use client";
import React, { useMemo, useRef, useState } from "react";
import type { Flashcard } from "@/data/flashcard";
import { deckForChapters, sanitizeChapterIds, toggleChapterId } from "@/lib/chapters";
import { recordStudyAnswer } from "@/lib/progress";
import { type QuizMode, type QuizQuestion, buildQuiz, isTypedAnswerCorrect, readingOf, scoreQuiz } from "@/lib/quiz";
import { today } from "@/lib/srs";
import { isRecord, readJSON, writeJSON } from "@/lib/storage";
import { CHAPTER_GROUPS } from "../common/allCards";
import { ChapterMultiPicker } from "../common/ChapterPicker";
import ClientOnly from "../common/ClientOnly";
import { useProgress } from "../common/hooks";
import NavBar from "../common/NavBar";
import { SpeakButton } from "../study/FlashcardFace";

const MODES: { value: QuizMode; label: string; hint: string }[] = [
  { value: "jp-vi", label: "Nhật → Việt", hint: "Chọn nghĩa đúng (4 đáp án)" },
  { value: "vi-jp", label: "Việt → Nhật", hint: "Chọn từ tiếng Nhật đúng (4 đáp án)" },
  { value: "typing", label: "Gõ cách đọc", hint: "Gõ hiragana hoặc romaji" },
];
const COUNTS = [10, 20, 50, 0]; // 0 = all
const SETTINGS_KEY = "quizSettings";

interface QuizSettings {
  group: number;
  ids: number[];
  mode: QuizMode;
  count: number;
}

function readSettings(): QuizSettings {
  const raw = readJSON(SETTINGS_KEY, isRecord, {});
  const group = typeof raw.group === "number" && CHAPTER_GROUPS[raw.group] ? raw.group : 0;
  const mode = MODES.some((m) => m.value === raw.mode) ? (raw.mode as QuizMode) : "jp-vi";
  const count = typeof raw.count === "number" && COUNTS.includes(raw.count) ? raw.count : 10;
  return { group, ids: sanitizeChapterIds(raw.ids, CHAPTER_GROUPS[group].chapters), mode, count };
}

interface Answer {
  given: string;
  correct: boolean;
}

type Phase = { name: "setup" } | { name: "playing"; questions: QuizQuestion[]; answers: Answer[] } | { name: "done"; questions: QuizQuestion[]; answers: Answer[] };

const QuizContent: React.FC = () => {
  const [settings, setSettings] = useState<QuizSettings>(readSettings);
  const [phase, setPhase] = useState<Phase>({ name: "setup" });
  const [typed, setTyped] = useState("");
  const [, updateProgress] = useProgress();
  const nextRef = useRef<HTMLButtonElement>(null);

  const chapters = CHAPTER_GROUPS[settings.group].chapters;
  const pool = useMemo(() => deckForChapters(chapters, settings.ids), [chapters, settings.ids]);

  const saveSettings = (next: QuizSettings) => {
    setSettings(next);
    writeJSON(SETTINGS_KEY, next);
  };

  const start = (cards: Flashcard[], count: number) => {
    const questions = buildQuiz(cards, settings.mode, count === 0 ? cards.length : count);
    setTyped("");
    setPhase({ name: "playing", questions, answers: [] });
  };

  if (phase.name === "setup") {
    return (
      <Layout>
        <div className="space-y-5 text-left max-w-xl mx-auto">
          <h1 className="text-xl sm:text-2xl font-bold text-center">✍️ Kiểm tra từ vựng</h1>
          <label className="block font-semibold">
            Nguồn
            <select
              value={settings.group}
              onChange={(e) => {
                const group = Number(e.target.value);
                saveSettings({ ...settings, group, ids: sanitizeChapterIds([], CHAPTER_GROUPS[group].chapters) });
              }}
              className="ml-2 border rounded p-1 font-normal"
            >
              {CHAPTER_GROUPS.map((g, i) => (
                <option key={g.name} value={i}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <ChapterMultiPicker
            chapters={chapters}
            selected={settings.ids}
            onToggle={(id) => saveSettings({ ...settings, ids: toggleChapterId(settings.ids, id) })}
            label="📝 Chọn bài"
          />
          <div>
            <p className="font-semibold mb-2">Kiểu câu hỏi</p>
            <div className="grid sm:grid-cols-3 gap-2">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={settings.mode === m.value}
                  onClick={() => saveSettings({ ...settings, mode: m.value })}
                  className={`cursor-pointer rounded-lg border p-3 text-left ${
                    settings.mode === m.value ? "border-violet-600 bg-violet-50" : "border-gray-300"
                  }`}
                >
                  <span className="block font-semibold">{m.label}</span>
                  <span className="text-xs text-gray-600">{m.hint}</span>
                </button>
              ))}
            </div>
          </div>
          <label className="block font-semibold">
            Số câu
            <select
              value={settings.count}
              onChange={(e) => saveSettings({ ...settings, count: Number(e.target.value) })}
              className="ml-2 border rounded p-1 font-normal"
            >
              {COUNTS.map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? `Tất cả (${pool.length})` : n}
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={() => start(pool, settings.count)}
            disabled={pool.length === 0}
            className="cursor-pointer w-full py-3 bg-violet-600 text-white rounded-lg font-semibold disabled:opacity-50"
          >
            Bắt đầu ({Math.min(settings.count || pool.length, pool.length)} câu)
          </button>
        </div>
      </Layout>
    );
  }

  const { questions, answers } = phase;

  if (phase.name === "done") {
    const score = scoreQuiz(answers.map((a) => a.correct));
    const wrong = questions.filter((_, i) => !answers[i]?.correct);
    return (
      <Layout>
        <div className="max-w-xl mx-auto text-center space-y-4">
          <h1 className="text-2xl font-bold">Kết quả</h1>
          <p className="text-5xl font-bold text-violet-700">{score.percent}%</p>
          <p className="text-gray-700">
            Đúng {score.correct}/{score.total} câu
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              onClick={() => start(wrong.map((q) => q.card), 0)}
              disabled={wrong.length === 0}
              className="cursor-pointer px-4 py-2 bg-red-500 text-white rounded-lg disabled:opacity-50"
            >
              Làm lại câu sai ({wrong.length})
            </button>
            <button onClick={() => start(pool, settings.count)} className="cursor-pointer px-4 py-2 bg-violet-600 text-white rounded-lg">
              Làm bài mới
            </button>
            <button onClick={() => setPhase({ name: "setup" })} className="cursor-pointer px-4 py-2 border rounded-lg">
              Đổi cài đặt
            </button>
          </div>
          {wrong.length > 0 && (
            <ul className="text-left divide-y border rounded-lg">
              {wrong.map((q) => {
                const given = answers[questions.indexOf(q)]?.given;
                return (
                  <li key={q.card.uniqueId} className="px-3 py-2 text-sm flex items-center gap-3">
                    <span className="font-jp text-lg min-w-16">{q.card.word}</span>
                    <span className="flex-1">
                      <span className="text-blue-700">{readingOf(q.card)}</span> — {q.card.meaning}
                      {given && <span className="block text-red-600">Bạn trả lời: {given}</span>}
                    </span>
                    <SpeakButton card={q.card} className="!px-2 !py-1 !text-sm" />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Layout>
    );
  }

  const current = answers.length;
  return (
    <PlayingView
      key={current}
      question={questions[current]}
      number={current + 1}
      total={questions.length}
      mode={settings.mode}
      typed={typed}
      setTyped={setTyped}
      nextRef={nextRef}
      onAnswered={(answer) => {
        updateProgress((p) => recordStudyAnswer(p, questions[current].card.uniqueId, answer.correct, today()));
      }}
      onNext={(answer) => {
        const nextAnswers = [...answers, answer];
        setTyped("");
        setPhase(
          nextAnswers.length >= questions.length
            ? { name: "done", questions, answers: nextAnswers }
            : { name: "playing", questions, answers: nextAnswers },
        );
      }}
    />
  );
};

interface PlayingProps {
  question: QuizQuestion;
  number: number;
  total: number;
  mode: QuizMode;
  typed: string;
  setTyped: (v: string) => void;
  nextRef: React.RefObject<HTMLButtonElement | null>;
  onAnswered: (answer: Answer) => void;
  onNext: (answer: Answer) => void;
}

const PlayingView: React.FC<PlayingProps> = ({ question, number, total, mode, typed, setTyped, nextRef, onAnswered, onNext }) => {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const { card } = question;

  const submit = (given: string, correct: boolean) => {
    if (answer) return;
    const result = { given, correct };
    setAnswer(result);
    onAnswered(result);
    // Let Enter go straight to the next question.
    setTimeout(() => nextRef.current?.focus(), 0);
  };

  const prompt = mode === "vi-jp" ? card.meaning : card.word;

  return (
    <Layout>
      <div className="max-w-xl mx-auto text-center space-y-5">
        <p className="text-sm text-gray-600">
          Câu {number}/{total}
        </p>
        <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full bg-violet-600" style={{ width: `${((number - 1) / total) * 100}%` }} />
        </div>
        <div className="rounded-xl bg-violet-50 py-10 px-4 relative">
          {mode !== "vi-jp" && <SpeakButton card={card} className="absolute top-2 right-2" />}
          <p className={`${mode === "vi-jp" ? "text-2xl sm:text-4xl font-semibold" : "text-4xl sm:text-6xl font-jp"}`}>{prompt}</p>
          {mode === "typing" && <p className="mt-2 text-gray-600">{card.meaning}</p>}
        </div>

        {mode === "typing" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!answer) submit(typed, isTypedAnswerCorrect(card, typed));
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
              className="flex-1 border rounded-lg px-3 py-2 text-lg"
            />
            <button
              type="submit"
              disabled={!!answer || typed.trim() === ""}
              className="cursor-pointer px-4 py-2 bg-violet-600 text-white rounded-lg disabled:opacity-50"
            >
              Trả lời
            </button>
          </form>
        ) : (
          <div className="grid sm:grid-cols-2 gap-2">
            {question.options.map((option, i) => {
              const isRight = option === question.answer;
              const chosen = answer?.given === option;
              const tone = !answer
                ? "border-gray-300 hover:border-violet-500"
                : isRight
                  ? "border-green-600 bg-green-50"
                  : chosen
                    ? "border-red-600 bg-red-50"
                    : "border-gray-200 opacity-60";
              return (
                <button
                  key={option}
                  type="button"
                  disabled={!!answer}
                  onClick={() => submit(option, isRight)}
                  className={`cursor-pointer rounded-lg border-2 p-3 text-left ${tone} ${mode === "vi-jp" ? "font-jp text-xl" : ""}`}
                >
                  <span className="text-xs text-gray-500 mr-2">{i + 1}.</span>
                  {option}
                </button>
              );
            })}
          </div>
        )}

        {answer && (
          <div className="space-y-3">
            <p className={answer.correct ? "text-green-700 font-semibold" : "text-red-700 font-semibold"}>
              {answer.correct ? "✓ Chính xác!" : "✗ Chưa đúng"}
            </p>
            <p className="text-sm text-gray-700">
              <span className="font-jp text-lg">{card.word}</span> · {readingOf(card)} · {card.romaji} — {card.meaning}
            </p>
            <button
              ref={nextRef}
              onClick={() => onNext(answer)}
              className="cursor-pointer px-6 py-2 bg-violet-600 text-white rounded-lg"
            >
              {number >= total ? "Xem kết quả" : "Câu tiếp (Enter)"}
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <section className="p-3 sm:p-[22px] min-h-[90vh]">
    <div className="max-w-3xl mx-auto">
      <NavBar />
      <div className="mt-6 bg-white rounded-xl shadow-1 px-4 py-8 text-black">{children}</div>
    </div>
  </section>
);

const QuizPage: React.FC = () => (
  <ClientOnly>
    <QuizContent />
  </ClientOnly>
);

export default QuizPage;
