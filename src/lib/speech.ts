/** Japanese text-to-speech using the browser's built-in voices. */

export const canSpeak = (): boolean =>
  typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

/** Speaks Japanese text, interrupting what is playing unless `queue` is set. */
export function speakJapanese(text: string, queue = false): void {
  if (!canSpeak() || !text.trim()) return;
  const synth = window.speechSynthesis;
  if (!queue) synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ja-JP";
  utterance.rate = 0.9;
  const voice = synth.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase().startsWith("ja"));
  if (voice) utterance.voice = voice;
  synth.speak(utterance);
}

/**
 * Reading to pronounce for a card. The kana reading is preferred because
 * speech engines often misread kanji; text in parentheses is dropped.
 */
export function speechText(card: { reading: string; word: string }): string {
  const source = card.reading.trim() || card.word;
  return source.replace(/[（(][^）)]*[）)]/g, "").replace(/[～〜~]/g, "").trim();
}
