"use client";
import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, Dumbbell, Headphones, ListChecks, MessageCircle, Shuffle, UserRoundCog } from "lucide-react";
import { dialoguesOf, normalizeLessons, pointsOf, studiedLessons } from "@/lib/grammar";
import { canGenerate } from "@/lib/convo/engine";
import { addNewConvo, allConvos } from "@/lib/convo/store";
import { THEMES, type ConvoLength, type Theme } from "@/lib/convo/types";
import { isRecord } from "@/lib/storage";
import { stopSpeaking } from "@/lib/speech";
import { useConvoStore, useGrammarStudy, useHydrated, useProgress, useSavedState } from "../common/hooks";
import { Button, EmptyState, PageHeader, Panel, Segmented, Spinner, cx } from "../common/ui";
import VoicePicker from "../common/VoicePicker";
import LessonPicker from "./LessonPicker";
import ListenView from "./ListenView";
import PointsView from "./PointsView";
import PracticeView from "./PracticeView";
import QuizView from "./QuizView";
import ShadowView from "./ShadowView";

type Tab = "points" | "listen" | "shadow" | "practice" | "quiz";

const TABS: { value: Tab; label: string; short: string; icon: React.ElementType }[] = [
  { value: "points", label: "Mẫu ngữ pháp", short: "Mẫu câu", icon: BookOpen },
  { value: "listen", label: "Nghe hội thoại", short: "Nghe", icon: Headphones },
  { value: "shadow", label: "Shadowing", short: "Shadow", icon: MessageCircle },
  { value: "practice", label: "Luyện tập", short: "Luyện", icon: Dumbbell },
  { value: "quiz", label: "Kiểm tra", short: "Kiểm tra", icon: ListChecks },
];

interface PageState {
  lessons: number[];
  tab: Tab;
  /** Position in the grammar points of the chosen lessons. */
  point: number;
  /** Conversation opened in the practice tab. */
  practiceId?: string;
}

const LENGTH_OPTIONS: { value: ConvoLength; label: string }[] = [
  { value: "short", label: "Ngắn" },
  { value: "medium", label: "Vừa" },
  { value: "long", label: "Dài" },
];

const isPageState = (v: unknown): v is PageState =>
  isRecord(v) && Array.isArray(v.lessons) && TABS.some((t) => t.value === v.tab) && Number.isInteger(v.point);

