/**
 * Furigana markup used in generated sentences.
 *
 *   ｜映画館《えいがかん》 — explicit: the base runs from ｜ to 《
 *   映画館《えいがかん》   — short: the base is the run of kanji before 《
 *
 * Every kanji in a generated sentence carries a reading, so the app can show
 * furigana and give the speech engine the exact reading.
 */

const RUBY = /｜([^《｜]+)《([^》]+)》|([々〆ヶ㐀-鿿]+)《([^》]+)》/g;

export interface RubyPiece {
  text: string;
  ruby?: string;
}

export function parseRuby(source: string): RubyPiece[] {
  const out: RubyPiece[] = [];
  let last = 0;
  RUBY.lastIndex = 0;
  for (let m = RUBY.exec(source); m; m = RUBY.exec(source)) {
    if (m.index > last) out.push({ text: source.slice(last, m.index) });
    out.push({ text: m[1] ?? m[3], ruby: m[2] ?? m[4] });
    last = m.index + m[0].length;
  }
  if (last < source.length) out.push({ text: source.slice(last) });
  return out;
}

/** The text as it is written, without readings. */
export const stripRuby = (source: string): string => source.replace(RUBY, (_m, a, _b, c) => a ?? c);

/** The text with every annotated word replaced by its reading. */
export const rubyToKana = (source: string): string => source.replace(RUBY, (_m, _a, b, _c, d) => b ?? d);

export const isKanji = (ch: string): boolean => /[々〆ヶ㐀-鿿]/.test(ch);
export const hasKanji = (s: string): boolean => [...s].some(isKanji);

/** Katakana to hiragana, so readings written in either script compare equal. */
export const toHiragana = (s: string): string => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Writes `word` with its reading as ruby markup, one annotation per run of
 * kanji: annotate("乗り換える", "のりかえる") → "｜乗《の》り｜換《か》える".
 * Falls back to one annotation over the whole word when the reading does not
 * line up with the kana in the word.
 */
export function annotate(word: string, reading: string): string {
  if (!hasKanji(word)) return word;
  const runs: { text: string; kanji: boolean }[] = [];
  for (const ch of word) {
    const k = isKanji(ch);
    const last = runs[runs.length - 1];
    if (last && last.kanji === k) last.text += ch;
    else runs.push({ text: ch, kanji: k });
  }
  const re = new RegExp(`^${runs.map((r) => (r.kanji ? "(.+?)" : `(${escape(toHiragana(r.text))})`)).join("")}$`);
  const m = re.exec(toHiragana(reading));
  if (!m) return `｜${word}《${reading}》`;
  // Read the groups back out of the original reading, so katakana stays katakana.
  let at = 0;
  return runs
    .map((r, i) => {
      const len = m[i + 1].length;
      const part = reading.slice(at, at + len);
      at += len;
      return r.kanji ? `｜${r.text}《${part}》` : r.text;
    })
    .join("");
}
