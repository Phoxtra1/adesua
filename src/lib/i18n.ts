export const LANGUAGES = {
  en: "English",
  tw: "Twi",
  sw: "Swahili",
  ha: "Hausa",
  ig: "Igbo",
} as const;

export type LangCode = keyof typeof LANGUAGES;

type Dict = Record<string, string>;

const en: Dict = {
  "nav.apply": "Apply",
  "nav.getStarted": "Get Started",
  "hero.badge": "AI-Powered Learning Platform",
  "hero.cta2": "Explore Institutions",
  "dash.welcome": "Welcome",
  "common.search": "Search",
  "common.save": "Save",
  "common.cancel": "Cancel",
  "common.signIn": "Sign In",
  "common.createAccount": "Create account",
};

const overrides: Record<LangCode, Dict> = {
  en: {},
  tw: {
    "nav.getStarted": "Fi Ase",
    "common.signIn": "Bra Mu",
    "common.createAccount": "Bue akawnt",
    "dash.welcome": "Akwaaba",
    "common.search": "Hwehwɛ",
  },
  sw: {
    "nav.getStarted": "Anza",
    "common.signIn": "Ingia",
    "common.createAccount": "Fungua akaunti",
    "dash.welcome": "Karibu",
    "common.search": "Tafuta",
  },
  ha: {
    "nav.getStarted": "Fara",
    "common.signIn": "Shiga",
    "common.createAccount": "Buɗe asusu",
    "dash.welcome": "Barka da zuwa",
    "common.search": "Nema",
  },
  ig: {
    "nav.getStarted": "Malite",
    "common.signIn": "Banye",
    "common.createAccount": "Mepee akaụntụ",
    "dash.welcome": "Nnọọ",
    "common.search": "Chọọ",
  },
};

export function detectLanguage(): LangCode {
  const nav = typeof navigator !== "undefined" ? navigator.language : "en";
  const base = nav.split("-")[0] as LangCode;
  return base in LANGUAGES ? base : "en";
}

export function translate(lang: LangCode, key: string) {
  return overrides[lang]?.[key] ?? en[key] ?? key;
}
