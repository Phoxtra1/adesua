import { useCallback, useEffect, useState } from "react";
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
      window.removeEventListener("adesua_plan_changed", handlePlanChange);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [load, userId]);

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
    loading,
    reload: load,
  };
}
