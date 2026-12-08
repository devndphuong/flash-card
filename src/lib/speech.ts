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

export interface SpokenLine {
  text: string;
  /** Voice pitch, so two speakers in a dialogue sound different. */
  pitch?: number;
}

/**
 * Reads lines one after another. `onLine` gets the index of the line being
 * read, then -1 when the whole dialogue has finished or was interrupted.
 */
export function speakLines(lines: SpokenLine[], onLine: (index: number) => void, rate = 0.9): void {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const voice = synth.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase().startsWith("ja"));
  const playable = lines.map((line, index) => ({ ...line, index })).filter((l) => l.text.trim());
  playable.forEach((line, i) => {
    const utterance = new SpeechSynthesisUtterance(line.text);
    utterance.lang = "ja-JP";
    utterance.rate = rate;
    utterance.pitch = line.pitch ?? 1;
    if (voice) utterance.voice = voice;
    utterance.onstart = () => onLine(line.index);
    utterance.onerror = () => onLine(-1);
    if (i === playable.length - 1) utterance.onend = () => onLine(-1);
    synth.speak(utterance);
  });
}

export const stopSpeaking = (): void => {
  if (canSpeak()) window.speechSynthesis.cancel();
};