const GrammarContent: React.FC = () => {
  const [progress] = useProgress();
  const [study] = useGrammarStudy();
  const studied = useMemo(() => studiedLessons(Object.keys(progress.cards), study), [progress.cards, study]);
  const [state, setState] = useSavedState<PageState>(
    "grammar:page",
    () => ({ lessons: studied.length > 0 ? studied : [1], tab: "points", point: 0 }),
    isPageState,
  );
  const lessons = normalizeLessons(state.lessons);
  const [pickerOpen, setPickerOpen] = useState(lessons.length === 0);
  const [focusDialogue, setFocusDialogue] = useState<string | null>(null);
  const [voicesOpen, setVoicesOpen] = useState(false);

  const points = useMemo(() => pointsOf(lessons), [lessons]);
  const [convos, setConvos] = useConvoStore();
  const generated = useMemo(() => allConvos(convos), [convos]);
  const lessonDialogues = useMemo(() => dialoguesOf(lessons), [lessons]);
  // Generated conversations first (newest, then saved), then the lesson dialogues.
  const dialogues = useMemo(() => [...generated, ...lessonDialogues], [generated, lessonDialogues]);
  const lessonsKey = lessons.join(",");
  const generatable = useMemo(() => canGenerate(lessons), [lessons]);

  const newConvo = () => {
    stopSpeaking();
    // The store is read fresh so that the new conversation is never one made before.
    setConvos((s) => {
      const { store, convo } = addNewConvo(s, lessons);
      if (convo) {
        setFocusDialogue(convo.id);
        setState((p) => ({ ...p, practiceId: convo.id }));
      }
      return store;
    });
  };

  // Lessons changed (or nothing made yet): start with a new conversation for them.
  const needsConvo = generatable && convos.recent[0]?.lessons.join(",") !== lessonsKey && (state.tab === "listen" || state.tab === "shadow" || state.tab === "practice");
  useEffect(() => {
    if (needsConvo) newConvo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsConvo, lessonsKey]);

  const setTab = (tab: Tab) => {
    stopSpeaking();
    setState((s) => ({ ...s, tab }));
  };
  const setLessons = (next: number[]) => {
    stopSpeaking();
    setState((s) => ({ ...s, lessons: next, point: 0 }));
  };

  let body: React.ReactNode;
  if (lessons.length === 0) {
    body = (
      <Panel>
        <EmptyState icon="📮" title="Chọn ít nhất một bài để bắt đầu">
          Bấm vào ô “Bài đang học” phía trên, chọn từng bài hoặc “Chọn các bài đã học”.
        </EmptyState>
      </Panel>
    );
  } else if (state.tab === "points") {
    body = (
      <PointsView
        points={points}
        index={state.point}
        onIndex={(point) => setState((s) => ({ ...s, point }))}
        onListenLesson={(lesson) => {
          setFocusDialogue(lessonDialogues.find((d) => d.lesson === lesson)?.id ?? null);
          setTab("listen");
        }}
      />
    );
  } else if (state.tab === "listen" || state.tab === "shadow" || state.tab === "practice") {
    body = (
      <div className="space-y-3">
        <Panel className="space-y-3 p-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
              <Shuffle className="size-5" />
            </span>
            <p className="min-w-0 flex-1 text-sm">
              <span className="block font-semibold">Tạo hội thoại mới</span>
              <span className="text-muted">
                {generatable
                  ? `Mỗi lần một đoạn chưa từng có, dùng mẫu câu và từ vựng bài ${lessons.join(", ")}.`
                  : "Hội thoại tự tạo hiện có cho bài 1–25. Các bài N4 dùng hội thoại của bài."}
              </span>
            </p>
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
              <Button size="sm" tone={voicesOpen ? "primary" : "secondary"} onClick={() => setVoicesOpen((o) => !o)} aria-expanded={voicesOpen}>
                <UserRoundCog className="size-4" /> Giọng đọc
              </Button>
              <Button size="sm" tone="primary" onClick={newConvo} disabled={!generatable}>
                <Shuffle className="size-4" /> Tạo đoạn mới
              </Button>
            </div>
          </div>
          {generatable && (
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <Segmented
                label="Độ dài"
                value={convos.length}
                onChange={(length) => setConvos((s) => ({ ...s, length }))}
                options={LENGTH_OPTIONS}
              />
              <label className="flex items-center gap-2 text-sm">
                <span className="text-muted">Chủ đề</span>
                <select
                  value={convos.theme}
                  onChange={(e) => setConvos((s) => ({ ...s, theme: e.target.value as Theme | "all" }))}
                  className="rounded-lg border border-line bg-surface px-2 py-1.5 text-sm"
                >
                  <option value="all">Tất cả</option>
                  {THEMES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </Panel>
        {voicesOpen && (
          <Panel className="p-4 animate-fade-up">
            <p className="mb-3 text-sm font-semibold">Chọn giọng cho từng người nói</p>
            <VoicePicker />
          </Panel>
        )}
        {state.tab === "listen" ? (
          <ListenView
            dialogues={dialogues}
            focusId={focusDialogue}
            onPractice={(id) => {
              stopSpeaking();
              setState((s) => ({ ...s, practiceId: id, tab: "practice" }));
            }}
          />
        ) : state.tab === "shadow" ? (
          <ShadowView dialogues={dialogues} focusId={focusDialogue} />
        ) : (
          <PracticeView dialogues={dialogues} selectedId={state.practiceId ?? null} onSelect={(practiceId) => setState((s) => ({ ...s, practiceId }))} />
        )}
      </div>
    );
  } else {
    body = <QuizView key={lessons.join(",")} lessons={lessons} />;
  }

  return (
    <div className="space-y-4">
      <LessonPicker selected={lessons} onChange={setLessons} studied={studied} progress={progress} open={pickerOpen} onOpenChange={setPickerOpen} />

      <div role="tablist" aria-label="Cách học" className="grid grid-cols-5 gap-1 rounded-2xl bg-surface-2 p-1">
        {TABS.map(({ value, label, short, icon: Icon }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={state.tab === value}
            onClick={() => setTab(value)}
            className={cx(
              "flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 text-xs font-medium transition cursor-pointer active:scale-95 sm:flex-row sm:gap-2 sm:text-sm",
              state.tab === value ? "bg-surface text-brand shadow-card" : "text-muted hover:text-fg",
            )}
          >
            <Icon className="size-5 shrink-0 sm:size-4" />
            <span className="sm:hidden">{short}</span>
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      <div key={`${state.tab}|${lessons.join(",")}`} className="animate-fade-up">
        {body}
      </div>
    </div>
  );
};

const GrammarPage: React.FC = () => {
  // Saved lessons and positions live in this browser, so render after hydration.
  const hydrated = useHydrated();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Ngữ pháp" subtitle="Học theo bài: N5 là bài 1–25, N4 là bài 26–50. Xem mẫu câu, nghe hội thoại mới mỗi lần, shadowing, luyện tập và tự kiểm tra." />
      {hydrated ? <GrammarContent /> : <Spinner />}
    </div>
  );
};

export default GrammarPage;
