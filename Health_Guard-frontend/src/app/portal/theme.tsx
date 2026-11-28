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
      {t("Mode gelap", "Dark mode")}
    </button>
  );
}
