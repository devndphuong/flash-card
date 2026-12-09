"use client";
import Link from "next/link";
import React from "react";
import { ArrowRight, BookOpenText, Brain, Flame, Languages, Mail, NotebookPen, Search, Shapes, Target, Type } from "lucide-react";
import { decodeDeck, deckTitle } from "@/lib/decks";
import { hardCardIds, streak as computeStreak } from "@/lib/progress";
import { DAILY_GOAL_CHOICES } from "@/lib/settings";
import { addDays, isLearned, today } from "@/lib/srs";
import { isRecord, readJSON } from "@/lib/storage";
import { useHydrated, useProgress, useSettings } from "../common/hooks";
import { Panel, ProgressRing, Spinner, cx } from "../common/ui";
import { dueIds, lessonName } from "../flashcard/useDeck";

const TILES = [
  { href: "/flashcard?deck=lesson:1&mode=learn", title: "Giáo trình", text: "Từ vựng theo bài", icon: NotebookPen, tone: "from-violet-500 to-indigo-500" },
  { href: "/flashcard?deck=alphabet:1,2&mode=learn", title: "Bảng chữ cái", text: "Hiragana · Katakana", icon: Type, tone: "from-pink-500 to-rose-500" },
  { href: "/flashcard?deck=jlpt:5&mode=learn", title: "JLPT N5 → N1", text: "8.000+ từ theo cấp độ", icon: Languages, tone: "from-sky-500 to-cyan-500" },
  { href: "/grammar", title: "Ngữ pháp theo bài", text: "Hội thoại, shadowing N5 · N4", icon: Mail, tone: "from-red-500 to-blue-600" },
  { href: "/kanji", title: "Kanji", text: "Hán Việt, nét viết, tập viết", icon: BookOpenText, tone: "from-amber-500 to-orange-500" },
  { href: "/radicals", title: "214 bộ thủ", text: "Gốc rễ của chữ Hán", icon: Shapes, tone: "from-emerald-500 to-teal-500" },
  { href: "/search", title: "Tra cứu", text: "Kanji, kana, romaji, tiếng Việt", icon: Search, tone: "from-slate-500 to-slate-700" },
];

const greeting = () => {
  const h = new Date().getHours();
  return h < 11 ? "Chào buổi sáng" : h < 14 ? "Chào buổi trưa" : h < 18 ? "Chào buổi chiều" : "Chào buổi tối";
};

