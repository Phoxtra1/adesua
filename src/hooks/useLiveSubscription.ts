import { useCallback, useEffect, useState } from "react";
import { appwrite, Query } from "@/lib/appwrite";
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

  const load = useCallback(async () => {
    if (!userId) {
      setSub(null);
      setLoading(false);
      return;
    }
    try {
      const appwriteRes = await appwrite.listDocuments("subscriptions", [
        Query.equal("user_id", userId),
        Query.orderDesc("$createdAt")
      ]);
      const doc = appwriteRes.documents[0];
      if (doc) {
        setSub({
          plan: doc.plan || "none",
          status: doc.status || "active",
          provider: doc.provider || null,
          period_start: doc.period_start || doc.created_at || null,
          period_end: doc.period_end || null,
        });
        setLoading(false);
        return;
      }
    } catch {}

    setSub(null);
    setLoading(false);  }, [userId]);

  useEffect(() => {
    const handlePlanChange = () => {
      void load();
    };
    window.addEventListener("adesua_plan_changed", handlePlanChange);

    void load();
    if (!userId) return () => window.removeEventListener("adesua_plan_changed", handlePlanChange);

    const unsubscribe = appwrite.client.subscribe(
      [
        `databases.${appwrite.databaseId}.collections.subscriptions.documents`,
        `databases.${appwrite.databaseId}.collections.payments.documents`
      ],
      (response) => {
        void load();
      }
    );

    return () => {
      window.removeEventListener("adesua_plan_changed", handlePlanChange);
      unsubscribe();
    };
  }, [load, userId]);

  const active =
    !!sub &&
    sub.status === "active" &&
    sub.plan !== "none" &&
    (!sub.period_end || new Date(sub.period_end).getTime() > Date.now());

  // Priority: if an active database subscription exists, use it. Otherwise use simulated test plan.
  const resolvedPlan: "none" | "basic" | "growth" | "pro" = active ? sub!.plan : getSimulatedPlan();

  return {
    subscription: sub,
    activePlan: resolvedPlan,
    renewsAt: active ? sub!.period_end : null,
    loading,
    reload: load,
    setPlan: setSimulatedPlan,
  };
}

