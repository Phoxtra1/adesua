import { useState } from "react";
import { useApp } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Check, ShieldCheck, CreditCard } from "lucide-react";
import { PaystackCheckoutModal } from "@/components/PaystackCheckoutModal";

export default function UserSubscription() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;

  const [selectedPlan, setSelectedPlan] = useState<{
    key: "basic" | "growth" | "pro";
    name: string;
    usdPrice: number;
  } | null>(null);

  const plans = [
    {
      key: "basic" as const,
      name: "Basic",
      price: "$6.99",
      usdPrice: 6.99,
      features: [
        "Interactive study materials",
        "Aptitude & learning assessments",
        "Detailed progress dashboard",
      ],
    },
    {
      key: "growth" as const,
      name: "Growth",
      price: "$12.99",
      usdPrice: 12.99,
      features: [
        "Everything in Basic",
        "Dipa AI live study tutoring",
        "Curated scholarship alerts",
        "Comprehensive career pathways",
      ],
    },
    {
      key: "pro" as const,
      name: "Pro",
      price: "$19.99",
      usdPrice: 19.99,
      features: [
        "Everything in Growth",
        "Dipa expert portfolio reviews",
        "Priority premium school matching",
        "Direct systems priority support",
      ],
    },
  ] as const;

  return (
    <UserLayout activeKey="subscription">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Adesua Subscriptions</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your active plan or choose an upgrade tier via Paystack Checkout below
        </p>
      </div>

      {verifying && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border bg-card p-4 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#5B3E96]" />
          Confirming your payment with Paystack...
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {PLANS.map((p) => {
          const isCurrent = user?.plan === p.key;
          const local = localFor(p.key);
          return (
            <div
              key={p.key}
              className={`relative flex flex-col justify-between rounded-2xl border bg-card p-6 transition-all ${
                isCurrent ? "border-[#E87A24] ring-2 ring-[#E87A24]" : "border-slate-200"
              }`}
            >
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900">{p.name}</h3>
                <p className="text-[11px] text-muted-foreground">{p.tagline}</p>
                <p className="mt-2 text-3xl font-extrabold text-slate-800">
                  ${p.priceUsd.toFixed(2)}
                  <span className="text-xs font-normal text-muted-foreground">/mo</span>
                </p>
                {local && <p className="mt-1 text-[11px] text-muted-foreground">≈ {local}</p>}
                <ul className="mt-5 space-y-2.5 text-xs text-muted-foreground">
                  {p.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E87A24]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                className={`mt-6 w-full font-bold text-xs py-2.5 flex items-center justify-center gap-2 ${
                  isCurrent
                    ? "bg-slate-100 hover:bg-slate-100 text-slate-500 cursor-default"
                    : "bg-[#092C4C] hover:bg-[#00C3F7] text-white hover:text-[#092C4C]"
                }`}
                disabled={isCurrent}
                onClick={() =>
                  setSelectedPlan({
                    key: p.key,
                    name: p.name,
                    usdPrice: p.usdPrice,
                  })
                }
              >
                <CreditCard className="h-3.5 w-3.5" />
                {isCurrent ? "Active Plan" : "Pay with Paystack"}
              </Button>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-muted-foreground bg-slate-50 border border-dashed rounded-xl p-3">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        <span>Paystack gateway live with multi-currency support (GHS, NGN, USD). Zero merchant currency errors.</span>
      </div>

      {selectedPlan && (
        <PaystackCheckoutModal
          open={!!selectedPlan}
          onOpenChange={(v) => {
            if (!v) setSelectedPlan(null);
          }}
          planKey={selectedPlan.key}
          planName={selectedPlan.name}
          usdPrice={selectedPlan.usdPrice}
        />
      )}
    </UserLayout>

  );
}

