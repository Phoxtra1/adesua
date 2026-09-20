import { describe, it, expect, beforeEach } from "vitest";
import { useExaminer } from "@/lib/examinerStore";
import { useApp } from "@/lib/store";

describe("Examiner Subsystem & Admin Management Tests", () => {
  beforeEach(() => {
    localStorage.clear();
    useExaminer.setState({
      systemEnabled: false,
      currentExaminer: null,
      currentOrganization: null,
      users: [
        {
          id: "EXM-101",
          name: "Dr. Kofi Mensah",
          email: "kofi.mensah@exam.gh",
          role: "chief_examiner",
          status: "active",
          examinerId: "EX-101",
          pin: "1234",
          pinHash: "1234",
          recoveryCode: "REC-0001",
          organizationId: "ORG-001",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      organizations: [
        {
          id: "ORG-001",
          name: "Ghana Education Service Center",
          code: "GES-ACCRA",
          country: "Ghana",
          chiefExaminerId: "EXM-101",
          subscriptionPlan: "term_standard",
          subscriptionStatus: "active",
          status: "active",
          plan: "pro",
          licenseSeats: 50,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      subscriptions: [],
      examinations: [],
      scripts: [],
      auditLogs: [],
    });
  });

  it("toggles systemEnabled state correctly for Go-Live activation", () => {
    expect(useExaminer.getState().systemEnabled).toBe(false);

    useExaminer.getState().setSystemEnabled(true);
    expect(useExaminer.getState().systemEnabled).toBe(true);
  });

  it("handles examiner registration and authentication flow", () => {
    const reg = useExaminer.getState().registerExaminer({
      name: "Akosua Addo",
      email: "akosua@school.edu.gh",
      pin: "123456",
      organizationName: "Achimota School",
      isSchoolSetup: true,
    });

    expect(reg.success).toBe(true);
    expect(reg.user).toBeDefined();
    expect(reg.user?.role).toBe("chief_examiner");

    // Verify alphanumeric format for Examiner ID, Recovery Code, and Org ID
    expect(reg.user?.examinerId).toMatch(/^AS-[A-Z0-9]{3}-[A-Z0-9]{4}$/);
    expect(reg.user?.recoveryCode).toMatch(/^RC-[A-Z0-9]{3}-[A-Z0-9]{4}$/);
    expect(reg.user?.organizationId).toMatch(/^ORG-[A-Z0-9]{3}-[A-Z0-9]{4}$/);

    // Login with new examiner using exact ID
    const loginExact = useExaminer.getState().loginExaminer(reg.user!.examinerId, "123456");
    expect(loginExact.success).toBe(true);
    expect(useExaminer.getState().currentExaminer?.id).toBe(reg.user!.id);
  });

  it("authenticates correctly with space, hyphen, and casing variations in Examiner ID", () => {
    const reg = useExaminer.getState().registerExaminer({
      name: "Kwame Nkrumah",
      email: "kwame@school.edu.gh",
      pin: "654321",
      organizationName: "Flagstaff House",
      isSchoolSetup: true,
    });

    expect(reg.success).toBe(true);
    const rawId = reg.user!.examinerId; // e.g. AS-X9K-3M8P
    const idParts = rawId.split("-");

    // Test with spaces around hyphens (e.g. "AS - X9K - 3M8P")
    const loginSpaced = useExaminer
      .getState()
      .loginExaminer(`${idParts[0]} - ${idParts[1]} - ${idParts[2]}`, "654321");
    expect(loginSpaced.success).toBe(true);

    // Test lowercase without hyphen (e.g. "asx9k3m8")
    const loginLowerNoHyphen = useExaminer.getState().loginExaminer(rawId.toLowerCase().replace(/-/g, ""), "654321");
    expect(loginLowerNoHyphen.success).toBe(true);

    // Test with extra leading and trailing whitespace
    const loginExtraWhitespace = useExaminer.getState().loginExaminer(`   ${idParts[0]}   -   ${idParts[1]}   -   ${idParts[2]}   `, "654321");
    expect(loginExtraWhitespace.success).toBe(true);
  });

  it("persists registered accounts and login sessions to localStorage", () => {
    const reg = useExaminer.getState().registerExaminer({
      name: "Esi Mansa",
      email: "esi@school.edu.gh",
      pin: "112233",
      organizationName: "Holy Child School",
      isSchoolSetup: true,
    });
    expect(reg.success).toBe(true);

    // Verify localStorage has stored users
    const storedUsersRaw = localStorage.getItem("adesua_examiner_users");
    expect(storedUsersRaw).not.toBeNull();
    const storedUsers = JSON.parse(storedUsersRaw!);
    expect(storedUsers.some((u: any) => u.examinerId === reg.user!.examinerId)).toBe(true);
  });

  it("suspends and restores examiner account access", () => {
    const store = useExaminer.getState();
    const targetId = "EXM-101";

    // Suspend
    useExaminer.setState({
      users: store.users.map((u) => (u.id === targetId ? { ...u, status: "suspended" } : u)),
    });
    expect(useExaminer.getState().users.find((u) => u.id === targetId)?.status).toBe("suspended");

    // Restore
    useExaminer.setState({
      users: useExaminer.getState().users.map((u) => (u.id === targetId ? { ...u, status: "active" } : u)),
    });
    expect(useExaminer.getState().users.find((u) => u.id === targetId)?.status).toBe("active");
  });

  it("updates subscriber organization license seats and plan tier", () => {
    const orgId = "ORG-001";
    useExaminer.setState({
      organizations: useExaminer.getState().organizations.map((o) =>
        o.id === orgId ? { ...o, plan: "enterprise", licenseSeats: 150 } : o
      ),
    });

    const updated = useExaminer.getState().organizations.find((o) => o.id === orgId);
    expect(updated?.plan).toBe("enterprise");
    expect(updated?.licenseSeats).toBe(150);
  });

  it("distinguishes Subscribed Institutional Accounts from invited supportive staff", () => {
    const users = useExaminer.getState().users;
    const orgs = useExaminer.getState().organizations;

    // Filter institutional accounts (Chief Examiners / Account Holders)
    const subscriberAccounts = users.filter((u) => {
      const isSupportiveStaff =
        u.role === "scanner_operator" ||
        u.role === "moderator" ||
        u.role === "marker" ||
        u.role === "results_officer" ||
        u.role === "senior_examiner" ||
        (u.role === "examiner" && !orgs.some((o) => o.chiefExaminerId === u.examinerId || o.chiefExaminerId === u.id));
      return !isSupportiveStaff;
    });

    // Scanner operators and markers must be excluded
    expect(subscriberAccounts.some((u) => u.role === "scanner_operator")).toBe(false);
    expect(subscriberAccounts.some((u) => u.role === "examiner" && u.id === "usr-ex-102")).toBe(false);
    // Chief Examiners must be included
    expect(subscriberAccounts.some((u) => u.role === "chief_examiner")).toBe(true);
  });
});
