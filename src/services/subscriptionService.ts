import { useApp } from "@/lib/store";
import type { User } from "@/lib/types";

export const subscriptionService = {
  getSubscriptionPlan(): User["plan"] {
    const store = useApp.getState();
    const current = store.currentUser();
    return current ? current.plan : "none";
  },

  async setPlan(plan: User["plan"]): Promise<void> {
    const store = useApp.getState();
    await store.setSubscription(plan);
  },

  hasAccess(need: "free" | "basic" | "growth" | "pro"): boolean {
    const store = useApp.getState();
    return store.hasAccess(need);
  }
};
