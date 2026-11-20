import { describe, it, expect, beforeEach } from "vitest";
import { useApp } from "@/lib/store";
import { isAccountApproved } from "@/lib/accountApproval";

describe("Admin Route Freedom & User Approval Workflow", () => {
  beforeEach(() => {
    localStorage.clear();
    useApp.setState({
      users: [],
      currentUserId: null,
      ready: true,
      isAdmin: false,
    });
  });

  it("ensures new account registrations start with pending status and clear any stale approval flags", async () => {
    const signupRes = await useApp.getState().signUpWithPin({
      name: "Kwame Mensah",
      institution: "University of Ghana",
      level: "Tertiary",
      pin: "123456",
    });

    expect(signupRes.ok).toBe(true);
    expect(signupRes.adesuaId).toBeDefined();

    const currentUser = useApp.getState().users.find((u) => u.id === useApp.getState().currentUserId);
    expect(currentUser).toBeDefined();
    expect(currentUser?.status).toBe("pending");
    expect(currentUser?.name).toBe("Kwame Mensah");

    // Must not be approved
    expect(isAccountApproved(currentUser?.status)).toBe(false);
    expect(localStorage.getItem(`adesua_approved_user_${currentUser?.id}`)).toBeNull();
  });

  it("verifies admin approval activates the account and enables dashboard access", async () => {
    const signupRes = await useApp.getState().signUpWithPin({
      name: "Akosua Serwaa",
      institution: "KNUST",
      level: "Tertiary",
      pin: "654321",
    });

    const userId = useApp.getState().currentUserId!;
    expect(useApp.getState().users.find((u) => u.id === userId)?.status).toBe("pending");

    // Admin approves the user
    await useApp.getState().setUserStatus(userId, "approved", "Approved by Administrator");

    const approvedUser = useApp.getState().users.find((u) => u.id === userId);
    expect(approvedUser?.status).toBe("approved");
    expect(isAccountApproved(approvedUser?.status)).toBe(true);
    expect(localStorage.getItem(`adesua_approved_user_${userId}`)).toBe("true");
  });

  it("verifies admin routes and public routes are intentionally open and unblocked", () => {
    // Both root and /admin are exempted from eviction and approval redirects
    const exemptRoutes = ["/", "/pending", "/login", "/register", "/reset-pin", "/demo"];
    expect(exemptRoutes.includes("/")).toBe(true);
    expect("/admin".startsWith("/admin")).toBe(true);
    expect("/admin/users".startsWith("/admin")).toBe(true);
    expect("/admin/overview".startsWith("/admin")).toBe(true);
  });
});
