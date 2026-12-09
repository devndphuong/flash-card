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

export interface SpeakLinesOptions {
  rate?: number;
  /** Index (in `lines`) of the line that starts being read. */
  onLine?: (index: number) => void;
  /** Called once: true when the last line finished, false when stopped or failed. */
  onEnd?: (completed: boolean) => void;
}

// Each call gets a number; callbacks of an older, interrupted call are ignored.
let generation = 0;

/** Reads lines one after another, reporting progress. Interrupts anything playing. */
export function speakLines(lines: SpokenLine[], { rate = 0.9, onLine, onEnd }: SpeakLinesOptions = {}): void {
  const run = ++generation;
  if (!canSpeak()) {
    onEnd?.(false);
    return;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const voice = synth.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase().startsWith("ja"));
  const playable = lines.map((line, index) => ({ ...line, index })).filter((l) => l.text.trim());
  if (playable.length === 0) {
    onEnd?.(true);
    return;
  }
  let ended = false;
  const finish = (completed: boolean) => {
    if (ended || run !== generation) return;
    ended = true;
    onEnd?.(completed);
  };
  playable.forEach((line, i) => {
    const utterance = new SpeechSynthesisUtterance(line.text);
    utterance.lang = "ja-JP";
    utterance.rate = rate;
    utterance.pitch = line.pitch ?? 1;
    if (voice) utterance.voice = voice;
    utterance.onstart = () => run === generation && onLine?.(line.index);
    utterance.onerror = () => finish(false);
    if (i === playable.length - 1) utterance.onend = () => finish(true);
    synth.speak(utterance);
  });
}

/** Stops speech; pending callbacks of the interrupted reading are dropped. */
export const stopSpeaking = (): void => {
  generation++;
  if (canSpeak()) window.speechSynthesis.cancel();
};
