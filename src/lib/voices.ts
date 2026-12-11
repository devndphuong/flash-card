import { isRecord, readJSON, writeJSON } from "./storage";

/**
 * Choosing Japanese voices. Browsers expose different voices on each device
 * (Windows, macOS/iOS, Android, Edge's online "Natural" voices…), so voices
 * are recognised by name: gender from a list of known voices, quality from
 * words like "Natural" or "Enhanced".
 */
export type Gender = "male" | "female" | "unknown";
export type Role = "A" | "B" | "narrator";

export interface VoiceInfo {
  voiceURI: string;
  name: string;
  lang: string;
  localService?: boolean;
}

const FEMALE = ["haruka", "ayumi", "sayaka", "nanami", "aoi", "mayu", "shiori", "kyoko", "o-ren", "oren", "mizuki", "kaori", "hikari", "mei", "nozomi", "google 日本語", "-jaa", "-jab", "htm", "female", "女性"];
const MALE = ["ichiro", "keita", "daichi", "naoki", "otoya", "hattori", "takumi", "kenji", "shinji", "-jac", "-jad", "male", "男性"];

export const isJapanese = (v: Pick<VoiceInfo, "lang">) => v.lang.replace("_", "-").toLowerCase().startsWith("ja");

export function voiceGender(name: string): Gender {
  const n = name.toLowerCase();
  // "female" contains "male": check female names first.
  if (FEMALE.some((k) => n.includes(k))) return "female";
  if (MALE.some((k) => n.includes(k))) return "male";
  return "unknown";
}

/** Higher is more natural-sounding. */
export function voiceQuality(v: Pick<VoiceInfo, "name">): number {
  const n = v.name.toLowerCase();
  if (/natural|neural|online|premium/.test(n)) return 3;
  if (/enhanced|siri/.test(n)) return 2;
  if (n.includes("google")) return 1;
  return 0;
}

/** A short Vietnamese label for a voice, e.g. "Nanami · nữ · tự nhiên". */
export function voiceLabel(v: Pick<VoiceInfo, "name">): string {
  const g = voiceGender(v.name);
  const short = v.name.replace(/^Microsoft\s+/i, "").replace(/\s*-\s*Japanese.*$/i, "").replace(/\s*\(Natural\)/i, "").trim();
  const parts = [short, g === "male" ? "nam" : g === "female" ? "nữ" : null, voiceQuality(v) >= 3 ? "tự nhiên" : null];
  return parts.filter(Boolean).join(" · ");
}

export interface VoicePrefs {
  /** voiceURI per role; "" means choose automatically. */
  A: string;
  B: string;
  narrator: string;
}

export const VOICE_PREFS_KEY = "voicePrefs";
export const emptyVoicePrefs = (): VoicePrefs => ({ A: "", B: "", narrator: "" });
export const isVoicePrefs = (v: unknown): v is VoicePrefs =>
  isRecord(v) && typeof v.A === "string" && typeof v.B === "string" && typeof v.narrator === "string";
export const loadVoicePrefs = (): VoicePrefs => readJSON(VOICE_PREFS_KEY, isVoicePrefs, emptyVoicePrefs());
export const saveVoicePrefs = (p: VoicePrefs): void => writeJSON(VOICE_PREFS_KEY, p);

/** Speaker A is the man (田中), B the woman (マイ); the narrator reads cards and examples. */
export const ROLE_GENDER: Record<Role, Gender> = { A: "male", B: "female", narrator: "female" };

const best = <V extends VoiceInfo>(voices: V[]): V | undefined => [...voices].sort((x, y) => voiceQuality(y) - voiceQuality(x))[0];

export interface ResolvedVoice<V extends VoiceInfo> {
  voice: V | undefined;
  /** Pitch to use: 1 for a matching voice, shifted when one voice has to play both people. */
  pitch: number;
}

/**
 * The voice for a role: the learner's choice if it still exists, otherwise the
 * most natural Japanese voice of the right gender. When the device has no
 * voice of that gender, another voice is used with its pitch shifted.
 */
export function resolveVoice<V extends VoiceInfo>(all: V[], prefs: VoicePrefs, role: Role): ResolvedVoice<V> {
  const ja = all.filter(isJapanese);
  const chosen = prefs[role] ? ja.find((v) => v.voiceURI === prefs[role]) : undefined;
  const want = ROLE_GENDER[role];
  const voice = chosen ?? best(ja.filter((v) => voiceGender(v.name) === want)) ?? best(ja);
  if (!voice) return { voice: undefined, pitch: role === "A" ? 0.85 : role === "B" ? 1.2 : 1 };
  // A female voice standing in for the man (or the reverse) is pitched to sound closer.
  const g = voiceGender(voice.name);
  let pitch = 1;
  if (!chosen && role !== "narrator" && g !== want) pitch = role === "A" ? 0.8 : 1.25;
  // Both people on the same voice: still make them sound different.
  if (role !== "narrator") {
    const other = resolveVoiceBase(ja, prefs, role === "A" ? "B" : "A");
    if (other && other.voiceURI === voice.voiceURI) pitch = role === "A" ? Math.min(pitch, 0.85) : Math.max(pitch, 1.2);
  }
  return { voice, pitch };
}

function resolveVoiceBase<V extends VoiceInfo>(ja: V[], prefs: VoicePrefs, role: "A" | "B"): V | undefined {
  const chosen = prefs[role] ? ja.find((v) => v.voiceURI === prefs[role]) : undefined;
  return chosen ?? best(ja.filter((v) => voiceGender(v.name) === ROLE_GENDER[role])) ?? best(ja);
}
