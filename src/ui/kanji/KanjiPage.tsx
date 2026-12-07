"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { useMemo, useRef, useState } from "react";
import { Layers, PenLine, Play, Search, X } from "lucide-react";
import { type JlptLevel, JLPT_LEVELS, type KanjiInfo, hanVietLabel, kanjiIn } from "@/lib/decks";
import { normalizeAnswer } from "@/lib/quiz";
import { isLearned } from "@/lib/srs";
import { speakJapanese } from "@/lib/speech";
import { useHydrated, useProgress } from "../common/hooks";
import { Badge, Button, EmptyState, Panel, PageHeader, Segmented, Spinner, cx } from "../common/ui";
import { LESSON_CARDS } from "../flashcard/useDeck";
import { useAllWords, useKanjiMap } from "../search/wordIndex";
import StrokeWriter, { type StrokeWriterHandle } from "./StrokeWriter";

type Filter = "all" | "lesson" | `${JlptLevel}`;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "lesson", label: "Trong bài học" },
  ...JLPT_LEVELS.map((l) => ({ value: `${l}` as Filter, label: `N${l}` })),
  { value: "all", label: "Tất cả" },
];

const PAGE = 240;
const LESSON_KANJI = new Set(kanjiIn(LESSON_CARDS.map((c) => c.word).join("")));

function matches(ch: string, info: KanjiInfo, q: string): boolean {
  if (!q) return true;
  if (ch === q || q.includes(ch)) return true;
  const n = normalizeAnswer(q);
  return (
    info.hv.some((h) => normalizeAnswer(h).startsWith(n)) ||
    normalizeAnswer(info.mv).includes(n) ||
    info.m.some((m) => normalizeAnswer(m).includes(n)) ||
    [...info.on, ...info.kun].some((r) => normalizeAnswer(r).startsWith(n))
  );
}

