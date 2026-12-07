"use client";
import Link from "next/link";
import React, { useRef, useState } from "react";
import { Download, Flame, Trash2, Upload } from "lucide-react";
import { allAlphabetFlashCards, allDataFlashCards } from "@/data/comon";
import {
  type ProgressStore,
  deckStats,
  emptyProgress,
  exportProgress,
  hardCardIds,
  importProgress,
  streak as computeStreak,
} from "@/lib/progress";
import { DAILY_GOAL_CHOICES, type ThemeChoice } from "@/lib/settings";
import { addDays, isDue, isLearned, today } from "@/lib/srs";
import { useHydrated, useProgress, useSettings } from "../common/hooks";
import { Button, PageHeader, Panel, Segmented, Spinner, cx } from "../common/ui";
import { ALPHABET_CARDS, LESSON_CARDS } from "../flashcard/useDeck";

const ACTIVITY_DAYS = 28;

const Tile: React.FC<{ label: string; value: React.ReactNode; className: string }> = ({ label, value, className }) => (
  <div className={cx("rounded-2xl p-4", className)}>
    <p className="text-xs opacity-80">{label}</p>
    <p className="text-2xl font-bold">{value}</p>
  </div>
);

const Bar: React.FC<{ learned: number; seen: number; total: number }> = ({ learned, seen, total }) => {
  const pct = (n: number) => (total === 0 ? 0 : (n / total) * 100);
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
      <div className="h-full bg-good" style={{ width: `${pct(learned)}%` }} />
      <div className="h-full bg-warn/60" style={{ width: `${pct(seen - learned)}%` }} />
    </div>
  );
};

function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Progress of the cards whose id starts with a prefix (JLPT words, kanji). */
function prefixStats(store: ProgressStore, prefix: string, day: string) {
  const states = Object.entries(store.cards).filter(([id]) => id.startsWith(prefix)).map(([, s]) => s);
  return { learned: states.filter(isLearned).length, due: states.filter((s) => isDue(s, day)).length };
}

const GROUPS = [
  { name: "Giáo trình", chapters: allDataFlashCards, deck: "lesson" },
  { name: "Bảng chữ cái", chapters: allAlphabetFlashCards, deck: "alphabet" },
];

