import { useCallback, useEffect, useState } from "react";

export type DashboardTheme = "light" | "dark";
export type DashboardArea = "admin" | "dashboard" | "referral" | "examiner";

const themeKey = (area: DashboardArea) => `adesua_${area}_theme`;

function readTheme(area: DashboardArea): DashboardTheme {
  try {
    return localStorage.getItem(themeKey(area)) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function useDashboardTheme(area: DashboardArea) {
  const [theme, setThemeState] = useState<DashboardTheme>(() => readTheme(area));

  const setTheme = useCallback((next: DashboardTheme) => {
    try {
      localStorage.setItem(themeKey(area), next);
    } catch {}
    setThemeState(next);
  }, [area]);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [setTheme, theme]);

  useEffect(() => {
    document.body.classList.toggle("dark", theme === "dark");
    return () => document.body.classList.remove("dark");
  }, [theme]);

  return { theme, setTheme, toggleTheme, isDark: theme === "dark" };
}