import { useApp } from "@/lib/store";
import type { AdminMetrics } from "@/lib/store";

export const analyticsService = {
  getAdminMetrics(): AdminMetrics | null {
    const store = useApp.getState();
    return store.metrics;
  },

  getAnalyticsData() {
    const store = useApp.getState();
    const learners = store.users.filter((u) => u.accountType !== "admin");
    const levels = ["JHS", "SHS", "Tertiary", "Professional"];

    return {
      userGrowth: [
        { month: "Jan", users: Math.round(learners.length * 0.4) },
        { month: "Feb", users: Math.round(learners.length * 0.6) },
        { month: "Mar", users: Math.round(learners.length * 0.8) },
        { month: "Apr", users: learners.length },
      ],
      activeUsers: [
        { day: "Mon", active: Math.round(learners.length * 0.3) },
        { day: "Tue", active: Math.round(learners.length * 0.5) },
        { day: "Wed", active: Math.round(learners.length * 0.4) },
        { day: "Thu", active: Math.round(learners.length * 0.6) },
        { day: "Fri", active: Math.round(learners.length * 0.5) },
      ],
      byLevel: levels.map((l) => ({
        level: l,
        count: learners.filter((u) => u.level === l).length,
      })),
      readingActivity: [
        { week: "Wk 1", minutes: 120 },
        { week: "Wk 2", minutes: 240 },
        { week: "Wk 3", minutes: 180 },
        { week: "Wk 4", minutes: 310 },
      ]
    };
  }
};
