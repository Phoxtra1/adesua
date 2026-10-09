import { useApp } from "@/lib/store";
import type { UserActivityLog, User } from "@/lib/types";
import type { AdminMetrics } from "@/lib/store";

export interface AnalyticsEngagementMetrics {
  // Active Users (AU)
  activeUsers: {
    dau: number;
    wau: number;
    mau: number;
    dauMauRatio: number;
  };
  // Returning Users (RU)
  returningUsers: {
    count: number;
    ratePercent: number;
  };
  // New User Growth (NUG)
  newUserGrowth: {
    total: number;
    newLast7Days: number;
    newLast30Days: number;
    growthByMonth: Array<{ period: string; count: number }>;
  };
  // Session Activity (SA)
  sessionActivity: {
    totalSessionsLogged: number;
    recentSessions: UserActivityLog[];
    sessionsByDay: Array<{ date: string; count: number }>;
  };
  // Last Active Date (LAD)
  lastActiveDate: {
    activeToday: number;
    activeThisWeek: number;
    activeThisMonth: number;
    inactiveLongTerm: number;
    userActivityDates: Array<{
      userId: string;
      userName: string;
      userLevel: string;
      lastActive: string;
      daysAgo: number;
    }>;
  };
  // Materials Engagement (ME)
  materialsEngagement: {
    accessedCount: number;
    completedCount: number;
    completionRatePercent: number;
    topAccessedMaterials: Array<{ title: string; count: number }>;
  };
  // Career Milestones (CM)
  careerMilestones: {
    totalCompleted: number;
    capacityChallenges: number;
    assessmentsTaken: number;
    portfolioProjects: number;
    codePracticeExercises: number;
  };
  // User Retention (UR)
  userRetention: {
    day1Rate: number;
    day7Rate: number;
    day30Rate: number;
    cohorts: Array<{ cohort: string; registered: number; activeLater: number; retentionRate: number }>;
  };
  // Formula Engagement & Real-Time Frequent Users
  formulaEngagement: {
    totalAccesses: number;
    activeRealtimeCount: number;
    frequentUsers: Array<{
      userId: string;
      userName: string;
      userLevel: string;
      accessCount: number;
      lastAccessed: string;
      isRealtime: boolean;
    }>;
    topFormulas: Array<{ title: string; count: number }>;
  };
}

