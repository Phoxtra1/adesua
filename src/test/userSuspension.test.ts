import { describe, it, expect, beforeEach } from "vitest";
import { useApp } from "@/lib/store";
import type { User } from "@/lib/types";

describe("User Suspension Persistence", () => {
  const mockApprovedUser: User = {
    id: "user-suspend-001",
    adesuaId: "ADS-[#9999]",
    email: "suspendme@adesua.org",
    name: "Kwame Suspendee",
    institution: "Accra Academy",
    level: "SHS",
    accountType: "individual",
    status: "approved",
    createdAt: new Date().toISOString(),
    lastSeen: new Date().toISOString(),
    online: true,
    plan: "free",
    skills: [],
    goals: [],
    careerInterests: [],
    documents: [],
  };

  beforeEach(() => {
    localStorage.clear();
    useApp.setState({
      users: [mockApprovedUser],
      currentUserId: "user-suspend-001",
    });
  });

  it("persists account suspension and prevents refresh from reverting status to approved", async () => {
    const store = useApp.getState();

    // Set approval flag manually first
    localStorage.setItem("adesua_approved_user_user-suspend-001", "true");
    localStorage.setItem("adesua_approved_user_ADS-[#9999]", "true");

    // Suspend user
    await store.setUserStatus("user-suspend-001", "suspended", "Policy violation");

    // Verify local state
    const suspendedUser = useApp.getState().users.find((u) => u.id === "user-suspend-001");
    expect(suspendedUser?.status).toBe("suspended");

    // Verify approval flags removed
    expect(localStorage.getItem("adesua_approved_user_user-suspend-001")).toBeNull();
    expect(localStorage.getItem("adesua_approved_user_ADS-[#9999]")).toBeNull();

    // Trigger store refresh simulate re-merge with remote data
    await store.refresh();

    // Verify status remains suspended after refresh
    const reloadedUser = useApp.getState().users.find((u) => u.id === "user-suspend-001");
    expect(reloadedUser?.status).toBe("suspended");
  });
});
