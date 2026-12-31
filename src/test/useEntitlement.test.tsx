import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  activePlan: "none" as "none" | "basic" | "growth" | "pro",
  subscriptionLoading: false,
  testMode: false,
  testModeLoading: false,
}));

vi.mock("@/hooks/useLiveSubscription", () => ({
  useLiveSubscription: () => ({
    activePlan: mocks.activePlan,
    loading: mocks.subscriptionLoading,
    renewsAt: null,
  }),
}));

vi.mock("@/hooks/useLiveTestMode", () => ({
  useLiveTestMode: () => ({
    testMode: mocks.testMode,
    loading: mocks.testModeLoading,
  }),
}));

import { useEntitlement } from "@/hooks/useEntitlement";

describe("subscription gates use verified primary Test Mode", () => {
  beforeEach(() => {
    mocks.activePlan = "none";
    mocks.subscriptionLoading = false;
    mocks.testMode = false;
    mocks.testModeLoading = false;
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

  it("does not unlock paid features while the primary Test Mode flag is being verified", () => {
    mocks.testModeLoading = true;
    const { result } = renderHook(() => useEntitlement());

    expect(result.current.ready).toBe(false);
    expect(result.current.hasAccess("pro")).toBe(false);
  });
});
