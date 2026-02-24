import { useEffect, useState, useCallback } from "react";

type Theme = "light" | "dark" | "gradient";

const STORAGE_KEY = "theme";
const THEME_ORDER: Theme[] = ["dark", "light", "gradient"];

function getInitialTheme(): Theme {
  if (typeof window === "undefined") {
    return "dark";
  }
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark" || stored === "gradient") {
    return stored;
  }
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return prefersDark ? "dark" : "light";
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);

  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem(STORAGE_KEY, newTheme);
  }, []);

  const toggle = useCallback(() => {
    const next = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];
    setTheme(next);
  }, [theme, setTheme]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark", "gradient");
    if (theme === "dark") {
      root.classList.add("dark");
    } else if (theme === "gradient") {
      root.classList.add("gradient");
    }
  }, [theme]);

  return { theme, setTheme, toggle };
}
