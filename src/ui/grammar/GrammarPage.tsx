"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Ear,
  Eye,
  EyeOff,
  Grid2x2,
  Mail,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from "lucide-react";
import { SPEAKERS, type DialogueLine, type GrammarPoint } from "@/data/grammar";
import { grammarByLevel, grammarProgressId, parseMarked, plainText } from "@/lib/grammar";
import { recordStudyAnswer } from "@/lib/progress";
import { canSpeak, speakLines, stopSpeaking } from "@/lib/speech";
import { isLearned, today } from "@/lib/srs";
import { useHydrated, useProgress, useSettings } from "../common/hooks";
import { Badge, Button, PageHeader, Panel, ProgressBar, Segmented, cx } from "../common/ui";

type Level = "5" | "4";
type View = "card" | "album";

const PITCH = { A: 0.85, B: 1.25 } as const;

/** One dialogue line, with the grammar point highlighted. */
const MarkedText: React.FC<{ source: string }> = ({ source }) => (
  <>
    {parseMarked(source).map((s, i) =>
      s.mark ? (
        <span key={i} className="postcard-mark font-semibold">
          {s.text}
        </span>
      ) : (
        <React.Fragment key={i}>{s.text}</React.Fragment>
      ),
    )}
  </>
);

const Line: React.FC<{
  line: DialogueLine;
  active: boolean;
  hideJapanese: boolean;
  revealed: boolean;
  speech: boolean;
  showMeaning: boolean;
  onToggleMeaning: () => void;
  onPlay: () => void;
}> = ({ line, active, hideJapanese, revealed, speech, showMeaning, onToggleMeaning, onPlay }) => {
  const speaker = SPEAKERS[line.who];
  const right = line.who === "B";
  const hidden = hideJapanese && !revealed;
  return (
    <li className={cx("flex gap-2.5 rounded-xl px-2 py-2 transition-colors", active && "postcard-line-active", right && "flex-row-reverse text-right")}>
      <span
        aria-hidden
        className={cx(
          "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold text-white font-jp",
          right ? "bg-[var(--airmail-blue)]" : "bg-[var(--airmail-red)]",
        )}
      >
        {speaker.name[0]}
      </span>
      <div className="min-w-0 flex-1">
        <div className={cx("flex items-start gap-1", right && "flex-row-reverse")}>
          <button
            type="button"
            onClick={onPlay}
            className={cx(
              "font-card text-left text-lg leading-relaxed sm:text-xl cursor-pointer rounded-md transition",
              right && "text-right",
              hidden && "postcard-hidden-text",
            )}
            title={hidden ? "Bấm để nghe và hiện câu" : "Bấm để nghe"}
            aria-label={hidden ? `Câu của ${speaker.name}, bấm để nghe` : undefined}
          >
            <span className="sr-only">{speaker.name}: </span>
            <MarkedText source={line.ja} />
          </button>
          {speech && (
            <button type="button" onClick={onPlay} aria-label="Nghe câu này" className="mt-1 shrink-0 rounded-full p-1 postcard-muted hover:text-[var(--airmail-blue)] cursor-pointer">
              <Volume2 className="size-4" />
            </button>
          )}
        </div>
        <div className={cx("mt-0.5 flex items-center gap-1.5 text-sm", right && "flex-row-reverse")}>
          <button
            type="button"
            onClick={onToggleMeaning}
            aria-pressed={showMeaning}
            aria-label={showMeaning ? "Ẩn nghĩa" : "Xem nghĩa"}
            className="shrink-0 rounded-full p-0.5 postcard-muted hover:text-[var(--airmail-blue)] cursor-pointer"
          >
            {showMeaning ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
          </button>
          {showMeaning ? (
            <span className="postcard-muted animate-fade-in">{line.vi}</span>
          ) : (
            <button type="button" onClick={onToggleMeaning} className="postcard-muted italic cursor-pointer hover:underline">
              Xem nghĩa
            </button>
          )}
        </div>
      </div>
    </li>
  );
};

const Stamp: React.FC<{ level: number; number: number }> = ({ level, number }) => (
  <div className="postcard-stamp shrink-0 rotate-3" aria-hidden>
    <div className="grid h-[4.5rem] w-[3.75rem] place-items-center rounded-[2px] bg-[var(--paper)] text-center">
      <div>
        <div className="font-jp text-[10px] tracking-widest postcard-muted">文法</div>
        <div className="text-xl font-black leading-none text-[var(--airmail-red)]">N{level}</div>
        <div className="mt-0.5 text-[10px] font-semibold postcard-muted">No.{String(number).padStart(2, "0")}</div>
      </div>
    </div>
  </div>
);

const Postmark: React.FC<{ fresh: boolean }> = ({ fresh }) => {
  const d = new Date();
  return (
    <div
      className={cx("postcard-postmark pointer-events-none grid size-[4.5rem] place-items-center text-center", fresh && "animate-stamp")}
      aria-label="Đã thuộc"
    >
      <div className="leading-tight">
        <div className="font-jp text-xl font-black">済</div>
        <div className="text-[9px] font-semibold">
          {d.getMonth() + 1}.{d.getDate()}
        </div>
      </div>
    </div>
  );
};

const Postcard: React.FC<{
  point: GrammarPoint;
  number: number;
  learned: boolean;
  freshStamp: boolean;
  playing: number;
  hideJapanese: boolean;
  revealed: Set<number>;
  speech: boolean;
  meaningShown: (i: number) => boolean;
  onToggleMeaning: (i: number) => void;
  onPlayLine: (i: number) => void;
}> = ({ point, number, learned, freshStamp, playing, hideJapanese, revealed, speech, meaningShown, onToggleMeaning, onPlayLine }) => (
  <article className="postcard animate-card-in" aria-label={`Bưu thiếp ngữ pháp ${point.pattern}`}>
    <div className="postcard-paper relative grid gap-0 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Front side: the pattern */}
      <section className="relative p-5 sm:p-6 md:border-r md:border-dashed postcard-divider border-b border-dashed md:border-b-0">
        <div className="flex items-start justify-between gap-3">
          <div className="font-jp text-xs tracking-[0.3em] postcard-muted">郵便はがき</div>
          <Stamp level={point.level} number={number} />
        </div>
        <h2 className="mt-2 font-card text-3xl font-bold leading-tight sm:text-4xl break-words">{point.pattern}</h2>
        <p className="mt-2 text-lg font-semibold text-[var(--airmail-blue)]">{point.meaning}</p>
        <p className="mt-3 inline-block rounded-lg border postcard-divider px-2.5 py-1 font-jp text-sm">{point.form}</p>
        <p className="mt-3 text-sm leading-relaxed postcard-muted">{point.note}</p>
        {learned && (
          <div className="absolute right-[5.25rem] top-6 sm:right-24">
            <Postmark fresh={freshStamp} />
          </div>
        )}
      </section>

      {/* Back side: the dialogue, written like a letter on ruled lines */}
      <section className="p-3 sm:p-5">
        <div className="mb-1 flex items-center justify-between px-2 text-xs postcard-muted">
          <span className="font-jp">
            {SPEAKERS.A.name} · {SPEAKERS.B.name}
          </span>
          <span>Hội thoại</span>
        </div>
        <ol className="space-y-0.5">
          {point.dialogue.map((line, i) => (
            <Line
              key={i}
              line={line}
              active={playing === i}
              hideJapanese={hideJapanese}
              revealed={revealed.has(i)}
              speech={speech}
              showMeaning={meaningShown(i)}
              onToggleMeaning={() => onToggleMeaning(i)}
              onPlay={() => onPlayLine(i)}
            />
          ))}
        </ol>
      </section>
    </div>
  </article>
);

const MiniCard: React.FC<{ point: GrammarPoint; number: number; learned: boolean; onOpen: () => void }> = ({ point, number, learned, onOpen }) => (
  <button type="button" onClick={onOpen} className="postcard press text-left cursor-pointer transition hover:-translate-y-0.5">
    <div className="postcard-paper relative h-full min-h-28 p-3">
      <div className="flex items-center justify-between text-[10px] postcard-muted">
        <span className="font-jp tracking-widest">No.{String(number).padStart(2, "0")}</span>
        <span className="font-bold text-[var(--airmail-red)]">N{point.level}</span>
      </div>
      <div className="mt-1 font-card text-lg font-bold leading-snug break-words">{point.pattern}</div>
      <div className="mt-0.5 text-xs postcard-muted line-clamp-2">{point.meaning}</div>
      {learned && (
        <span className="postcard-postmark absolute bottom-2 right-2 grid size-9 place-items-center font-jp text-sm font-black" aria-label="Đã thuộc">
          済
        </span>
      )}
    </div>
  </button>
);

const GrammarPage: React.FC = () => {
  const hydrated = useHydrated();
  const [store, setStore] = useProgress();
  const [settings] = useSettings();
  const [level, setLevel] = useState<Level>("5");
  const [view, setView] = useState<View>("card");
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(-1);
  const [hideJapanese, setHideJapanese] = useState(false);
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set());
  const [toggled, setToggled] = useState<Set<number>>(() => new Set());
  const [freshStamp, setFreshStamp] = useState<string | null>(null);
  const advanceTimer = useRef<number | undefined>(undefined);
  const speech = hydrated && canSpeak();

  const points = useMemo(() => grammarByLevel(Number(level) as 4 | 5), [level]);
  const point = points[Math.min(index, points.length - 1)];
  const learnedCount = hydrated ? points.filter((p) => isLearned(store.cards[grammarProgressId(p)])).length : 0;
  const learned = hydrated && isLearned(store.cards[grammarProgressId(point)]);

  const resetCard = useCallback(() => {
    window.clearTimeout(advanceTimer.current);
    stopSpeaking();
    setPlaying(-1);
    setRevealed(new Set());
    setToggled(new Set());
    setFreshStamp(null);
  }, []);

  const goTo = useCallback(
    (next: number) => {
      resetCard();
      setIndex((next + points.length) % points.length);
    },
    [points.length, resetCard],
  );

  const changeLevel = (next: Level) => {
    resetCard();
    setLevel(next);
    setIndex(0);
  };

  const playAll = useCallback(() => {
    if (playing >= 0) {
      stopSpeaking();
      setPlaying(-1);
      return;
    }
    speakLines(
      point.dialogue.map((l) => ({ text: plainText(l.ja), pitch: PITCH[l.who] })),
      (i) => {
        setPlaying(i);
        if (i >= 0) setRevealed((prev) => new Set(prev).add(i));
      },
    );
  }, [playing, point]);

  const playLine = (i: number) => {
    const line = point.dialogue[i];
    setRevealed((prev) => new Set(prev).add(i));
    speakLines([{ text: plainText(line.ja), pitch: PITCH[line.who] }], (n) => setPlaying(n === 0 ? i : -1));
  };

  const meaningShown = (i: number) => settings.showExampleMeaning !== toggled.has(i);
  const toggleMeaning = (i: number) =>
    setToggled((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  const allShown = point.dialogue.every((_, i) => meaningShown(i));
  const toggleAllMeanings = () =>
    setToggled(new Set(point.dialogue.map((_, i) => i).filter(() => allShown === settings.showExampleMeaning)));

  const answer = (known: boolean) => {
    setStore((s) => recordStudyAnswer(s, grammarProgressId(point), known, today()));
    if (known) {
      setFreshStamp(point.id);
      advanceTimer.current = window.setTimeout(() => goTo(index + 1), 900);
    } else {
      goTo(index + 1);
    }
  };

  // Stop speech when leaving the page.
  useEffect(
    () => () => {
      window.clearTimeout(advanceTimer.current);
      stopSpeaking();
    },
    [],
  );

  // Keyboard: ← → to move, Space to play the dialogue.
  useEffect(() => {
    if (view !== "card") return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey)) return;
      if (e.key === "ArrowRight") goTo(index + 1);
      else if (e.key === "ArrowLeft") goTo(index - 1);
      else if (e.key === " " && !(t && t.closest("button"))) {
        e.preventDefault();
        playAll();
      } else return;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, index, goTo, playAll]);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Bưu thiếp ngữ pháp"
        subtitle="Nghe hội thoại ngắn, nhìn mẫu câu được tô màu, rồi đóng dấu những tấm bạn đã thuộc."
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          label="Cấp độ"
          value={level}
          onChange={changeLevel}
          options={[
            { value: "5", label: "N5" },
            { value: "4", label: "N4" },
          ]}
        />
        <Segmented
          label="Chế độ xem"
          value={view}
          onChange={(v) => {
            resetCard();
            setView(v);
          }}
          options={[
            { value: "card", label: (<span className="inline-flex items-center gap-1.5"><Mail className="size-4" />Bưu thiếp</span>) },
            { value: "album", label: (<span className="inline-flex items-center gap-1.5"><Grid2x2 className="size-4" />Album</span>) },
          ]}
        />
        <div className="ml-auto flex min-w-44 flex-1 items-center gap-3 sm:flex-none">
          <ProgressBar value={points.length ? learnedCount / points.length : 0} tone="good" className="flex-1 sm:w-32" />
          <span className="whitespace-nowrap text-sm text-muted">
            <b className="text-fg">{learnedCount}</b>/{points.length} đã thuộc
          </span>
        </div>
      </div>

      {view === "album" ? (
        <div key={`album-${level}`} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 animate-fade-up">
          {points.map((p, i) => (
            <MiniCard
              key={p.id}
              point={p}
              number={i + 1}
              learned={hydrated && isLearned(store.cards[grammarProgressId(p)])}
              onOpen={() => {
                goTo(i);
                setView("card");
              }}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" tone={playing >= 0 ? "primary" : "secondary"} onClick={playAll} disabled={!speech}>
              {playing >= 0 ? <Pause className="size-4" /> : <Play className="size-4" />}
              {playing >= 0 ? "Dừng" : "Nghe hội thoại"}
            </Button>
            <Button size="sm" tone={hideJapanese ? "primary" : "ghost"} onClick={() => { setHideJapanese((v) => !v); setRevealed(new Set()); }} aria-pressed={hideJapanese}>
              <Ear className="size-4" />
              Luyện nghe
            </Button>
            <Button size="sm" tone="ghost" onClick={toggleAllMeanings}>
              {allShown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              {allShown ? "Ẩn nghĩa" : "Hiện nghĩa"}
            </Button>
            {hideJapanese && <Badge tone="brand">Chữ được che, nghe xong sẽ hiện</Badge>}
            <span className="ml-auto text-sm text-muted">
              {index + 1} / {points.length}
            </span>
          </div>

          <Postcard
            key={point.id}
            point={point}
            number={index + 1}
            learned={learned}
            freshStamp={freshStamp === point.id}
            playing={playing}
            hideJapanese={hideJapanese}
            revealed={revealed}
            speech={speech}
            meaningShown={meaningShown}
            onToggleMeaning={toggleMeaning}
            onPlayLine={playLine}
          />

          <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-10 -mx-1 grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 rounded-2xl bg-bg/90 p-1 backdrop-blur md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none sm:gap-3">
            <Button size="lg" tone="ghost" className="px-3" onClick={() => goTo(index - 1)} aria-label="Bưu thiếp trước">
              <ArrowLeft className="size-5" />
            </Button>
            <Button size="lg" tone="bad" className="whitespace-nowrap px-2" onClick={() => answer(false)}>
              <RotateCcw className="size-5 shrink-0" />
              Ôn lại
            </Button>
            <Button size="lg" tone="good" className="whitespace-nowrap px-2" onClick={() => answer(true)} disabled={freshStamp === point.id}>
              <Check className="size-5 shrink-0" />
              Đã thuộc
            </Button>
            <Button size="lg" tone="ghost" className="px-3" onClick={() => goTo(index + 1)} aria-label="Bưu thiếp sau">
              <ArrowRight className="size-5" />
            </Button>
          </div>

          {hydrated && !speech && (
            <Panel className="p-3 text-sm text-muted">Trình duyệt này không hỗ trợ đọc tiếng Nhật, bạn vẫn xem được câu và nghĩa.</Panel>
          )}
          <p className="hidden text-center text-xs text-muted sm:block">
            Phím ← → để chuyển bưu thiếp, Space để nghe hội thoại. Bấm vào một câu để nghe riêng câu đó.
          </p>
        </div>
      )}
    </div>
  );
};

export default GrammarPage;
