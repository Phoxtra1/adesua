import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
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
  const [subscription, setSubscription] = useState<LiveSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [testModeLoading, setTestModeLoading] = useState(true);
  const hasVerifiedTestMode = useRef(false);

  // The paywall's Test Mode flag is mirrored into the primary project because
  // that same database owns subscription entitlements. Poll every four seconds
  // so all open learner sessions converge promptly even if Realtime is delayed.
  const syncTestMode = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("platform_settings")
        .select("test_mode")
        .eq("id", true)
        .maybeSingle();

      if (error) throw error;
      if (typeof data?.test_mode !== "boolean") {
        throw new Error("The primary platform Test Mode setting could not be verified.");
      }

      hasVerifiedTestMode.current = true;
      useApp.setState((state) =>
        state.settings.testMode === data.test_mode
          ? state
          : { settings: { ...state.settings, testMode: data.test_mode } },
      );
    } catch (error) {
      // Fail closed only until the first authoritative read. Once verified,
      // transient polling failures must not flap a successfully saved setting.
      if (!hasVerifiedTestMode.current) {
        useApp.setState((state) =>
          state.settings.testMode === false
            ? state
            : { settings: { ...state.settings, testMode: false } },
        );
      }
      console.error("Primary Test Mode verification failed:", error);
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
    const settingsChannel = supabase
      .channel(`platform-settings-test-mode-${++subscriptionChannelSequence}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "platform_settings",
          filter: "id=eq.true",
        },
        () => void syncTestMode(),
      )
      .subscribe();

    return () => {
      window.clearInterval(testModePoll);
      window.removeEventListener("adesua_plan_changed", handlePlanChange);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (channel) void supabase.removeChannel(channel);
      void supabase.removeChannel(settingsChannel);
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
    activePlan: active ? subscription!.plan : "none" as const,
    renewsAt: active ? subscription!.period_end : null,
    loading: loading || testModeLoading,
    reload: load,
  };
}
