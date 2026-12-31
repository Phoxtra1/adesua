import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserLayout } from "@/pages/dashboard/UserLayout";
import { useLiveSubscription } from "@/hooks/useLiveSubscription";

/**
 * Career Center is unlocked only by the verified subscriptions row.
 *
 * Test Mode is deliberately not checked here. Test Mode can permit a test
 * subscription to be activated through the normal subscription flow; the
 * resulting active Pro subscription is what grants Career Center access.
 */
export function CareerCenterSubscriptionGate({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { activePlan, loading } = useLiveSubscription();

  if (loading) {
    return (
      <UserLayout activeKey="career-center">
        <div className="flex min-h-[60vh] items-center justify-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Verifying your subscription…
        </div>
      </UserLayout>
    );
  }

  if (activePlan === "pro") return <>{children}</>;

  return (
    <UserLayout activeKey="career-center">
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center space-y-4 p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-purple-100 text-[#5B3E96] shadow-xs">
          <Lock className="h-8 w-8" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-slate-900">Career Center is part of Pro</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Career Center is available with an active Pro subscription. Activate a Pro subscription through the normal subscription process to unlock career intelligence, research and guidance.
        </p>
        <Button
          className="action-bg w-full max-w-xs py-5 text-sm font-bold shadow-sm"
          onClick={() => navigate("/dashboard/subscription")}
        >
          View Subscription Plans
        </Button>
      </div>
    </UserLayout>
  );
}
