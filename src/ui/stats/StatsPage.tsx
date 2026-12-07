"use client";
import React, { useRef, useState } from "react";
import {
  type ProgressStore,
  deckStats,
  emptyProgress,
  exportProgress,
  importProgress,
  streak as computeStreak,
} from "@/lib/progress";
import { addDays, today } from "@/lib/srs";
import { ALL_CARDS, CHAPTER_GROUPS } from "../common/allCards";
import ClientOnly from "../common/ClientOnly";
import { useProgress } from "../common/hooks";
import NavBar from "../common/NavBar";

const ACTIVITY_DAYS = 14;

const Tile: React.FC<{ label: string; value: React.ReactNode; tone: string }> = ({ label, value, tone }) => (
  <div className={`rounded-lg p-3 ${tone}`}>
    <p className="text-xs sm:text-sm opacity-80">{label}</p>
    <p className="text-2xl font-bold">{value}</p>
  </div>
);

const Bar: React.FC<{ learned: number; seen: number; total: number }> = ({ learned, seen, total }) => {
  const pct = (n: number) => (total === 0 ? 0 : (n / total) * 100);
  return (
    <div className="h-2.5 w-full bg-gray-200 rounded-full overflow-hidden flex" aria-hidden>
      <div className="h-full bg-green-500" style={{ width: `${pct(learned)}%` }} />
      <div className="h-full bg-amber-300" style={{ width: `${pct(seen - learned)}%` }} />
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

const StatsContent: React.FC = () => {
  const [store, updateStore] = useProgress();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const day = today();

  const overall = deckStats(ALL_CARDS, store, day);
  const streak = computeStreak(store.activity, day);
  const days = Array.from({ length: ACTIVITY_DAYS }, (_, i) => addDays(day, i - ACTIVITY_DAYS + 1));
  const maxActivity = Math.max(1, ...days.map((d) => store.activity[d] ?? 0));

  const replaceStore = (next: ProgressStore) => updateStore(() => next);

  const onImport = async (file: File) => {
    const result = importProgress(await file.text());
    if (!result.ok) {
      setMessage({ ok: false, text: result.error });
      return;
    }
    const count = Object.keys(result.store.cards).length;
    if (!window.confirm(`Thay tiến độ hiện tại bằng file backup (${count} từ)?`)) return;
    replaceStore(result.store);
    setMessage({ ok: true, text: `Đã khôi phục tiến độ của ${count} từ.` });
  };

  return (
    <section className="p-3 sm:p-[22px] min-h-[90vh]">
      <div className="max-w-3xl mx-auto">
        <NavBar />
        <div className="mt-6 bg-white rounded-xl shadow-1 px-4 py-8 text-black space-y-8">
          <h1 className="text-xl sm:text-2xl font-bold text-center">📊 Thống kê tiến độ</h1>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <Tile label="Chuỗi ngày học" value={`🔥 ${streak}`} tone="bg-orange-100 text-orange-800" />
            <Tile label="Trả lời hôm nay" value={store.activity[day] ?? 0} tone="bg-blue-100 text-blue-800" />
            <Tile label="Đã thuộc" value={`${overall.learned}/${overall.total}`} tone="bg-green-100 text-green-800" />
            <Tile label="Đến hạn ôn" value={overall.due} tone="bg-teal-100 text-teal-800" />
          </div>

          <div>
            <h2 className="font-semibold mb-3">Hoạt động {ACTIVITY_DAYS} ngày qua</h2>
            <div className="flex items-end gap-1 h-28" role="img" aria-label={`Số câu trả lời mỗi ngày trong ${ACTIVITY_DAYS} ngày qua`}>
              {days.map((d) => {
                const count = store.activity[d] ?? 0;
                return (
                  <div key={d} className="flex-1 flex flex-col items-center justify-end h-full" title={`${d}: ${count} câu`}>
                    <div
                      className={`w-full rounded-t ${d === day ? "bg-blue-600" : "bg-blue-300"}`}
                      style={{ height: `${(count / maxActivity) * 100}%`, minHeight: count > 0 ? 2 : 0 }}
                    />
                    <span className="text-[10px] text-gray-500 mt-1">{d.slice(8)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {CHAPTER_GROUPS.map((group) => (
            <div key={group.name}>
              <h2 className="font-semibold mb-1">{group.name}</h2>
              <p className="text-xs text-gray-500 mb-3">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-1" />
                đã thuộc
                <span className="inline-block w-2 h-2 bg-amber-300 rounded-full ml-3 mr-1" />
                đã học, cần ôn thêm
              </p>
              <ul className="space-y-2">
                {group.chapters.map((chapter) => {
                  const s = deckStats(chapter.dataFlashCard, store, day);
                  return (
                    <li key={chapter.id} className="text-sm">
                      <div className="flex justify-between mb-1">
                        <span>{chapter.chapTer}</span>
                        <span className="text-gray-600">
                          {s.learned}/{s.total}
                          {s.due > 0 && <span className="ml-2 text-teal-700">· {s.due} đến hạn</span>}
                        </span>
                      </div>
                      <Bar learned={s.learned} seen={s.seen} total={s.total} />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          <div className="border-t pt-6 space-y-3">
            <h2 className="font-semibold">💾 Sao lưu tiến độ</h2>
            <p className="text-sm text-gray-600">
              Tiến độ chỉ lưu trong trình duyệt này. Xuất file để chuyển sang máy khác hoặc phòng khi xoá dữ liệu trình duyệt.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => download(`flashcard-progress-${day}.json`, exportProgress(store))}
                className="cursor-pointer px-3 py-2 bg-slate-700 text-white rounded-md text-sm"
              >
                ⬇️ Xuất file
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                className="cursor-pointer px-3 py-2 bg-slate-200 rounded-md text-sm"
              >
                ⬆️ Nhập file
              </button>
              <button
                onClick={() => {
                  if (window.confirm("Xoá toàn bộ tiến độ học? Không thể hoàn tác (trừ khi bạn đã xuất file).")) {
                    replaceStore(emptyProgress());
                    setMessage({ ok: true, text: "Đã xoá tiến độ." });
                  }
                }}
                className="cursor-pointer px-3 py-2 border border-red-400 text-red-600 rounded-md text-sm"
              >
                Xoá tiến độ
              </button>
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
              <p role="status" className={message.ok ? "text-green-700 text-sm" : "text-red-600 text-sm"}>
                {message.text}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

const StatsPage: React.FC = () => (
  <ClientOnly>
    <StatsContent />
  </ClientOnly>
);

export default StatsPage;
