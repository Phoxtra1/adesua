import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Search, X, Package, CheckCircle2, ScanLine, ArrowDownCircle, ArrowUpCircle, ShoppingCart, RefreshCw, Camera, AlertCircle, Banknote, Smartphone, CreditCard, Receipt, TrendingUp } from "lucide-react";

const db = supabase as any;

/* ─────────────────────────────────────────
   Safe inline useShopCurrency
   Replaces the broken hook that crashed with:
   "cannot add `postgres_changes` callbacks ... after `subscribe()`"
   Root cause: in React StrictMode the effect ran twice and re-used
   the same channel name, attaching .on() AFTER .subscribe(). We now:
     • Use a unique channel name per mount (uuid-ish)
     • Register every .on() BEFORE calling .subscribe()
     • Always remove the channel on cleanup, even on error
───────────────────────────────────────── */
type ShopCurrency = { code: string; symbol: string; formatAmount: (n: number) => string };

function useShopCurrency(shopId?: string): ShopCurrency {
  const [code, setCode] = useState("GHS");
  const [symbol, setSymbol] = useState("₵");

  const channelKey = useMemo(
    () => `shop-currency-${shopId || "none"}-${Math.random().toString(36).slice(2)}`,
    [shopId]
  );

  useEffect(() => {
    if (!shopId) return;
    let cancelled = false;

    const apply = (row: any) => {
      if (cancelled || !row) return;
      if (row.currency_code) setCode(row.currency_code);
      if (row.currency_symbol) setSymbol(row.currency_symbol);
    };

    (async () => {
      try {
        const { data } = await db
          .from("shops")
          .select("currency_code,currency_symbol")
          .eq("id", shopId)
          .maybeSingle();
        apply(data);
      } catch (err: any) {
        console.warn("[useShopCurrency]", err?.message);
      }
    })();

    // Build the channel: ALL .on() calls must happen before .subscribe()
    if (typeof db.channel !== "function") return;

    const channel = db
      .channel(channelKey)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "shops", filter: `id=eq.${shopId}` },
        (payload: any) => apply(payload?.new),
      )
      .subscribe();

    return () => {
      cancelled = true;
      try { db.removeChannel?.(channel); } catch { /* noop */ }
    };
  }, [shopId, channelKey]);

  const formatAmount = useCallback(
    (n: number) => `${symbol}${(Number(n) || 0).toFixed(2)}`,
    [symbol]
  );

  return { code, symbol, formatAmount };
}



/* ─────────────────────────────────────────
   Low-stock alert helper (Supabase)
───────────────────────────────────────── */
async function fireStockAlert(params: {
  shopId: string;
  productName: string;
  productId?: string;
  newQty: number;
  staffName: string;
}) {
  const { shopId, productName, newQty, staffName } = params;
  if (!shopId) return;

  const threshold = 10;
  if (newQty > threshold) return;

  const outOfStock = newQty === 0;

  try {
    await db.from("notifications").insert({
      shop_id: shopId,
      type: "stock",
      title: outOfStock ? "🚨 Out of Stock!" : "⚠️ Low Stock Alert",
      message: outOfStock
        ? `${productName} is now out of stock. Immediate restocking required.`
        : `${productName} is running low (${newQty} remaining). Action by ${staffName}.`,
      severity: outOfStock ? "critical" : "warning",
    });
  } catch (err: any) {
    console.warn("[StockAlert]", err?.message);
  }
}

/* ─────────────────────────────────────────
   Session helpers
───────────────────────────────────────── */
function getSession(key: string) {
  return sessionStorage.getItem(key) || "";
}
function getEmployeeSession() {
  return {
    employeeId:     getSession("employeeId"),
    employeeShopId: getSession("employeeShopId"),
    employeeRole:   getSession("employeeRole"),
    employeeEmail:  getSession("employeeInvitedEmail"),
    employeeName:   getSession("employeeName"),
    shopType:       getSession("shopType"),
    employeeAutoId: getSession("employeeAutoId"),
  };
}

/* ─────────────────────────────────────────
   Types
───────────────────────────────────────── */
type InventoryItem = {
  id: string;
  name: string;
  quantity: number;
  cost_price?: number;
  selling_price?: number;
  sku?: string;
  barcode?: string;
};

/* ─────────────────────────────────────────
   ProductSearch — autocomplete + barcode scan (Supabase)
───────────────────────────────────────── */
type ProductSearchProps = {
  shopId: string;
  value: string;
  onChange: (name: string, item: InventoryItem | null) => void;
  placeholder?: string;
  existingOnly?: boolean;
  symbol?: string;
};

