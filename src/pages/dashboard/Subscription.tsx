import { useApp } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, ShieldCheck, CreditCard, Loader2, Sparkles, Lock, Unlock, Play } from "lucide-react";
import { PLANS } from "@/lib/pricing";
import { usePaystackCheckout } from "@/hooks/usePaystackCheckout";
import { useLiveSubscription, setSimulatedPlan } from "@/hooks/useLiveSubscription";
import { toast } from "sonner";

export default function UserSubscription() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const { pay, busyPlan, verifying, dialog } = usePaystackCheckout();
  const { activePlan, renewsAt, loading } = useLiveSubscription();

  const handleSimulate = (tier: "free" | "basic" | "growth" | "pro") => {
    setSimulatedPlan(tier);
    toast.success(`Plan state set to ${tier.toUpperCase()} plan. All feature paywalls are now operating under ${tier.toUpperCase()} access!`);
  };

  return (
    <UserLayout activeKey="subscription">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Adesua Subscription & Paywall Management</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Explore live Paystack gateway checkout or toggle plan tiers to test feature gating platform-wide.
          </p>
        </div>
      </div>

      {/* Realtime Active Plan Banner */}
      <div className="surface flex flex-wrap items-center justify-between gap-4 p-4 text-sm rounded-2xl border bg-gradient-to-r from-purple-900/5 via-indigo-900/5 to-slate-900/5 mb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5B3E96] text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Active Entitlement Level:</span>
            {loading || verifying ? (
              <span className="flex items-center gap-2 text-xs font-bold text-muted-foreground mt-0.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Verifying gateway status…
              </span>
            ) : activePlan === "none" ? (
              <Badge variant="secondary" className="bg-slate-200 text-slate-800 font-bold text-xs">
                Free Tier — Feature Paywalls Active
              </Badge>
            ) : (
              <div className="flex items-center gap-2 mt-0.5">
                <Badge className="bg-emerald-600 text-white font-bold uppercase text-xs">
                  {activePlan} Tier Active
                </Badge>
                {renewsAt && (
                  <span className="text-xs text-muted-foreground">
                    Renews {new Date(renewsAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Instant Plan Simulator Controls */}
        <div className="flex flex-wrap items-center gap-1.5 bg-white/80 p-1.5 rounded-xl border border-purple-100 shadow-sm text-xs">
          <span className="text-[11px] font-bold text-slate-600 px-2 flex items-center gap-1">
            <Play className="h-3 w-3 text-[#5B3E96]" /> Test Plan:
          </span>
          <Button
            size="sm"
            variant={activePlan === "none" ? "default" : "outline"}
            className={`h-8 text-[11px] font-bold ${activePlan === "none" ? "bg-slate-800 text-white" : "text-slate-600"}`}
            onClick={() => handleSimulate("free")}
          >
            Free
          </Button>
          <Button
            size="sm"
            variant={activePlan === "basic" ? "default" : "outline"}
            className={`h-8 text-[11px] font-bold ${activePlan === "basic" ? "bg-emerald-600 text-white" : "text-emerald-700 border-emerald-200 bg-emerald-50"}`}
            onClick={() => handleSimulate("basic")}
          >
            Basic ($6.99)
          </Button>
          <Button
            size="sm"
            variant={activePlan === "growth" ? "default" : "outline"}
            className={`h-8 text-[11px] font-bold ${activePlan === "growth" ? "bg-blue-600 text-white" : "text-blue-700 border-blue-200 bg-blue-50"}`}
            onClick={() => handleSimulate("growth")}
          >
            Growth ($12.99)
          </Button>
          <Button
            size="sm"
            variant={activePlan === "pro" ? "default" : "outline"}
            className={`h-8 text-[11px] font-bold ${activePlan === "pro" ? "bg-purple-600 text-white" : "text-purple-700 border-purple-200 bg-purple-50"}`}
            onClick={() => handleSimulate("pro")}
          >
            Pro ($19.99)
          </Button>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {PLANS.map((p) => {
          const isCurrent = activePlan === p.key;
          const busy = busyPlan === p.key;
          return (
            <div
              key={p.key}
              className={`relative flex flex-col justify-between rounded-2xl border bg-card p-6 transition-all ${
                isCurrent ? "border-[#5B3E96] ring-2 ring-[#5B3E96] shadow-md" : "border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-bold text-slate-900">{p.name} Plan</h3>
                  {isCurrent && (
                    <Badge className="bg-[#5B3E96] text-white text-[10px] uppercase font-bold">
                      Current Plan
                    </Badge>
                  )}
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-800">
                  ${p.priceUsd.toFixed(2)}
                  <span className="text-xs font-normal text-muted-foreground">/mo</span>
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">{p.tagline}</p>
                <ul className="mt-5 space-y-2.5 text-xs text-muted-foreground">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E87A24]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 space-y-2">
                <Button
                  className={`flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold ${
                    isCurrent
                      ? "cursor-default bg-slate-100 text-slate-500 hover:bg-slate-100"
                      : "bg-[#092C4C] text-white hover:bg-[#00C3F7] hover:text-[#092C4C]"
                  }`}
                  disabled={isCurrent || !!busyPlan}
                  onClick={() => pay(p.key)}
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CreditCard className="h-3.5 w-3.5" />
                  )}
                  {isCurrent ? "Active Plan" : busy ? "Opening checkout…" : `Subscribe to ${p.name} ($${p.priceUsd}/mo)`}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs font-semibold text-[#5B3E96] border-purple-200 bg-purple-50 hover:bg-purple-100"
                  onClick={() => handleSimulate(p.key)}
                >
                  <Unlock className="h-3.5 w-3.5 mr-1" />
                  Test {p.name} Paywall Access
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Paywall Matrix Guide */}
      <div className="mt-8 rounded-2xl border bg-slate-50 p-5 space-y-3 text-xs">
        <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
          <Lock className="h-4 w-4 text-[#5B3E96]" /> Adesua Feature Paywall Matrix
        </h4>
        <div className="grid gap-3 sm:grid-cols-3 text-slate-700">
          <div className="bg-white p-3.5 rounded-xl border space-y-1">
            <span className="font-bold text-emerald-800 text-xs flex items-center gap-1">
              <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-300 text-[10px]">BASIC TIER</Badge>
              $6.99 / month
            </span>
            <ul className="space-y-1 text-[11px] text-slate-600 pt-1">
              <li>✓ ICT Masterclass (JHS, SHS, Tertiary, Professional)</li>
              <li>✓ Full Granular Assessment Results & Analysis Report</li>
              <li>✓ Interactive Study Materials</li>
            </ul>
          </div>

          <div className="bg-white p-3.5 rounded-xl border space-y-1">
            <span className="font-bold text-blue-800 text-xs flex items-center gap-1">
              <Badge variant="outline" className="bg-blue-50 text-blue-800 border-blue-300 text-[10px]">GROWTH TIER</Badge>
              $12.99 / month
            </span>
            <ul className="space-y-1 text-[11px] text-slate-600 pt-1">
              <li>✓ Everything in Basic Tier</li>
              <li>✓ Career Pathways & Emerging Labor Market Guides</li>
              <li>✓ Think Deeper Critical Assessments</li>
              <li>✓ Dipa AI Live Tutoring</li>
            </ul>
          </div>

          <div className="bg-white p-3.5 rounded-xl border space-y-1">
            <span className="font-bold text-purple-800 text-xs flex items-center gap-1">
              <Badge variant="outline" className="bg-purple-50 text-purple-800 border-purple-300 text-[10px]">PRO TIER</Badge>
              $19.99 / month
            </span>
            <ul className="space-y-1 text-[11px] text-slate-600 pt-1">
              <li>✓ Everything in Growth Tier</li>
              <li>✓ Curated Scholarship Catalog & Direct Apply Links</li>
              <li>✓ Dipa Expert Portfolio Reviews</li>
              <li>✓ Priority School & Institution Matching</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-dashed bg-slate-50 p-3 text-[11px] text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        <span>
          Payments are processed on our payment partner's secure checkout. Your local currency and available payment methods are applied automatically.
        </span>
      </div>

      {dialog}
    </UserLayout>
  );
}
