import { create } from "zustand";

export type LanguageCode = "en" | "fr" | "sw" | "es" | "tw";

export type LangCode = LanguageCode;

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  flag: string;
}

export interface LanguageStore {
  currentLang: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
}

export const LANGUAGES: LanguageOption[] = [
  { code: "en", name: "English", nativeName: "English", flag: "🇬🇧" },
  { code: "fr", name: "French", nativeName: "Français", flag: "🇫🇷" },
  { code: "sw", name: "Swahili", nativeName: "Kiswahili", flag: "🇰🇪" },
  { code: "es", name: "Spanish", nativeName: "Español", flag: "🇪🇸" },
  { code: "tw", name: "Twi", nativeName: "Twi", flag: "🇬🇭" },
];

export const LANGUAGE_LABELS: Record<LanguageCode, string> = LANGUAGES.reduce(
  (acc, l) => ({ ...acc, [l.code]: l.nativeName }),
  {} as Record<LanguageCode, string>,
);

const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  en: {
    nav_home: "Home",
    nav_library: "Library Catalog",
    nav_dashboard: "Learner Portal",
    nav_admin: "Admin Console",
    nav_subscription: "Subscription Plans",
    dipa_challenge: "Dipa Challenge",
    apply_it: "Apply It Exercise",
    real_case_study: "Real Case Study Incident",
    upgrade_pro: "Upgrade Plan",
    pay_with_paystack: "Pay with Paystack (MoMo / Local Cards)",
    pay_with_stripe: "Pay with Stripe (Global Credit/Debit Cards)",
    stripe_activation_notice: "Stripe API Integration Scheduled",
    integrate_keys_now: "Integrate Stripe API Keys Now",
  },
  fr: {
    nav_home: "Accueil",
    nav_library: "Catalogue d'Études",
    nav_dashboard: "Portail d'Apprentissage",
    nav_admin: "Console d'Administration",
    nav_subscription: "Formules d'Abonnement",
    dipa_challenge: "Défi Dipa",
    apply_it: "Exercice Pratique",
    real_case_study: "Étude de Cas Réelle",
    upgrade_pro: "Changer de Formule",
    pay_with_paystack: "Payer avec Paystack (Mobile Money / Cartes)",
    pay_with_stripe: "Payer avec Stripe (Cartes Internationales)",
    stripe_activation_notice: "Intégration API Stripe Programmée",
    integrate_keys_now: "Intégrer les Clés API Stripe Maintenant",
  },
  sw: {
    nav_home: "Nyumbani",
    nav_library: "Katalogi ya Masomo",
    nav_dashboard: "Wavu wa Mwanafunzi",
    nav_admin: "Kituo cha Usimamizi",
    nav_subscription: "Mipango ya Usajili",
    dipa_challenge: "Changamoto ya Dipa",
    apply_it: "Zoezi la Kutumia",
    real_case_study: "Tukio la Halisi la Kesi",
    upgrade_pro: "Boresha Mpango",
    pay_with_paystack: "Lipa kwa Paystack (Fedha za Simu / Kadi)",
    pay_with_stripe: "Lipa kwa Stripe (Kadi za Kimataifa)",
    stripe_activation_notice: "Ujumuishaji wa API ya Stripe Umepangwa",
    integrate_keys_now: "Weka Vifunguo vya API ya Stripe Sasa",
  },
  es: {
    nav_home: "Inicio",
    nav_library: "Catálogo de Estudio",
    nav_dashboard: "Portal de Aprendizaje",
    nav_admin: "Consola de Admin",
    nav_subscription: "Planes de Suscripción",
    dipa_challenge: "Desafío Dipa",
    apply_it: "Ejercicio Práctico",
    real_case_study: "Estudio de Caso Real",
    upgrade_pro: "Actualizar Plan",
    pay_with_paystack: "Pagar con Paystack (Mobile Money / Tarjetas)",
    pay_with_stripe: "Pagar con Stripe (Tarjetas Internacionales)",
    stripe_activation_notice: "Integración API Stripe Programada",
    integrate_keys_now: "Integrar Claves API Stripe Ahora",
  },
  tw: {
    nav_home: "Fie",
    nav_library: "Nwoma Dan",
    nav_dashboard: "Sukuuni Baabi",
    nav_admin: "Ɔhwɛfoɔ Baabi",
    nav_subscription: "Akatua Nhyehyɛeɛ",
    dipa_challenge: "Dipa Nsɔhwɛ",
    apply_it: "Fa Di Dwuma",
    real_case_study: "Nokware Asɛm Nhwehwɛmu",
    upgrade_pro: "Ma Wo Nhyehyɛeɛ So",
    pay_with_paystack: "Tua ka wɔ Paystack so (MoMo / Kaad)",
    pay_with_stripe: "Tua ka wɔ Stripe so (Amanaman Kaad)",
    stripe_activation_notice: "Stripe API Nkitahodie Rebɛba",
    integrate_keys_now: "Fa Stripe API Safoa No Hyɛ Mu Seesei",
  },
};

const SAVED_LANG_KEY = "adesua-lang-preference";

export function detectLanguage(): LanguageCode {
  const saved = typeof localStorage !== "undefined" ? localStorage.getItem(SAVED_LANG_KEY) as LanguageCode : undefined;
  if (saved && ["en", "fr", "sw", "es", "tw"].includes(saved)) return saved;
  const browserLang = typeof navigator !== "undefined" && navigator.language ? navigator.language.substring(0, 2).toLowerCase() : "en";
  if (["fr", "sw", "es", "tw"].includes(browserLang)) return browserLang as LanguageCode;
  return "en";
}

export function translatePhrase(key: string, fallback?: string, langOverride?: LanguageCode): string {
  const activeLang = langOverride || (typeof localStorage !== "undefined" ? localStorage.getItem(SAVED_LANG_KEY) as LanguageCode : undefined) || "en";
  return TRANSLATIONS[activeLang]?.[key] || fallback || TRANSLATIONS.en[key] || key;
}

export const useLanguage = create<{
  lang: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string, fallback?: string) => string;
}>((set, get) => ({
  lang: (typeof localStorage !== "undefined" ? localStorage.getItem(SAVED_LANG_KEY) as LanguageCode : undefined) || "en",
  setLanguage: (lang: LanguageCode) => {
    if (typeof localStorage !== "undefined") localStorage.setItem(SAVED_LANG_KEY, lang);
    set({ lang });
  },
  t: (key: string, fallback?: string) => {
    const current = get().lang;
    return TRANSLATIONS[current]?.[key] || fallback || TRANSLATIONS.en[key] || key;
  },
}));
