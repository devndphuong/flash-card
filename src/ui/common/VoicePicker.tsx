"use client";
import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Info, Play } from "lucide-react";
import { canSpeak, previewVoice } from "@/lib/speech";
import {
  type Role,
  type VoicePrefs,
  VOICE_PREFS_KEY,
  emptyVoicePrefs,
  isJapanese,
  loadVoicePrefs,
  resolveVoice,
  saveVoicePrefs,
  voiceGender,
  voiceLabel,
  voiceQuality,
} from "@/lib/voices";
import { createPersistentStore } from "./hooks";
import { cx } from "./ui";

const voicePrefsStore = createPersistentStore<VoicePrefs>(VOICE_PREFS_KEY, loadVoicePrefs, saveVoicePrefs, emptyVoicePrefs());

/** Japanese voices of this browser; they load late on some browsers, so listen for changes. */
function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!canSpeak()) return;
    const synth = window.speechSynthesis;
    const update = () => setVoices(synth.getVoices());
    update();
    synth.addEventListener("voiceschanged", update);
    return () => synth.removeEventListener("voiceschanged", update);
  }, []);
  return voices;
}

const ROLES: { role: Role; who: string; sample: string; initial: string; tone: string }[] = [
  { role: "A", who: "田中 · người nói nam", sample: "はじめまして。田中です。どうぞよろしく。", initial: "田", tone: "from-orange-500 to-red-600" },
  { role: "B", who: "マイ · người nói nữ", sample: "はじめまして。マイです。ベトナムから来ました。", initial: "マ", tone: "from-sky-500 to-indigo-600" },
  { role: "narrator", who: "Đọc thẻ, câu ví dụ", sample: "今日はいい天気ですね。", initial: "読", tone: "from-emerald-500 to-teal-600" },
];

/** Choose the Japanese voice of each speaker; "Tự động" picks the most natural voice of the right gender. */
const VoicePicker: React.FC<{ className?: string }> = ({ className }) => {
  const prefs = useSyncExternalStore(voicePrefsStore.subscribe, voicePrefsStore.get, () => emptyVoicePrefs());
  const all = useVoices();
  const ja = all.filter(isJapanese).sort((a, b) => voiceQuality(b) - voiceQuality(a) || a.name.localeCompare(b.name));
  const hasMale = ja.some((v) => voiceGender(v.name) === "male");
  const hasNatural = ja.some((v) => voiceQuality(v) >= 3);

  if (!canSpeak()) return <p className={cx("text-sm text-muted", className)}>Trình duyệt này không hỗ trợ đọc tiếng Nhật.</p>;

  return (
    <div className={cx("space-y-3", className)}>
      {ROLES.map(({ role, who, sample, initial, tone }) => {
        const auto = resolveVoice(ja, { ...prefs, [role]: "" }, role).voice;
        return (
          <div key={role} className="flex items-center gap-3">
            <span className={cx("grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br font-jp text-sm font-bold text-white", tone)} aria-hidden>
              {initial}
            </span>
            <label className="min-w-0 flex-1">
              <span className="block text-xs text-muted">{who}</span>
              <select
                value={prefs[role]}
                onChange={(e) => voicePrefsStore.set((p) => ({ ...p, [role]: e.target.value }))}
                className="mt-0.5 h-10 w-full rounded-xl border-2 border-line bg-surface px-2 text-sm outline-none transition focus:border-brand cursor-pointer"
              >
                <option value="">Tự động{auto ? ` (${voiceLabel(auto)})` : ""}</option>
                {ja.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {voiceLabel(v)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => previewVoice(role, sample)}
              aria-label={`Nghe thử giọng ${who}`}
              className="mt-4 grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white transition hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Play className="size-4" />
            </button>
          </div>
        );
      })}

      {ja.length === 0 ? (
        <Tip>Thiết bị chưa có giọng tiếng Nhật nào. Hãy cài giọng tiếng Nhật theo hướng dẫn dưới đây rồi tải lại trang.</Tip>
      ) : (
        (!hasMale || !hasNatural) && (
          <Tip>
            {!hasMale ? "Thiết bị này chưa có giọng nam tiếng Nhật nên giọng 田中 được làm trầm hơn. " : ""}
            Muốn giọng tự nhiên như người Nhật thật, nam và nữ riêng:
          </Tip>
        )
      )}
      {(ja.length === 0 || !hasMale || !hasNatural) && (
        <ul className="ml-6 list-disc space-y-1 text-xs text-muted">
          <li>
            <b>Máy tính / Android:</b> mở trang bằng <b>Microsoft Edge</b>, có sẵn giọng Nanami (nữ) và Keita (nam) rất tự nhiên.
          </li>
          <li>
            <b>iPhone / iPad:</b> Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Nhật, tải <b>Otoya</b> (nam) và <b>Kyoko (Nâng cao)</b> (nữ).
          </li>
          <li>
            <b>Android (Chrome):</b> Cài đặt → Chuyển văn bản thành giọng nói → Công cụ của Google → tải tiếng Nhật.
          </li>
        </ul>
      )}
    </div>
  );
};

const Tip: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="flex gap-2 rounded-xl bg-surface-2 p-3 text-xs text-muted">
    <Info className="size-4 shrink-0 text-brand" />
    <span>{children}</span>
  </p>
);

export default VoicePicker;
