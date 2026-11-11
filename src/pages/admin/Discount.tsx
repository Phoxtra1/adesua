import { useState, useEffect } from "react";
import { AdminLayout } from "./AdminLayout";
import { useApp } from "@/lib/store";
import { listPromotions, savePromotion, deletePromotion } from "@/lib/discount";
import { toast } from "sonner";
import {
  Tag,
  Percent,
  ToggleLeft,
  ToggleRight,
  Plus,
  Edit2,
  Trash2,
  Search,
  Check,
  X,
  Calendar,
  Users as UsersIcon,
  ShieldAlert,
  ArrowRight,
  Clock,
  DollarSign,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface PromotionRecord {
  id: string;
  code: string;
  title: string;
  product: "CAREER_DEVELOPMENT";
  is_active: boolean;
  discount_percent: number;
  eligibility_type: "everyone" | "selected_users";
  target_user_ids?: string[];
  start_date?: string | null;
  end_date?: string | null;
  max_redemptions?: number | null;
  current_redemptions?: number;
  first_period_only: boolean;
  renewal_behavior: string;
  created_at?: string;
  updated_at?: string;
}

export interface RedemptionRecord {
  id: string;
  promotion_id: string;
  promotion_name: string;
  product: string;
  user_id: string;
  school_id: string;
  eligibility_type: string;
  original_price: number;
  discount_percent: number;
  discount_amount: number;
  final_amount: number;
  payment_provider: string;
  redemption_status: string;
  created_at: string;
}

const DEFAULT_PROMOTIONS: PromotionRecord[] = [
  {
    id: "promo-career-initial",
    code: "CAREER_INITIAL",
    title: "Career Development Launch Promotion",
    product: "CAREER_DEVELOPMENT",
    is_active: true,
    discount_percent: 50,
    eligibility_type: "everyone",
    target_user_ids: [],
    start_date: null,
    end_date: null,
    max_redemptions: null,
    current_redemptions: 0,
    first_period_only: true,
    renewal_behavior: "normal_price",
  },
];

export default function AdminDiscount() {
  const users = useApp((s) => s.users);

  const [promotions, setPromotions] = useState<PromotionRecord[]>([]);
  const [redemptions] = useState<RedemptionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit/Create Modal state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Partial<PromotionRecord> | null>(null);

  // Search state for optional learner-specific promotion targeting.
  const [userSearch, setUserSearch] = useState("");

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const availablePromotions = (await listPromotions()) as PromotionRecord[];
      setPromotions(availablePromotions.filter((promotion) => promotion.product === "CAREER_DEVELOPMENT"));
    } catch (e: any) {
      if (!silent) toast.error(`Could not load promotions: ${e?.message || e}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const t = setInterval(() => loadData(true), 20000);
    return () => clearInterval(t);
  }, []);

  const handleToggleActive = async (promo: PromotionRecord) => {
    const nextState = !promo.is_active;
    try {
      await savePromotion({ ...promo, is_active: nextState, updated_at: new Date().toISOString() } as any);
      setPromotions((prev) => prev.map((p) => (p.id === promo.id ? { ...p, is_active: nextState } : p)));
      toast.success(`${promo.title} is now ${nextState ? "ON" : "OFF"}`);
    } catch (e: any) {
      toast.error(`Could not update promotion: ${e?.message || e}`);
    }
  };

  const handleOpenEdit = (promo?: PromotionRecord) => {
    if (promo) {
      setEditingPromo({ ...promo });
    } else {
      setEditingPromo({
        code: `PROMO_${Date.now().toString().slice(-6)}`,
        title: "Career Development Promotion",
        product: "CAREER_DEVELOPMENT",
        is_active: true,
        discount_percent: 10,
        eligibility_type: "everyone",
        target_user_ids: [],
        start_date: null,
        end_date: null,
        max_redemptions: null,
        first_period_only: true,
        renewal_behavior: "normal_price",
      });
    }
    setUserSearch("");
    setEditDialogOpen(true);
  };

  const handleSavePromo = async () => {
    if (!editingPromo?.title || !editingPromo.product) {
      toast.error("Title and Product are required.");
      return;
    }

    const discountPercent = Number(editingPromo.discount_percent);
    if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
      toast.error("Please enter a valid discount percentage between 0 and 100.");
      return;
    }

    const payload: PromotionRecord = {
      id: editingPromo.id || `promo-${Date.now()}`,
      title: editingPromo.title,
      code: editingPromo.code || `PROMO_${Date.now()}`,
      product: "CAREER_DEVELOPMENT",
      is_active: editingPromo.is_active ?? true,
      discount_percent: discountPercent,
      eligibility_type: editingPromo.eligibility_type || "everyone",
      target_user_ids: editingPromo.target_user_ids || [],
      start_date: editingPromo.start_date || null,
      end_date: editingPromo.end_date || null,
      max_redemptions: editingPromo.max_redemptions ? Number(editingPromo.max_redemptions) : null,
      current_redemptions: editingPromo.current_redemptions || 0,
      first_period_only: editingPromo.first_period_only ?? true,
      renewal_behavior: editingPromo.renewal_behavior || "normal_price",
      created_at: editingPromo.created_at,
      updated_at: new Date().toISOString(),
    };

    try {
      await savePromotion(payload as any);
      await loadData(true);
      toast.success("Promotion saved.");
      setEditDialogOpen(false);
    } catch (e: any) {
      toast.error(`Could not save promotion: ${e?.message || e}`);
    }
  };

  const handleDeletePromo = async (id: string) => {
    if (!confirm("Are you sure you want to delete this promotion?")) return;
    try {
      await deletePromotion(id);
      setPromotions((prev) => prev.filter((p) => p.id !== id));
      toast.success("Promotion deleted.");
    } catch (e: any) {
      toast.error(`Could not delete promotion: ${e?.message || e}`);
    }
  };

  const careerPromos = promotions.filter((p) => p.product === "CAREER_DEVELOPMENT");

  const filteredUsers = users.filter(
    (u) =>
      (u.name || "").toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.adesuaId || "").toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.email || "").toLowerCase().includes(userSearch.toLowerCase()),
  );

  return (
    <AdminLayout activeKey="discount">
      <div className="space-y-6">
        {/* Header Title Banner */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                <Tag className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Discount</h1>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Configure promotional discounts and eligibility rules for Career Development.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={() => handleOpenEdit()}
              className="bg-[#5B3E96] hover:bg-[#4a327d] text-white flex items-center gap-2 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Create Promotion
            </Button>
          </div>
        </div>

        {/* Career Development Promotion */}
        <div className="grid grid-cols-1 gap-6">
          {/* CAREER DEVELOPMENT CARD */}
          <Card className="border border-border/80 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-orange-500" />
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="border-orange-200 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300 font-medium">
                    Career Development
                  </Badge>
                  <span className="text-xs text-muted-foreground font-mono">$6.99 | $12.99 | $19.99</span>
                </div>
              </div>
              <CardTitle className="text-lg font-semibold mt-2">Career Development Promotion</CardTitle>
              <CardDescription>
                Initial discount: <span className="font-semibold text-foreground">50%</span> (Applies exclusively to Career Development plans)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {careerPromos.length === 0 ? (
                <div className="text-sm text-muted-foreground py-4 text-center border border-dashed rounded-lg">
                  No Career Development promotions configured.
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => handleOpenEdit()}
                    className="block mx-auto mt-1 text-orange-600 dark:text-orange-400"
                  >
                    + Add Career Development Promotion
                  </Button>
                </div>
              ) : (
                careerPromos.map((promo) => (
                  <div
                    key={promo.id}
                    className={`p-4 rounded-xl border transition-all ${
                      promo.is_active
                        ? "bg-orange-500/5 border-orange-200 dark:border-orange-900/50"
                        : "bg-muted/40 border-border opacity-75"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-foreground">{promo.title}</h4>
                          <Badge
                            variant={promo.is_active ? "default" : "secondary"}
                            className={promo.is_active ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""}
                          >
                            {promo.is_active ? "ON" : "OFF"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">Code: {promo.code}</p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 bg-card px-2.5 py-1 rounded-lg border border-border">
                          <span className="text-xs text-muted-foreground">Status:</span>
                          <Switch
                            checked={promo.is_active}
                            onCheckedChange={() => handleToggleActive(promo)}
                          />
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(promo)}
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeletePromo(promo.id)}
                          className="h-8 w-8 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs pt-3 border-t border-border/50">
                      <div>
                        <span className="text-muted-foreground block">Discount:</span>
                        <span className="font-bold text-lg text-orange-600 dark:text-orange-400">{promo.discount_percent}%</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">Eligibility:</span>
                        <span className="font-medium text-foreground capitalize">
                          {String(promo.eligibility_type || "everyone").replace("_", " ")}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">First Period Only:</span>
                        <span className="font-medium text-foreground">{promo.first_period_only ? "Yes" : "No"}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">Redemptions:</span>
                        <span className="font-medium text-foreground">
                          {promo.current_redemptions ?? 0} {promo.max_redemptions ? `/ ${promo.max_redemptions}` : ""}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* PROMOTION REDEMPTION LOGS */}
        <Card className="border border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              Promotion Usage & Redemption Records
            </CardTitle>
            <CardDescription>
              Authoritative transaction audit logs recording promotion usage, original vs final prices, payment gateways, and learner/school eligibility.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {redemptions.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground border border-dashed rounded-lg">
                No promotion redemptions recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                      <th className="p-3 font-semibold">Promotion / Product</th>
                      <th className="p-3 font-semibold">User / School</th>
                      <th className="p-3 font-semibold">Eligibility Mode</th>
                      <th className="p-3 font-semibold">Price Calculation</th>
                      <th className="p-3 font-semibold">Gateway</th>
                      <th className="p-3 font-semibold">Date & Time</th>
                      <th className="p-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {redemptions.map((r) => (
                      <tr key={r.id} className="hover:bg-muted/30 transition-colors">
                        <td className="p-3">
                          <div className="font-medium text-foreground">{r.promotion_name || "Promotion"}</div>
                          <Badge variant="outline" className="mt-0.5 text-[10px] uppercase font-mono">
                            {r.product}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <div className="font-mono text-muted-foreground">{r.user_id ? r.user_id.slice(0, 16) : "N/A"}</div>
                          {r.school_id && <div className="text-[10px] text-muted-foreground">School: {r.school_id}</div>}
                        </td>
                        <td className="p-3 capitalize text-muted-foreground">
                          {r.eligibility_type ? r.eligibility_type.replace("_", " ") : "Everyone"}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1.5 font-mono">
                            <span className="line-through text-muted-foreground">${r.original_price}</span>
                            <span className="text-purple-600 dark:text-purple-400 font-bold">-{r.discount_percent}%</span>
                            <ArrowRight className="h-3 w-3 text-muted-foreground" />
                            <span className="font-bold text-foreground">${r.final_amount}</span>
                          </div>
                        </td>
                        <td className="p-3 capitalize font-semibold text-muted-foreground">
                          {r.payment_provider || "N/A"}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {r.created_at ? new Date(r.created_at).toLocaleString() : "N/A"}
                        </td>
                        <td className="p-3">
                          <Badge className="bg-emerald-600 text-white capitalize text-[10px]">
                            {r.redemption_status || "Completed"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* EDIT / CREATE PROMOTION DIALOG */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent
          className="max-w-2xl max-h-[90vh] overflow-y-auto"
          onInteractOutside={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>{editingPromo?.id ? "Edit Promotion" : "Create New Promotion"}</DialogTitle>
            <DialogDescription>
              Configure dynamic percentage discounts, active dates, maximum redemptions, and targeted eligibility.
            </DialogDescription>
          </DialogHeader>

          {editingPromo && (
            <div className="space-y-5 py-2 text-sm">
              {/* Product and Active Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Product Target</Label>
                  <div className="mt-1.5 rounded-md border border-border bg-muted/30 px-3 py-2 text-sm font-medium">
                    Career Development
                  </div>
                </div>

                <div className="flex flex-col justify-end">
                  <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                    <div>
                      <Label className="font-semibold">Active Status</Label>
                      <p className="text-xs text-muted-foreground">Turn promotion ON or OFF</p>
                    </div>
                    <Switch
                      checked={editingPromo.is_active ?? true}
                      onCheckedChange={(val) => setEditingPromo({ ...editingPromo, is_active: val })}
                    />
                  </div>
                </div>
              </div>

              {/* Campaign Title & Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Campaign Title</Label>
                  <Input
                    className="mt-1.5"
                    value={editingPromo.title || ""}
                    onChange={(e) => setEditingPromo({ ...editingPromo, title: e.target.value })}
                    placeholder="e.g. Launch Special 34%"
                  />
                </div>
                <div>
                  <Label>Promotion Code</Label>
                  <Input
                    className="mt-1.5 font-mono"
                    value={editingPromo.code || ""}
                    onChange={(e) => setEditingPromo({ ...editingPromo, code: e.target.value })}
                    placeholder="e.g. CAREER50"
                  />
                </div>
              </div>

              {/* Editable Discount Percentage */}
              <div className="p-4 rounded-xl border border-purple-200 dark:border-purple-900/50 bg-purple-500/5 space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-purple-700 dark:text-purple-300 font-semibold flex items-center gap-1.5">
                    <Percent className="h-4 w-4" />
                    Discount Percentage (Editable Numeric Field)
                  </Label>
                  <span className="text-xs text-muted-foreground">Type any percentage e.g. 10, 25, 34, 40, 50, 75</span>
                </div>
                <div className="flex items-center gap-3">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    className="w-32 font-bold text-lg text-purple-600 dark:text-purple-400"
                    value={editingPromo.discount_percent ?? ""}
                    onChange={(e) =>
                      setEditingPromo({
                        ...editingPromo,
                        discount_percent: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                  <span className="font-bold text-xl text-purple-600 dark:text-purple-400">%</span>
                  <div className="text-xs text-muted-foreground pl-3 border-l border-border">
                    <>
                      $6.99 → <strong className="text-foreground">${(6.99 * (1 - (editingPromo.discount_percent || 0) / 100)).toFixed(2)}</strong> | $12.99 → <strong className="text-foreground">${(12.99 * (1 - (editingPromo.discount_percent || 0) / 100)).toFixed(2)}</strong> | $19.99 → <strong className="text-foreground">${(19.99 * (1 - (editingPromo.discount_percent || 0) / 100)).toFixed(2)}</strong>
                    </>
                  </div>
                </div>
              </div>

              {/* Eligibility Mode */}
              <div className="space-y-3">
                <Label className="font-semibold">Eligibility Mode</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingPromo({ ...editingPromo, eligibility_type: "everyone" })}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      editingPromo.eligibility_type === "everyone"
                        ? "border-[#5B3E96] bg-[#5B3E96]/10 font-semibold text-foreground ring-2 ring-[#5B3E96]/20"
                        : "border-border hover:bg-muted text-muted-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <UsersIcon className="h-4 w-4 text-[#5B3E96]" />
                      <span className="text-xs font-bold text-foreground">Everyone</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">All platform learners qualify automatically</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditingPromo({ ...editingPromo, eligibility_type: "selected_users" })}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      editingPromo.eligibility_type === "selected_users"
                        ? "border-[#5B3E96] bg-[#5B3E96]/10 font-semibold text-foreground ring-2 ring-[#5B3E96]/20"
                        : "border-border hover:bg-muted text-muted-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <UsersIcon className="h-4 w-4 text-[#5B3E96]" />
                      <span className="text-xs font-bold text-foreground">Selected Users</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">Qualifies specific individual Adesua learners</p>
                  </button>
                </div>

                {/* USER SELECTION SEARCH */}
                {editingPromo.eligibility_type === "selected_users" && (
                  <div className="p-3 rounded-xl border border-border bg-card space-y-3 mt-2">
                    <Label className="text-xs font-semibold">Select Individual Users</Label>
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search learner name, email, or Adesua ID..."
                        className="pl-9 h-9 text-xs"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                      />
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1 pr-1 border rounded-md p-2">
                      {filteredUsers.length === 0 ? (
                        <p className="text-xs text-muted-foreground p-2">No users found.</p>
                      ) : (
                        filteredUsers.map((u) => {
                          const isSelected =
                            editingPromo.target_user_ids?.includes(u.id) ||
                            (u.adesuaId && editingPromo.target_user_ids?.includes(u.adesuaId));
                          return (
                            <div
                              key={u.id}
                              onClick={() => {
                                const list = editingPromo.target_user_ids || [];
                                const key = u.adesuaId || u.id;
                                const next = isSelected
                                  ? list.filter((id) => id !== u.id && id !== u.adesuaId)
                                  : [...list, key];
                                setEditingPromo({ ...editingPromo, target_user_ids: next });
                              }}
                              className={`flex items-center justify-between p-2 rounded-md text-xs cursor-pointer transition-colors ${
                                isSelected
                                  ? "bg-purple-500/15 font-semibold text-foreground"
                                  : "hover:bg-muted text-muted-foreground"
                              }`}
                            >
                              <div>
                                <span className="font-medium text-foreground">{u.name}</span>
                                <span className="ml-2 text-muted-foreground font-mono">({u.adesuaId || u.id.slice(0, 8)})</span>
                              </div>
                              {isSelected ? <Check className="h-3.5 w-3.5 text-purple-600" /> : <Plus className="h-3.5 w-3.5" />}
                            </div>
                          );
                        })
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Selected: {editingPromo.target_user_ids?.length || 0} user(s)
                    </p>
                  </div>
                )}
              </div>

              {/* Dates and Max Redemptions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    className="mt-1.5"
                    value={editingPromo.start_date ? editingPromo.start_date.split("T")[0] : ""}
                    onChange={(e) =>
                      setEditingPromo({
                        ...editingPromo,
                        start_date: e.target.value ? new Date(e.target.value).toISOString() : null,
                      })
                    }
                  />
                </div>

                <div>
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    className="mt-1.5"
                    value={editingPromo.end_date ? editingPromo.end_date.split("T")[0] : ""}
                    onChange={(e) =>
                      setEditingPromo({
                        ...editingPromo,
                        end_date: e.target.value ? new Date(e.target.value).toISOString() : null,
                      })
                    }
                  />
                </div>

                <div>
                  <Label>Max Redemptions</Label>
                  <Input
                    type="number"
                    min={1}
                    placeholder="Unlimited"
                    className="mt-1.5"
                    value={editingPromo.max_redemptions ?? ""}
                    onChange={(e) =>
                      setEditingPromo({
                        ...editingPromo,
                        max_redemptions: e.target.value ? parseInt(e.target.value) : null,
                      })
                    }
                  />
                </div>
              </div>

              {/* First Period Only & Renewal Behavior */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
                <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div>
                    <Label className="font-semibold">First Period Only</Label>
                    <p className="text-xs text-muted-foreground">Applies discount only to initial payment</p>
                  </div>
                  <Switch
                    checked={editingPromo.first_period_only ?? true}
                    onCheckedChange={(val) => setEditingPromo({ ...editingPromo, first_period_only: val })}
                  />
                </div>

                <div>
                  <Label>Renewal Behavior</Label>
                  <Select
                    value={editingPromo.renewal_behavior || "normal_price"}
                    onValueChange={(val) => setEditingPromo({ ...editingPromo, renewal_behavior: val })}
                  >
                    <SelectTrigger className="mt-1.5">
                      <SelectValue placeholder="Select behavior" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="normal_price">Return to Normal Price on Renewal</SelectItem>
                      <SelectItem value="discounted">Maintain Discount on Renewal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSavePromo} className="bg-[#5B3E96] hover:bg-[#4a327d] text-white">
              Save Promotion
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
