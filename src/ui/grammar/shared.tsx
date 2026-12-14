"use client";
import React from "react";
import type { Dialogue, DialogueLine, Speaker } from "@/data/grammar";
import type { Convo, ConvoLine } from "@/lib/convo/types";
import { parseMarked, sayText } from "@/lib/grammar";
import { parseRuby } from "@/lib/convo/ruby";
import type { SpokenLine } from "@/lib/speech";
import { cx } from "../common/ui";

export const SPEEDS = [
  { value: "0.7", label: "0.7×" },
  { value: "0.9", label: "1×" },
  { value: "1.15", label: "1.3×" },
] as const;
export type Speed = (typeof SPEEDS)[number]["value"];
export const isSpeed = (v: unknown): v is Speed => SPEEDS.some((s) => s.value === v);

/** A generated conversation carries its scenes and words. */
export const isConvo = (d: Dialogue): d is Convo => "scenes" in d && Array.isArray((d as Convo).scenes);
/** Who says a line: generated conversations name the speaker of each line. */
export const speakerName = (d: Dialogue, line: DialogueLine): string => (line as Partial<ConvoLine>).name || (line.who === "A" ? d.cast[0] : d.cast[1]);

export const spoken = (d: Dialogue, from = 0): SpokenLine[] =>
  d.lines.map((l, i) => ({ text: i < from ? "" : sayText(l.ja), who: l.who }));

/** Text written with furigana markup; readings are shown above the kanji when `furigana` is on. */
export const RubyText: React.FC<{ source: string; furigana?: boolean }> = ({ source, furigana = false }) => (
  <>
    {parseRuby(source).map((p, i) =>
      p.ruby && furigana ? (
        <ruby key={i}>
          {p.text}
          <rt className="text-[0.55em] font-normal opacity-75">{p.ruby}</rt>
        </ruby>
      ) : (
        <React.Fragment key={i}>{p.text}</React.Fragment>
      ),
    )}
  </>
);

/** A sentence with its grammar part highlighted (and furigana when asked). */
export const MarkedText: React.FC<{ source: string; markClassName?: string; furigana?: boolean }> = ({ source, markClassName, furigana }) => (
  <>
    {parseMarked(source).map((s, i) =>
      s.mark ? (
        <mark key={i} className={cx("grammar-mark", markClassName)}>
          <RubyText source={s.text} furigana={furigana} />
        </mark>
      ) : (
        <RubyText key={i} source={s.text} furigana={furigana} />
      ),
    )}
  </>
);

export const Avatar: React.FC<{ who: Speaker; name: string; className?: string }> = ({ who, name, className }) => (
  <span
    aria-hidden
    className={cx(
      "grid size-9 shrink-0 place-items-center rounded-full font-jp text-sm font-bold text-white shadow-sm",
      who === "A" ? "bg-gradient-to-br from-orange-500 to-red-600" : "bg-gradient-to-br from-sky-500 to-indigo-600",
      className,
    )}
  >
    {name[0]}
  </span>
);

/** Small on/off pill used for player options. */
export const Toggle: React.FC<{ on: boolean; onChange: (on: boolean) => void; children: React.ReactNode; title?: string }> = ({
  on,
  onChange,
  children,
  title,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    title={title}
    onClick={() => onChange(!on)}
    className={cx(
      "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition cursor-pointer active:scale-95",
      on ? "border-brand bg-brand-soft text-brand" : "border-line text-muted hover:text-fg",
    )}
  >
    {children}
  </button>
);
