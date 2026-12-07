"use client";
import React from "react";
import type { Flashcard } from "@/data/flashcard";
import type { VisibleFields } from "@/lib/storage";
import { canSpeak, speakJapanese, speechText } from "@/lib/speech";

interface Props {
  card: Flashcard;
  flipped: boolean;
  japaneseFirst: boolean;
  fields: VisibleFields;
  wordClassName: string;
  onFlip: () => void;
}

export const SpeakButton: React.FC<{ card: Flashcard; className?: string }> = ({ card, className = "" }) => {
  if (!canSpeak()) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speakJapanese(speechText(card));
      }}
      aria-label={`Phát âm ${card.reading || card.word}`}
      title="Phát âm (V)"
      className={`cursor-pointer rounded-full bg-white/70 hover:bg-white px-3 py-2 text-lg shadow ${className}`}
    >
      🔊
    </button>
  );
};

const JapaneseSide: React.FC<{ card: Flashcard; fields: VisibleFields; wordClassName: string; hint: string }> = ({
  card,
  fields,
  wordClassName,
  hint,
}) => (
  <div className="px-4 text-center">
    {fields.word && <div className={`${wordClassName} font-medium py-2 text-black font-jp`}>{card.word}</div>}
    {fields.type && <div className="text-base sm:text-xl font-semibold mt-2 py-2 text-gray-700">{card.type}</div>}
    {fields.reading && card.reading && <div className="text-2xl sm:text-3xl mt-2 py-2 font-medium text-blue-700">{card.reading}</div>}
    {fields.romaji && <div className="text-xs sm:text-sm mt-4 py-2 text-gray-600">{card.romaji}</div>}
    <div className="text-xs mt-4 py-2 text-gray-500">{hint}</div>
  </div>
);

const MeaningSide: React.FC<{ card: Flashcard; hint: string; large?: boolean }> = ({ card, hint, large }) => (
  <div className="px-4 text-center">
    <div className={`${large ? "text-3xl sm:text-5xl py-6" : "text-2xl sm:text-4xl"} font-semibold text-black`}>
      {card.meaning}
    </div>
    <div className="text-xs text-gray-600 mt-3">{hint}</div>
  </div>
);

const JAPANESE_COLOR = "rgba(65,217,41,0.8)";
const MEANING_COLOR = "rgba(198,247,3,0.8)";

const FlashcardFace: React.FC<Props> = ({ card, flipped, japaneseFirst, fields, wordClassName, onFlip }) => {
  const showJapanese = japaneseFirst !== flipped;
  const hint = flipped ? "Bấm để quay lại" : japaneseFirst ? "(Bấm để xem nghĩa)" : "(Bấm để xem tiếng Nhật)";
  const background = showJapanese ? JAPANESE_COLOR : MEANING_COLOR;

  return (
    <div className="mx-auto mb-8 flex items-center justify-center">
      <div
        role="button"
        tabIndex={0}
        aria-label={flipped ? "Mặt sau thẻ, bấm để lật lại" : "Mặt trước thẻ, bấm để lật"}
        onClick={onFlip}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onFlip();
          }
        }}
        className="relative w-[250px] h-[250px] sm:w-[350px] sm:h-[350px] md:w-[450px] md:h-[450px] rounded flex items-center justify-center cursor-pointer select-none"
        style={{ transition: "background-color 0.3s", backgroundColor: background }}
      >
        <SpeakButton card={card} className="absolute top-2 right-2" />
        {showJapanese ? (
          <JapaneseSide card={card} fields={fields} wordClassName={wordClassName} hint={hint} />
        ) : (
          <MeaningSide card={card} hint={hint} large={!flipped} />
        )}
      </div>
    </div>
  );
};

export default FlashcardFace;
