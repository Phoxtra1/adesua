import type { Book } from "@/lib/types";
import { PLANS, formatMoney, type PlanKey } from "@/lib/pricing";

export type LibraryCategoryKey =
  | "ict"
  | "law_ethics"
  | "leadership_governance"
  | "novels"
  | "poems"
  | "drama"
  | "stories"
  | "general"
  | "external";

export interface LibraryCategory {
  key: LibraryCategoryKey;
  label: string;
  /** Admin-facing value stored on books.category */
  value: string;
  blurb: string;
  /** Extra category strings that should resolve to this category. */
  aliases: string[];
  /**
   * How this shelf is monetised:
   * - "plan": unlocked by a subscription plan (see planKey)
   * - "per_book": each title carries its own price
   * - "free": open to every approved learner
   */
  pricing: "plan" | "per_book" | "free";
  planKey?: PlanKey;
}

export const LIBRARY_CATEGORIES: LibraryCategory[] = [
  {
    key: "ict",
    label: "ICT",
    value: "ICT",
    blurb: "Digital skills MasterClass by learning level",
    aliases: ["ict", "ict masterclass", "information technology", "computing", "digital skills", "computer science", "it masterclass"],
    pricing: "plan",
    planKey: "basic",
  },
  {
    key: "law_ethics",
    label: "Law & Ethics",
    value: "Law & Ethics",
    blurb: "Rights, responsibilities, and ethical reasoning",
    aliases: ["law", "ethics", "law and ethics", "law & ethics", "ethics & law", "ethics and law", "law & ethic", "law and ethic", "adesua law"],
    pricing: "free",
  },
  {
    key: "leadership_governance",
    label: "L & G",
    value: "L & G",
    blurb: "Leadership & Governance",
    aliases: ["leadership", "governance", "leadership & governance", "leadership and governance", "l&g", "l & g", "lng", "lead & gov"],
    pricing: "free",
  },
  { key: "novels", label: "Novels", value: "Novels", blurb: "Long-form fiction and classic novels", aliases: ["novel"], pricing: "per_book" },
  { key: "poems", label: "Poems", value: "Poems", blurb: "Poetry collections and verse", aliases: ["poem", "poetry"], pricing: "per_book" },
  { key: "drama", label: "Drama", value: "Drama", blurb: "Plays and dramatic literature", aliases: ["plays", "play"], pricing: "per_book" },
  { key: "stories", label: "Stories", value: "Stories", blurb: "Short stories and folktales", aliases: ["story", "short stories", "folktales"], pricing: "per_book" },
  {
    key: "general",
    label: "General Book",
    value: "General Book",
    blurb: "General literature and publication works",
    aliases: ["general", "general book", "general books", "misc", "other"],
    pricing: "per_book",
  },
  {
    key: "external",
    label: "External Book",
    value: "External Book",
    blurb: "Partner and externally hosted resources",
    aliases: ["external", "external book", "external resource", "external link", "partner"],
    pricing: "free",
  },
];

export const ICT_LEVELS = ["JHS", "SHS", "Tertiary", "Professional"] as const;
export type IctLevel = (typeof ICT_LEVELS)[number];

export const ICT_LEVEL_LABELS: Record<IctLevel, string> = {
  JHS: "JHS",
  SHS: "SHS",
  Tertiary: "Tertiary",
  Professional: "Professionals",
};

const norm = (v?: string) => (v ?? "").trim().toLowerCase();

/** Resolves an existing book to one of the canonical library categories. */
export function resolveCategory(book: Pick<Book, "category" | "kind" | "subjectTag">): LibraryCategoryKey {
  const c = norm(book.category);
  const tag = norm(book.subjectTag);

  for (const cat of LIBRARY_CATEGORIES) {
    if (cat.key === "external" || cat.key === "general") continue;
    if (c === norm(cat.value) || c === norm(cat.label) || c === cat.key) return cat.key;
    if (
      cat.aliases.some(
        (a) =>
          c === a ||
          (a.length >= 3 && c.includes(a)) ||
          (c.length >= 3 && a.includes(c)) ||
          tag === a ||
          (tag && a.length >= 3 && tag.includes(a))
      )
    ) {
      return cat.key;
    }
  }

  if (book.kind === "external" || (c.length >= 3 && c.includes("external"))) return "external";
  return "general";
}

/** Normalises a book level onto the four ICT sub-levels. */
export function resolveIctLevel(level?: string): IctLevel {
  const l = norm(level);
  if (l.startsWith("jhs")) return "JHS";
  if (l.startsWith("shs")) return "SHS";
  if (l.startsWith("tert")) return "Tertiary";
  if (l.startsWith("prof")) return "Professional";
  return "JHS";
}

export function categoryByKey(key: LibraryCategoryKey) {
  return LIBRARY_CATEGORIES.find((c) => c.key === key)!;
}

export function categoryPriceLabel(cat: LibraryCategory): { text: string; premium: boolean } {
  if (cat.pricing === "plan") {
    const plan = PLANS.find((p) => p.key === cat.planKey);
    return {
      text: plan ? `${plan.name} plan · ${formatMoney(plan.priceUsd, "USD")}/mo` : "Premium plan",
      premium: true,
    };
  }
  if (cat.pricing === "per_book") return { text: "Priced per title", premium: false };
  return { text: "Free access", premium: false };
}

/** Determines if a material belongs to ICT Masterclass category */
export function isIctCategory(category?: string, title?: string): boolean {
  const c = (category || "").toLowerCase();
  const t = (title || "").toLowerCase();
  return c === "ict" || c.includes("ict") || t.includes("ict");
}

/** Returns "Lesson" for ICT Masterclass, and "Section" for Leadership & Governance, Law & Ethics, and general materials. */
export function getMaterialUnitLabel(category?: string, title?: string): "Lesson" | "Section" {
  return isIctCategory(category, title) ? "Lesson" : "Section";
}
