import { useApp } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Check, ShieldCheck, Lock } from "lucide-react";
import { toast } from "sonner";

export default function UserSubscription() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;
  const setSubscription = useApp((s) => s.setSubscription);

  const plans = [
    {
      key: "basic",
      name: "Basic",
      price: "$6.99",
      features: [
        "Interactive study materials",
        "Aptitude & learning assessments",
        "Detailed progress dashboard",
      ],
    },
    {
      key: "growth",
      name: "Growth",
      price: "$12.99",
      features: [
        "Everything in Basic",
        "Dipa AI live study tutoring",
        "Curated scholarship alerts",
        "Comprehensive career pathways",
      ],
    },
    {
      key: "pro",
      name: "Pro",
      price: "$19.99",
      features: [
        "Everything in Growth",
        "Dipa expert portfolio reviews",
        "Priority premium school matching",
        "Direct systems priority support",
      ],
    },
  ] as const;

  const handleSubscribe = async (tier: "basic" | "growth" | "pro") => {
    try {
      await setSubscription(tier);
      toast.success(`Welcome to Adesua ${tier.toUpperCase()}! Your subscription is active.`);
    } catch {
      toast.error("Failed to update subscription. Please try again.");
    }
  };

  return (
    <UserLayout activeKey="subscription">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Adesua Subscriptions</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your active plan or choose an upgrade tier below
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3 mt-6">
        {plans.map((p) => {
          const isCurrent = user?.plan === p.key;
          return (
            <div
              key={p.key}
              className={`relative flex flex-col justify-between p-6 rounded-2xl border bg-card transition-all ${
                isCurrent ? "ring-2 ring-[#E87A24] border-[#E87A24]" : "border-slate-200"
              }`}
            >
              <div>
                <h3 className="font-bold text-lg font-serif text-slate-900">{p.name}</h3>
                <p className="text-3xl font-extrabold text-slate-800 mt-2">
                  {p.price}
                  <span className="text-xs font-normal text-muted-foreground">/mo</span>
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-muted-foreground">
                  {p.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="h-3.5 w-3.5 text-[#E87A24] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                className={`mt-6 w-full font-bold text-xs py-2.5 ${
                  isCurrent
                    ? "bg-slate-100 hover:bg-slate-100 text-slate-500 cursor-default"
                    : "action-bg"
                }`}
                disabled={isCurrent}
                onClick={() => handleSubscribe(p.key)}
              >
                {isCurrent ? "Active Plan" : "Choose Plan"}
              </Button>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-muted-foreground bg-slate-50 border border-dashed rounded-xl p-3">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        <span>Paystack mock gateway is live. Safe, secure sandbox transactions. No actual charges.</span>
      </div>
    </UserLayout>
  );
}
