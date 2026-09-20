import { useCallback, useEffect, useState } from "react";

export type DashboardTheme = "light" | "dark";
export type DashboardArea = "admin" | "dashboard" | "referral" | "examiner";

const themeKey = (area: DashboardArea) => `adesua_${area}_theme`;
const themeEvent = (area: DashboardArea) => `adesua:${area}:theme-change`;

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
    window.dispatchEvent(new CustomEvent<DashboardTheme>(themeEvent(area), { detail: next }));
  }, [area]);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [setTheme, theme]);

  useEffect(() => {
    const syncTheme = (event: Event) => {
      const next = (event as CustomEvent<DashboardTheme>).detail;
      if (next === "light" || next === "dark") setThemeState(next);
    };
    window.addEventListener(themeEvent(area), syncTheme);
    return () => window.removeEventListener(themeEvent(area), syncTheme);
  }, [area]);

  useEffect(() => {
    document.body.classList.toggle("dark", theme === "dark");
    return () => document.body.classList.remove("dark");
  }, [theme]);

  return { theme, setTheme, toggleTheme, isDark: theme === "dark" };
}