"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { BarChart3, BookOpenText, CloudAlert, CloudCheck, House, Layers, Mail, Menu, ShieldCheck, UserRound, Moon, PanelLeftClose, PanelLeftOpen, Search, Shapes, Sun, SunMoon, X } from "lucide-react";
import type { ThemeChoice } from "@/lib/settings";
import { isRecord, readJSON, writeJSON } from "@/lib/storage";
import { useHydrated, useSettings } from "../common/hooks";
import { applyTheme } from "./theme";
import { useCloud, useCloudSync } from "../account/cloudSync";
import { isAdmin } from "@/lib/accounts";

const NAV = [
  { href: "/", label: "Trang chủ", icon: House },
  { href: "/flashcard", label: "Flashcard", icon: Layers },
  { href: "/grammar", label: "Ngữ pháp", icon: Mail },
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

/** Link to the account page, showing whether progress is synced. */
function AccountLink({ withLabel = false, onNavigate }: { withLabel?: boolean; onNavigate?: () => void }) {
  const cloud = useCloud();
  const pathname = usePathname();
  const signedIn = !!cloud.userId;
  const Icon = cloud.status === "error" || cloud.profile?.status === "disabled" ? CloudAlert : signedIn ? CloudCheck : UserRound;
  const label = signedIn ? cloud.profile?.displayName || cloud.email || "Tài khoản" : "Đăng nhập / Đăng ký";
  const locked = cloud.profile?.status === "disabled";
  return (
    <Link
      href="/account"
      onClick={onNavigate}
      title={signedIn ? `Đã đồng bộ: ${cloud.email ?? ""}` : "Đăng nhập để lưu tiến độ lên mây"}
      aria-current={pathname === "/account" ? "page" : undefined}
      className={
        withLabel
          ? `nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors active:scale-[0.97] ${pathname === "/account" ? "bg-brand-soft text-brand" : "text-muted hover:bg-surface-2 hover:text-fg"}`
          : "inline-flex size-9 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-fg"
      }
    >
      <Icon className={`size-5 shrink-0 ${cloud.status === "error" || locked ? "text-bad" : signedIn ? "text-good" : ""}`} />
      {withLabel ? <span className="nav-label truncate">{label}</span> : <span className="sr-only">{label}</span>}
    </Link>
  );
}

/** Account management, shown only to admins. */
function AdminLink({ onNavigate }: { onNavigate?: () => void }) {
  const cloud = useCloud();
  const pathname = usePathname();
  if (!isAdmin(cloud.profile)) return null;
  const active = pathname === "/admin";
  return (
    <Link
      href="/admin"
      onClick={onNavigate}
      title="Quản lý tài khoản"
      aria-current={active ? "page" : undefined}
      className={`nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors active:scale-[0.97] ${active ? "bg-brand-soft text-brand" : "text-muted hover:bg-surface-2 hover:text-fg"}`}
    >
      <ShieldCheck className="size-5 shrink-0" />
      <span className="nav-label truncate">Quản lý tài khoản</span>
    </Link>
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

const LAST_URL_KEY = "lastUrls";

/** Section of the menu a path belongs to. */
const sectionOf = (pathname: string) => NAV.find((n) => n.href !== "/" && isActive(pathname, n.href))?.href ?? null;

/**
 * Menu links reopen each section where it was left (its deck, kanji, search…),
 * so switching features never loses your place.
 */
function rememberedHref(href: string): string {
  if (href === "/") return href;
  const saved = readJSON<Record<string, string>>(LAST_URL_KEY, (v): v is Record<string, string> => isRecord(v), {})[href];
  return typeof saved === "string" && saved.startsWith(href) ? saved : href;
}

function rememberCurrentUrl() {
  const section = sectionOf(window.location.pathname);
  if (!section) return;
  const urls = readJSON<Record<string, string>>(LAST_URL_KEY, (v): v is Record<string, string> => isRecord(v), {});
  urls[section] = window.location.pathname + window.location.search;
  writeJSON(LAST_URL_KEY, urls);
}

const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const openSection = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    rememberCurrentUrl();
    const target = rememberedHref(href);
    if (target !== href) {
      e.preventDefault();
      router.push(target);
    }
  };
  useEffect(() => {
    window.addEventListener("pagehide", rememberCurrentUrl);
    return () => window.removeEventListener("pagehide", rememberCurrentUrl);
  }, []);
  const [settings, setSettings] = useSettings();
  useServiceWorker();
  useCloudSync();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    // Close the mobile menu after navigating.
    setLastPath(pathname);
    setDrawerOpen(false);
  }
  const collapsed = settings.sidebarCollapsed;
  const toggleSidebar = () => setSettings((s) => ({ ...s, sidebarCollapsed: !s.sidebarCollapsed }));

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.cardFont = settings.cardFont;
    if (settings.sidebarCollapsed) root.dataset.sidebar = "collapsed";
    else delete root.dataset.sidebar;
  }, [settings.cardFont, settings.sidebarCollapsed]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const navLinks = (onNavigate?: () => void) =>
    NAV.map(({ href, label, icon: Icon }) => {
      const active = isActive(pathname, href);
      return (
        <Link
          key={href}
          href={href}
          onClick={(e) => {
            openSection(e, href);
            onNavigate?.();
          }}
          title={label}
          aria-current={active ? "page" : undefined}
          className={`nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors active:scale-[0.97] ${
            active ? "bg-brand-soft text-brand" : "text-muted hover:bg-surface-2 hover:text-fg"
          }`}
        >
          <Icon className="size-5 shrink-0" />
          <span className="nav-label truncate">{label}</span>
        </Link>
      );
    });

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
      {/* Sidebar (tablet / desktop), collapsible to icons */}
      <aside className="app-sidebar hidden md:flex md:w-60 lg:w-64 shrink-0 flex-col gap-1 overflow-hidden border-r border-line bg-surface px-3 py-5 sticky top-0 h-dvh">
        <div className="nav-item flex items-center gap-2 px-1 pb-5">
          <Link href="/" className="flex min-w-0 items-center gap-2 px-2" title="Trang chủ">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand text-white font-jp text-lg">日</span>
            <span className="nav-label font-semibold leading-tight">
              Nihongo
              <span className="block text-xs font-normal text-muted">Flashcard</span>
            </span>
          </Link>
        </div>
        <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
          {navLinks()}
        </nav>
        <div className="mt-auto flex flex-col gap-1">
          <AdminLink />
          <AccountLink withLabel />
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
            title={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
            aria-expanded={!collapsed}
            className="nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted hover:bg-surface-2 hover:text-fg cursor-pointer active:scale-[0.97]"
          >
            {collapsed ? <PanelLeftOpen className="size-5 shrink-0" /> : <PanelLeftClose className="size-5 shrink-0" />}
            <span className="nav-label">Thu gọn menu</span>
          </button>
          <div className="nav-item flex items-center justify-between px-3 text-xs text-muted">
            <span className="nav-label">Học mỗi ngày một ít</span>
            <ThemeSwitcher />
          </div>
        </div>
      </aside>

      {/* Drawer menu (mobile) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-1 bg-surface px-3 py-4 shadow-card animate-slide-in-left">
            <div className="flex items-center justify-between px-2 pb-4">
              <span className="flex items-center gap-2 font-semibold">
                <span className="grid size-8 place-items-center rounded-lg bg-brand text-white font-jp">日</span>
                Nihongo
              </span>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Đóng menu" className="rounded-lg p-2 text-muted hover:bg-surface-2 cursor-pointer">
                <X className="size-5" />
              </button>
            </div>
            <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
              {navLinks(() => setDrawerOpen(false))}
              <AdminLink onNavigate={() => setDrawerOpen(false)} />
              <AccountLink withLabel onNavigate={() => setDrawerOpen(false)} />
            </nav>
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar (mobile) */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/90 backdrop-blur px-4 h-14">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Mở menu"
              aria-expanded={drawerOpen}
              className="-ml-2 rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg cursor-pointer active:scale-95"
            >
              <Menu className="size-5" />
            </button>
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <span className="grid size-8 place-items-center rounded-lg bg-brand text-white font-jp">日</span>
              Nihongo
            </Link>
          </div>
          <div className="flex items-center gap-1">
            <AccountLink />
            <ThemeSwitcher />
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-28 md:pb-10">
          {/* Re-keyed on navigation so every page fades in. */}
          <div key={pathname} className="animate-fade-up">
            {children}
          </div>
        </main>
      </div>

      {/* Bottom tab bar (mobile) */}
      <nav
        aria-label="Điều hướng chính"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-7 border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      >
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              onClick={(e) => openSection(e, href)}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium whitespace-nowrap ${active ? "text-brand" : "text-muted"}`}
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