const HomeContent: React.FC = () => {
  const [progress] = useProgress();
  const [settings, setSettings] = useSettings();
  const day = today();
  const done = progress.activity[day] ?? 0;
  const goal = settings.dailyGoal;
  const streak = computeStreak(progress.activity, day);
  const due = dueIds(progress, day).length;
  const hard = hardCardIds(progress).length;
  const learned = Object.values(progress.cards).filter(isLearned).length;
  const week = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6));
  const maxWeek = Math.max(goal, ...week.map((d) => progress.activity[d] ?? 0));

  const last = readJSON(PREFS_KEY, isRecord, {});
  const lastDeck = typeof last.deck === "string" ? decodeDeck(last.deck) : null;
  const lastHref = lastDeck ? `/flashcard?deck=${last.deck}&mode=${typeof last.mode === "string" ? last.mode : "learn"}` : "/flashcard";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted">{greeting()} 👋</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Hôm nay học gì nhỉ? <span className="font-jp">頑張って！</span>
        </h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="flex items-center gap-5 p-5 lg:col-span-2">
          <ProgressRing value={done / goal} size={132} stroke={12} label={`Mục tiêu hôm nay: ${done}/${goal}`}>
            <div>
              <p className="text-3xl font-bold">{done}</p>
              <p className="text-xs text-muted">/ {goal} thẻ</p>
            </div>
          </ProgressRing>
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="flex items-center gap-1.5 font-semibold">
                <Target className="size-4 text-brand" /> Mục tiêu mỗi ngày
              </p>
              <p className="text-sm text-muted">
                {done >= goal ? "Đã hoàn thành mục tiêu hôm nay! 🎉" : `Còn ${goal - done} thẻ nữa là đạt mục tiêu.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Mục tiêu mỗi ngày">
              {DAILY_GOAL_CHOICES.map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={goal === n}
                  onClick={() => setSettings((s) => ({ ...s, dailyGoal: n }))}
                  className={cx(
                    "rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer",
                    goal === n ? "border-brand bg-brand text-white" : "border-line text-muted hover:text-fg",
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex h-12 items-end gap-1.5" role="img" aria-label="Số thẻ đã học 7 ngày qua">
              {week.map((d) => {
                const n = progress.activity[d] ?? 0;
                return (
                  <div key={d} className="flex flex-1 flex-col items-center gap-0.5" title={`${d}: ${n} thẻ`}>
                    <div
                      className={cx("w-full rounded-t", n >= goal ? "bg-good" : d === day ? "bg-brand" : "bg-brand/40")}
                      style={{ height: `${Math.max(n ? 8 : 2, (n / maxWeek) * 36)}px` }}
                    />
                    <span className="text-[10px] text-muted">{d.slice(8)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Panel>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
          <Panel className="flex items-center gap-3 p-4">
            <span className="grid size-12 place-items-center rounded-2xl bg-warn-soft text-warn">
              <Flame className="size-6" />
            </span>
            <div>
              <p className="text-2xl font-bold">{streak} ngày</p>
              <p className="text-xs text-muted">Chuỗi ngày học</p>
            </div>
          </Panel>
          <Panel className="flex items-center gap-3 p-4">
            <span className="grid size-12 place-items-center rounded-2xl bg-good-soft text-good">
              <Brain className="size-6" />
            </span>
            <div>
              <p className="text-2xl font-bold">{learned}</p>
              <p className="text-xs text-muted">Thẻ đã học</p>
            </div>
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/flashcard?deck=due&mode=srs"
          className="group flex items-center gap-4 rounded-2xl bg-gradient-to-br from-brand to-indigo-600 p-5 text-white shadow-card transition hover:-translate-y-0.5"
        >
          <div className="flex-1">
            <p className="text-sm opacity-90">Ôn tập lặp lại ngắt quãng</p>
            <p className="text-2xl font-bold">{due > 0 ? `${due} thẻ đến hạn` : "Không có thẻ đến hạn"}</p>
            <p className="text-sm opacity-90">{due > 0 ? "Ôn ngay để nhớ lâu hơn" : "Học thêm từ mới để có lịch ôn"}</p>
          </div>
          <ArrowRight className="size-6 transition group-hover:translate-x-1" />
        </Link>
        <Link href={lastHref} className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted">Học tiếp</p>
            <p className="truncate text-xl font-bold">{lastDeck ? deckTitle(lastDeck, lessonName) : "Chọn bộ thẻ đầu tiên"}</p>
            <p className="text-sm text-muted">
              {hard > 0 ? (
                <>
                  Sổ từ khó: <b className="text-bad">{hard}</b> thẻ
                </>
              ) : (
                "Mọi chế độ học trong một chỗ"
              )}
            </p>
          </div>
          <ArrowRight className="size-6 text-brand transition group-hover:translate-x-1" />
        </Link>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Khám phá</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {TILES.map((t) => {
            const Icon = t.icon;
            return (
              <Link key={t.href} href={t.href} className="group rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-brand">
                <span className={cx("mb-3 grid size-11 place-items-center rounded-xl bg-gradient-to-br text-white", t.tone)}>
                  <Icon className="size-5" />
                </span>
                <p className="font-semibold">{t.title}</p>
                <p className="text-sm text-muted">{t.text}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const PREFS_KEY = "flashcardHub";

const HomePage: React.FC = () => (useHydrated() ? <HomeContent /> : <Spinner />);

export default HomePage;