function ProductSearch({
  shopId,
  value,
  onChange,
  placeholder = "Search product…",
  existingOnly = false,
  symbol = "₵",
}: ProductSearchProps) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<InventoryItem[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<InventoryItem | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    if (value === "") { setQuery(""); setSelected(null); }
  }, [value]);

  const search = useCallback(async (q: string) => {
    if (!q.trim() || !shopId) {
      setResults([]); setOpen(false); return;
    }
    setLoading(true);
    try {
      const { data, error } = await db
        .from("inventory")
        .select("id, name, quantity, cost_price, selling_price, sku, barcode")
        .eq("shop_id", shopId)
        .or(`name.ilike.%${q}%,sku.ilike.%${q}%,barcode.ilike.%${q}%`)
        .limit(50);

      if (error) throw error;
      setResults(data || []);
      setOpen((data || []).length > 0);
    } catch (err: any) {
      console.warn("[ProductSearch] fetch error:", err?.message);
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setQuery(q); setSelected(null); onChange(q, null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(q), 250);
  };

  const handleScan = useCallback(async (code: string) => {
    setScannerOpen(false);
    setQuery(code);
    setSelected(null);
    onChange(code, null);

    if (!shopId) return;
    setLoading(true);
    try {
      const { data } = await db
        .from("inventory")
        .select("id, name, quantity, cost_price, selling_price, sku, barcode")
        .eq("shop_id", shopId)
        .gt("quantity", 0)
        .or(`barcode.eq.${code},sku.eq.${code}`)
        .limit(5);

      if (data && data.length === 1) {
        const item = data[0];
        setQuery(item.name);
        setSelected(item);
        onChange(item.name, item);
        setOpen(false);
        toast.success(`Product found: ${item.name}`);
      } else if (data && data.length > 1) {
        setResults(data);
        setOpen(true);
      } else {
        setResults([]);
        setOpen(false);
        toast.info(`Code "${code}" not in inventory — will create new entry.`);
      }
    } catch (err: any) {
      console.warn("[ProductSearch] scan lookup error:", err?.message);
    } finally {
      setLoading(false);
    }
  }, [shopId, onChange]);

  const handleSelect = (item: InventoryItem) => {
    setQuery(item.name); setSelected(item); onChange(item.name, item); setOpen(false);
  };

  const handleClear = () => {
    setQuery(""); setSelected(null); onChange("", null); setResults([]);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={handleInput}
            onFocus={() => query.trim() && results.length > 0 && setOpen(true)}
            placeholder={placeholder}
            className="border p-3 pl-9 pr-9 rounded-xl w-full bg-background text-foreground"
          />
          {query && (
            <button type="button" onClick={handleClear} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          title="Scan barcode / QR"
          className="shrink-0 flex items-center justify-center w-12 h-12 rounded-xl border bg-background hover:bg-accent transition-colors"
          style={{ color: "hsl(42 95% 55%)", borderColor: "hsl(220 30% 30%)", background: "hsl(220 30% 18%)" }}
        >
          <ScanLine className="w-5 h-5" />
        </button>
      </div>

      {selected && (
        <div className="flex items-center gap-2 mt-1.5 px-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
          <span className="text-xs text-muted-foreground">
            Stock: <strong>{selected.quantity}</strong>
            {selected.selling_price ? ` · ${symbol}${selected.selling_price}` : ""}
            {selected.sku ? ` · SKU: ${selected.sku}` : ""}
          </span>
        </div>
      )}

      {loading && !open && (
        <p className="text-xs text-muted-foreground mt-1 px-1 animate-pulse">Looking up product…</p>
      )}

      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-xl border bg-popover shadow-lg overflow-hidden max-h-64 overflow-y-auto">
          {loading && <div className="px-4 py-2 text-sm text-muted-foreground">Searching…</div>}
          {!loading && results.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item)}
              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-accent text-left transition-colors"
            >
              <Package className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-sm truncate">{item.name}</p>
                <p className="text-xs text-muted-foreground">
                  Stock: {item.quantity}
                  {item.sku ? ` · SKU: ${item.sku}` : ""}
                  {item.selling_price ? ` · ${symbol}${item.selling_price}` : ""}
                </p>
              </div>
              {(item.quantity ?? 0) === 0 && (
                <span className="text-xs text-destructive font-medium shrink-0">Out of stock</span>
              )}
            </button>
          ))}
          {!loading && results.length === 0 && query.trim() && (
            <div className="px-4 py-3 text-sm text-muted-foreground">
              {existingOnly ? "No matching products found." : `"${query}" — will create a new product.`}
            </div>
          )}
        </div>
      )}
      {scannerOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 p-4">
          <div className="w-full max-w-sm rounded-xl border bg-card p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Enter barcode / SKU</h3>
              <button type="button" onClick={() => setScannerOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const data = new FormData(form);
                const code = String(data.get("barcode") || "").trim();
                if (code) handleScan(code);
              }}
            >
              <input name="barcode" autoFocus placeholder="Scan or type code" className="border p-3 rounded-xl w-full bg-background text-foreground" />
              <button type="submit" className="w-full rounded-xl py-2.5 font-semibold bg-primary text-primary-foreground">Search</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────
   Overview Section (Supabase)
