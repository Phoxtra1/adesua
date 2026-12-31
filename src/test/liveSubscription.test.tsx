import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => {
  const query: any = {};
  query.select = vi.fn(() => query);
  query.eq = vi.fn(() => query);
  query.order = vi.fn(() => query);
  query.limit = vi.fn(() => query);
  query.maybeSingle = vi.fn();

  const channel: any = {};
  channel.on = vi.fn(() => channel);
  channel.subscribe = vi.fn(() => channel);

  const supabase = {
    from: vi.fn(() => query),
    channel: vi.fn(() => channel),
    removeChannel: vi.fn(),
  };

  return { query, channel, supabase };
});

vi.mock("@/integrations/supabase/client", () => ({ supabase: mocks.supabase }));
vi.mock("@/lib/store", () => ({
  useApp: (selector: (state: { currentUserId: string }) => unknown) =>
    selector({ currentUserId: "user-1" }),
}));

import { useLiveSubscription } from "@/hooks/useLiveSubscription";

describe("live subscription entitlement source", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("loads an active Pro subscription from the authenticated Supabase record", async () => {
    mocks.query.maybeSingle.mockResolvedValue({
      data: {
        plan: "pro",
        status: "active",
        provider: "paystack",
        period_start: new Date().toISOString(),
        period_end: new Date(Date.now() + 86400000).toISOString(),
      },
      error: null,
    });

    const { result } = renderHook(() => useLiveSubscription());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mocks.supabase.from).toHaveBeenCalledWith("subscriptions");
    expect(result.current.activePlan).toBe("pro");
    expect(result.current.subscription?.provider).toBe("paystack");
  });

  it("does not unlock Pro from a legacy browser-simulated value", async () => {
    localStorage.setItem("adesua_simulated_plan", "pro");
    mocks.query.maybeSingle.mockResolvedValue({ data: null, error: null });

    const { result } = renderHook(() => useLiveSubscription());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.activePlan).toBe("none");
  });

  it("does not unlock an expired or inactive Pro subscription", async () => {
    mocks.query.maybeSingle.mockResolvedValue({
      data: {
        plan: "pro",
        status: "active",
        provider: "stripe",
        period_start: new Date(Date.now() - 86400000 * 40).toISOString(),
        period_end: new Date(Date.now() - 1000).toISOString(),
      },
      error: null,
    });

    const { result } = renderHook(() => useLiveSubscription());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.activePlan).toBe("none");
  });

  it("does not unlock a Pro row that has no expiry date", async () => {
    mocks.query.maybeSingle.mockResolvedValue({
      data: {
        plan: "pro",
        status: "active",
        provider: "legacy",
        period_start: new Date(Date.now() - 86400000).toISOString(),
        period_end: null,
      },
      error: null,
    });

    const { result } = renderHook(() => useLiveSubscription());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.activePlan).toBe("none");
  });

  it("fails closed when the subscription service cannot be verified", async () => {
    mocks.query.maybeSingle.mockResolvedValue({
      data: null,
      error: new Error("subscription lookup unavailable"),
    });

    const { result } = renderHook(() => useLiveSubscription());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.activePlan).toBe("none");
  });
});
