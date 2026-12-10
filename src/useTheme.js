import { useCallback, useEffect, useState } from "react";

const media = () => window.matchMedia("(prefers-color-scheme: dark)");

// Switch like a light: every color changes in the same frame. Elements with
// their own color transitions (links, hover states) would otherwise fade, so
// transitions are off for the one style recalc that applies the new theme.
function applyTheme(theme) {
  const root = document.documentElement;
  root.classList.add("theme-switching");
  root.classList.toggle("dark", theme === "dark");
  void getComputedStyle(document.body).color;
  setTimeout(() => root.classList.remove("theme-switching"), 0);
}

export function isDarkTheme() {
  return document.documentElement.classList.contains("dark");
}

// The theme always starts from the system setting (applied before first paint
// by the inline script in index.html) and is never saved: a pull only lasts
// for this page view. A later system change wins, like any newer choice.
export default function useTheme() {
  const [theme, setThemeState] = useState(() => (isDarkTheme() ? "dark" : "light"));

  useEffect(() => {
    const mq = media();
    const onChange = (e) => {
      const next = e.matches ? "dark" : "light";
      applyTheme(next);
      setThemeState(next);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const setTheme = useCallback((next) => {
    applyTheme(next);
    setThemeState(next);
  }, []);

  const toggle = useCallback(() => setTheme(isDarkTheme() ? "light" : "dark"), [setTheme]);

  return { theme, setTheme, toggle };
}