───────────────────────────────────────── */
function OverviewSection({ refreshKey }: { refreshKey: number }) {
  const session = getEmployeeSession();
  const [dailyStockIn, setDailyStockIn] = useState(0);
  const [dailyStockOut, setDailyStockOut] = useState(0);
  const [monthlySummary, setMonthlySummary] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    if (!session.employeeShopId) { setLoading(false); return; }
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayIso = today.toISOString();

      const { data: todayMoves } = await db
        .from("stock_movements")
        .select("type, quantity")
        .eq("shop_id", session.employeeShopId)
        .gte("created_at", todayIso);

      let inCount = 0; let outCount = 0;
      (todayMoves ?? []).forEach((doc: any) => {
        if (doc.type === "in")  inCount  += doc.quantity ?? 0;
        if (doc.type === "out") outCount += doc.quantity ?? 0;
      });

      const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString();
      const { data: monthMoves } = await db
        .from("stock_movements")
        .select("quantity")
        .eq("shop_id", session.employeeShopId)
        .gte("created_at", firstOfMonth);

      const monthTotal = (monthMoves ?? []).reduce((s: number, d: any) => s + (d.quantity ?? 0), 0);

      setDailyStockIn(inCount);
      setDailyStockOut(outCount);
      setMonthlySummary(monthTotal);
    } catch (err: any) {
      console.warn("[OverviewSection]", err?.message);
    } finally {
      setLoading(false);
    }
  }, [session.employeeShopId]);

  useEffect(() => { fetchStats(); }, [fetchStats, refreshKey]);

  // Real-time subscription — unique channel name per mount + safe cleanup
  useEffect(() => {
    const shopId = session.employeeShopId;
    if (!shopId) return;
    if (typeof db.channel !== "function") return;
    const channelName = `emp-movements-${shopId}-${Math.random().toString(36).slice(2)}`;
    const channel = db
      .channel(channelName)
      .on("postgres_changes", { event: "*", schema: "public", table: "stock_movements", filter: `shop_id=eq.${shopId}` }, () => fetchStats())
      .on("postgres_changes", { event: "*", schema: "public", table: "sales", filter: `shop_id=eq.${shopId}` }, () => fetchStats())
      .on("postgres_changes", { event: "*", schema: "public", table: "inventory", filter: `shop_id=eq.${shopId}` }, () => fetchStats())
      .on("postgres_changes", { event: "*", schema: "public", table: "requisitions", filter: `shop_id=eq.${shopId}` }, () => fetchStats())
      .subscribe();
    return () => { try { db.removeChannel?.(channel); } catch { /* noop */ } };
  }, [fetchStats, session.employeeShopId]);

  const salesName = session.employeeName || "";

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">
          {salesName ? `Welcome, ${salesName.split(" ")[0]} 👋` : "Overview"}
        </h2>
        <p className="text-xs text-muted-foreground">Today's stock movements at a glance</p>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Daily Stock In", value: dailyStockIn },
          { label: "Daily Stock Out", value: dailyStockOut },
          { label: "Monthly Summary", value: monthlySummary },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border bg-card p-4 text-center">
            <div className="text-2xl font-bold">{loading ? "…" : value}</div>
            <div className="text-xs text-muted-foreground mt-1">{label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────
   Stock In Section (Supabase)
───────────────────────────────────────── */
function StockInSection({ onDone }: { onDone: () => void }) {
  const session = getEmployeeSession();
  const { symbol } = useShopCurrency(session.employeeShopId || undefined);
  const [productName, setProductName] = useState("");
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [quantity, setQuantity] = useState<number | "">("");
  const [costPrice, setCostPrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [saving, setSaving] = useState(false);

  const handleProductChange = (name: string, item: InventoryItem | null) => {
    setProductName(name);
    setSelectedItem(item);
    if (item) {
      if (item.cost_price) setCostPrice(String(item.cost_price));
      if (item.selling_price) setSellingPrice(String(item.selling_price));
    }
  };

  const handleStockIn = async () => {
    if (!productName.trim() || !quantity || Number(quantity) <= 0) {
      toast.error("Enter product name and a valid quantity.");
      return;
    }
    if (!session.employeeShopId) { toast.error("Session expired. Please log in again."); return; }

    setSaving(true);
    try {
      let productId = selectedItem?.id || null;
      if (selectedItem) {
        const newQty = (selectedItem.quantity ?? 0) + Number(quantity);
        const { error } = await db
          .from("inventory")
          .update({
            quantity: newQty,
            ...(costPrice ? { cost_price: parseFloat(costPrice) } : {}),
            ...(sellingPrice ? { selling_price: parseFloat(sellingPrice) } : {}),
          })
          .eq("id", selectedItem.id)
          .eq("shop_id", session.employeeShopId);
        if (error) throw error;
      } else {
        const { data, error } = await db.from("inventory").insert({
          shop_id: session.employeeShopId,
          name: productName.trim(),
          sku: productName.trim().replace(/\s+/g, "-").toUpperCase().slice(0, 20),
          quantity: Number(quantity),
          cost_price: costPrice ? parseFloat(costPrice) : 0,
          selling_price: sellingPrice ? parseFloat(sellingPrice) : 0,
          category: "General",
          created_by: session.employeeId || null,
        }).select("id").single();
        if (error) throw error;
        productId = data?.id || null;
      }

      await db.from("stock_movements").insert({
        shop_id: session.employeeShopId,
        product_id: productId,
        product_name: productName.trim(),
        type: "in",
        quantity: Number(quantity),
        reason: "purchase",
        staff_id: session.employeeId || null,
        staff_name: session.employeeName || "Employee",
      });

      toast.success(`Stock In saved: ${quantity}× ${productName}`);
      setProductName(""); setSelectedItem(null);
      setQuantity(""); setCostPrice(""); setSellingPrice("");
      onDone();
    } catch (err: any) {
      console.error("[StockIn]", err);
      toast.error(err?.message || "Failed to record stock in.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4 mt-6">
      <h2 className="text-xl font-semibold">Stock In</h2>

      <ProductSearch
        shopId={session.employeeShopId}
        value={productName}
        onChange={handleProductChange}
        placeholder="Search or type product name…"
        symbol={symbol}
      />

      <div className="grid grid-cols-3 gap-3">
        <input
          type="number"
          placeholder="Quantity"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value === "" ? "" : Number(e.target.value))}
          className="border p-3 rounded-xl w-full bg-background text-foreground"
          inputMode="numeric"
        />
        <input
          type="number"
          placeholder="Cost Price"
          value={costPrice}
          onChange={(e) => setCostPrice(e.target.value)}
          className="border p-3 rounded-xl w-full bg-background text-foreground"
          inputMode="decimal"
        />
        <input
          type="number"
          placeholder="Selling Price"
          value={sellingPrice}
          onChange={(e) => setSellingPrice(e.target.value)}
          className="border p-3 rounded-xl w-full bg-background text-foreground"
          inputMode="decimal"
        />
      </div>

      <button
        onClick={handleStockIn}
        disabled={saving}
        className="w-full rounded-xl py-3 font-semibold text-sm disabled:opacity-50"
        style={{ background: "hsl(220 30% 20%)", color: "hsl(42 95% 55%)" }}
      >
        {saving ? "Saving…" : "Add Stock"}
      </button>
    </section>
  );
}

/* ─────────────────────────────────────────
   Image clarity validation (canvas-based)
───────────────────────────────────────── */
async function validateImageClarity(file: File): Promise<{ ok: boolean; reason?: string }> {
  if (!file.type.startsWith("image/"))
    return { ok: false, reason: "File must be an image (JPG, PNG, or WEBP)." };
  if (file.size < 8 * 1024)
    return { ok: false, reason: "Photo is too small. Please take a proper photo of the item." };
  if (file.size > 10 * 1024 * 1024)
    return { ok: false, reason: "Photo is too large. Maximum size is 10 MB." };

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      if (img.width < 80 || img.height < 80) {
        URL.revokeObjectURL(url);
        resolve({ ok: false, reason: "Photo resolution is too low. Please use a clearer image." });
        return;
      }
      const canvas = document.createElement("canvas");
      const S = 120;
      canvas.width = S; canvas.height = S;
      const ctx = canvas.getContext("2d");
      if (!ctx) { URL.revokeObjectURL(url); resolve({ ok: true }); return; }
      ctx.drawImage(img, 0, 0, S, S);
      const { data } = ctx.getImageData(0, 0, S, S);
      URL.revokeObjectURL(url);
      let sum = 0;
      const n = S * S;
      for (let i = 0; i < data.length; i += 4) sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
      const avg = sum / n;
      let variance = 0;
      for (let i = 0; i < data.length; i += 4) {
        const b = (data[i] + data[i + 1] + data[i + 2]) / 3;
        variance += (b - avg) ** 2;
      }
      variance /= n;
      if (avg < 15) return resolve({ ok: false, reason: "Photo is too dark." });
      if (avg > 245) return resolve({ ok: false, reason: "Photo appears blank or overexposed." });
      if (variance < 40) return resolve({ ok: false, reason: "Image is unclear or blurry." });
      resolve({ ok: true });
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve({ ok: false, reason: "Could not read the image file." }); };
    img.src = url;
  });
}

