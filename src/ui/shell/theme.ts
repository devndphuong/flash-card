import type { ThemeChoice } from "@/lib/settings";

/**
 * Runs in <head> before the page paints. Reads the saved theme from the
 * settings in localStorage and sets <html data-theme>, the card font and
 * the collapsed sidebar, so nothing jumps after hydration. Kept tiny and
 * dependency-free on purpose; `applyTheme` below does the same at runtime.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var s=JSON.parse(localStorage.getItem("appSettings")||"{}");var t=s&&s.theme;if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}var d=document.documentElement;d.dataset.theme=t;d.dataset.cardFont=s.cardFont||"mincho";if(s.sidebarCollapsed)d.dataset.sidebar="collapsed"}catch(e){document.documentElement.dataset.theme="light"}})();`;

export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): "light" | "dark" {
  if (choice === "system") return prefersDark ? "dark" : "light";
  return choice;
}

export function applyTheme(choice: ThemeChoice): void {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = resolveTheme(choice, prefersDark);
}
