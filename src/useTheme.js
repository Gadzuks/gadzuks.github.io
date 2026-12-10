import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "theme";
const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function storedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null;
  }
}

function applyTheme(theme, animate) {
  const root = document.documentElement;
  if (animate) {
    root.classList.add("theme-switching");
    clearTimeout(applyTheme.timer);
    applyTheme.timer = setTimeout(() => root.classList.remove("theme-switching"), 450);
  }
  root.classList.toggle("dark", theme === "dark");
}

export function isDarkTheme() {
  return document.documentElement.classList.contains("dark");
}

// The initial class is set by the inline script in index.html before first
// paint. An explicit choice is remembered; otherwise the system setting wins
// and is followed live.
export default function useTheme({ animate = true } = {}) {
  const [theme, setThemeState] = useState(() => (isDarkTheme() ? "dark" : "light"));

  useEffect(() => {
    const mq = media();
    const onChange = (e) => {
      if (storedTheme()) return;
      const next = e.matches ? "dark" : "light";
      applyTheme(next, animate);
      setThemeState(next);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [animate]);

  const setTheme = useCallback(
    (next) => {
      applyTheme(next, animate);
      setThemeState(next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Storage can be unavailable (private mode); the toggle still works.
      }
    },
    [animate]
  );

  const toggle = useCallback(
    () => setTheme(isDarkTheme() ? "light" : "dark"),
    [setTheme]
  );

  return { theme, setTheme, toggle };
}
