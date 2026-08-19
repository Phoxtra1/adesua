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

/* -------------------------------------------------------------------------
 * Interface phrase book
 *
 * Adesua renders hundreds of literal English strings across the homepage,
 * dashboards and the admin console. Instead of threading a t() call through
 * every component, the phrase book below maps the visible English copy to each
 * supported language and a runtime layer swaps the text nodes in place. Keys
 * are lowercase-trimmed English so matching is case-insensitive.
 * ---------------------------------------------------------------------- */

const phrasesTw: Dict = {
  "sign in": "Bra Mu",
  "sign out": "Fi Adi",
  "sign up": "Kyerɛw Din",
  "get started": "Fi Ase",
  "create account": "Bue Akawnt",
  "log in": "Bra Mu",
  "login": "Bra Mu",
  "register": "Kyerɛw Din",
  "home": "Fie",
  "dashboard": "Adwumabea",
  "library": "Nwomakorabea",
  "catalog": "Nwoma Nhyehyɛe",
  "careers": "Adwuma Akwan",
  "career pathways": "Adwuma Akwan",
  "institutions": "Sukuu Ahodoɔ",
  "scholarships": "Sukuu Mmoa",
  "settings": "Nhyehyɛe",
  "profile": "Wo Ho Nsɛm",
  "progress": "Nkɔsoɔ",
  "notifications": "Amanneɛbɔ",
  "messages": "Nkrasɛm",
  "message": "Nkrasɛm",
  "send": "Soma",
  "save": "Kora So",
  "cancel": "Gyae",
  "delete": "Pepa",
  "edit": "Sesa",
  "search": "Hwehwɛ",
  "close": "To Mu",
  "loading...": "Ɛreba...",
  "welcome": "Akwaaba",
  "overview": "Nhwɛso",
  "analytics": "Nkontabuo",
  "users": "Adwumadifoɔ",
  "learning materials": "Adesua Nneɛma",
  "announcements": "Amanneɛbɔ",
  "approved": "Wɔapene So",
  "pending": "Ɛretwɛn",
  "rejected": "Wɔampene",
  "apply": "Sra",
  "explore": "Hwehwɛ Mu",
  "read": "Kenkan",
  "continue": "Kɔ So",
  "back": "San Kɔ",
  "next": "Deɛ Ɛdi Hɔ",
  "language": "Kasa",
  "dark mode": "Sum Tebea",
  "help": "Mmoa",
  "support": "Mmoa",
  "ai-powered learning platform": "AI Adesua Beaeɛ",
  "learn, rise and grow": "Sua, Sɔre na Nyini",
  "translate this page?": "Kyerɛ krataafa yi ase?",
  "keep current language": "Fa kasa a ɛwɔ hɔ no",
};

const phrasesSw: Dict = {
  "sign in": "Ingia",
  "sign out": "Toka",
  "sign up": "Jisajili",
  "get started": "Anza",
  "create account": "Fungua Akaunti",
  "log in": "Ingia",
  "login": "Ingia",
  "register": "Jisajili",
  "home": "Nyumbani",
  "dashboard": "Dashibodi",
  "library": "Maktaba",
  "catalog": "Katalogi",
  "careers": "Kazi",
  "career pathways": "Njia za Kazi",
  "institutions": "Taasisi",
  "scholarships": "Ufadhili wa Masomo",
  "settings": "Mipangilio",
  "profile": "Wasifu",
  "progress": "Maendeleo",
  "notifications": "Arifa",
  "messages": "Ujumbe",
  "message": "Ujumbe",
  "send": "Tuma",
  "save": "Hifadhi",
  "cancel": "Ghairi",
  "delete": "Futa",
  "edit": "Hariri",
  "search": "Tafuta",
  "close": "Funga",
  "loading...": "Inapakia...",
  "welcome": "Karibu",
  "overview": "Muhtasari",
  "analytics": "Uchambuzi",
  "users": "Watumiaji",
  "learning materials": "Vifaa vya Kujifunza",
  "announcements": "Matangazo",
  "approved": "Imeidhinishwa",
  "pending": "Inasubiri",
  "rejected": "Imekataliwa",
  "apply": "Omba",
  "explore": "Chunguza",
  "read": "Soma",
  "continue": "Endelea",
  "back": "Rudi",
  "next": "Endelea",
  "language": "Lugha",
  "dark mode": "Hali ya Giza",
  "help": "Msaada",
  "support": "Msaada",
  "ai-powered learning platform": "Jukwaa la Kujifunza kwa AI",
  "learn, rise and grow": "Jifunze, Inuka na Kua",
  "translate this page?": "Tafsiri ukurasa huu?",
  "keep current language": "Endelea na lugha ya sasa",
};

