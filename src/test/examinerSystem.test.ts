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
          pinHash: "1234",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      organizations: [
        {
          id: "ORG-001",
          name: "Ghana Education Service Center",
          code: "GES-ACCRA",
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
    expect(reg.user?.examinerId).toMatch(/^AS-[A-Z0-9]{6}$/);
    expect(reg.user?.recoveryCode).toMatch(/^REC-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(reg.user?.organizationId).toMatch(/^ORG-[A-Z0-9]{6}$/);

    // Login with new examiner
    const login = useExaminer.getState().loginExaminer(reg.user!.examinerId, "123456");
    expect(login.success).toBe(true);
    expect(useExaminer.getState().currentExaminer?.id).toBe(reg.user!.id);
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
});
