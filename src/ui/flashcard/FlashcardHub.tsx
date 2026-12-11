"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Brain,
  Check,
  Ear,
  Keyboard,
  Layers,
  ListChecks,
  PenLine,
  Settings2,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import { allAlphabetFlashCards, allDataFlashCards } from "@/data/comon";
import { toggleChapterId } from "@/lib/chapters";
import { type DeckRef, JLPT_LEVELS, decodeDeck, deckTitle, encodeDeck } from "@/lib/decks";
import { deckStats, hardCardIds, srsQueue } from "@/lib/progress";
import type { QuizMode } from "@/lib/quiz";
import { CARD_FONTS, type CardFont, type Settings } from "@/lib/settings";
import { today } from "@/lib/srs";
import { type VisibleFields, VISIBLE_FIELD_KEYS, isRecord, readJSON, readVisibleFields, writeJSON } from "@/lib/storage";
import { progressStore, useHydrated, useProgress, useSettings } from "../common/hooks";
import { Badge, Button, EmptyState, Panel, Segmented, Spinner, cx } from "../common/ui";
import StudySession from "../study/StudySession";
import QuizRunner from "./QuizRunner";
import { dueIds, lessonName, useDeck } from "./useDeck";
import WritingPractice from "./WritingPractice";
import VoicePicker from "../common/VoicePicker";

export type StudyMode = "learn" | "srs" | "quiz" | "typing" | "listen" | "write";

export const STUDY_MODES: { value: StudyMode; label: string; hint: string; icon: typeof Layers }[] = [
  { value: "learn", label: "Lật thẻ", hint: "Lật thẻ, tự đánh giá đã thuộc / chưa thuộc", icon: Layers },
  { value: "srs", label: "Ôn SRS", hint: "Lặp lại ngắt quãng: từ đến hạn + từ mới mỗi ngày", icon: Brain },
  { value: "quiz", label: "Trắc nghiệm", hint: "Chọn 1 trong 4 đáp án", icon: ListChecks },
  { value: "typing", label: "Gõ đáp án", hint: "Gõ cách đọc bằng hiragana hoặc romaji", icon: Keyboard },
  { value: "listen", label: "Nghe", hint: "Nghe phát âm rồi chọn từ đúng", icon: Ear },
  { value: "write", label: "Viết Kanji", hint: "Tập viết từng nét chữ Kanji trong bộ thẻ", icon: PenLine },
];

const isMode = (v: unknown): v is StudyMode => STUDY_MODES.some((m) => m.value === v);

type DeckTab = "lesson" | "alphabet" | "jlpt" | "kanji" | "review";

const DECK_TABS: { value: DeckTab; label: string }[] = [
  { value: "lesson", label: "Giáo trình" },
  { value: "alphabet", label: "Chữ cái" },
  { value: "jlpt", label: "JLPT" },
  { value: "kanji", label: "Kanji" },
  { value: "review", label: "Ôn tập" },
];

const tabOf = (deck: DeckRef): DeckTab => (deck.kind === "due" || deck.kind === "hard" ? "review" : deck.kind);

const SPEAK_OPTIONS: { key: keyof Pick<Settings, "autoSpeak" | "speakOnFlip" | "speakExamples">; label: string }[] = [
  { key: "autoSpeak", label: "Khi hiện thẻ / câu hỏi mới" },
  { key: "speakOnFlip", label: "Khi lật thẻ" },
  { key: "speakExamples", label: "Đọc câu ví dụ ở mặt sau" },
];

const FIELD_LABELS: Record<keyof VisibleFields, string> = { word: "Chữ", reading: "Cách đọc", romaji: "Romaji", type: "Loại từ" };
const DEFAULT_FIELDS: VisibleFields = { word: true, reading: true, romaji: false, type: true };

interface HubPrefs {
  deck: string;
  mode: StudyMode;
  direction: "jp-vi" | "vi-jp";
  count: number;
  newLimit: number;
}

const PREFS_KEY = "flashcardHub";
const QUIZ_COUNTS = [10, 20, 50, 0];
const NEW_LIMITS = [0, 5, 10, 20, 50];
const DEFAULT_PREFS: HubPrefs = { deck: `lesson:${allDataFlashCards[0]?.id ?? 1}`, mode: "learn", direction: "jp-vi", count: 20, newLimit: 10 };

