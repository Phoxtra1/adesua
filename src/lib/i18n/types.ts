export type SupportedLanguage = "en";

export interface TranslationNamespaces {
  common: Record<string, string>;
  navigation: Record<string, string>;
  dashboard: Record<string, string>;
  settings: Record<string, string>;
  assessment: Record<string, string>;
  capacity: Record<string, string>;
  library: Record<string, string>;
  careerPathways: Record<string, string>;
  institutions: Record<string, string>;
  opportunities: Record<string, string>;
  scholarships: Record<string, string>;
  portfolio: Record<string, string>;
  saved: Record<string, string>;
  notifications: Record<string, string>;
  messages: Record<string, string>;
  forms: Record<string, string>;
  validation: Record<string, string>;
  errors: Record<string, string>;
}

export type NamespaceKey = keyof TranslationNamespaces;
