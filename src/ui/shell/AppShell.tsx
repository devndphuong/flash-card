"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect } from "react";
import { BarChart3, BookOpenText, House, Layers, Moon, Search, Shapes, Sun, SunMoon } from "lucide-react";
import type { ThemeChoice } from "@/lib/settings";
import { useHydrated, useSettings } from "../common/hooks";
import { applyTheme } from "./theme";

const NAV = [
  { href: "/", label: "Trang chủ", icon: House },
  { href: "/flashcard", label: "Flashcard", icon: Layers },
  { href: "/kanji", label: "Kanji", icon: BookOpenText },
  { href: "/radicals", label: "Bộ thủ", icon: Shapes },
  { href: "/search", label: "Tra cứu", icon: Search },
  { href: "/stats", label: "Thống kê", icon: BarChart3 },
];

const THEMES: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Sáng", icon: Sun },
  { value: "dark", label: "Tối", icon: Moon },
  { value: "system", label: "Theo hệ thống", icon: SunMoon },
];

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

function ThemeSwitcher() {
  const [settings, setSettings] = useSettings();
  const hydrated = useHydrated();
  const current = THEMES.find((t) => t.value === settings.theme) ?? THEMES[2];
  const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
  const Icon = hydrated ? current.icon : SunMoon;
  return (
    <button
      type="button"
      onClick={() => setSettings((s) => ({ ...s, theme: next.value }))}
      className="inline-flex size-9 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-fg cursor-pointer"
      aria-label={`Giao diện: ${current.label}. Bấm để chuyển sang ${next.label}`}
      title={`Giao diện: ${current.label}`}
    >
      <Icon className="size-5" />
    </button>
  );
}

function useServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Offline support is optional; the app works without it.
    });
  }, []);
}

const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const [settings] = useSettings();
  useServiceWorker();

  useEffect(() => {
    applyTheme(settings.theme);
    if (settings.theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [settings.theme]);

  return (
    <div className="min-h-dvh md:flex">
      {/* Sidebar (tablet / desktop) */}
      <aside className="hidden md:flex md:w-60 lg:w-64 shrink-0 flex-col gap-1 border-r border-line bg-surface px-3 py-5 sticky top-0 h-dvh">
        <Link href="/" className="flex items-center gap-2 px-3 pb-5">
          <span className="grid size-9 place-items-center rounded-xl bg-brand text-white font-jp text-lg">日</span>
          <span className="font-semibold leading-tight">
            Nihongo
            <span className="block text-xs font-normal text-muted">Flashcard</span>
          </span>
        </Link>
        <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? "bg-brand-soft text-brand" : "text-muted hover:bg-surface-2 hover:text-fg"
                }`}
              >
                <Icon className="size-5" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex items-center justify-between px-3 text-xs text-muted">
          <span>Học mỗi ngày một ít</span>
          <ThemeSwitcher />
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar (mobile) */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/90 backdrop-blur px-4 h-14">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-brand text-white font-jp">日</span>
            Nihongo
          </Link>
          <ThemeSwitcher />
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-28 md:pb-10">{children}</main>
      </div>

      {/* Bottom tab bar (mobile) */}
      <nav
        aria-label="Điều hướng chính"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-6 border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      >
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${active ? "text-brand" : "text-muted"}`}
            >
              <Icon className="size-5" />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default AppShell;
