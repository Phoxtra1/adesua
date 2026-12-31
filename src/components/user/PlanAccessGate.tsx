import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserLayout } from "@/pages/dashboard/UserLayout";
import { useEntitlement } from "@/hooks/useEntitlement";

interface PlanAccessGateProps {
  children: ReactNode;
  activeKey: string;
  feature: string;
  requiredTier?: "basic" | "growth" | "pro";
}

export function PlanAccessGate({ children, activeKey, feature, requiredTier = "pro" }: PlanAccessGateProps) {
  const navigate = useNavigate();
  const { hasAccess, ready } = useEntitlement();
  const planName = requiredTier.charAt(0).toUpperCase() + requiredTier.slice(1);

  if (!ready) {
    return (
      <UserLayout activeKey={activeKey}>
        <div className="flex min-h-[60vh] items-center justify-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Verifying your subscription…
        </div>
      </UserLayout>
    );
  }

  if (hasAccess(requiredTier)) return <>{children}</>;

  return (
    <UserLayout activeKey={activeKey}>
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center space-y-4 p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-purple-100 text-[#5B3E96] shadow-xs">
          <Lock className="h-8 w-8" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-slate-900">{feature} is part of {planName}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Access to {feature} is included with the Adesua {planName} Plan. Upgrade through secure Card (Stripe) or Mobile Money (Paystack) checkout to unlock this feature.
        </p>
        <Button
          className="action-bg w-full max-w-xs py-5 text-sm font-bold shadow-sm"
          onClick={() => navigate("/dashboard/subscription")}
        >
          Upgrade to {planName} Plan
        </Button>
      </div>
    </UserLayout>
  );
}
