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

describe("Career Center uses the existing subscription entitlement and platform Test Mode", () => {
  beforeEach(() => {
    mocks.activePlan = "none";
    mocks.subscriptionLoading = false;
    mocks.testMode = false;
  });

  it("blocks Career Center when Test Mode is off and no active Pro plan exists", () => {
    const { result } = renderHook(() => useEntitlement());

    expect(result.current.ready).toBe(true);
    expect(result.current.testMode).toBe(false);
    expect(result.current.hasAccess("pro")).toBe(false);
  });

  it("bypasses all paid tiers only when the verified primary Test Mode flag is on", () => {
    mocks.testMode = true;
    const { result } = renderHook(() => useEntitlement());

    expect(result.current.hasAccess("basic")).toBe(true);
    expect(result.current.hasAccess("growth")).toBe(true);
    expect(result.current.hasAccess("pro")).toBe(true);
  });

});
