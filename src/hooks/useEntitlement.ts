import { useCallback } from "react";
import { useLiveSubscription } from "@/hooks/useLiveSubscription";
import { useLiveTestMode } from "@/hooks/useLiveTestMode";
import { hasTierAccess, PAYWALL_ACTIVE } from "@/lib/pricing";

export type Tier = "free" | "basic" | "growth" | "pro";

/**
 * Entitlement resolved from the verified subscription record.
 *
 * `ready` is false while realtime verification is still running — callers MUST
 * not render gated content or a plan badge until it flips to true.
 *
 * When the platform Test Mode toggle is on, every tier unlocks so the team can
 * walk the product without paying.
 */
export function useEntitlement() {
  const { activePlan, loading: subscriptionLoading, renewsAt } = useLiveSubscription();
  const { testMode, loading: testModeLoading } = useLiveTestMode();

  const ready = !testModeLoading && (testMode || !subscriptionLoading);

  const hasAccess = useCallback(
    (need: Tier) =>
      hasTierAccess(activePlan, need, {
        testMode,
        ready,
        paywallActive: PAYWALL_ACTIVE,
      }),
    [activePlan, ready, testMode],
  );

  return {
    ready,
    loading: testModeLoading || (!testMode && subscriptionLoading),
    plan: testMode ? "pro" : activePlan,
    renewsAt,
    hasAccess,
    testMode,
  };
}
