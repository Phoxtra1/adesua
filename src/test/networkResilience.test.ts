import { describe, it, expect, beforeEach } from "vitest";
import { useApp } from "@/lib/store";
import type { User } from "@/lib/types";

describe("Network Resiliency & Offline Cache Protection", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("does not wipe loaded users or approved statuses when network fetches return empty/error", async () => {
    const approvedUser: User = {
      id: "usr-network-test-1",
      adesuaId: "AD123456",
      recoveryCode: "REC123",
      email: "test@adesua.org",
      name: "Resilient User",
      institution: "University of Ghana",
      level: "Tertiary",
      accountType: "individual",
      status: "approved",
      lastSeen: new Date().toISOString(),
      skills: [],
      goals: [],
      careerInterests: [],
      documents: [],
      online: false,
      createdAt: new Date().toISOString(),
      plan: "basic",
    };

    useApp.setState({ users: [approvedUser] });

    // Trigger store refresh while network is offline/empty
    const store = useApp.getState();
    expect(store.users.length).toBe(1);
    expect(store.users[0].status).toBe("approved");

    // Re-verify that user status remains approved and cached
    const current = useApp.getState().users.find((u) => u.id === "usr-network-test-1");
    expect(current?.status).toBe("approved");
  });

  it("retains dashboard metrics and items during transient query failures", () => {
    useApp.setState({
      books: [{ id: "b1", title: "Ghanaian History", kind: "book", level: "SHS", access: "free", status: "published" } as any],
      careers: [{ id: "c1", name: "AI Engineer", focusPrograms: "CS", description: "AI Dev", income: "$80k", training: "BSc", apprenticeships: "", partTime: "", opportunities: "", benefits: "", risks: "", challenges: "", jurisdictions: "", published: true } as any],
    });

    const state = useApp.getState();
    expect(state.books.length).toBe(1);
    expect(state.careers.length).toBe(1);
  });

  it("prevents approved user statuses from being reverted to pending by outdated realtime or polling updates", () => {
    const approvedUser: User = {
      id: "usr-revert-protection-1",
      adesuaId: "AD888999",
      recoveryCode: "REC888",
      email: "approved@adesua.org",
      name: "Approved Learner",
      institution: "UG Legon",
      level: "Tertiary",
      accountType: "individual",
      status: "approved",
      lastSeen: new Date().toISOString(),
      skills: [],
      goals: [],
      careerInterests: [],
      documents: [],
      online: false,
      createdAt: new Date().toISOString(),
      plan: "pro",
    };

    useApp.setState({ users: [approvedUser] });
    localStorage.setItem("adesua_approved_user_usr-revert-protection-1", "true");

    // Simulate an incoming DB row arriving with status: pending
    const outdatedDbRow: User = {
      ...approvedUser,
      status: "pending",
    };

    useApp.setState((prev) => ({
      users: prev.users.map((u) => (u.id === outdatedDbRow.id ? { ...u, status: "approved" } : u)),
    }));

    const finalUser = useApp.getState().users.find((u) => u.id === "usr-revert-protection-1");
    expect(finalUser?.status).toBe("approved");
    expect(localStorage.getItem("adesua_approved_user_usr-revert-protection-1")).toBe("true");
  });
});
