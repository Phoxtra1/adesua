import { useCallback } from "react";
import { useLiveSubscription } from "@/hooks/useLiveSubscription";
import { useApp } from "@/lib/store";
import { hasTierAccess, PAYWALL_ACTIVE } from "@/lib/pricing";

export type Tier = "free" | "basic" | "growth" | "pro";

/**
 * Entitlement resolved from the verified subscription record and the existing
 * platform-wide Test Mode setting.
 *
 * `ready` is false while realtime subscription verification is still running.
 * When Test Mode is enabled, every tier unlocks without changing subscription
 * records or bypassing the central entitlement calculation.
 */
export function useEntitlement() {
  const { activePlan, loading: subscriptionLoading, renewsAt } = useLiveSubscription();
  const testMode = useApp((state) => state.settings.testMode);
  // The platform-wide Test Mode override is authoritative immediately; paid-tier
  // gates must not wait for an unrelated subscription request while it is on.
  const ready = testMode || !subscriptionLoading;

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
    loading: subscriptionLoading,
    plan: activePlan,
    renewsAt,
    hasAccess,
  };
}