const phrasesHa: Dict = {
  "sign in": "Shiga",
  "sign out": "Fita",
  "sign up": "Yi Rijista",
  "get started": "Fara",
  "create account": "Buɗe Asusu",
  "log in": "Shiga",
  "login": "Shiga",
  "register": "Yi Rijista",
  "home": "Gida",
  "dashboard": "Dashboard",
  "library": "Ɗakin Karatu",
  "catalog": "Jerin Littattafai",
  "careers": "Sana'o'i",
  "career pathways": "Hanyoyin Sana'a",
  "institutions": "Cibiyoyi",
  "scholarships": "Tallafin Karatu",
  "settings": "Saituna",
  "profile": "Bayanan Ka",
  "progress": "Ci Gaba",
  "notifications": "Sanarwa",
  "messages": "Saƙonni",
  "message": "Saƙo",
  "send": "Aika",
  "save": "Ajiye",
  "cancel": "Soke",
  "delete": "Share",
  "edit": "Gyara",
  "search": "Nema",
  "close": "Rufe",
  "loading...": "Ana ɗauka...",
  "welcome": "Barka da zuwa",
  "overview": "Taƙaitawa",
  "analytics": "Nazari",
  "users": "Masu Amfani",
  "learning materials": "Kayan Karatu",
  "announcements": "Sanarwa",
  "approved": "An Amince",
  "pending": "Ana Jira",
  "rejected": "An Ƙi",
  "apply": "Nema",
  "explore": "Bincika",
  "read": "Karanta",
  "continue": "Ci Gaba",
  "back": "Koma",
  "next": "Na Gaba",
  "language": "Harshe",
  "dark mode": "Yanayin Duhu",
  "help": "Taimako",
  "support": "Taimako",
  "ai-powered learning platform": "Dandalin Koyo na AI",
  "learn, rise and grow": "Koya, Tashi kuma Girma",
  "translate this page?": "A fassara wannan shafi?",
  "keep current language": "Ci gaba da harshen yanzu",
};

const phrasesIg: Dict = {
  "sign in": "Banye",
  "sign out": "Pụọ",
  "sign up": "Debanye aha",
  "get started": "Malite",
  "create account": "Mepee Akaụntụ",
  "log in": "Banye",
  "login": "Banye",
  "register": "Debanye aha",
  "home": "Ụlọ",
  "dashboard": "Dashbọọdụ",
  "library": "Ọbá Akwụkwọ",
  "catalog": "Ndepụta Akwụkwọ",
  "careers": "Ọrụ",
  "career pathways": "Ụzọ Ọrụ",
  "institutions": "Ụlọ Akwụkwọ",
  "scholarships": "Ọnyinye Agụmakwụkwọ",
  "settings": "Ntọala",
  "profile": "Profaịlụ",
  "progress": "Ọganihu",
  "notifications": "Ọkwa",
  "messages": "Ozi",
  "message": "Ozi",
  "send": "Zipu",
  "save": "Chekwaa",
  "cancel": "Kagbuo",
  "delete": "Hichapụ",
  "edit": "Dezie",
  "search": "Chọọ",
  "close": "Mechie",
  "loading...": "Na-adọba...",
  "welcome": "Nnọọ",
  "overview": "Nchịkọta",
  "analytics": "Nyocha",
  "users": "Ndị Ọrụ",
  "learning materials": "Ihe Ọmụmụ",
  "announcements": "Ọkwa",
  "approved": "Akwadoro",
  "pending": "Na-echere",
  "rejected": "Ajụrụ",
  "apply": "Tinye Akwụkwọ",
  "explore": "Nyochaa",
  "read": "Gụọ",
  "continue": "Gaa n'ihu",
  "back": "Laghachi",
  "next": "Osote",
  "language": "Asụsụ",
  "dark mode": "Ụdị Ọchịchịrị",
  "help": "Enyemaka",
  "support": "Nkwado",
  "ai-powered learning platform": "Ikpo Mmụta AI",
  "learn, rise and grow": "Mụta, Bilie ma Too",
  "translate this page?": "Sụgharịa ibe a?",
  "keep current language": "Jigide asụsụ ugbu a",
};

export const PHRASES: Record<LangCode, Dict> = {
  en: {},
  tw: phrasesTw,
  sw: phrasesSw,
  ha: phrasesHa,
  ig: phrasesIg,
};

/** Translates a visible UI string; returns the original when unknown. */
export function translatePhrase(lang: LangCode, text: string): string {
  if (lang === "en") return text;
  const book = PHRASES[lang];
  if (!book) return text;
  const trimmed = text.trim();
  if (!trimmed) return text;
  const hit = book[trimmed.toLowerCase()];
  if (!hit) return text;
  // Preserve the original surrounding whitespace.
  const [, lead = "", , trail = ""] = /^(\s*)(.*?)(\s*)$/s.exec(text) ?? [];
  return `${lead}${hit}${trail}`;
}
