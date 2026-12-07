"use client";
import Link from "next/link";
import React, { useState } from "react";
import type { Flashcard } from "@/data/flashcard";
import { dueCards, loadProgress, pickNewCards } from "@/lib/progress";
import { today } from "@/lib/srs";
import { type VisibleFields, readVisibleFields, writeJSON } from "@/lib/storage";
import { ALL_CARDS, CHAPTER_GROUPS } from "../common/allCards";
import ClientOnly from "../common/ClientOnly";
import NavBar from "../common/NavBar";
import FieldToggles from "../common/FieldToggles";
import StudySession from "../study/StudySession";

const DEFAULT_FIELDS: VisibleFields = { word: true, reading: true, romaji: false, type: true };
const NEW_CARD_COUNTS = [5, 10, 20];

const SrsContent: React.FC = () => {
  // The deck is fixed when the page opens; answers reschedule cards in storage.
  const [deck, setDeck] = useState<Flashcard[]>(() => {
    const store = loadProgress();
    return dueCards(ALL_CARDS, store, today());
  });
  const [deckVersion, setDeckVersion] = useState(0);
  const [fields, setFields] = useState(() => readVisibleFields(DEFAULT_FIELDS));
  const [groupIndex, setGroupIndex] = useState(0);
  const [newCount, setNewCount] = useState(10);

  const updateFields = (next: VisibleFields) => {
    setFields(next);
    writeJSON("visibleFields", next);
  };

  const learnNew = () => {
    const cards = CHAPTER_GROUPS[groupIndex].chapters.flatMap((c) => c.dataFlashCard);
    setDeck(pickNewCards(cards, loadProgress(), newCount));
    setDeckVersion((v) => v + 1);
  };

  return (
    <section className="overflow-hidden p-3 sm:p-[22px] min-h-[90vh] flex flex-col sm:flex-row">
      <div className="w-full sm:w-[30%] mx-auto mb-6 text-left">
        <NavBar />
        <div className="mt-4 rounded-lg bg-white text-black p-4 shadow-sm text-sm space-y-2">
          <h2 className="font-semibold text-base">🧠 Ôn tập ngắt quãng</h2>
          <p>
            Mỗi từ bạn đánh dấu ở các trang học được xếp lịch ôn. Trả lời <b>Nhớ</b> thì lần ôn sau xa hơn, <b>Quên</b>{" "}
            thì từ quay lại ngay hôm nay.
          </p>
        </div>

        <div className="mt-4 rounded-lg bg-white text-black p-4 shadow-sm text-sm space-y-3">
          <h2 className="font-semibold text-base">➕ Học từ mới</h2>
          <label className="block">
            Nguồn
            <select
              value={groupIndex}
              onChange={(e) => setGroupIndex(Number(e.target.value))}
              className="ml-2 border rounded p-1"
            >
              {CHAPTER_GROUPS.map((g, i) => (
                <option key={g.name} value={i}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            Số từ
            <select value={newCount} onChange={(e) => setNewCount(Number(e.target.value))} className="ml-2 border rounded p-1">
              {NEW_CARD_COUNTS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button onClick={learnNew} className="cursor-pointer px-3 py-2 bg-teal-600 text-white rounded-md">
            Học {newCount} từ mới
          </button>
        </div>

        <FieldToggles fields={fields} onChange={updateFields} className="mt-4" />
      </div>

      <div className="w-full sm:w-[70%] mx-auto p-2 sm:p-4 m-0 sm:m-4">
        <StudySession
          key={deckVersion}
          deck={deck}
          title={deckVersion === 0 ? `🧠 Ôn tập hôm nay (${deck.length} thẻ)` : `➕ Từ mới (${deck.length} thẻ)`}
          fields={fields}
          grading="srs"
          onToggleReading={() => updateFields({ ...fields, reading: !fields.reading })}
          emptyMessage={
            <div className="space-y-3">
              <p className="text-2xl">🎉</p>
              <p className="font-semibold">
                {deckVersion === 0 ? "Hôm nay không còn thẻ nào đến hạn ôn." : "Bạn đã học hết các từ trong nguồn này."}
              </p>
              <p className="text-sm text-gray-600">
                Học thêm từ mới ở bên trái, hoặc học theo bài ở trang{" "}
                <Link href="/" className="text-blue-600 underline">
                  Từ vựng
                </Link>
                .
              </p>
            </div>
          }
        />
      </div>
    </section>
  );
};

const SrsPage: React.FC = () => (
  <ClientOnly>
    <SrsContent />
  </ClientOnly>
);

export default SrsPage;