function readPrefs(): HubPrefs {
  const raw = readJSON(PREFS_KEY, isRecord, {});
  // Older pages remembered their chapters under their own keys.
  const legacy = readJSON<unknown>("selectedChapterIds", (v): v is unknown => true, null);
  const legacyDeck = Array.isArray(legacy) && legacy.length > 0 ? `lesson:${legacy.join(",")}` : null;
  const deck = typeof raw.deck === "string" && decodeDeck(raw.deck) ? raw.deck : (legacyDeck && decodeDeck(legacyDeck) ? legacyDeck : DEFAULT_PREFS.deck);
  return {
    deck,
    mode: isMode(raw.mode) ? raw.mode : DEFAULT_PREFS.mode,
    direction: raw.direction === "vi-jp" ? "vi-jp" : "jp-vi",
    count: typeof raw.count === "number" && QUIZ_COUNTS.includes(raw.count) ? raw.count : DEFAULT_PREFS.count,
    newLimit: typeof raw.newLimit === "number" && NEW_LIMITS.includes(raw.newLimit) ? raw.newLimit : DEFAULT_PREFS.newLimit,
  };
}

// ===== Deck picker =====

const Choice: React.FC<{
  active: boolean;
  onClick: () => void;
  title: React.ReactNode;
  meta?: React.ReactNode;
  progress?: number;
  multi?: boolean;
}> = ({ active, onClick, title, meta, progress, multi }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cx(
      "group relative flex w-full items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition cursor-pointer active:scale-[0.98]",
      active ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-brand/60",
    )}
  >
    {multi && (
      <span className={cx("grid size-5 shrink-0 place-items-center rounded-md border", active ? "border-brand bg-brand text-white" : "border-line")}>
        {active && <Check className="size-3.5" />}
      </span>
    )}
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-medium">{title}</span>
      {meta && <span className="block truncate text-xs text-muted">{meta}</span>}
    </span>
    {progress !== undefined && (
      <span className="absolute inset-x-0 bottom-0 h-0.5 bg-surface-2">
        <span className="block h-full bg-good" style={{ width: `${progress * 100}%` }} />
      </span>
    )}
  </button>
);

const DeckPicker: React.FC<{ deck: DeckRef; onChange: (deck: DeckRef) => void }> = ({ deck, onChange }) => {
  const [tab, setTab] = useState<DeckTab>(tabOf(deck));
  const [progress] = useProgress();
  const day = today();

  const chapterList = (kind: "lesson" | "alphabet") => {
    const chapters = kind === "lesson" ? allDataFlashCards : allAlphabetFlashCards;
    const selected = deck.kind === kind ? deck.ids : [];
    return (
      <div className="space-y-2">
        <div className="flex gap-2 text-xs">
          <button type="button" className="text-brand hover:underline cursor-pointer" onClick={() => onChange({ kind, ids: chapters.map((c) => c.id) })}>
            Chọn tất cả
          </button>
          {selected.length > 1 && (
            <button type="button" className="text-muted hover:underline cursor-pointer" onClick={() => onChange({ kind, ids: [selected[0]] })}>
              Chỉ giữ một bài
            </button>
          )}
          <span className="ml-auto text-muted">Chọn được nhiều bài</span>
        </div>
        <div className="grid max-h-[50vh] gap-1.5 overflow-y-auto pr-1 scrollbar-thin sm:grid-cols-2 lg:grid-cols-1">
          {chapters.map((c) => {
            const s = deckStats(c.dataFlashCard, progress, day);
            const active = selected.includes(c.id);
            return (
              <Choice
                key={c.id}
                multi
                active={active}
                onClick={() => {
                  const ids = toggleChapterId(selected, c.id);
                  if (ids.length > 0) onChange({ kind, ids });
                }}
                title={c.chapTer}
                meta={`${s.total} thẻ · thuộc ${s.learned}${s.due ? ` · ${s.due} đến hạn` : ""}`}
                progress={s.total ? s.learned / s.total : 0}
              />
            );
          })}
        </div>
      </div>
    );
  };

  const due = dueIds(progress, day).length;
  const hard = hardCardIds(progress).length;

  return (
    <div className="space-y-3">
      <Segmented label="Nguồn thẻ" value={tab} options={DECK_TABS} onChange={setTab} className="w-full flex-nowrap [&>button]:flex-1 [&>button]:px-1 [&>button]:text-xs" />
      {tab === "lesson" && chapterList("lesson")}
      {tab === "alphabet" && chapterList("alphabet")}
      {tab === "jlpt" && (
        <div className="grid gap-1.5">
          {JLPT_LEVELS.map((level) => (
            <Choice
              key={level}
              active={deck.kind === "jlpt" && deck.level === level}
              onClick={() => onChange({ kind: "jlpt", level })}
              title={`Từ vựng N${level}`}
              meta={level >= 4 ? "Nghĩa tiếng Việt" : "Nghĩa tiếng Anh (đang dịch dần)"}
            />
          ))}
        </div>
      )}
      {tab === "kanji" && (
        <div className="grid gap-1.5">
          <Choice active={deck.kind === "kanji" && deck.level === "lesson"} onClick={() => onChange({ kind: "kanji", level: "lesson" })} title="Kanji trong bài học" meta="Mọi chữ Kanji xuất hiện trong giáo trình" />
          {JLPT_LEVELS.map((level) => (
            <Choice
              key={level}
              active={deck.kind === "kanji" && deck.level === level}
              onClick={() => onChange({ kind: "kanji", level })}
              title={`Kanji N${level}`}
              meta="Âm Hán Việt, On/Kun, nghĩa"
            />
          ))}
        </div>
      )}
      {tab === "review" && (
        <div className="grid gap-1.5">
          <Choice active={deck.kind === "due"} onClick={() => onChange({ kind: "due" })} title="Đến hạn ôn hôm nay" meta={`${due} thẻ từ mọi nguồn`} />
          <Choice active={deck.kind === "hard"} onClick={() => onChange({ kind: "hard" })} title="Sổ từ khó" meta={`${hard} thẻ hay quên`} />
        </div>
      )}
    </div>
  );
};

