import { describe, it, expect, beforeEach } from "vitest";
import { useExaminer } from "../lib/examinerStore";

describe("Examiner Payment Integration & Expiration Tests", () => {
  beforeEach(() => {
    localStorage.clear();
    useExaminer.setState({
      currentExaminer: null,
      currentOrganization: null,
      currentSubscription: null,
      organizations: [],
      subscriptions: [],
    });
  });

  it("grants 4 months subscription on successful examiner payment update", async () => {
    const store = useExaminer.getState();

    // Register test examiner
    const regRes = store.registerExaminer({
      name: "Test Chief",
      email: "chief@testschool.edu",
      pin: "123456",
      organizationName: "Test Academy",
      isSchoolSetup: true,
    });

    expect(regRes.success).toBe(true);
    const orgId = useExaminer.getState().currentOrganization!.id;

    // Simulate payment completion
    const paymentRef = "STRIPE_EXP_TEST_123";
    await useExaminer.getState().updateOrganizationSubscription(orgId, "term_standard", paymentRef, 4);

    const updatedOrg = useExaminer.getState().currentOrganization;
    const updatedSub = useExaminer.getState().currentSubscription;

    expect(updatedOrg?.subscriptionPlan).toBe("term_standard");
    expect(updatedOrg?.subscriptionStatus).toBe("active");
    expect(updatedSub?.status).toBe("active");

    const start = new Date(updatedOrg!.subscriptionStart!);
    const end = new Date(updatedOrg!.subscriptionEnd!);
    const diffMonths = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    expect(diffMonths).toBe(4);
  });

  it("detects expired subscription when current Date >= subscriptionEnd", async () => {
    const store = useExaminer.getState();

    store.registerExaminer({
      name: "Expired Chief",
      pin: "654321",
      organizationName: "Expired School",
      isSchoolSetup: true,
    });

    const orgId = useExaminer.getState().currentOrganization!.id;

    // Set an expired coverage period (in the past)
    const pastStart = new Date("2025-01-01T00:00:00Z").toISOString();
    const pastEnd = new Date("2025-05-01T00:00:00Z").toISOString();

    const existingOrg = useExaminer.getState().currentOrganization!;
    const expiredOrg = {
      ...existingOrg,
      subscriptionPlan: "term_standard" as const,
      subscriptionStatus: "active" as const,
      subscriptionStart: pastStart,
      subscriptionEnd: pastEnd,
    };

    const expiredSub = {
      id: "SUB-EXPIRED",
      organizationId: orgId,
      plan: "term_standard",
      amountUsd: 150,
      status: "active" as const,
      paymentRef: "PAST_REF",
      periodStart: pastStart,
      periodEnd: pastEnd,
      createdAt: pastStart,
    };

    useExaminer.setState((s) => ({
      organizations: s.organizations.map((o) => (o.id === orgId ? expiredOrg : o)),
      subscriptions: [expiredSub],
      currentOrganization: expiredOrg,
      currentSubscription: expiredSub,
    }));

    // Trigger store login to check expiration logic
    const currentUser = useExaminer.getState().currentExaminer!;
    store.loginExaminer(currentUser.examinerId, "654321");

    const checkedOrg = useExaminer.getState().currentOrganization;
    const checkedSub = useExaminer.getState().currentSubscription;

    expect(checkedOrg?.subscriptionStatus).toBe("expired");
    expect(checkedSub?.status).toBe("expired");
  });
});