const KanjiDetail: React.FC<{ ch: string; info: KanjiInfo; onClose: () => void }> = ({ ch, info, onClose }) => {
  const writer = useRef<StrokeWriterHandle>(null);
  const [practice, setPractice] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const words = useAllWords();
  const related = useMemo(() => (words.data ?? []).filter((w) => w.card.word.includes(ch)).slice(0, 12), [words.data, ch]);
  const deckLevel = info.j ? `kanji:${info.j}` : "kanji:lesson";

  return (
    <Panel className="space-y-5 p-4 sm:p-5">
      <div className="flex items-start gap-4">
        <button type="button" onClick={() => speakJapanese(info.kun[0]?.replace(/[.-]/g, "") || info.on[0] || ch)} className="font-jp text-7xl leading-none cursor-pointer" title="Phát âm">
          {ch}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-2xl font-bold text-brand">{hanVietLabel(info) || "—"}</p>
          <p className="font-medium">{info.mv || info.m.slice(0, 3).join(", ")}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone="muted">{info.s} nét</Badge>
            {info.j && <Badge tone="brand">JLPT N{info.j}</Badge>}
            {info.f && <Badge tone="muted">Phổ biến #{info.f}</Badge>}
            {info.r && (
              <Link href={`/radicals?r=${info.r}`}>
                <Badge tone="warn">Bộ #{info.r}</Badge>
              </Link>
            )}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg p-1 text-muted hover:bg-surface-2 cursor-pointer">
          <X className="size-5" />
        </button>
      </div>

      <div className="flex flex-col items-center gap-2">
        <StrokeWriter
          key={`${ch}-${practice}`}
          ref={writer}
          char={ch}
          size={200}
          mode={practice ? "quiz" : "animate"}
          onQuizComplete={(m) => setResult(m === 0 ? "Hoàn hảo! Không sai nét nào 🎉" : `Xong! Sai ${m} lần.`)}
        />
        {result && practice && <p className="text-sm text-good">{result}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          <Button size="sm" tone="secondary" onClick={() => (practice ? setPractice(false) : writer.current?.animate())}>
            <Play className="size-4" /> Xem thứ tự nét
          </Button>
          <Button
            size="sm"
            tone={practice ? "primary" : "secondary"}
            onClick={() => {
              setResult(null);
              setPractice(true);
              writer.current?.quiz();
            }}
          >
            <PenLine className="size-4" /> Tập viết
          </Button>
        </div>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        <dt className="text-muted">Âm On</dt>
        <dd className="font-jp">{info.on.join("、") || "—"}</dd>
        <dt className="text-muted">Âm Kun</dt>
        <dd className="font-jp">{info.kun.join("、") || "—"}</dd>
        <dt className="text-muted">Tiếng Anh</dt>
        <dd>{info.m.join(", ") || "—"}</dd>
      </dl>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Từ có chữ {ch}</p>
        {words.data === null && !words.error ? (
          <p className="text-sm text-muted">Đang tải…</p>
        ) : related.length === 0 ? (
          <p className="text-sm text-muted">Chưa có từ nào.</p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line text-sm">
            {related.map(({ card, source }) => (
              <li key={card.uniqueId} className="flex items-baseline gap-2 px-3 py-1.5">
                <span className="font-jp text-base">{card.word}</span>
                <span className="text-brand font-jp">{card.reading}</span>
                <span className="min-w-0 flex-1 truncate text-muted">{card.meaning}</span>
                <span className="shrink-0 text-[10px] text-muted">{source}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link href={`/flashcard?deck=${deckLevel}&mode=learn`} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
        <Layers className="size-4" /> Học bộ Kanji {info.j ? `N${info.j}` : "trong bài học"} bằng flashcard
      </Link>
    </Panel>
  );
};

const KanjiContent: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const selected = params.get("k");
  const { data: map, error } = useKanjiMap();
  const [filter, setFilter] = useState<Filter>("lesson");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [progress] = useProgress();

  const list = useMemo(() => {
    if (!map) return [];
    const q = query.trim();
    return Object.keys(map).filter((ch) => {
      const info = map[ch];
      if (!q) {
        if (filter === "lesson" && !LESSON_KANJI.has(ch)) return false;
        if (filter !== "lesson" && filter !== "all" && String(info.j) !== filter) return false;
      }
      return matches(ch, info, q);
    });
  }, [map, filter, query]);

  const select = (ch: string | null) => router.replace(ch ? `${pathname}?k=${encodeURIComponent(ch)}` : pathname, { scroll: false });

  if (error) return <EmptyState icon="📡" title="Không tải được dữ liệu Kanji">{error}</EmptyState>;
  if (!map) return <Spinner label="Đang tải 2.400+ chữ Kanji…" />;

  const learned = list.filter((ch) => isLearned(progress.cards[`kanji:${ch}`])).length;
  const detail = selected && map[selected] ? <KanjiDetail key={selected} ch={selected} info={map[selected]} onClose={() => select(null)} /> : null;

  return (
    <>
      <PageHeader
        title="Kanji"
        subtitle={`${list.length} chữ · đã thuộc ${learned} · âm Hán Việt, On/Kun, thứ tự nét và tập viết`}
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Tìm chữ, âm Hán Việt (nhật), nghĩa, On/Kun…"
            aria-label="Tìm Kanji"
            className="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3 outline-none focus:border-brand"
          />
        </label>
        <Segmented
          label="Lọc theo cấp độ"
          value={filter}
          options={FILTERS}
          onChange={(f) => {
            setFilter(f);
            setLimit(PAGE);
          }}
        />
      </div>

      <div className={cx("grid gap-6", detail && "lg:grid-cols-[minmax(0,1fr)_380px]")}>
        <div>
          {list.length === 0 ? (
            <EmptyState icon="🔍" title="Không tìm thấy chữ nào" />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2">
              {list.slice(0, limit).map((ch) => {
                const info = map[ch];
                const state = progress.cards[`kanji:${ch}`];
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => select(ch)}
                    aria-label={`${ch} ${hanVietLabel(info)}`}
                    className={cx(
                      "flex aspect-square flex-col items-center justify-center rounded-xl border bg-surface transition hover:-translate-y-0.5 hover:border-brand hover:shadow-card cursor-pointer",
                      ch === selected ? "border-brand ring-2 ring-brand/30" : isLearned(state) ? "border-good/50 bg-good-soft" : "border-line",
                    )}
                  >
                    <span className="font-jp text-3xl leading-none">{ch}</span>
                    <span className="mt-1 max-w-full truncate px-1 text-[10px] font-semibold uppercase text-muted">{info.hv[0] ?? ""}</span>
                  </button>
                );
              })}
            </div>
          )}
          {list.length > limit && (
            <div className="mt-4 text-center">
              <Button tone="secondary" onClick={() => setLimit((l) => l + PAGE)}>
                Xem thêm ({list.length - limit})
              </Button>
            </div>
          )}
        </div>
        {detail && (
          <>
            <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => select(null)} aria-hidden />
            {/* Bottom sheet on phones, sticky side panel on large screens. */}
            <div className="fixed inset-x-0 bottom-0 z-50 max-h-[88vh] overflow-y-auto rounded-t-3xl scrollbar-thin lg:sticky lg:top-6 lg:z-auto lg:max-h-[calc(100vh-3rem)] lg:self-start lg:rounded-none">
              {detail}
            </div>
          </>
        )}
      </div>
    </>
  );
};

const KanjiPage: React.FC = () => (useHydrated() ? <KanjiContent /> : <Spinner />);

export default KanjiPage;