// ===== Hub =====

const FlashcardHubContent: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [prefs, setPrefs] = useState<HubPrefs>(() => {
    const saved = readPrefs();
    const urlDeck = params.get("deck");
    const urlMode = params.get("mode");
    return {
      ...saved,
      deck: urlDeck && decodeDeck(urlDeck) ? urlDeck : saved.deck,
      mode: isMode(urlMode) ? urlMode : saved.mode,
    };
  });
  const [fields, setFields] = useState<VisibleFields>(() => readVisibleFields(DEFAULT_FIELDS));
  const [settings, setSettings] = useSettings();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [version, setVersion] = useState(0);

  const deck = decodeDeck(prefs.deck) ?? decodeDeck(DEFAULT_PREFS.deck)!;
  const state = useDeck(deck, version);

  // Keep the URL shareable and remember the choice.
  useEffect(() => {
    writeJSON(PREFS_KEY, prefs);
    const query = `?deck=${prefs.deck}&mode=${prefs.mode}`;
    if (window.location.search !== query) router.replace(`${pathname}${query}`, { scroll: false });
  }, [prefs, pathname, router]);

  const update = (patch: Partial<HubPrefs>) => setPrefs((p) => ({ ...p, ...patch }));
  const updateFields = (next: VisibleFields) => {
    setFields(next);
    writeJSON("visibleFields", next);
  };

  const cards = state.status === "ready" ? state.cards : null;
  // The SRS queue is fixed when the session opens, so grading does not reshuffle it.
  const srsCards = useMemo(
    () => (cards && prefs.mode === "srs" ? srsQueue(cards, progressStore.get(), today(), prefs.newLimit) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cards, prefs.mode, prefs.newLimit, version],
  );

  const title = deckTitle(deck, lessonName);
  const bigWord = deck.kind === "alphabet" || deck.kind === "kanji";
  const mode = STUDY_MODES.find((m) => m.value === prefs.mode)!;
  const sessionKey = `${prefs.deck}|${prefs.mode}|${prefs.direction}|${prefs.count}|${prefs.newLimit}|${version}`;
  // Where the current round is saved: one per deck and mode (and quiz options), so each resumes on its own.
  const storageKey = `flashcard:${prefs.deck}|${prefs.mode}${prefs.mode === "quiz" ? `|${prefs.direction}` : ""}${["quiz", "typing", "listen"].includes(prefs.mode) ? `|${prefs.count}` : ""}`;
  const quizMode: QuizMode = prefs.mode === "quiz" ? prefs.direction : (prefs.mode as QuizMode);

  let body: React.ReactNode;
  if (state.status === "loading") body = <Spinner label="Đang tải bộ thẻ…" />;
  else if (state.status === "error")
    body = (
      <Panel>
        <EmptyState icon="📡" title="Không tải được bộ thẻ">
          {state.message}. Kiểm tra kết nối mạng rồi{" "}
          <button type="button" className="text-brand underline cursor-pointer" onClick={() => setVersion((v) => v + 1)}>
            thử lại
          </button>
          .
        </EmptyState>
      </Panel>
    );
  else if (state.cards.length === 0)
    body = (
      <Panel>
        <EmptyState icon={deck.kind === "due" ? "🎉" : "🗂️"} title={deck.kind === "due" ? "Hôm nay không còn thẻ đến hạn!" : deck.kind === "hard" ? "Sổ từ khó đang trống" : "Bộ thẻ trống"}>
          {deck.kind === "hard" ? "Từ nào bạn quên nhiều lần sẽ tự vào đây để ôn riêng." : "Chọn một bộ thẻ khác để học tiếp."}
        </EmptyState>
      </Panel>
    );
  else if (prefs.mode === "learn" || prefs.mode === "srs")
    body = (
      <StudySession
        key={sessionKey}
        storageKey={storageKey}
        deck={prefs.mode === "srs" ? (srsCards ?? []) : state.cards}
        title={title}
        fields={fields}
        grading={prefs.mode === "srs" ? "srs" : "binary"}
        wordClassName={bigWord ? "text-7xl sm:text-9xl" : "text-5xl sm:text-7xl"}
        onToggleReading={() => updateFields({ ...fields, reading: !fields.reading })}
        emptyMessage={
          <EmptyState icon="🎉" title="Không còn thẻ cần ôn trong bộ này">
            Bạn đã ôn hết thẻ đến hạn. Tăng số từ mới mỗi ngày trong Tuỳ chọn, hoặc học bằng chế độ Lật thẻ.
          </EmptyState>
        }
      />
    );
  else if (prefs.mode === "write") body = <WritingPractice key={sessionKey} cards={state.cards} storageKey={storageKey} />;
  else body = <QuizRunner key={sessionKey} cards={state.cards} mode={quizMode} count={prefs.count} storageKey={storageKey} />;

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className={cx("lg:block", pickerOpen ? "block animate-fade-up lg:animate-none" : "hidden")}>
        <Panel className="space-y-3 p-3 lg:sticky lg:top-6">
          <p className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">Bộ thẻ</p>
          <DeckPicker
            deck={deck}
            onChange={(next) => {
              update({ deck: encodeDeck(next) });
            }}
          />
          <Button tone="primary" className="w-full lg:hidden" onClick={() => setPickerOpen(false)}>
            Học bộ này
          </Button>
        </Panel>
      </aside>

      <section className="min-w-0 space-y-3 sm:space-y-5">
        {/* Compact on phones so the card and its buttons fit on one screen. */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="min-w-0 flex-1">
            <p className="hidden text-xs font-semibold uppercase tracking-wide text-muted sm:block">Flashcard</p>
            <h1 key={title} className="truncate text-xl font-bold sm:text-3xl animate-fade-up">
              {title}
            </h1>
            <p className="truncate text-xs text-muted sm:text-sm">
              {cards ? `${cards.length} thẻ` : "…"}
              <span className="hidden sm:inline"> · {mode.hint}</span>
            </p>
          </div>
          <Button tone="secondary" className="shrink-0 max-sm:!px-3 lg:hidden" onClick={() => setPickerOpen((o) => !o)} aria-label="Đổi bộ thẻ">
            <BookOpen className="size-4" /> <span className="hidden sm:inline">Đổi bộ thẻ</span>
          </Button>
          <Button
            tone={optionsOpen ? "primary" : "secondary"}
            className="shrink-0 max-sm:!px-3"
            onClick={() => setOptionsOpen((o) => !o)}
            aria-expanded={optionsOpen}
            aria-label="Tuỳ chọn"
          >
            <SlidersHorizontal className="size-4" /> <span className="hidden sm:inline">Tuỳ chọn</span>
          </Button>
        </div>

        <div className="-mx-1 overflow-x-auto px-1 scrollbar-none">
          <div role="tablist" aria-label="Chế độ học" className="flex min-w-max gap-1.5">
            {STUDY_MODES.map((m) => {
              const Icon = m.icon;
              const active = m.value === prefs.mode;
              return (
                <button
                  key={m.value}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  title={m.hint}
                  onClick={() => update({ mode: m.value })}
                  className={cx(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium transition cursor-pointer active:scale-95 sm:gap-2 sm:px-3.5 sm:py-2",
                    active ? "border-brand bg-brand text-white shadow-card" : "border-line bg-surface text-muted hover:text-fg",
                  )}
                >
                  <Icon className="size-4" />
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {optionsOpen && (
          <Panel className="grid gap-4 p-4 sm:grid-cols-2 animate-fade-up">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                <Settings2 className="size-4" /> Mặt thẻ hiển thị
              </p>
              <div className="flex flex-wrap gap-1.5">
                {VISIBLE_FIELD_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={fields[key]}
                    onClick={() => updateFields({ ...fields, [key]: !fields[key] })}
                    className={cx(
                      "rounded-lg border px-3 py-1 text-sm cursor-pointer",
                      fields[key] ? "border-brand bg-brand-soft text-brand" : "border-line text-muted",
                    )}
                  >
                    {FIELD_LABELS[key]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Phông chữ Kanji trên thẻ</p>
              <Segmented<CardFont>
                label="Phông chữ Kanji trên thẻ"
                value={settings.cardFont}
                options={CARD_FONTS.map((f) => ({ value: f.value, label: <span className={`font-${f.value}`}>{f.label} 漢字</span> }))}
                onChange={(cardFont) => setSettings((s) => ({ ...s, cardFont }))}
              />
            </div>
            <div className="sm:col-span-2">
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                <Volume2 className="size-4" /> Tự phát âm
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SPEAK_OPTIONS.map((o) => (
                  <button
                    key={o.key}
                    type="button"
                    aria-pressed={settings[o.key]}
                    onClick={() => setSettings((s) => ({ ...s, [o.key]: !s[o.key] }))}
                    className={cx(
                      "rounded-lg border px-3 py-1 text-sm cursor-pointer active:scale-95 transition",
                      settings[o.key] ? "border-brand bg-brand-soft text-brand" : "border-line text-muted",
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              <details className="mt-3 rounded-xl border border-line p-3 [&[open]>summary]:mb-3">
                <summary className="cursor-pointer text-sm font-medium">Giọng đọc tiếng Nhật</summary>
                <VoicePicker />
              </details>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Nghĩa câu ví dụ</p>
              <Segmented
                label="Nghĩa câu ví dụ"
                value={settings.showExampleMeaning ? "show" : "hide"}
                options={[
                  { value: "hide", label: "Ẩn, bấm để xem" },
                  { value: "show", label: "Luôn hiện" },
                ]}
                onChange={(v) => setSettings((s) => ({ ...s, showExampleMeaning: v === "show" }))}
              />
            </div>
            {prefs.mode === "srs" && (
              <div>
                <p className="mb-2 text-sm font-semibold">Từ mới mỗi lượt</p>
                <Segmented
                  label="Từ mới mỗi lượt"
                  value={String(prefs.newLimit)}
                  options={NEW_LIMITS.map((n) => ({ value: String(n), label: String(n) }))}
                  onChange={(v) => update({ newLimit: Number(v) })}
                />
              </div>
            )}
            {(prefs.mode === "quiz" || prefs.mode === "typing" || prefs.mode === "listen") && (
              <div>
                <p className="mb-2 text-sm font-semibold">Số câu</p>
                <Segmented
                  label="Số câu"
                  value={String(prefs.count)}
                  options={QUIZ_COUNTS.map((n) => ({ value: String(n), label: n === 0 ? "Tất cả" : String(n) }))}
                  onChange={(v) => update({ count: Number(v) })}
                />
              </div>
            )}
            {prefs.mode === "quiz" && (
              <div>
                <p className="mb-2 text-sm font-semibold">Chiều câu hỏi</p>
                <Segmented
                  label="Chiều câu hỏi"
                  value={prefs.direction}
                  options={[
                    { value: "jp-vi", label: "Nhật → Việt" },
                    { value: "vi-jp", label: "Việt → Nhật" },
                  ]}
                  onChange={(direction) => update({ direction })}
                />
              </div>
            )}
          </Panel>
        )}

        {prefs.mode === "srs" && srsCards && cards && (
          <div className="hidden flex-wrap gap-2 text-sm sm:flex">
            <Badge tone="brand">{srsCards.length} thẻ lượt này</Badge>
            <Badge tone="muted">Bộ thẻ có {cards.length} thẻ</Badge>
          </div>
        )}

        <div key={`${prefs.deck}|${prefs.mode}`} className="animate-fade-up">
          {body}
        </div>
      </section>
    </div>
  );
};

const FlashcardHub: React.FC = () => {
  const hydrated = useHydrated();
  return hydrated ? <FlashcardHubContent /> : <Spinner />;
};

export default FlashcardHub;
