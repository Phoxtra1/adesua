import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const mocks = vi.hoisted(() => ({
  activePlan: "none" as "none" | "basic" | "growth" | "pro",
  loading: false,
  testMode: false,
}));

vi.mock("@/lib/store", () => ({
  useApp: (selector: (state: any) => unknown) => selector({ settings: { testMode: mocks.testMode } }),
}));

vi.mock("@/hooks/useLiveSubscription", () => ({
  useLiveSubscription: () => ({
    activePlan: mocks.activePlan,
    loading: mocks.loading,
    renewsAt: null,
    subscription: null,
    reload: vi.fn(),
  }),
}));

vi.mock("@/pages/dashboard/UserLayout", () => ({
  UserLayout: ({ children }: { children: React.ReactNode }) => <div data-testid="user-layout">{children}</div>,
}));

import { CareerCenterSubscriptionGate } from "@/components/user/CareerCenterSubscriptionGate";

function renderGate() {
  return render(
    <MemoryRouter initialEntries={["/career-center"]}>
      <Routes>
        <Route
          path="/career-center"
          element={
            <CareerCenterSubscriptionGate>
              <p>Career Center unlocked</p>
            </CareerCenterSubscriptionGate>
          }
        />
        <Route path="/dashboard/subscription" element={<p>Subscription plans</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Career Center subscription-only access", () => {
  beforeEach(() => {
    mocks.activePlan = "none";
    mocks.loading = false;
    mocks.testMode = false;
  });

  it.each([true, false])("bypasses the Career Center paid gate in Test Mode when subscription loading is %s", (loading) => {
    mocks.testMode = true;
    mocks.loading = loading;
    renderGate();
    expect(screen.getByText("Career Center unlocked")).toBeInTheDocument();
    expect(screen.queryByText("Verifying your subscription…")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "View Subscription Plans" })).not.toBeInTheDocument();
  });

  it("shows the Pro paywall when there is no active subscription", () => {
    renderGate();

    expect(screen.getByRole("heading", { name: "Career Center is part of Pro" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View Subscription Plans" })).toBeInTheDocument();
    expect(screen.queryByText("Career Center unlocked")).not.toBeInTheDocument();
  });

  it("does not grant Career Center from Basic or Growth subscriptions", () => {
    mocks.activePlan = "growth";
    renderGate();

    expect(screen.getByRole("heading", { name: "Career Center is part of Pro" })).toBeInTheDocument();
    expect(screen.queryByText("Career Center unlocked")).not.toBeInTheDocument();
  });

  it("unlocks Career Center for an active Pro subscription", () => {
    mocks.activePlan = "pro";
    renderGate();

    expect(screen.getByText("Career Center unlocked")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Career Center is part of Pro" })).not.toBeInTheDocument();
  });

  it("does not show premium content while the subscription is being verified", () => {
    mocks.loading = true;
    renderGate();

    expect(screen.getByText("Verifying your subscription…")).toBeInTheDocument();
    expect(screen.queryByText("Career Center unlocked")).not.toBeInTheDocument();
  });

  it("opens subscription plans from the paywall", () => {
    renderGate();
    fireEvent.click(screen.getByRole("button", { name: "View Subscription Plans" }));

    expect(screen.getByText("Subscription plans")).toBeInTheDocument();
  });
});
