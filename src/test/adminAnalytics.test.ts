import { describe, it, expect, beforeEach } from "vitest";
import { useApp } from "@/lib/store";
import { analyticsService } from "@/services/analyticsService";

describe("Admin Real User Analytics & Engagement Tracking Test Suite", () => {
  beforeEach(() => {
    localStorage.clear();
    useApp.setState({
      users: [
        {
          id: "learner-1",
          adesuaId: "ADS-1001",
          email: "learner1@adesua.org",
          name: "Kwame Mensah",
          institution: "Accra Academy",
          level: "SHS",
          accountType: "individual",
          status: "approved",
          createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
          lastSeen: new Date().toISOString(),
          online: true,
          plan: "basic",
          documents: [],
          skills: ["Python"],
          goals: ["Software Engineer"],
          careerInterests: ["Tech"],
        },
        {
          id: "learner-2",
          adesuaId: "ADS-1002",
          email: "learner2@adesua.org",
          name: "Abena Osei",
          institution: "Wesley Girls",
          level: "SHS",
          accountType: "individual",
          status: "approved",
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          lastSeen: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          online: false,
          plan: "free",
          documents: [],
          skills: ["Design"],
          goals: ["UI/UX Designer"],
          careerInterests: ["Design"],
        },
      ],
      userActivityLogs: [],
      progress: {
        "learner-1": {
          reading: { "ict-foundation-jhs": 100 },
          streak: 3,
          completedLessons: 5,
          achievements: ["First Completion"],
          assessments: [
            {
              section: "Multi-Stage Profile",
              score: 55,
              total: 60,
              completedAt: new Date().toISOString(),
            },
          ],
          answers: {},
          capacityProgress: {
            completedStages: ["think", "analyze"],
            completedChallenges: ["water-shortage"],
            challengeStepAnswers: {},
            submittedBuilds: [
              {
                id: "build-1",
                challengeId: "water-shortage",
                challengeTitle: "Water Shortage Challenge",
                outputTitle: "School Rainwater System Proposal",
                outputType: "Community Solution Proposal",
                summary: "Construct rainwater storage and filtration system.",
                solutionProposal: "{}",
                completedAt: new Date().toISOString(),
                evaluationScore: 92,
              },
            ],
          },
          projects: [
            {
              id: "proj-1",
              title: "Community Solar Dryer Prototype",
              description: "Designed low-cost solar dryer for cassava farmers.",
              kind: "tvet",
              createdAt: new Date().toISOString(),
            },
          ],
        },
      },
    });
  });

  it("Step 1: recordUserActivity appends timestamped logs and updates user lastSeen timestamp", async () => {
    const store = useApp.getState();
    await store.recordUserActivity({
      userId: "learner-1",
      type: "session",
      action: "User Session Login",
      details: "Logged in via Adesua ID (ADS-1001)",
    });

    const updatedLogs = useApp.getState().userActivityLogs;
    expect(updatedLogs.length).toBe(1);
    expect(updatedLogs[0].userId).toBe("learner-1");
    expect(updatedLogs[0].userName).toBe("Kwame Mensah");
    expect(updatedLogs[0].type).toBe("session");
    expect(updatedLogs[0].action).toBe("User Session Login");
    expect(updatedLogs[0].timestamp).toBeDefined();

    const learner = useApp.getState().users.find((u) => u.id === "learner-1");
    expect(learner?.online).toBe(true);
    expect(learner?.lastSeen).toBe(updatedLogs[0].timestamp);
  });

  it("Step 2: analyticsService calculates all 8 engagement metrics with short names (AU, RU, NUG, SA, LAD, ME, CM, UR)", async () => {
    const store = useApp.getState();

    // Add session, material, and career activity logs
    await store.recordUserActivity({
      userId: "learner-1",
      type: "session",
      action: "Active Dashboard Session",
    });
    await store.recordUserActivity({
      userId: "learner-1",
      type: "material_access",
      action: "Accessed Material: ICT Fundamentals",
      itemId: "ict-foundation-jhs",
    });
    await store.recordUserActivity({
      userId: "learner-1",
      type: "career_activity",
      action: "Completed Capacity Challenge: Water Shortage",
      itemId: "water-shortage",
    });

    const data = analyticsService.getAnalyticsData();

    // 1. AU: Active Users
    expect(data.activeUsers.dau).toBeGreaterThanOrEqual(1);
    expect(data.activeUsers.wau).toBeGreaterThanOrEqual(1);

    // 2. RU: Returning Users
    expect(data.returningUsers).toBeDefined();

    // 3. NUG: New User Growth
    expect(data.newUserGrowth.total).toBe(2);
    expect(data.newUserGrowth.newLast7Days).toBe(1);

    // 4. SA: Session Activity
    expect(data.sessionActivity.totalSessionsLogged).toBe(1);

    // 5. LAD: Last Active Date
    expect(data.lastActiveDate.userActivityDates.length).toBe(2);

    // 6. ME: Materials Engagement
    expect(data.materialsEngagement.accessedCount).toBeGreaterThanOrEqual(1);

    // 7. CM: Career Milestones
    expect(data.careerMilestones.totalCompleted).toBeGreaterThanOrEqual(2);
    expect(data.careerMilestones.capacityChallenges).toBe(1);
    expect(data.careerMilestones.portfolioProjects).toBe(1);

    // 8. UR: User Retention
    expect(data.userRetention.day1Rate).toBeDefined();
    expect(data.userRetention.cohorts.length).toBeGreaterThan(0);
  });

  it("Step 3: analyticsService generates a complete Traction Report for future traction reporting", () => {
    const report = analyticsService.generateTractionReport();

    expect(report.title).toBe("Adesua Platform User Traction & Engagement Report");
    expect(report.generatedAt).toBeDefined();
    expect(report.summary.totalRegisteredLearners).toBe(2);
    expect(report.summary.dailyActiveUsers_AU).toBeGreaterThanOrEqual(1);
    expect(report.summary.materialsCompleted_ME).toBeGreaterThanOrEqual(1);
    expect(report.summary.careerMilestones_CM).toBeGreaterThanOrEqual(2);
    expect(report.metricsBreakdown.activeUsers).toBeDefined();
  });
});