async function uploadEvidence(file: File, shopId: string): Promise<string | null> {
  try {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${shopId}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await db.storage.from("stock-evidence").upload(path, file, { upsert: false });
    if (error) { console.error("[Evidence upload]", error.message); return null; }
    return path;
  } catch { return null; }
}

/* ─────────────────────────────────────────
   Payment method config
───────────────────────────────────────── */
const PAYMENT_METHODS = [
  { key: "cash",         label: "💵 Cash",          status: "paid" },
  { key: "mobile_money", label: "📱 Mobile Money",  status: "paid" },
  { key: "credit",       label: "📋 Credit",        status: "unpaid" },
  { key: "part_pay",     label: "⚖️ Part-pay",      status: "part-paid" },
] as const;
type PaymentMethodKey = typeof PAYMENT_METHODS[number]["key"];

/* ─────────────────────────────────────────
   Stock Out Section (Supabase)
───────────────────────────────────────── */
function StockOutSection({ onDone }: { onDone: () => void }) {
  const session = getEmployeeSession();
  const { symbol } = useShopCurrency(session.employeeShopId || undefined);
  const [productName, setProductName] = useState("");
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [quantity, setQuantity] = useState<number | "">("");
  const [type, setType] = useState("");
  const [notes, setNotes] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [saving, setSaving] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("cash");

  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [evidencePreview, setEvidencePreview] = useState<string | null>(null);
  const [evidenceError, setEvidenceError] = useState("");
  const [evidenceValid, setEvidenceValid] = useState(false);

  // Include hospitality and school stock-out reasons
  const stockOutOptions = ["Sold", "Damaged", "Expired", "Returned to Supplier"];
  const shopType = session.shopType?.toLowerCase();
  if (["restaurant", "hotel", "bar", "hospitality"].includes(shopType)) {
    stockOutOptions.splice(3, 0, "Used in Production", "Consumed by Staff", "Spoiled");
  }
  if (["school", "education"].includes(shopType)) {
    stockOutOptions.splice(3, 0, "Distributed to Department", "Consumed", "Spoiled");
  }

  const requiresPrice    = type === "Sold";
  const requiresEvidence = ["Damaged", "Expired", "Spoiled"].includes(type);
  const paymentStatus    = PAYMENT_METHODS.find((m) => m.key === paymentMethod)?.status ?? "paid";

  useEffect(() => {
    if (!requiresEvidence) {
      setEvidenceFile(null); setEvidencePreview(null); setEvidenceError(""); setEvidenceValid(false);
    }
  }, [requiresEvidence]);

  const handleProductChange = (name: string, item: InventoryItem | null) => {
    setProductName(name);
    setSelectedItem(item);
    if (item?.selling_price) setSalePrice(String(item.selling_price));
  };

  const handleEvidenceChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEvidenceFile(file);
    setEvidenceError("");
    setEvidenceValid(false);

    const previewUrl = URL.createObjectURL(file);
    setEvidencePreview(previewUrl);

    const result = await validateImageClarity(file);
    if (!result.ok) {
      setEvidenceError(result.reason || "Invalid image.");
      setEvidenceValid(false);
    } else {
      setEvidenceValid(true);
    }
  };

  const clearEvidence = () => {
    if (evidencePreview) URL.revokeObjectURL(evidencePreview);
    setEvidenceFile(null); setEvidencePreview(null); setEvidenceError(""); setEvidenceValid(false);
  };

  const reasonMap: Record<string, string> = {
    Sold: "sold", Damaged: "damaged", Expired: "expired",
    Spoiled: "damaged", "Used in Production": "adjustment",
    "Consumed by Staff": "adjustment", "Returned to Supplier": "return",
    "Distributed to Department": "adjustment", Consumed: "adjustment",
  };

  const handleStockOut = async () => {
    if (!productName.trim() || !quantity || Number(quantity) <= 0 || !type) {
      toast.error("Please complete all fields."); return;
    }
    if (requiresPrice && !salePrice) {
      toast.error("Sale price is required for Sold items."); return;
    }
    if (requiresPrice && paymentMethod === "part_pay" && !amountPaid) {
      toast.error("Enter the amount paid so far for part-payment."); return;
    }
    if (requiresEvidence) {
      if (!evidenceFile) { toast.error("A photo is required."); return; }
      if (!evidenceValid) { toast.error("Please upload a clear photo."); return; }
    }
    if (!session.employeeShopId) { toast.error("Session expired. Please log in again."); return; }
    if (selectedItem && Number(quantity) > (selectedItem.quantity ?? 0)) {
      toast.error(`Only ${selectedItem.quantity} in stock. Cannot remove ${quantity}.`); return;
    }

    setSaving(true);
    try {
      const reason = reasonMap[type] || "adjustment";

      let evidencePath: string | null = null;
      if (requiresEvidence && evidenceFile) {
        evidencePath = await uploadEvidence(evidenceFile, session.employeeShopId);
        if (!evidencePath) { toast.error("Evidence upload failed."); setSaving(false); return; }
      }

      // 1. Decrement inventory
      let alertQty = 0;
      let productId: string | null = null;
      if (selectedItem) {
        const newQty = Math.max(0, (selectedItem.quantity ?? 0) - Number(quantity));
        await db
          .from("inventory")
          .update({ quantity: newQty })
          .eq("id", selectedItem.id)
          .eq("shop_id", session.employeeShopId);
        alertQty = newQty;
        productId = selectedItem.id;
      } else {
        // Try to find by name
        const { data: found } = await db
          .from("inventory")
          .select("id, quantity")
          .eq("shop_id", session.employeeShopId)
          .eq("name", productName.trim())
          .maybeSingle();

        if (found) {
          const newQty = Math.max(0, (found.quantity ?? 0) - Number(quantity));
          const { error } = await db.from("inventory").update({ quantity: newQty }).eq("id", found.id).eq("shop_id", session.employeeShopId);
          if (error) throw error;
          alertQty = newQty;
          productId = found.id;
        }
      }

      // 2. Stock movement record
      const movementNotes = evidencePath
        ? `[evidence:${evidencePath}] ${notes || `${type} by ${session.employeeName}`}`
        : notes || `${type} by ${session.employeeName}`;

      await db.from("stock_movements").insert({
        shop_id: session.employeeShopId,
        product_id: productId,
        product_name: productName.trim(),
        type: "out",
        quantity: Number(quantity),
        reason,
        staff_id: session.employeeId || null,
        staff_name: session.employeeName || "Employee",
        notes: movementNotes,
      });

      // 3. Sales record if Sold
      if (type === "Sold" && salePrice) {
        const total = parseFloat(salePrice) * Number(quantity);
        const paidAmt = paymentMethod === "part_pay" && amountPaid
          ? parseFloat(amountPaid)
          : (paymentStatus === "paid" ? total : 0);

        await db.from("sales").insert({
          shop_id: session.employeeShopId,
          product_id: productId,
          product_name: productName.trim(),
          quantity: Number(quantity),
          unit_price: parseFloat(salePrice),
          total_amount: total,
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          amount_paid: paidAmt,
          staff_id: session.employeeId || null,
          staff_name: session.employeeName || null,
        });
      }

      // 4. Low-stock alert
      fireStockAlert({
        shopId: session.employeeShopId,
        productName: productName.trim(),
        productId: productId || undefined,
        newQty: alertQty,
        staffName: session.employeeName || "Staff",
      });

      toast.success(`Stock Out recorded: ${quantity}× ${productName} (${type})`);
      setProductName(""); setSelectedItem(null); setQuantity(""); setType("");
      setNotes(""); setSalePrice(""); setAmountPaid(""); setPaymentMethod("cash");
      clearEvidence();
      onDone();
    } catch (err: any) {
      console.error("[StockOut]", err);
      toast.error(err?.message || "Failed to record stock out.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4 mt-6">
      <h2 className="text-xl font-semibold">Stock Out</h2>

      <ProductSearch
        shopId={session.employeeShopId}
        value={productName}
        onChange={handleProductChange}
        placeholder="Search product to remove…"
        existingOnly
        symbol={symbol}
      />

      <div className="grid grid-cols-2 gap-3">
        <input
          type="number"
          placeholder="Quantity"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value === "" ? "" : Number(e.target.value))}
          className="border p-3 rounded-xl w-full bg-background text-foreground"
          inputMode="numeric"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="border p-3 rounded-xl w-full bg-background text-foreground"
        >
          <option value="">Select Reason</option>
          {stockOutOptions.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>

      {requiresPrice && (
        <>
          <input
            type="number"
            placeholder="Sale Price (per unit)"
            value={salePrice}
            onChange={(e) => setSalePrice(e.target.value)}
            className="border p-3 rounded-xl w-full bg-background text-foreground"
            inputMode="decimal"
          />
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">Payment Method</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PAYMENT_METHODS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPaymentMethod(key)}
                  className={`p-2.5 rounded-xl border text-sm font-medium transition-colors ${
                    paymentMethod === key
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Status:</span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                paymentStatus === "paid" ? "bg-green-500/15 text-green-600" :
                paymentStatus === "part-paid" ? "bg-amber-500/15 text-amber-600" :
                "bg-destructive/15 text-destructive"
              }`}>
                {paymentStatus}
              </span>
            </div>
          </div>

          {paymentMethod === "part_pay" && (
            <input
              type="number"
              placeholder="Amount paid so far"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              className="border p-3 rounded-xl w-full bg-background text-foreground"
              inputMode="decimal"
            />
          )}
        </>
      )}

      {requiresEvidence && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground">
            Photo Evidence <span className="text-destructive">*</span>
          </p>
          <label
            className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-5 cursor-pointer transition-colors ${
              evidenceError ? "border-destructive/50 bg-destructive/5" :
              evidenceValid ? "border-green-500/50 bg-green-500/5" :
              "border-border hover:border-primary/50 hover:bg-muted/20"
            }`}
          >
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/*"
              capture="environment"
              className="hidden"
              onChange={handleEvidenceChange}
            />
            {evidencePreview ? (
              <div className="relative">
                <img src={evidencePreview} alt="Evidence" className="h-28 w-auto rounded-lg object-cover border" />
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); clearEvidence(); }}
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-destructive text-white text-xs flex items-center justify-center font-bold shadow"
                >×</button>
              </div>
            ) : (
              <>
                <Camera className="w-9 h-9 text-muted-foreground" />
                <div className="text-sm text-center text-muted-foreground">
                  <span className="font-semibold text-foreground">Tap to take or upload photo</span>
                  <br />
                  <span className="text-xs">JPG · PNG · WEBP · Max 10 MB</span>
                </div>
              </>
            )}
          </label>

          {evidenceError && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5">
              <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-xs text-destructive">{evidenceError}</p>
            </div>
          )}
          {evidenceValid && !evidenceError && (
            <div className="flex items-center gap-2 text-xs text-green-600">
              <CheckCircle2 className="w-3.5 h-3.5" /> Photo accepted
            </div>
          )}
        </div>
      )}

      <input
        type="text"
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className="border p-3 rounded-xl w-full bg-background text-foreground"
      />

      <button
        onClick={handleStockOut}
        disabled={saving || (requiresEvidence && !evidenceValid)}
        className="w-full rounded-xl py-3 font-semibold text-sm disabled:opacity-50 transition-opacity"
        style={{ background: "hsl(220 30% 20%)", color: "hsl(42 95% 55%)" }}
      >
        {saving ? "Saving…" : "Process Stock Out"}
      </button>
    </section>
  );
}

/* ─────────────────────────────────────────
   Sales History Section (Supabase)
───────────────────────────────────────── */
type HistoryRow = {
  id: string;
  source: "movement" | "sale";
  productName: string;
  type: string;
  reason?: string;
  quantity: number;
  amount?: number;
  staffName?: string;
  createdAt: string;
};

type FilterTab = "all" | "in" | "out" | "sale";

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "all",  label: "All" },
  { key: "in",   label: "Stock In" },
  { key: "out",  label: "Stock Out" },
  { key: "sale", label: "Sales" },
];

function SalesHistorySection({ refreshKey }: { refreshKey: number }) {
  const session = getEmployeeSession();
  const { symbol, formatAmount } = useShopCurrency(session.employeeShopId || undefined);
  const [rows, setRows] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  const loadData = useCallback(async (silent = false) => {
    if (!session.employeeShopId) { setLoading(false); return; }
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const [movRes, saleRes] = await Promise.all([
        db
          .from("stock_movements")
          .select("id, product_name, type, reason, quantity, staff_name, created_at, notes")
          .eq("shop_id", session.employeeShopId)
          .order("created_at", { ascending: false })
          .limit(20),
        db
          .from("sales")
          .select("id, product_name, quantity, total_amount, staff_name, created_at")
          .eq("shop_id", session.employeeShopId)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

      const movements: HistoryRow[] = (movRes.data ?? []).map((d: any) => ({
        id: d.id,
        source: "movement" as const,
        productName: d.product_name ?? "—",
        type: d.type ?? "out",
        reason: d.reason,
        quantity: d.quantity ?? 0,
        amount: undefined,
        staffName: d.staff_name,
        createdAt: d.created_at,
      }));

      const sales: HistoryRow[] = (saleRes.data ?? []).map((d: any) => ({
        id: d.id,
        source: "sale" as const,
        productName: d.product_name ?? "—",
        type: "sale",
        quantity: d.quantity ?? 0,
        amount: d.total_amount,
        staffName: d.staff_name,
        createdAt: d.created_at,
      }));

      const merged = [...movements, ...sales]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 30);

      setRows(merged);
    } catch (err: any) {
      console.warn("[SalesHistory]", err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [session.employeeShopId]);

  useEffect(() => { loadData(); }, [loadData, refreshKey]);

  const filtered = activeTab === "all" ? rows : rows.filter((r) => r.type === activeTab);
  const counts: Record<FilterTab, number> = {
    all: rows.length,
    in: rows.filter((r) => r.type === "in").length,
    out: rows.filter((r) => r.type === "out").length,
    sale: rows.filter((r) => r.type === "sale").length,
  };

  function formatDate(iso: string) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
        + " " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    } catch { return iso; }
  }

  function typeIcon(row: HistoryRow) {
    if (row.type === "in") return <ArrowDownCircle className="w-4 h-4 text-green-500 shrink-0" />;
    if (row.type === "sale") return <ShoppingCart className="w-4 h-4 text-blue-400 shrink-0" />;
    return <ArrowUpCircle className="w-4 h-4 text-destructive shrink-0" />;
  }

  function typeBadge(row: HistoryRow) {
    const base = "text-xs px-2 py-0.5 rounded-full font-medium";
    if (row.type === "in") return <span className={`${base} bg-green-500/15 text-green-400`}>Stock In</span>;
    if (row.type === "sale") return <span className={`${base} bg-blue-400/15 text-blue-400`}>Sale</span>;
    const label = row.reason ? (row.reason.charAt(0).toUpperCase() + row.reason.slice(1)) : "Stock Out";
    return <span className={`${base} bg-destructive/15 text-destructive`}>{label}</span>;
  }

  function tabStyle(key: FilterTab) {
    const isActive = key === activeTab;
    if (isActive) {
      if (key === "in") return "bg-green-500/15 text-green-400 border-green-500/30";
      if (key === "sale") return "bg-blue-400/15 text-blue-400 border-blue-400/30";
      if (key === "out") return "bg-destructive/15 text-destructive border-destructive/30";
      return "bg-primary/10 text-primary border-primary/30";
    }
    return "bg-muted/40 text-muted-foreground border-transparent hover:bg-muted hover:text-foreground";
  }

  return (
    <section className="space-y-4 mt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Sales History</h2>
        <button
          type="button"
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {FILTER_TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${tabStyle(key)}`}
          >
            {label}
            {!loading && (
              <span className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold bg-black/10 dark:bg-white/10">
                {counts[key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-muted/40 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground text-sm">
          {activeTab === "all"
            ? "No activity recorded yet."
            : `No "${FILTER_TABS.find((t) => t.key === activeTab)?.label}" records found.`}
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden">
          <div className="divide-y">
            {filtered.map((row) => (
              <div key={`${row.source}-${row.id}`} className="flex items-start gap-3 px-4 py-3 hover:bg-muted/30 transition-colors">
                <div className="mt-0.5">{typeIcon(row)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm truncate">{row.productName}</span>
                    {typeBadge(row)}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                    <span className="text-xs text-muted-foreground">Qty: <strong className="text-foreground">{row.quantity}</strong></span>
                    {row.amount != null && (
                      <span className="text-xs text-muted-foreground">Amount: <strong className="text-foreground">{symbol}{row.amount.toFixed(2)}</strong></span>
                    )}
                    {row.staffName && (
                      <span className="text-xs text-muted-foreground">By: {row.staffName}</span>
                    )}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground shrink-0 text-right mt-0.5">
                  {formatDate(row.createdAt)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/* ─────────────────────────────────────────
   Shift Reconciliation Panel (already Supabase)
───────────────────────────────────────── */
type ShiftTotals = {
  cash: number;
  mobile_money: number;
  credit: number;
  part_pay_collected: number;
  part_pay_outstanding: number;
  total_revenue: number;
  transaction_count: number;
};

function ShiftReconciliationPanel({ refreshKey }: { refreshKey: number }) {
  const session = getEmployeeSession();
  const { formatAmount } = useShopCurrency(session.employeeShopId || undefined);
  const [totals, setTotals] = useState<ShiftTotals>({
    cash: 0, mobile_money: 0, credit: 0,
    part_pay_collected: 0, part_pay_outstanding: 0,
    total_revenue: 0, transaction_count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchShiftTotals = useCallback(async (silent = false) => {
    if (!session.employeeShopId) { setLoading(false); return; }
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const { data, error } = await db
        .from("sales")
        .select("payment_method, payment_status, total_amount, amount_paid")
        .eq("shop_id", session.employeeShopId)
        .gte("created_at", todayStart.toISOString());

      if (error) throw error;

      const t: ShiftTotals = {
        cash: 0, mobile_money: 0, credit: 0,
        part_pay_collected: 0, part_pay_outstanding: 0,
        total_revenue: 0, transaction_count: data?.length ?? 0,
      };

      (data ?? []).forEach((row) => {
        const total = Number(row.total_amount) || 0;
        const paid = Number(row.amount_paid) || 0;

        if (row.payment_method === "cash") t.cash += total;
        else if (row.payment_method === "mobile_money") t.mobile_money += total;
        else if (row.payment_method === "credit") t.credit += total;
        else if (row.payment_method === "part_pay") {
          t.part_pay_collected += paid;
          t.part_pay_outstanding += (total - paid);
        }

        if (row.payment_status === "paid" || row.payment_method === "cash" || row.payment_method === "mobile_money") {
          t.total_revenue += total;
        } else if (row.payment_method === "part_pay") {
          t.total_revenue += paid;
        }
      });

      setTotals(t);
      setLastUpdated(new Date());
    } catch (err: any) {
      console.warn("[ShiftReconciliation]", err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [session.employeeShopId]);

  useEffect(() => { fetchShiftTotals(); }, [fetchShiftTotals, refreshKey]);

  const metrics = [
    { label: "Cash Collected", value: totals.cash, Icon: Banknote, colorClass: "text-emerald-500", bgClass: "bg-emerald-500/10", borderClass: "border-emerald-500/20" },
    { label: "Mobile Money", value: totals.mobile_money, Icon: Smartphone, colorClass: "text-blue-500", bgClass: "bg-blue-500/10", borderClass: "border-blue-500/20" },
    { label: "Credit (Unpaid)", value: totals.credit, Icon: CreditCard, colorClass: "text-destructive", bgClass: "bg-destructive/10", borderClass: "border-destructive/20" },
    { label: "Part-pay Collected", value: totals.part_pay_collected, Icon: Receipt, colorClass: "text-amber-500", bgClass: "bg-amber-500/10", borderClass: "border-amber-500/20" },
  ];

  return (
    <section className="space-y-4 mt-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-semibold">Today's Shift Summary</h2>
        </div>
        <button
          type="button"
          onClick={() => fetchShiftTotals(true)}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="rounded-xl border bg-card p-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Total Revenue Collected</p>
          <p className="text-3xl font-bold mt-1">
            {loading ? <span className="animate-pulse">…</span> : formatAmount(totals.total_revenue)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {totals.transaction_count} transaction{totals.transaction_count !== 1 ? "s" : ""} today
            {lastUpdated && ` · Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
          </p>
        </div>
        {totals.part_pay_outstanding > 0 && (
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Outstanding Balance</p>
            <p className="text-lg font-bold text-amber-500">{formatAmount(totals.part_pay_outstanding)}</p>
            <p className="text-xs text-muted-foreground">from part-payments</p>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-20 rounded-xl bg-muted/40 animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {metrics.map(({ label, value, Icon, colorClass, bgClass, borderClass }) => (
            <div key={label} className={`rounded-xl border ${borderClass} ${bgClass} p-4 space-y-2`}>
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground font-medium">{label}</p>
                <Icon className={`w-4 h-4 ${colorClass}`} />
              </div>
              <p className={`text-xl font-bold ${colorClass}`}>{formatAmount(value)}</p>
            </div>
          ))}
        </div>
      )}

      {!loading && totals.credit > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3">
          <CreditCard className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-destructive">{formatAmount(totals.credit)} in unpaid credit sales</p>
            <p className="text-xs text-muted-foreground mt-0.5">Recorded as credit — the Accountant can mark them collected.</p>
          </div>
        </div>
      )}
    </section>
  );
}

function InlineRequisitionPanel({ onDone }: { onDone: () => void }) {
  const session = getEmployeeSession();
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState<number | "">("");
  const [reason, setReason] = useState("");
  const [priority, setPriority] = useState("normal");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!session.employeeShopId) { toast.error("Session expired. Please log in again."); return; }
    if (!itemName.trim() || !quantity || Number(quantity) <= 0) { toast.error("Enter item name and quantity."); return; }
    setSaving(true);
    try {
      const { error } = await db.from("requisitions").insert({
        shop_id: session.employeeShopId,
        item_name: itemName.trim(),
        quantity: Number(quantity),
        reason: reason.trim() || "Inventory requisition",
        priority,
        status: "pending",
        requested_by: session.employeeId || null,
        requested_by_name: session.employeeName || "Employee",
      });
      if (error) throw error;
      await db.from("notifications").insert({
        shop_id: session.employeeShopId,
        type: "requisition",
        title: "New requisition",
        message: `${session.employeeName || "Employee"} requested ${quantity}× ${itemName.trim()}.`,
        severity: priority === "urgent" ? "warning" : "info",
      });
      toast.success("Requisition submitted.");
      setItemName(""); setQuantity(""); setReason(""); setPriority("normal");
      onDone();
    } catch (err: any) {
      console.error("[Requisition]", err);
      toast.error(err?.message || "Failed to submit requisition.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4 mt-6">
      <h2 className="text-xl font-semibold">Requisition</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="Item / inventory name" className="border p-3 rounded-xl w-full bg-background text-foreground" />
        <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value === "" ? "" : Number(e.target.value))} placeholder="Quantity needed" className="border p-3 rounded-xl w-full bg-background text-foreground" inputMode="numeric" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="border p-3 rounded-xl w-full bg-background text-foreground">
          <option value="normal">Normal priority</option>
          <option value="urgent">Urgent priority</option>
        </select>
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason / notes" className="border p-3 rounded-xl w-full bg-background text-foreground" />
      </div>
      <button onClick={submit} disabled={saving} className="w-full rounded-xl py-3 font-semibold text-sm disabled:opacity-50 bg-primary text-primary-foreground">
        {saving ? "Submitting…" : "Submit Requisition"}
      </button>
    </section>
  );
}

/* ─────────────────────────────────────────
   Root export — Sales Space
───────────────────────────────────────── */
export default function Sales() {
  const [refreshKey, setRefreshKey] = useState(0);
  const bump = () => setRefreshKey((k) => k + 1);
  return (
    <div className="space-y-6">
      <OverviewSection refreshKey={refreshKey} />
      <ShiftReconciliationPanel refreshKey={refreshKey} />
      <StockInSection onDone={bump} />
      <StockOutSection onDone={bump} />
      <SalesHistorySection refreshKey={refreshKey} />
      <InlineRequisitionPanel onDone={bump} />
    </div>
  );
}
