import { describe, expect, it } from "vitest";
import { emptyVoicePrefs, resolveVoice, voiceGender, voiceLabel, voiceQuality } from "./voices";

const v = (name: string, lang = "ja-JP") => ({ voiceURI: name, name, lang });
const WINDOWS = [v("Microsoft Haruka - Japanese (Japan)"), v("Microsoft Ichiro - Japanese (Japan)"), v("Microsoft David - English", "en-US")];
const EDGE = [...WINDOWS, v("Microsoft Nanami Online (Natural) - Japanese (Japan)"), v("Microsoft Keita Online (Natural) - Japanese (Japan)")];
const CHROME_ONLY = [v("Google 日本語")];

describe("voices", () => {
  it("knows genders and quality", () => {
    expect(voiceGender("Microsoft Keita Online (Natural) - Japanese (Japan)")).toBe("male");
    expect(voiceGender("Kyoko")).toBe("female");
    expect(voiceGender("Otoya")).toBe("male");
    expect(voiceGender("Google 日本語")).toBe("female");
    expect(voiceQuality(EDGE[3])).toBe(3);
    expect(voiceLabel(EDGE[4])).toBe("Keita Online · nam · tự nhiên");
  });

  it("picks the most natural man and woman when available", () => {
    const p = emptyVoicePrefs();
    expect(resolveVoice(EDGE, p, "A").voice?.name).toMatch(/Keita/);
    expect(resolveVoice(EDGE, p, "B").voice?.name).toMatch(/Nanami/);
    expect(resolveVoice(EDGE, p, "A").pitch).toBe(1);
    expect(resolveVoice(WINDOWS, p, "A").voice?.name).toMatch(/Ichiro/);
  });

  it("with one voice, still makes the two people sound different", () => {
    const p = emptyVoicePrefs();
    const a = resolveVoice(CHROME_ONLY, p, "A");
    const b = resolveVoice(CHROME_ONLY, p, "B");
    expect(a.voice).toBe(b.voice);
    expect(a.pitch).toBeLessThan(b.pitch);
  });

  it("honours a choice and ignores one that no longer exists", () => {
    expect(resolveVoice(EDGE, { ...emptyVoicePrefs(), B: EDGE[0].voiceURI }, "B").voice?.name).toMatch(/Haruka/);
    expect(resolveVoice(EDGE, { ...emptyVoicePrefs(), B: "gone" }, "B").voice?.name).toMatch(/Nanami/);
    expect(resolveVoice([], emptyVoicePrefs(), "A").voice).toBeUndefined();
  });
});
