import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { legacySupabase } from "@/integrations/supabase/legacyClient";
import { useApp } from "@/lib/store";

// Each mounted consumer needs its own Realtime topic. Supabase returns the
// existing channel for a duplicate topic, and adding callbacks after that
// channel has subscribed throws at runtime.
let subscriptionChannelSequence = 0;

export interface LiveSubscription {
  plan: "none" | "basic" | "growth" | "pro";
  status: string;
  provider: string | null;
  period_start: string | null;
  period_end: string | null;
}

/**
 * The authenticated Supabase subscription row is the source of truth.
 * Local browser values must never grant a paid tier.
 */
export function useLiveSubscription() {
  const userId = useApp((state) => state.currentUserId);
  const testMode = useApp((state) => state.settings.testMode);
  const [subscription, setSubscription] = useState<LiveSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [testModeLoading, setTestModeLoading] = useState(true);
  // Test Mode remains stored in the existing legacy Supabase project. Poll
  // that same source every four seconds so open learner sessions converge.
  const syncTestMode = useCallback(async () => {
    try {
      const { data, error } = await legacySupabase
        .from("platform_settings")
        .select("test_mode")
        .eq("id", true)
        .maybeSingle();

      if (error) throw error;
      if (typeof data?.test_mode !== "boolean") {
        throw new Error("The legacy platform Test Mode setting could not be verified.");
      }

      useApp.setState((state) =>
        state.settings.testMode === data.test_mode
          ? state
          : { settings: { ...state.settings, testMode: data.test_mode } },
      );
    } catch (error) {
      // A read failure does not prove Test Mode is off. Preserve the last
      // confirmed value and retry on the next short polling interval.
      console.error("Legacy Test Mode verification failed:", error);
    } finally {
      setTestModeLoading(false);
    }
  }, []);

  const load = useCallback(async () => {
    if (!userId) {
      setSubscription(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("subscriptions")
        .select("plan,status,provider,period_start,period_end,updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      setSubscription(data ? {
        plan: data.plan || "none",
        status: data.status || "inactive",
        provider: data.provider || null,
        period_start: data.period_start || null,
        period_end: data.period_end || null,
      } : null);
    } catch (error) {
      // Fail closed: a network or permission error must never imply a paid plan.
      console.error("Subscription verification failed:", error);
      setSubscription(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
    void syncTestMode();
    const testModePoll = window.setInterval(() => void syncTestMode(), 4000);
    const handleSettingsChange = () => void syncTestMode();
    window.addEventListener("adesua_platform_settings_changed", handleSettingsChange);

    const handlePlanChange = () => void load();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void load();
    };
    window.addEventListener("adesua_plan_changed", handlePlanChange);
    document.addEventListener("visibilitychange", handleVisibility);

    const channel = userId
      ? supabase
          .channel(`subscriptions-${userId}-${++subscriptionChannelSequence}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "subscriptions",
              filter: `user_id=eq.${userId}`,
            },
            () => void load(),
          )
          .subscribe()
      : null;
    return () => {
      window.clearInterval(testModePoll);
      window.removeEventListener("adesua_platform_settings_changed", handleSettingsChange);
      window.removeEventListener("adesua_plan_changed", handlePlanChange);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [load, syncTestMode, userId]);

  const periodEndMs = subscription?.period_end ? Date.parse(subscription.period_end) : Number.NaN;
  const active =
    !!subscription &&
    subscription.status === "active" &&
    subscription.plan !== "none" &&
    Number.isFinite(periodEndMs) &&
    periodEndMs > Date.now();

  return {
    subscription,
    // A test subscription is never a permanent paid entitlement. If the global
    // Test Mode switch is off, hide that temporary plan immediately even when
    // its cached database row has not yet expired or synced.
    activePlan: active && (subscription!.provider !== "test_mode" || testMode)
      ? subscription!.plan
      : "none" as const,
    renewsAt: active ? subscription!.period_end : null,
    loading: loading || testModeLoading,
    reload: load,
  };
}
