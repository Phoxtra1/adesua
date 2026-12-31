import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useApp, useSaved, useProgress } from "@/lib/store";
import { appwrite, BUCKET_COVERS } from "@/lib/appwrite";
import { UserLayout } from "./UserLayout";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Bookmark, Search, ExternalLink, ArrowLeft, ChevronRight, Library as LibraryIcon, Code2 } from "lucide-react";
import { EmptyState } from "@/components/States";
import { useEntitlement } from "@/hooks/useEntitlement";
import { formatMoney } from "@/lib/pricing";
import { getQuote, Quote } from "@/lib/paystack";
import { usePaymentCheckout } from "@/hooks/usePaymentCheckout";
import { AskDipa } from "@/components/AskDipa";
import { ListenButton } from "@/components/voice/ListenButton";
import {
  LIBRARY_CATEGORIES,
  ICT_LEVELS,
  ICT_LEVEL_LABELS,
  resolveCategory,
  resolveIctLevel,
  categoryByKey,
  categoryPriceLabel,
  type LibraryCategoryKey,
  type IctLevel,
} from "@/lib/libraryCategories";

export default function UserLibrary() {
  const navigate = useNavigate();
  const allBooks = useApp((s) => s.books);
  // Load the catalog independently of legacy institution/profile requests.
  const catalog = useQuery({
    queryKey: ["learner-book-catalog"],
    queryFn: async () => {
      await useApp.getState().refreshBooks();
      return true;
    },
    staleTime: 15_000,
  });

  const books = useMemo(
    () =>
      (Array.isArray(allBooks) ? allBooks : []).filter(
        (b) => (b.status || "published").toString().trim().toLowerCase() === "published"
      ),
    [allBooks]
  );
  const { hasAccess, ready: planReady, testMode } = useEntitlement();
  const { initiatePayment, dialog: checkoutDialog } = usePaymentCheckout();
  const toggleSaved = useApp((s) => s.toggleSaved);
  const saved = useSaved();
  const progress = useProgress();
  const [q, setQ] = useState("");

  const [category, setCategory] = useState<LibraryCategoryKey | null>(null);
  const [ictLevel, setIctLevel] = useState<IctLevel | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const q = await getQuote(0);
        if (mounted) setQuote(q);
      } catch (err) {
        console.error("Failed to load FX quote for library books:", err);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const formatBookPrice = (amountUsd: number) => {
    const displayCurrency = quote?.currency ?? "GHS";
    const defaultRate =
      displayCurrency === "GHS" ? 15.8 : displayCurrency === "NGN" ? 1620 : displayCurrency === "KES" ? 129 : displayCurrency === "ZAR" ? 18.2 : 1;
    const rate = quote?.rate ?? defaultRate;
    const localAmount = quote?.rate
      ? displayCurrency === "NGN" || displayCurrency === "KES"
        ? Math.ceil(amountUsd * rate)
        : Math.ceil(amountUsd * rate * 100) / 100
      : Math.ceil(amountUsd * defaultRate);
    return formatMoney(localAmount, displayCurrency);
  };

  /** Counts per category / ICT level, derived from existing book metadata. */
  const grouped = useMemo(() => {
    const map = new Map<LibraryCategoryKey, typeof books>();
    for (const b of books) {
      const key = resolveCategory(b);
      map.set(key, [...(map.get(key) ?? []), b]);
    }
    return map;
  }, [books]);

  const searching = q.trim().length > 0;

  const matchesQuery = (b: (typeof books)[number]) =>
    [b.title, b.author, b.kind, b.category, b.subjectTag, b.level]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase());

  const list = useMemo(() => {
    if (searching) return books.filter(matchesQuery);
    if (!category) return [];
    const inCategory = grouped.get(category) ?? [];
    if (category === "ict") {
      if (!ictLevel) return [];
      return inCategory.filter((b) => resolveIctLevel(b.level) === ictLevel);
    }
    return inCategory;
  }, [books, grouped, category, ictLevel, q, searching]);

  const openBook = async (b: any) => {
    // When Test Mode is active, bypass paywalls so books and materials open directly
    if (testMode) {
      if (b.kind === "external" && b.externalUrl) {
        window.open(b.externalUrl, "_blank", "noopener");
        return;
      }
      navigate(`/library/${b.id}`);
      return;
    }

    // Priced single-purchase titles trigger Sikasem selector checkout
    if (Number(b.price) > 0) {
      const amountUsd = Number(b.price);
      try {
        const quote = await getQuote(amountUsd, "book");
        initiatePayment({
          itemType: "book",
          itemId: String(b.id),
          title: b.title,
          subtitle: "One-time book purchase",
          amountUsd,
          amountLocal: quote.amount_local,
          currency: quote.currency,
        });
      } catch {
        initiatePayment({
          itemType: "book",
          itemId: String(b.id),
          title: b.title,
          subtitle: "One-time book purchase",
          amountUsd,
          amountLocal: amountUsd,
          currency: "USD",
        });
      }
      return;
    }

    const need = b.access === "external" || b.access === "one_time" || b.kind === "third_party" ? "free" : (b.access || "free");
    if (need !== "free" && !planReady) return;
    if (!hasAccess(need as "free" | "basic" | "growth" | "pro")) {
      navigate("/dashboard/subscription");
      return;
    }

    if (b.kind === "external" && b.externalUrl) {
      window.open(b.externalUrl, "_blank", "noopener");
      return;
    }
    navigate(`/library/${b.id}`);
  };

  const crumbLabel = category ? categoryByKey(category).label : null;
  const dipaTopic = searching
    ? q.trim()
    : ictLevel
      ? `ICT MasterClass — ${ICT_LEVEL_LABELS[ictLevel]}`
      : crumbLabel ?? "the Adesua library";

  const resolveBookCover = (b: any): string | null => {
    if (!b) return null;
    const raw = b.cover_url || b.coverUrl || b.cover || b.coverImage || b.cover_image || b.image || b.thumbnail_url;
    if (!raw || typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:")) {
      return trimmed;
    }
    return appwrite.getFileViewUrl(BUCKET_COVERS, trimmed);
  };

  const renderCards = () => (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((b) => {
        const coverUrl = resolveBookCover(b);
        return (
          <article key={b.id} className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
            <div>
              {coverUrl && (
                <div className="relative mb-3.5 h-36 w-full overflow-hidden rounded-xl bg-slate-100 shrink-0">
                  <img
                    src={coverUrl}
                    alt={b.title || "Book Cover"}
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = "none";
                    }}
                    className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                </div>
              )}
              <div className="flex items-start justify-between gap-2">
              <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground">
                {b.category}
              </span>
              <button onClick={() => toggleSaved("books", b.id)}>
                <Bookmark
                  className={`h-4 w-4 transition-colors ${
                    saved.books.includes(b.id)
                      ? "fill-[#E87A24] text-[#E87A24]"
                      : "text-muted-foreground hover:text-[#E87A24]"
                  }`}
                />
              </button>
            </div>
            <h3 className="font-bold font-serif text-slate-900 group-hover:text-[#5B3E96] mt-2 line-clamp-1">
              {b.title}
            </h3>
            <p className="text-xs text-muted-foreground">by {b.author || "Adesua Editorial"}</p>

            <p className="mt-3 text-xs text-muted-foreground line-clamp-2">
              {b.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px]">
                {b.level}
              </Badge>
              {b.access !== "free" && (
                <Badge className="bg-purple-100 text-[#5B3E96] text-[10px] border-none font-semibold">
                  ✨ {b.access.toUpperCase()}
                </Badge>
              )}
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {progress.reading[b.id] !== undefined && (
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-muted-foreground font-medium">
                  <span>Reading Progress</span>
                  <span>{progress.reading[b.id]}%</span>
                </div>
                <Progress value={progress.reading[b.id]} className="h-1 bg-slate-100" />
              </div>
            )}
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Button className="action-bg flex-1 font-bold text-xs" onClick={() => openBook(b)}>
                  {b.kind === "external" ? (
                    <>
                      External Resource <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                    </>
                  ) : Number(b.price) > 0 ? (
                    `${formatBookPrice(Number(b.price))} Pay Now`
                  ) : progress.reading[b.id] !== undefined ? (
                    "Continue Reading"
                  ) : (
                    "Start Reading"
                  )}
                </Button>
                <AskDipa book={b} label="" variant="outline" className="px-3" />
              </div>
              <ListenButton
                contentId={`library_${b.id}`}
                title={b.title}
                subtitle={`${b.category || "Library"} · ${b.author || "Adesua Editorial"}`}
                category={b.category}
                text={b.raw || b.description || b.title}
                variant="amber"
                size="sm"
                className="w-full text-xs"
              />
            </div>
          </div>
        </article>
      );
    })}
    </div>
  );

  return (
    <UserLayout activeKey="library">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-foreground">Library Catalog</h1>
          <p className="text-sm text-muted-foreground mt-1">Adesua study notes, courses, and digital materials</p>
        </div>
        <AskDipa topic={dipaTopic} label="Talk to Dipa" />
      </div>

      {catalog.isPending && books.length === 0 && (
        <p role="status" className="mb-5 text-sm text-muted-foreground">Loading published materials…</p>
      )}
      {catalog.isError && (
        <div role="alert" className="mb-5 rounded-xl border p-4 text-sm">
          <p>Published materials could not be refreshed. Any previously loaded materials remain available.</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => void catalog.refetch()}>Retry loading materials</Button>
        </div>
      )}

      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9 bg-card"
          placeholder="Search materials by title, category, or level..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {/* Breadcrumb */}
      {!searching && category && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs"
            onClick={() => {
              setCategory(null);
              setIctLevel(null);
            }}
          >
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Library
          </Button>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          <button
            className="hover:text-[#5B3E96]"
            onClick={() => setIctLevel(null)}
          >
            {crumbLabel}
          </button>
          {category === "ict" && ictLevel && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-[#5B3E96]">{ICT_LEVEL_LABELS[ictLevel]}</span>
            </>
          )}
        </div>
      )}

      {searching ? (
        list.length === 0 ? (
          <EmptyState title="No learning materials found" description="Explore options or update your query." />
        ) : (
          renderCards()
        )
      ) : !category ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LIBRARY_CATEGORIES.map((c) => {
            const count = (grouped.get(c.key) ?? []).length;
            return (
              <button
                key={c.key}
                onClick={() => {
                  if (c.key === "ict" && !hasAccess("basic")) {
                    navigate("/dashboard/subscription");
                    return;
                  }
                  setCategory(c.key);
                  setIctLevel(null);
                }}
                className="group flex items-start justify-between gap-3 rounded-2xl border bg-card p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
              >
                <div>
                  <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-[#5B3E96]">
                    <LibraryIcon className="h-4 w-4" />
                  </div>
                  <h3 className="font-serif text-base font-bold text-slate-900 group-hover:text-[#5B3E96]">
                    {c.label}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">{c.blurb}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge
                      className={`text-[10px] border-none font-semibold ${
                        categoryPriceLabel(c).premium
                          ? "bg-purple-100 text-[#5B3E96]"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {categoryPriceLabel(c).premium ? "✨ " : ""}
                      {categoryPriceLabel(c).text}
                    </Badge>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {catalog.isPending && books.length === 0 ? "Loading…" : catalog.isError && books.length === 0 ? "Unavailable" : `${count} ${count === 1 ? "material" : "materials"}`}
                    </span>
                  </div>
                </div>
                <ChevronRight className="mt-1 h-4 w-4 text-muted-foreground group-hover:text-[#5B3E96]" />
              </button>
            );
          })}
        </div>
      ) : category === "ict" && !ictLevel ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ICT_LEVELS.map((lv) => {
            const count = (grouped.get("ict") ?? []).filter((b) => resolveIctLevel(b.level) === lv).length;
            return (
              <button
                key={lv}
                onClick={() => {
                  if (!hasAccess("basic")) {
                    navigate("/dashboard/subscription");
                    return;
                  }
                  setIctLevel(lv);
                }}
                className="group rounded-2xl border bg-card p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
              >
                <h3 className="font-serif text-base font-bold text-slate-900 group-hover:text-[#5B3E96]">
                  {ICT_LEVEL_LABELS[lv]}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">ICT MasterClass materials</p>
                <p className="mt-3 text-[11px] font-semibold text-slate-500">
                  {count} {count === 1 ? "material" : "materials"}
                </p>
              </button>
            );
          })}

          {/* ICT MasterClass Software Engineering & Code Knowledge Base Card */}
          <button
            onClick={() => {
              if (!hasAccess("basic")) {
                navigate("/dashboard/subscription");
                return;
              }
              navigate("/dashboard/code-practice");
            }}
            className="group rounded-2xl border-2 border-purple-200 bg-gradient-to-br from-purple-50/80 to-purple-100/50 p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-md relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5B3E96] text-white shadow-xs">
                <Code2 className="h-5 w-5" />
              </div>
              <Badge className="bg-purple-200/80 text-[#5B3E96] border-none text-[10px] font-bold">
                ✨ ICT MASTERCLASS
              </Badge>
            </div>
            <h3 className="font-serif text-base font-bold text-slate-900 group-hover:text-[#5B3E96]">
              Software Engineering & Code Curriculum
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Comprehensive theory, syntax guides, architectures & coding concepts across all programming languages
            </p>
            <p className="mt-3 text-[11px] font-bold text-[#5B3E96]">
              Explore Language Guides & Concepts →
            </p>
          </button>
        </div>
      ) : list.length === 0 ? (
        <EmptyState title="No learning materials here yet" description="Published materials for this category will appear here." />
      ) : (
        renderCards()
      )}

      {checkoutDialog}
    </UserLayout>
  );
}
