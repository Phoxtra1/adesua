import { create } from "zustand";
import { enLocale } from "./locales/en";
import type { SupportedLanguage, NamespaceKey } from "./types";

export type LanguageCode = SupportedLanguage;
export type LangCode = LanguageCode;

const SAVED_LANG_KEY = "adesua-lang-preference";

/**
 * Detects browser language. For unsupported languages, defaults to 'en'.
 * This ensures Adesua remains in English while allowing native browser
 * translation (Chrome/Edge) to translate the rendered DOM text if desired.
 */
export function detectLanguage(): SupportedLanguage {
  try {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem(SAVED_LANG_KEY) : null;
    if (saved === "en") return "en";
  } catch {
    /* ignore storage access error */
  }
  return "en";
}

/**
 * Resolves translation key (e.g., 'common.save' or 'navigation.dashboard').
 * Returns fallback or key name if not found.
 */
export function translate(key: string, fallback?: string): string {
  const parts = key.split(".");
  if (parts.length === 2) {
    const [ns, itemKey] = parts as [NamespaceKey, string];
    const nsObj = enLocale[ns];
    if (nsObj && itemKey in nsObj) {
      return nsObj[itemKey];
    }
  }
  return fallback || key;
}

export interface I18nStore {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: string, fallback?: string) => string;
}

export const useTranslation = create<I18nStore>((set) => ({
  language: detectLanguage(),
  setLanguage: (lang: SupportedLanguage) => {
    try {
      localStorage.setItem(SAVED_LANG_KEY, lang);
    } catch {
      /* ignore */
    }
    set({ language: lang });
  },
  t: (key: string, fallback?: string) => translate(key, fallback),
}));

// Helper alias for components
export const useLanguage = useTranslation;
export const translatePhrase = (key: string, fallback?: string) => translate(key, fallback);

export * from "./types";
