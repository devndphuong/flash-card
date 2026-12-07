"use client";
import React from "react";

/** Small set of shared building blocks so every page looks the same. */

export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");

export const Panel: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...rest }) => (
  <div className={cx("rounded-2xl border border-line bg-surface shadow-card", className)} {...rest} />
);

type ButtonTone = "primary" | "secondary" | "ghost" | "good" | "bad" | "warn";

const TONES: Record<ButtonTone, string> = {
  primary: "bg-brand text-white hover:brightness-110",
  secondary: "bg-surface-2 text-fg hover:bg-line",
  ghost: "text-muted hover:bg-surface-2 hover:text-fg",
  good: "bg-good text-white hover:brightness-110",
  bad: "bg-bad text-white hover:brightness-110",
  warn: "bg-warn text-white hover:brightness-110",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { tone = "secondary", size = "md", className, type = "button", ...rest },
  ref,
) {
  const sizes = { sm: "h-8 px-3 text-sm gap-1.5", md: "h-10 px-4 text-sm gap-2", lg: "h-12 px-5 text-base gap-2" };
  return (
    <button
      ref={ref}
      type={type}
      className={cx(
        "inline-flex items-center justify-center rounded-xl font-medium transition cursor-pointer select-none active:scale-[0.96] disabled:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:brightness-100",
        sizes[size],
        TONES[tone],
        className,
      )}
      {...rest}
    />
  );
});

export const Badge: React.FC<{ children: React.ReactNode; tone?: "brand" | "good" | "bad" | "warn" | "muted"; className?: string }> = ({
  children,
  tone = "muted",
  className,
}) => {
  const tones = {
    brand: "bg-brand-soft text-brand",
    good: "bg-good-soft text-good",
    bad: "bg-bad-soft text-bad",
    warn: "bg-warn-soft text-warn",
    muted: "bg-surface-2 text-muted",
  };
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
};

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: { value: T; label: React.ReactNode; disabled?: boolean }[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cx("inline-flex flex-wrap gap-1 rounded-xl bg-surface-2 p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={cx(
            "rounded-lg px-3 py-1.5 text-sm font-medium transition cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed",
            value === o.value ? "bg-surface text-fg shadow-card" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const PageHeader: React.FC<{ title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode }> = ({
  title,
  subtitle,
  actions,
}) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const ProgressRing: React.FC<{ value: number; size?: number; stroke?: number; children?: React.ReactNode; label: string }> = ({
  value,
  size = 120,
  stroke = 10,
  children,
  label,
}) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={clamped >= 1 ? "var(--good)" : "var(--brand)"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
};

export const ProgressBar: React.FC<{ value: number; className?: string; tone?: "brand" | "good" }> = ({ value, className, tone = "brand" }) => (
  <div
    className={cx("h-2 w-full overflow-hidden rounded-full bg-surface-2", className)}
    role="progressbar"
    aria-valuenow={Math.round(value * 100)}
    aria-valuemin={0}
    aria-valuemax={100}
  >
    <div
      className={cx("h-full rounded-full transition-all duration-500", tone === "good" ? "bg-good" : "bg-brand")}
      style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
    />
  </div>
);

export const EmptyState: React.FC<{ icon?: React.ReactNode; title: string; children?: React.ReactNode }> = ({ icon, title, children }) => (
  <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
    {icon && <div className="text-4xl">{icon}</div>}
    <p className="text-lg font-semibold">{title}</p>
    {children && <div className="max-w-md text-sm text-muted">{children}</div>}
  </div>
);

export const Spinner: React.FC<{ label?: string }> = ({ label = "Đang tải…" }) => (
  <div className="flex items-center justify-center gap-3 py-16 text-muted" role="status">
    <span className="size-5 animate-spin rounded-full border-2 border-line border-t-brand" />
    {label}
  </div>
);

/** Kbd hint shown next to buttons on keyboards. */
export const Kbd: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd className="hidden sm:inline-flex min-w-5 h-5 items-center justify-center rounded border border-line bg-surface-2 px-1 text-[10px] font-mono text-muted">
    {children}
  </kbd>
);
