import { useCallback } from "react";
import { useApp } from "@/lib/store";
import { useLiveSubscription } from "@/hooks/useLiveSubscription";
import { PAYWALL_ACTIVE } from "@/lib/pricing";

const rank: Record<string, number> = { none: 0, free: 0, basic: 1, growth: 2, pro: 3 };

export type Tier = "free" | "basic" | "growth" | "pro";

/**
 * Entitlement resolved from the verified subscription record.
 *
 * `ready` is false while realtime verification is still running — callers MUST
 * not render gated content or a plan badge until it flips to true.
 */
export function useEntitlement() {
  const testMode = useApp((s) => s.settings.testMode);
  const { activePlan, loading, renewsAt } = useLiveSubscription();

  const ready = !loading;

  const hasAccess = useCallback(
    (need: Tier) => {
      if (!PAYWALL_ACTIVE) return true;
      if (need === "free") return true;
      if (testMode) return true;
      if (!ready) return false;
      return rank[activePlan] >= rank[need];
    },
    [activePlan, ready, testMode],
  );

  return { ready, loading, plan: activePlan, renewsAt, hasAccess };
}
