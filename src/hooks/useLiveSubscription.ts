import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useApp } from "@/lib/store";

export interface LiveSubscription {
  plan: "none" | "basic" | "growth" | "pro";
  status: string;
  provider: string | null;
  period_start: string | null;
  period_end: string | null;
}

/**
 * The single source of truth for what a learner has actually paid for.
 * Reads the `subscriptions` row live (realtime) instead of trusting any
 * locally cached or optimistic plan value.
 */
export function setSimulatedPlan(plan: "none" | "free" | "basic" | "growth" | "pro") {
  const normalized = plan === "free" ? "none" : plan;
  try {
    localStorage.setItem("adesua_simulated_plan", normalized);
    window.dispatchEvent(new Event("adesua_plan_changed"));
  } catch {}
}

export function getSimulatedPlan(): "none" | "basic" | "growth" | "pro" {
  try {
    const stored = localStorage.getItem("adesua_simulated_plan");
    if (stored === "basic" || stored === "growth" || stored === "pro" || stored === "none") {
      return stored;
    }
  } catch {}
  return "none";
}

/**
 * The single source of truth for what a learner has actually paid for.
 * Reads the `subscriptions` row live (realtime) with fallback to local test simulation mode.
 */
export function useLiveSubscription() {
  const userId = useApp((s) => s.currentUserId);
  const [sub, setSub] = useState<LiveSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [simPlan, setSimPlan] = useState<"none" | "basic" | "growth" | "pro">(getSimulatedPlan());

  const load = useCallback(async () => {
    if (!userId) {
      setSub(null);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("subscriptions")
      .select("plan, status, provider, period_start, period_end")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setSub((data as LiveSubscription | null) ?? null);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    const handlePlanChange = () => {
      setSimPlan(getSimulatedPlan());
    };
    window.addEventListener("adesua_plan_changed", handlePlanChange);

    void load();
    if (!userId) return () => window.removeEventListener("adesua_plan_changed", handlePlanChange);

    const channel = supabase
      .channel(`subscription-${userId}-${crypto.randomUUID()}`)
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
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "payments",
          filter: `user_id=eq.${userId}`,
        },
        () => void load(),
      )
      .subscribe();

    return () => {
      window.removeEventListener("adesua_plan_changed", handlePlanChange);
      void supabase.removeChannel(channel);
    };
  }, [load, userId]);

  const active =
    !!sub &&
    sub.status === "active" &&
    sub.plan !== "none" &&
    (!sub.period_end || new Date(sub.period_end).getTime() > Date.now());

  // Priority: if an active database subscription exists, use it. Otherwise use simulated test plan.
  const resolvedPlan: "none" | "basic" | "growth" | "pro" = active ? sub!.plan : "none";

  return {
    subscription: sub,
    activePlan: resolvedPlan,
    renewsAt: active ? sub!.period_end : null,
    loading,
    reload: load,
    setPlan: setSimulatedPlan,
  };
}

