import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  activePlan: "none" as "none" | "basic" | "growth" | "pro",
  subscriptionLoading: false,
  testMode: false,
}));

vi.mock("@/hooks/useLiveSubscription", () => ({
  useLiveSubscription: () => ({
    activePlan: mocks.activePlan,
    loading: mocks.subscriptionLoading,
    renewsAt: null,
  }),
}));

vi.mock("@/lib/store", () => ({
  useApp: (selector: (state: { settings: { testMode: boolean } }) => unknown) =>
    selector({ settings: { testMode: mocks.testMode } }),
}));

import { useEntitlement } from "@/hooks/useEntitlement";

describe("platform-wide subscription entitlement", () => {
  beforeEach(() => {
    mocks.activePlan = "none";
    mocks.subscriptionLoading = false;
    mocks.testMode = false;
  });

  it("blocks paid features when there is no active subscription and Test Mode is off", () => {
    const { result } = renderHook(() => useEntitlement());

    expect(result.current.ready).toBe(true);
    expect(result.current.hasAccess("pro")).toBe(false);
  });

  it("allows paid features when the existing subscription record meets the tier", () => {
    mocks.activePlan = "pro";
    const { result } = renderHook(() => useEntitlement());

    expect(result.current.hasAccess("pro")).toBe(true);
  });

  it("immediately marks entitlement ready and unlocks every tier through platform Test Mode", () => {
    mocks.testMode = true;
    mocks.subscriptionLoading = true;
    const { result } = renderHook(() => useEntitlement());

    expect(result.current.ready).toBe(true);
    expect(result.current.hasAccess("basic")).toBe(true);
    expect(result.current.hasAccess("growth")).toBe(true);
    expect(result.current.hasAccess("pro")).toBe(true);
  });

  it("waits for subscription verification before granting access when Test Mode is off", () => {
    mocks.subscriptionLoading = true;
    const { result } = renderHook(() => useEntitlement());

    expect(result.current.ready).toBe(false);
    expect(result.current.hasAccess("pro")).toBe(false);
  });
});
