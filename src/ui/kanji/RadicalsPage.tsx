"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { RadicalInfo } from "@/lib/decks";
import { loadRadicals } from "@/lib/dataClient";
import { normalizeAnswer } from "@/lib/quiz";
import { useHydrated } from "../common/hooks";
import { Badge, EmptyState, Panel, PageHeader, Spinner, cx } from "../common/ui";
import { useAsync, useKanjiMap } from "../search/wordIndex";

const RadicalDetail: React.FC<{ radical: RadicalInfo; onClose: () => void }> = ({ radical, onClose }) => {
  const { data: map } = useKanjiMap();
  return (
    <Panel className="space-y-4 p-4 sm:p-5">
      <div className="flex items-start gap-4">
        <span className="font-jp text-7xl leading-none">{radical.c}</span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted">Bộ số {radical.n}</p>
          <p className="text-2xl font-bold text-brand">{radical.name.toUpperCase()}</p>
          <p className="font-medium">{radical.meaning}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone="muted">{radical.s} nét</Badge>
            {radical.forms.length > 0 && <Badge tone="warn">Biến thể: {radical.forms.join(" ")}</Badge>}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg p-1 text-muted hover:bg-surface-2 cursor-pointer">
          <X className="size-5" />
        </button>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Kanji thuộc bộ này ({radical.k.length})</p>
        {radical.k.length === 0 ? (
          <p className="text-sm text-muted">Chưa có chữ nào trong dữ liệu.</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-1.5">
            {radical.k.map((ch) => (
              <Link
                key={ch}
                href={`/kanji?k=${encodeURIComponent(ch)}`}
                className="flex aspect-square flex-col items-center justify-center rounded-xl border border-line bg-surface hover:border-brand"
              >
                <span className="font-jp text-2xl leading-none">{ch}</span>
                <span className="mt-0.5 max-w-full truncate px-1 text-[10px] uppercase text-muted">{map?.[ch]?.hv[0] ?? ""}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
};

const RadicalsContent: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const selectedNo = Number(params.get("r"));
  const { data, error } = useAsync(loadRadicals);
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const n = normalizeAnswer(query.trim());
    const list = (data ?? []).filter(
      (r) =>
        !n ||
        r.c === query.trim() ||
        r.forms.includes(query.trim()) ||
        String(r.n) === n ||
        normalizeAnswer(r.name).startsWith(n) ||
        normalizeAnswer(r.meaning).includes(n),
    );
    const byStroke = new Map<number, RadicalInfo[]>();
    for (const r of list) byStroke.set(r.s, [...(byStroke.get(r.s) ?? []), r]);
    return [...byStroke.entries()].sort((a, b) => a[0] - b[0]);
  }, [data, query]);

  const select = (n: number | null) => router.replace(n ? `${pathname}?r=${n}` : pathname, { scroll: false });

  if (error) return <EmptyState icon="📡" title="Không tải được dữ liệu bộ thủ">{error}</EmptyState>;
  if (!data) return <Spinner />;

  const selected = data.find((r) => r.n === selectedNo);

  return (
    <>
      <PageHeader title="214 bộ thủ" subtitle="Bộ thủ Khang Hy theo số nét, kèm tên Hán Việt, nghĩa và các Kanji thuộc bộ" />
      <label className="relative mb-5 block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm theo tên (thuỷ), nghĩa (nước), số thứ tự hoặc chữ…"
          aria-label="Tìm bộ thủ"
          className="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3 outline-none focus:border-brand"
        />
      </label>
      <div className={cx("grid gap-6", selected && "lg:grid-cols-[minmax(0,1fr)_380px]")}>
        <div className="space-y-6">
          {groups.length === 0 && <EmptyState icon="🔍" title="Không tìm thấy bộ thủ nào" />}
          {groups.map(([strokes, radicals]) => (
            <section key={strokes}>
              <h2 className="mb-2 text-sm font-semibold text-muted">
                {strokes} nét <span className="font-normal">· {radicals.length} bộ</span>
              </h2>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
                {radicals.map((r) => (
                  <button
                    key={r.n}
                    type="button"
                    onClick={() => select(r.n)}
                    className={cx(
                      "relative flex flex-col items-center rounded-xl border bg-surface px-1 py-2 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-card cursor-pointer",
                      r.n === selectedNo ? "border-brand ring-2 ring-brand/30" : "border-line",
                    )}
                  >
                    <span className="absolute left-1.5 top-1 text-[10px] text-muted">{r.n}</span>
                    <span className="font-jp text-3xl leading-tight">{r.c}</span>
                    <span className="text-xs font-semibold uppercase">{r.name}</span>
                    <span className="max-w-full truncate px-1 text-[11px] text-muted">{r.meaning}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
        {selected && (
          <>
            <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => select(null)} aria-hidden />
            <div className="fixed inset-x-0 bottom-0 z-50 max-h-[88vh] overflow-y-auto rounded-t-3xl scrollbar-thin lg:sticky lg:top-6 lg:z-auto lg:max-h-[calc(100vh-3rem)] lg:self-start lg:rounded-none">
              <RadicalDetail key={selected.n} radical={selected} onClose={() => select(null)} />
            </div>
          </>
        )}
      </div>
    </>
  );
};

const RadicalsPage: React.FC = () => (useHydrated() ? <RadicalsContent /> : <Spinner />);

export default RadicalsPage;
