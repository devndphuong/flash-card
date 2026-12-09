"use client";
import React from "react";
import type { Dialogue, Speaker } from "@/data/grammar";
import { parseMarked, plainText } from "@/lib/grammar";
import type { SpokenLine } from "@/lib/speech";
import { cx } from "../common/ui";

/** Voice pitch for each speaker, so the two people sound different. */
export const PITCH: Record<Speaker, number> = { A: 0.85, B: 1.25 };

export const SPEEDS = [
  { value: "0.7", label: "0.7×" },
  { value: "0.9", label: "1×" },
  { value: "1.15", label: "1.3×" },
] as const;
export type Speed = (typeof SPEEDS)[number]["value"];
export const isSpeed = (v: unknown): v is Speed => SPEEDS.some((s) => s.value === v);

export const spoken = (d: Dialogue, from = 0): SpokenLine[] =>
  d.lines.map((l, i) => ({ text: i < from ? "" : plainText(l.ja), pitch: PITCH[l.who] }));

/** A sentence with its grammar part highlighted. */
export const MarkedText: React.FC<{ source: string; markClassName?: string }> = ({ source, markClassName }) => (
  <>
    {parseMarked(source).map((s, i) =>
      s.mark ? (
        <mark key={i} className={cx("grammar-mark", markClassName)}>
          {s.text}
        </mark>
      ) : (
        <React.Fragment key={i}>{s.text}</React.Fragment>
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
