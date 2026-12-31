import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

const mocks = vi.hoisted(() => ({
  hasAccess: vi.fn(),
  ready: true,
}));

vi.mock("@/hooks/useEntitlement", () => ({
  useEntitlement: () => ({ hasAccess: mocks.hasAccess, ready: mocks.ready }),
}));

vi.mock("@/pages/dashboard/UserLayout", () => ({
  UserLayout: ({ children }: { children: React.ReactNode }) => <div data-testid="user-layout">{children}</div>,
}));

import { PlanAccessGate } from "@/components/user/PlanAccessGate";

function CurrentPath() {
  const location = useLocation();
  return <span data-testid="path">{location.pathname}</span>;
}

function renderGate(requiredTier: "basic" | "growth" | "pro" = "pro", feature = "Career Center") {
  return render(
    <MemoryRouter initialEntries={["/career-center"]}>
      <Routes>
        <Route path="/career-center" element={
          <PlanAccessGate
            activeKey={feature === "Career Center" ? "career-center" : "library"}
            feature={feature}
            requiredTier={requiredTier}
          >
            <p>Premium {feature} content</p>
          </PlanAccessGate>
        } />
        <Route path="/dashboard/subscription" element={<p>Subscription checkout</p>} />
      </Routes>
      <CurrentPath />
    </MemoryRouter>,
  );
}

describe("Pro plan route gate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.ready = true;
    mocks.hasAccess.mockImplementation((need: string) => need === "free");
  });

  it("shows a Pro upgrade paywall to non-Pro users", () => {
    renderGate();
    expect(screen.getByRole("heading", { name: "Career Center is part of Pro" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upgrade to Pro Plan" })).toBeInTheDocument();
    expect(screen.queryByText("Premium Career Center content")).not.toBeInTheDocument();
  });

  it("allows access when the entitlement check grants Pro (including Test Mode)", () => {
    mocks.hasAccess.mockReturnValue(true);
    renderGate();
    expect(screen.getByText("Premium Career Center content")).toBeInTheDocument();
  });

  it("sends a non-Pro user to the subscription checkout", () => {
    renderGate();
    fireEvent.click(screen.getByRole("button", { name: "Upgrade to Pro Plan" }));
    expect(screen.getByText("Subscription checkout")).toBeInTheDocument();
  });

  it("shows the Basic upgrade gate to learners without Basic access", () => {
    mocks.hasAccess.mockImplementation((need: string) => need === "free");
    renderGate("basic", "ICT MasterClass");
    expect(screen.getByRole("heading", { name: "ICT MasterClass is part of Basic" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upgrade to Basic Plan" })).toBeInTheDocument();
    expect(screen.queryByText("Premium ICT MasterClass content")).not.toBeInTheDocument();
  });

  it("grants ICT MasterClass to Basic subscribers", () => {
    mocks.hasAccess.mockImplementation((need: string) => need === "basic");
    renderGate("basic", "ICT MasterClass");
    expect(screen.getByText("Premium ICT MasterClass content")).toBeInTheDocument();
  });

  it("does not render premium content until the subscription check is ready", () => {
    mocks.ready = false;
    renderGate();
    expect(screen.getByText("Verifying your subscription…")).toBeInTheDocument();
    expect(screen.queryByText("Premium Career Center content")).not.toBeInTheDocument();
  });
});