export const analyticsService = {
  getAdminMetrics(): AdminMetrics | null {
    const store = useApp.getState();
    return store.metrics;
  },

  getAnalyticsData(): AnalyticsEngagementMetrics {
    const store = useApp.getState();
    const learners: User[] = store.users.filter((u) => u.accountType !== "admin");
    const logs: UserActivityLog[] = store.userActivityLogs || [];
    const progressMap = store.progress || {};

    const nowMs = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const sevenDaysMs = 7 * oneDayMs;
    const thirtyDaysMs = 30 * oneDayMs;

    // 1. Active Users (AU)
    const isActiveWithin = (u: User, ms: number) => {
      if (!u.lastSeen) return false;
      const seenMs = new Date(u.lastSeen).getTime();
      return !isNaN(seenMs) && nowMs - seenMs <= ms;
    };

    const dau = learners.filter((u) => isActiveWithin(u, oneDayMs)).length;
    const wau = learners.filter((u) => isActiveWithin(u, sevenDaysMs)).length;
    const mau = learners.filter((u) => isActiveWithin(u, thirtyDaysMs)).length;
    const dauMauRatio = mau > 0 ? Math.round((dau / mau) * 100) : 0;

    // 2. Returning Users (RU)
    // A user is returning if they have activity on > 1 distinct calendar days or lastSeen > createdAt + 12h
    const userLogDates = new Map<string, Set<string>>();
    logs.forEach((log) => {
      if (!log.userId) return;
      if (!userLogDates.has(log.userId)) userLogDates.set(log.userId, new Set());
      const dateStr = log.timestamp ? log.timestamp.split("T")[0] : "";
      if (dateStr) userLogDates.get(log.userId)!.add(dateStr);
    });

    let returningCount = 0;
    learners.forEach((u) => {
      const distinctDays = userLogDates.get(u.id)?.size || 0;
      const createdMs = u.createdAt ? new Date(u.createdAt).getTime() : 0;
      const seenMs = u.lastSeen ? new Date(u.lastSeen).getTime() : 0;
      const revisitedLater = seenMs - createdMs > 12 * 60 * 60 * 1000;

      if (distinctDays > 1 || revisitedLater) {
        returningCount++;
      }
    });

    const returningRate = learners.length > 0 ? Math.round((returningCount / learners.length) * 100) : 0;

    // 3. New User Growth (NUG)
    const newLast7 = learners.filter((u) => {
      const created = u.createdAt ? new Date(u.createdAt).getTime() : 0;
      return nowMs - created <= sevenDaysMs;
    }).length;

    const newLast30 = learners.filter((u) => {
      const created = u.createdAt ? new Date(u.createdAt).getTime() : 0;
      return nowMs - created <= thirtyDaysMs;
    }).length;

    // Group growth by month
    const monthMap = new Map<string, number>();
    learners.forEach((u) => {
      if (!u.createdAt) return;
      const d = new Date(u.createdAt);
      if (isNaN(d.getTime())) return;
      const monthLabel = d.toLocaleString("en-US", { month: "short", year: "2-digit" });
      monthMap.set(monthLabel, (monthMap.get(monthLabel) || 0) + 1);
    });

    const growthByMonth = Array.from(monthMap.entries()).map(([period, count]) => ({ period, count }));

    // 4. Session Activity (SA)
    const sessionLogs = logs.filter((l) => l.type === "session");
    const sessionsByDayMap = new Map<string, number>();
    sessionLogs.forEach((l) => {
      const day = l.timestamp ? l.timestamp.split("T")[0] : "";
      if (day) sessionsByDayMap.set(day, (sessionsByDayMap.get(day) || 0) + 1);
    });

    const sessionsByDay = Array.from(sessionsByDayMap.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 14);

    // 5. Last Active Date (LAD)
    let activeToday = 0;
    let activeThisWeek = 0;
    let activeThisMonth = 0;
    let inactiveLongTerm = 0;

    const userActivityDates = learners
      .map((u) => {
        const seenMs = u.lastSeen ? new Date(u.lastSeen).getTime() : 0;
        const diffMs = isNaN(seenMs) || seenMs === 0 ? thirtyDaysMs * 2 : nowMs - seenMs;
        const daysAgo = Math.floor(diffMs / oneDayMs);

        if (diffMs <= oneDayMs) activeToday++;
        else if (diffMs <= sevenDaysMs) activeThisWeek++;
        else if (diffMs <= thirtyDaysMs) activeThisMonth++;
        else inactiveLongTerm++;

        return {
          userId: u.id,
          userName: u.name || "Learner",
          userLevel: u.level || "SHS",
          lastActive: u.lastSeen || u.createdAt || "N/A",
          daysAgo,
        };
      })
      .sort((a, b) => a.daysAgo - b.daysAgo);

    // 6. Materials Engagement (ME)
    const materialAccessLogs = logs.filter((l) => l.type === "material_access");
    const materialCompleteLogs = logs.filter((l) => l.type === "material_complete");

    let totalLessonsCompletedInProgress = 0;
    Object.values(progressMap).forEach((p) => {
      totalLessonsCompletedInProgress += p.completedLessons || 0;
    });

    const totalCompleted = materialCompleteLogs.length + totalLessonsCompletedInProgress;
    const accessedCount = Math.max(materialAccessLogs.length, totalCompleted);
    const completionRatePercent = accessedCount > 0 ? Math.min(100, Math.round((totalCompleted / accessedCount) * 100)) : 0;

    const materialCountMap = new Map<string, number>();
    materialAccessLogs.forEach((l) => {
      const name = l.action ? l.action.replace("Accessed Material: ", "") : "General Material";
      materialCountMap.set(name, (materialCountMap.get(name) || 0) + 1);
    });

    const topAccessedMaterials = Array.from(materialCountMap.entries())
      .map(([title, count]) => ({ title, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // 7. Career Milestones (CM)
    let totalCapacityBuilds = 0;
    let totalAssessmentsTaken = 0;
    let totalPortfolioProjects = 0;

    Object.values(progressMap).forEach((p) => {
      totalCapacityBuilds += p.capacityProgress?.submittedBuilds?.length || 0;
      totalAssessmentsTaken += p.assessments?.length || 0;
      totalPortfolioProjects += p.projects?.length || 0;
    });

    const codePracticeLogs = logs.filter((l) => l.type === "career_activity" && l.action.includes("Code Practice"));
    const codePracticeExercises = codePracticeLogs.length;

    const careerActivitiesLogs = logs.filter((l) => l.type === "career_activity");
    const totalCompletedMilestones =
      careerActivitiesLogs.length +
      totalCapacityBuilds +
      totalAssessmentsTaken +
      totalPortfolioProjects +
      codePracticeExercises;

    // 8. User Retention (UR)
    let d1Retained = 0;
    let d7Retained = 0;
    let d30Retained = 0;

    learners.forEach((u) => {
      const createdMs = u.createdAt ? new Date(u.createdAt).getTime() : 0;
      const seenMs = u.lastSeen ? new Date(u.lastSeen).getTime() : 0;
      if (!createdMs || !seenMs) return;

      const diff = seenMs - createdMs;
      if (diff >= oneDayMs) d1Retained++;
      if (diff >= sevenDaysMs) d7Retained++;
      if (diff >= thirtyDaysMs) d30Retained++;
    });

    const day1Rate = learners.length > 0 ? Math.round((d1Retained / learners.length) * 100) : 0;
    const day7Rate = learners.length > 0 ? Math.round((d7Retained / learners.length) * 100) : 0;
    const day30Rate = learners.length > 0 ? Math.round((d30Retained / learners.length) * 100) : 0;

    // Cohorts by creation date
    const cohorts = [
      {
        cohort: "Recent Registrations (<7d)",
        registered: newLast7,
        activeLater: learners.filter((u) => nowMs - new Date(u.createdAt).getTime() <= sevenDaysMs && isActiveWithin(u, oneDayMs)).length,
        retentionRate: newLast7 > 0 ? Math.round((learners.filter((u) => nowMs - new Date(u.createdAt).getTime() <= sevenDaysMs && isActiveWithin(u, oneDayMs)).length / newLast7) * 100) : 0,
      },
      {
        cohort: "Active Base (<30d)",
        registered: newLast30,
        activeLater: learners.filter((u) => nowMs - new Date(u.createdAt).getTime() <= thirtyDaysMs && isActiveWithin(u, sevenDaysMs)).length,
        retentionRate: newLast30 > 0 ? Math.round((learners.filter((u) => nowMs - new Date(u.createdAt).getTime() <= thirtyDaysMs && isActiveWithin(u, sevenDaysMs)).length / newLast30) * 100) : 0,
      },
    ];

    // 9. Formula Engagement & Real-Time Frequent Users
    const formulaLogs = logs.filter(
      (l) =>
        l.type === "formula_access" ||
        (l.action && l.action.toLowerCase().includes("formula")) ||
        (l.details && l.details.toLowerCase().includes("formula"))
    );

    const userFormulaMap = new Map<string, { count: number; lastAccessed: string; name: string; level: string }>();
    const formulaTitleMap = new Map<string, number>();

    formulaLogs.forEach((l) => {
      if (l.userId) {
        const existing = userFormulaMap.get(l.userId) || {
          count: 0,
          lastAccessed: l.timestamp || new Date().toISOString(),
          name: l.userName || "Learner",
          level: l.userLevel || "SHS",
        };
        existing.count += 1;
        if (l.timestamp && new Date(l.timestamp).getTime() > new Date(existing.lastAccessed).getTime()) {
          existing.lastAccessed = l.timestamp;
        }
        userFormulaMap.set(l.userId, existing);
      }

      if (l.details && l.details.includes("Active formula: ")) {
        const title = l.details.replace("Active formula: ", "").trim();
        formulaTitleMap.set(title, (formulaTitleMap.get(title) || 0) + 1);
      } else if (l.action && l.action.includes("Accessed Formula:")) {
        const title = l.action.replace("Accessed Formula:", "").trim();
        formulaTitleMap.set(title, (formulaTitleMap.get(title) || 0) + 1);
      }
    });

    const frequentFormulaUsers = Array.from(userFormulaMap.entries())
      .map(([userId, data]) => {
        const lastMs = new Date(data.lastAccessed).getTime();
        const diffMs = isNaN(lastMs) ? oneDayMs * 2 : nowMs - lastMs;
        return {
          userId,
          userName: data.name,
          userLevel: data.level,
          accessCount: data.count,
          lastAccessed: data.lastAccessed,
          isRealtime: diffMs <= oneDayMs,
        };
      })
      .sort((a, b) => b.accessCount - a.accessCount);

    const activeRealtimeFormulaUsers = frequentFormulaUsers.filter((u) => u.isRealtime).length;

    const topFormulas = Array.from(formulaTitleMap.entries())
      .map(([title, count]) => ({ title, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      activeUsers: {
        dau,
        wau,
        mau,
        dauMauRatio,
      },
      returningUsers: {
        count: returningCount,
        ratePercent: returningRate,
      },
      newUserGrowth: {
        total: learners.length,
        newLast7Days: newLast7,
        newLast30Days: newLast30,
        growthByMonth,
      },
      sessionActivity: {
        totalSessionsLogged: sessionLogs.length,
        recentSessions: sessionLogs.slice(0, 10),
        sessionsByDay,
      },
      lastActiveDate: {
        activeToday,
        activeThisWeek,
        activeThisMonth,
        inactiveLongTerm,
        userActivityDates,
      },
      materialsEngagement: {
        accessedCount,
        completedCount: totalCompleted,
        completionRatePercent,
        topAccessedMaterials,
      },
      careerMilestones: {
        totalCompleted: totalCompletedMilestones,
        capacityChallenges: totalCapacityBuilds,
        assessmentsTaken: totalAssessmentsTaken,
        portfolioProjects: totalPortfolioProjects,
        codePracticeExercises,
      },
      userRetention: {
        day1Rate,
        day7Rate,
        day30Rate,
        cohorts,
      },
      formulaEngagement: {
        totalAccesses: formulaLogs.length,
        activeRealtimeCount: activeRealtimeFormulaUsers,
        frequentUsers: frequentFormulaUsers,
        topFormulas,
      },
    };
  },

  generateTractionReport() {
    const data = this.getAnalyticsData();
    const metrics = this.getAdminMetrics();

    return {
      title: "Adesua Platform User Traction & Engagement Report",
      generatedAt: new Date().toISOString(),
      summary: {
        totalRegisteredLearners: data.newUserGrowth.total,
        newLearners7Days: data.newUserGrowth.newLast7Days,
        dailyActiveUsers_AU: data.activeUsers.dau,
        weeklyActiveUsers_AU: data.activeUsers.wau,
        monthlyActiveUsers_AU: data.activeUsers.mau,
        returningUsers_RU: data.returningUsers.count,
        returningRate_RU: `${data.returningUsers.ratePercent}%`,
        day1Retention_UR: `${data.userRetention.day1Rate}%`,
        day7Retention_UR: `${data.userRetention.day7Rate}%`,
        day30Retention_UR: `${data.userRetention.day30Rate}%`,
        totalSessionActivity_SA: data.sessionActivity.totalSessionsLogged,
        materialsCompleted_ME: data.materialsEngagement.completedCount,
        careerMilestones_CM: data.careerMilestones.totalCompleted,
        formulaAccesses_FE: data.formulaEngagement.totalAccesses,
        realtimeFormulaUsers_FE: data.formulaEngagement.activeRealtimeCount,
        publishedCatalogCount: (metrics?.books_published || 0) + (metrics?.careers_published || 0) + (metrics?.scholarships_published || 0),
      },
      metricsBreakdown: data,
    };
  },
};
