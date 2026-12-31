import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  activePlan: "none" as "none" | "basic" | "growth" | "pro",
  subscriptionLoading: false,
}));

vi.mock("@/hooks/useLiveSubscription", () => ({
  useLiveSubscription: () => ({
    activePlan: mocks.activePlan,
    loading: mocks.subscriptionLoading,
    renewsAt: null,
  }),
}));

import { useEntitlement } from "@/hooks/useEntitlement";

describe("Career Center uses the existing subscription entitlement", () => {
  beforeEach(() => {
    mocks.activePlan = "none";
    mocks.subscriptionLoading = false;
  });

  it("blocks Career Center when there is no active Pro subscription", () => {
    const { result } = renderHook(() => useEntitlement());

    expect(result.current.ready).toBe(true);
    expect(result.current.hasAccess("pro")).toBe(false);
  });

  it("allows Career Center when the existing subscription record is Pro", () => {
    mocks.activePlan = "pro";
    const { result } = renderHook(() => useEntitlement());

    expect(result.current.hasAccess("pro")).toBe(true);
  });

  it("waits for subscription verification before granting access", () => {
    mocks.subscriptionLoading = true;
    const { result } = renderHook(() => useEntitlement());

    expect(result.current.ready).toBe(false);
    expect(result.current.hasAccess("pro")).toBe(false);
  });
});
