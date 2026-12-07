"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { isKana, toHiragana } from "wanakana";
import { hanVietLabel, kanjiIn } from "@/lib/decks";
import { normalizeAnswer } from "@/lib/quiz";
import { isLearned } from "@/lib/srs";
import Examples from "../common/Examples";
import { useHydrated, useProgress } from "../common/hooks";
import { Badge, EmptyState, PageHeader, Panel, Spinner, cx } from "../common/ui";
import { SpeakButton } from "../study/FlashcardFace";
import { type WordEntry, useAllWords, useKanjiMap } from "./wordIndex";

const MAX_WORDS = 50;

/** 0 = exact, 1 = starts with, 2 = contains, -1 = no match. */
function rank(text: string, q: string): number {
  if (!q || !text) return -1;
  if (text === q) return 0;
  if (text.startsWith(q)) return 1;
  return text.includes(q) ? 2 : -1;
}

function searchWords(words: WordEntry[], raw: string): WordEntry[] {
  const q = raw.trim();
  if (!q) return [];
  const n = normalizeAnswer(q);
  // "taberu" → "たべる"; Vietnamese text is left alone when it is not romaji-like.
  const kana = /^[a-z\s'-]+$/i.test(q) ? normalizeAnswer(toHiragana(q)) : isKana(q) ? n : "";
  const scored: { entry: WordEntry; score: number }[] = [];
  for (const entry of words) {
    const { card } = entry;
    const candidates = [
      rank(card.word, q),
      kana ? rank(normalizeAnswer(card.reading || card.word), kana) : -1,
      rank(normalizeAnswer(card.romaji), n),
      // Meanings match whole words first ("ăn" should not rank "chăn" first).
      rank(normalizeAnswer(card.meaning), n) >= 0 ? (new RegExp(`(^|[^\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u").test(normalizeAnswer(card.meaning)) ? 1.5 : 3) : -1,
    ].filter((s) => s >= 0);
    if (candidates.length > 0) scored.push({ entry, score: Math.min(...candidates) + card.word.length / 100 });
  }
  return scored.sort((a, b) => a.score - b.score).slice(0, MAX_WORDS).map((s) => s.entry);
}

const SearchContent: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const deferred = useDeferredValue(query);
  const words = useAllWords();
  const kanji = useKanjiMap();
  const [progress] = useProgress();

  useEffect(() => {
    const t = setTimeout(() => router.replace(query.trim() ? `${pathname}?q=${encodeURIComponent(query.trim())}` : pathname, { scroll: false }), 300);
    return () => clearTimeout(t);
  }, [query, pathname, router]);

  const wordResults = useMemo(() => (words.data ? searchWords(words.data, deferred) : []), [words.data, deferred]);
  const kanjiResults = useMemo(() => {
    if (!kanji.data || !deferred.trim()) return [];
    const map = kanji.data;
    const inQuery = kanjiIn(deferred).filter((ch) => map[ch]);
    if (inQuery.length > 0) return inQuery;
    const n = normalizeAnswer(deferred.trim());
    if (n.length < 2) return [];
    return Object.keys(map)
      .filter((ch) => map[ch].hv.some((h) => normalizeAnswer(h) === n) || normalizeAnswer(map[ch].mv) === n)
      .slice(0, 24);
  }, [kanji.data, deferred]);

  const loading = !words.data && !words.error;
  const top = wordResults[0];

  return (
    <>
      <PageHeader title="Tra cứu" subtitle="Tìm trong giáo trình, 8.000+ từ JLPT và 2.400+ Kanji: gõ Kanji, kana, romaji hoặc tiếng Việt" />
      <label className="relative mb-6 block">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="VD: 食べる, たべる, taberu, ăn…"
          aria-label="Từ cần tra"
          lang="ja"
          className="h-14 w-full rounded-2xl border-2 border-line bg-surface pl-12 pr-4 text-lg shadow-card outline-none focus:border-brand"
        />
      </label>

      {words.error && <EmptyState icon="📡" title="Không tải được dữ liệu từ vựng">{words.error}</EmptyState>}
      {loading && deferred.trim() && <Spinner label="Đang tải từ điển…" />}

      {!deferred.trim() ? (
        <EmptyState icon="🔎" title="Bạn muốn tra từ gì?">
          Gõ romaji như <b>gakkou</b> sẽ tự đổi thành がっこう. Bấm vào Kanji để xem thứ tự nét và cách đọc.
        </EmptyState>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-3">
            {!loading && wordResults.length === 0 && <EmptyState icon="🤔" title={`Không tìm thấy "${deferred.trim()}"`} />}
            {top && (
              <Panel className="p-5">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-jp text-4xl" lang="ja">
                      {top.card.word}
                    </p>
                    <p className="font-jp text-lg text-brand">
                      {top.card.reading !== top.card.word ? top.card.reading : ""} <span className="font-sans text-sm text-muted">{top.card.romaji}</span>
                    </p>
                    <p className="mt-1 text-lg">{top.card.meaning}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge tone="brand">{top.source}</Badge>
                      {isLearned(progress.cards[top.card.uniqueId]) && <Badge tone="good">Đã học</Badge>}
                    </div>
                  </div>
                  <SpeakButton card={top.card} />
                </div>
                <Examples word={top.card.word} limit={3} className="mt-4" />
              </Panel>
            )}
            {wordResults.length > 1 && (
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {wordResults.slice(1).map(({ card, source }) => (
                  <li key={card.uniqueId} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p>
                        <span className="font-jp text-lg" lang="ja">
                          {card.word}
                        </span>{" "}
                        {card.reading !== card.word && <span className="font-jp text-brand">{card.reading}</span>}
                      </p>
                      <p className="truncate text-sm text-muted">{card.meaning}</p>
                    </div>
                    <span className={cx("shrink-0 rounded-full px-2 py-0.5 text-[10px]", isLearned(progress.cards[card.uniqueId]) ? "bg-good-soft text-good" : "bg-surface-2 text-muted")}>
                      {source}
                    </span>
                    <SpeakButton card={card} className="!size-8 !shadow-none" />
                  </li>
                ))}
              </ul>
            )}
          </div>
          {kanjiResults.length > 0 && kanji.data && (
            <aside>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Kanji</p>
              <div className="space-y-2">
                {kanjiResults.map((ch) => {
                  const info = kanji.data![ch];
                  return (
                    <Link key={ch} href={`/kanji?k=${encodeURIComponent(ch)}`} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 hover:border-brand">
                      <span className="font-jp text-4xl leading-none">{ch}</span>
                      <span className="min-w-0">
                        <span className="block font-bold text-brand">{hanVietLabel(info)}</span>
                        <span className="block truncate text-sm">{info.mv || info.m.slice(0, 2).join(", ")}</span>
                        <span className="block truncate font-jp text-xs text-muted">{[...info.on.slice(0, 2), ...info.kun.slice(0, 2)].join("、")}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </aside>
          )}
        </div>
      )}
    </>
  );
};

const SearchPage: React.FC = () => (useHydrated() ? <SearchContent /> : <Spinner />);

export default SearchPage;
