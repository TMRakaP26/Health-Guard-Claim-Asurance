import { useSyncExternalStore } from "react";
import { useLocale } from "./locale";

const key = "healthguard-theme";
type Theme = "light" | "dark";
function preferredTheme(): Theme {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* A blocked storage area does not disable theme controls. */
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}
function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new Event("healthguard:theme-changed"));
}
export function initializeTheme() {
  applyTheme(preferredTheme());
}
function subscribe(listener: () => void) {
  const sync = (event: StorageEvent) => {
    if (event.key === key || event.key === null) initializeTheme();
  };
  const media = window.matchMedia?.("(prefers-color-scheme: dark)");
  const systemChanged = () => {
    try {
      if (localStorage.getItem(key)) return;
    } catch {
      /* Use system preference. */
    }
    initializeTheme();
  };
  window.addEventListener("healthguard:theme-changed", listener);
  window.addEventListener("storage", sync);
  media?.addEventListener?.("change", systemChanged);
  return () => {
    window.removeEventListener("healthguard:theme-changed", listener);
    window.removeEventListener("storage", sync);
    media?.removeEventListener?.("change", systemChanged);
  };
}
export function useTheme() {
  return useSyncExternalStore(
    subscribe,
    (): Theme =>
      document.documentElement.dataset.theme === "dark" ? "dark" : "light",
    (): Theme => "light",
  );
}
export function ThemeToggle() {
  const theme = useTheme();
  const { t } = useLocale();
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={theme === "dark"}
      aria-label={t("Mode gelap", "Dark mode")}
      title={
        theme === "dark"
          ? t("Beralih ke mode terang", "Switch to light mode")
          : t("Beralih ke mode gelap", "Switch to dark mode")
      }
      onClick={() => {
        const next = theme === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(key, next);
        } catch {
          /* Still apply this session. */
        }
        applyTheme(next);
      }}
    >
      <span className="theme-toggle-track" aria-hidden="true">
        <svg
          className="theme-toggle-icon theme-toggle-sun"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41" />
        </svg>
        <svg
          className="theme-toggle-icon theme-toggle-moon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
        <span className="theme-toggle-thumb" />
      </span>
    </button>
  );
}
