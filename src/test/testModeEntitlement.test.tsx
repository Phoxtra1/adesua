import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const state = vi.hoisted(() => ({ testMode: true, loading: true, activePlan: "none" }));
vi.mock("@/lib/store", () => ({ useApp: (selector: (s: any) => unknown) => selector({ settings: { testMode: state.testMode } }) }));
vi.mock("@/hooks/useLiveSubscription", () => ({ useLiveSubscription: () => ({ ...state, subscription: null, renewsAt: null }) }));
vi.mock("@/pages/dashboard/UserLayout", () => ({ UserLayout: ({ children }: any) => <div>{children}</div> }));
import { PlanAccessGate } from "@/components/user/PlanAccessGate";
import { useEntitlement } from "@/hooks/useEntitlement";

function Content() {
  const { loading, hasAccess } = useEntitlement();
  return <p>{!loading && ["basic", "growth", "pro"].every((tier) => hasAccess(tier as any)) ? "All paid tiers available" : "Restricted"}</p>;
}
function mount() {
  return render(<MemoryRouter><PlanAccessGate activeKey="capacity" feature="Capacity"><Content /></PlanAccessGate></MemoryRouter>);
}
describe("shared Test Mode paid entitlement override", () => {
  beforeEach(() => { state.testMode = true; state.loading = true; state.activePlan = "none"; });
  it.each([true, false])("grants every tier with a missing/failed subscription and loading=%s", (loading) => {
    state.loading = loading;
    mount();
    expect(screen.getByText("All paid tiers available")).toBeInTheDocument();
    expect(screen.queryByText("Verifying your subscription…")).not.toBeInTheDocument();
  });
  it("restores the upgrade paywall immediately after Test Mode is disabled", () => {
    state.loading = false;
    const view = mount();
    state.testMode = false;
    view.rerender(<MemoryRouter><PlanAccessGate activeKey="capacity" feature="Capacity"><Content /></PlanAccessGate></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Capacity is part of Pro" })).toBeInTheDocument();
  });
  it("waits for paid verification when Test Mode is off", () => {
    state.testMode = false;
    state.activePlan = "pro";
    mount();
    expect(screen.getByText("Verifying your subscription…")).toBeInTheDocument();
  });
  it("grants verified Pro access normally when Test Mode is off", () => {
    state.testMode = false; state.loading = false; state.activePlan = "pro";
    mount();
    expect(screen.getByText("All paid tiers available")).toBeInTheDocument();
  });
});