const StatsContent: React.FC = () => {
  const [store, updateStore] = useProgress();
  const [settings, setSettings] = useSettings();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const day = today();

  const overall = deckStats([...LESSON_CARDS, ...ALPHABET_CARDS], store, day);
  const jlpt = prefixStats(store, "jlpt:", day);
  const kanji = prefixStats(store, "kanji:", day);
  const streak = computeStreak(store.activity, day);
  const hard = hardCardIds(store).length;
  const days = Array.from({ length: ACTIVITY_DAYS }, (_, i) => addDays(day, i - ACTIVITY_DAYS + 1));
  const maxActivity = Math.max(1, ...days.map((d) => store.activity[d] ?? 0));
  const total = Object.values(store.activity).reduce((a, b) => a + b, 0);

  const replaceStore = (next: ProgressStore) => updateStore(() => next);

  const onImport = async (file: File) => {
    const result = importProgress(await file.text());
    if (!result.ok) {
      setMessage({ ok: false, text: result.error });
      return;
    }
    const count = Object.keys(result.store.cards).length;
    if (!window.confirm(`Thay tiến độ hiện tại bằng file backup (${count} thẻ)?`)) return;
    replaceStore(result.store);
    setMessage({ ok: true, text: `Đã khôi phục tiến độ của ${count} thẻ.` });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Thống kê & cài đặt" subtitle={`Tổng cộng ${total} lượt trả lời`} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Chuỗi ngày học" value={<span className="inline-flex items-center gap-1"><Flame className="size-5" />{streak}</span>} className="bg-warn-soft text-warn" />
        <Tile label="Hôm nay" value={`${store.activity[day] ?? 0}/${settings.dailyGoal}`} className="bg-brand-soft text-brand" />
        <Tile label="Giáo trình đã thuộc" value={`${overall.learned}/${overall.total}`} className="bg-good-soft text-good" />
        <Link href="/flashcard?deck=hard&mode=learn" className="block">
          <Tile label="Sổ từ khó →" value={hard} className="h-full bg-bad-soft text-bad" />
        </Link>
      </div>

      <Panel className="p-5">
        <h2 className="mb-3 font-semibold">Hoạt động {ACTIVITY_DAYS} ngày qua</h2>
        <div className="flex h-32 items-end gap-1" role="img" aria-label={`Số câu trả lời mỗi ngày trong ${ACTIVITY_DAYS} ngày qua`}>
          {days.map((d) => {
            const count = store.activity[d] ?? 0;
            return (
              <div key={d} className="flex h-full flex-1 flex-col items-center justify-end" title={`${d}: ${count} câu`}>
                <div
                  className={cx("w-full rounded-t", count >= settings.dailyGoal ? "bg-good" : d === day ? "bg-brand" : "bg-brand/40")}
                  style={{ height: `${(count / maxActivity) * 100}%`, minHeight: count > 0 ? 3 : 0 }}
                />
                <span className="mt-1 hidden text-[10px] text-muted sm:block">{d.slice(8)}</span>
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2">
        <Panel className="p-4">
          <p className="text-sm text-muted">Từ vựng JLPT</p>
          <p className="text-xl font-bold">{jlpt.learned} đã học</p>
          <p className="text-xs text-muted">{jlpt.due} thẻ đến hạn ôn</p>
        </Panel>
        <Panel className="p-4">
          <p className="text-sm text-muted">Kanji</p>
          <p className="text-xl font-bold">{kanji.learned} đã học</p>
          <p className="text-xs text-muted">{kanji.due} thẻ đến hạn ôn</p>
        </Panel>
      </div>

      {GROUPS.map((group) => (
        <Panel key={group.name} className="p-5">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold">{group.name}</h2>
            <p className="text-xs text-muted">
              <span className="mr-1 inline-block size-2 rounded-full bg-good" />
              đã thuộc
              <span className="ml-3 mr-1 inline-block size-2 rounded-full bg-warn/60" />
              đã học, cần ôn
            </p>
          </div>
          <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {group.chapters.map((chapter) => {
              const s = deckStats(chapter.dataFlashCard, store, day);
              return (
                <li key={chapter.id} className="text-sm">
                  <Link href={`/flashcard?deck=${group.deck}:${chapter.id}&mode=learn`} className="mb-1 flex justify-between gap-2 hover:text-brand">
                    <span className="truncate">{chapter.chapTer}</span>
                    <span className="shrink-0 text-muted">
                      {s.learned}/{s.total}
                      {s.due > 0 && <span className="ml-1 text-brand">· {s.due} đến hạn</span>}
                    </span>
                  </Link>
                  <Bar learned={s.learned} seen={s.seen} total={s.total} />
                </li>
              );
            })}
          </ul>
        </Panel>
      ))}

      <Panel className="space-y-4 p-5">
        <h2 className="font-semibold">⚙️ Cài đặt</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="mb-2 text-sm text-muted">Mục tiêu mỗi ngày (thẻ)</p>
            <Segmented
              label="Mục tiêu mỗi ngày"
              value={String(settings.dailyGoal)}
              options={DAILY_GOAL_CHOICES.map((n) => ({ value: String(n), label: String(n) }))}
              onChange={(v) => setSettings((s) => ({ ...s, dailyGoal: Number(v) }))}
            />
          </div>
          <div>
            <p className="mb-2 text-sm text-muted">Giao diện</p>
            <Segmented<ThemeChoice>
              label="Giao diện"
              value={settings.theme}
              options={[
                { value: "light", label: "Sáng" },
                { value: "dark", label: "Tối" },
                { value: "system", label: "Hệ thống" },
              ]}
              onChange={(theme) => setSettings((s) => ({ ...s, theme }))}
            />
          </div>
          <div>
            <p className="mb-2 text-sm text-muted">Tự phát âm khi sang thẻ mới</p>
            <Segmented
              label="Tự phát âm"
              value={settings.autoSpeak ? "on" : "off"}
              options={[
                { value: "off", label: "Tắt" },
                { value: "on", label: "Bật" },
              ]}
              onChange={(v) => setSettings((s) => ({ ...s, autoSpeak: v === "on" }))}
            />
          </div>
        </div>
      </Panel>

      <Panel className="space-y-3 p-5">
        <h2 className="font-semibold">💾 Sao lưu tiến độ</h2>
        <p className="text-sm text-muted">Tiến độ chỉ lưu trong trình duyệt này. Xuất file để chuyển sang máy khác hoặc phòng khi xoá dữ liệu trình duyệt.</p>
        <div className="flex flex-wrap gap-2">
          <Button tone="primary" onClick={() => download(`flashcard-progress-${day}.json`, exportProgress(store))}>
            <Download className="size-4" /> Xuất file
          </Button>
          <Button tone="secondary" onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" /> Nhập file
          </Button>
          <Button
            tone="ghost"
            className="text-bad"
            onClick={() => {
              if (window.confirm("Xoá toàn bộ tiến độ học? Không thể hoàn tác (trừ khi bạn đã xuất file).")) {
                replaceStore(emptyProgress());
                setMessage({ ok: true, text: "Đã xoá tiến độ." });
              }
            }}
          >
            <Trash2 className="size-4" /> Xoá tiến độ
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void onImport(file);
            }}
          />
        </div>
        {message && (
          <p role="status" className={cx("text-sm", message.ok ? "text-good" : "text-bad")}>
            {message.text}
          </p>
        )}
      </Panel>

      <p className="text-center text-xs text-muted">
        Dữ liệu: KANJIDIC2 (EDRDG), JLPT (tanos.co.uk), câu ví dụ Tatoeba (CC BY 2.0 FR), nét viết AnimCJK (Arphic Public License), Unihan, Thiều Chửu. Chi tiết trong README.
      </p>
    </div>
  );
};

const StatsPage: React.FC = () => (useHydrated() ? <StatsContent /> : <Spinner />);

export default StatsPage;
