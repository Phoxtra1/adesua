import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => {
  const query: any = {};
  query.select = vi.fn(() => query);
  query.eq = vi.fn(() => query);
  query.order = vi.fn(() => query);
  query.limit = vi.fn(() => query);
  query.maybeSingle = vi.fn();

  const legacySettingsQuery: any = {};
  legacySettingsQuery.select = vi.fn(() => legacySettingsQuery);
  legacySettingsQuery.eq = vi.fn(() => legacySettingsQuery);
  legacySettingsQuery.maybeSingle = vi.fn().mockResolvedValue({
    data: { test_mode: false },
    error: null,
  });
  const legacySupabase = { from: vi.fn(() => legacySettingsQuery) };
  const storeState: any = { currentUserId: "user-1", settings: { testMode: false } };
  const setStoreState = vi.fn((update: any) => {
    const next = typeof update === "function" ? update(storeState) : update;
    Object.assign(storeState, next);
  });

  const channels: any[] = [];
  const supabase = {
    from: vi.fn(() => query),
    channel: vi.fn((name: string) => {
      const channel: any = { name };
      channel.on = vi.fn(() => channel);
      channel.subscribe = vi.fn(() => channel);
      channels.push(channel);
      return channel;
    }),
    removeChannel: vi.fn(),
  };

  return { query, legacySettingsQuery, legacySupabase, storeState, setStoreState, channels, supabase };
});

vi.mock("@/integrations/supabase/client", () => ({ supabase: mocks.supabase }));
vi.mock("@/integrations/supabase/legacyClient", () => ({ legacySupabase: mocks.legacySupabase }));
vi.mock("@/lib/store", () => ({
  useApp: Object.assign(
    (selector: (state: { currentUserId: string; settings: { testMode: boolean } }) => unknown) =>
      selector(mocks.storeState),
    { setState: mocks.setStoreState },
  ),
}));

import { useLiveSubscription } from "@/hooks/useLiveSubscription";

describe("live subscription entitlement source", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.channels.length = 0;
    mocks.legacySettingsQuery.maybeSingle.mockResolvedValue({ data: { test_mode: false }, error: null });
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
    expect(mocks.legacySupabase.from).toHaveBeenCalledWith("platform_settings");
    expect(mocks.legacySettingsQuery.select).toHaveBeenCalledWith("test_mode");
    expect(result.current.activePlan).toBe("pro");
    expect(result.current.subscription?.provider).toBe("paystack");
  });

  it("reads Test Mode from the original legacy Supabase settings record", async () => {
    mocks.query.maybeSingle.mockResolvedValue({ data: null, error: null });
    mocks.legacySettingsQuery.maybeSingle.mockResolvedValue({
      data: { test_mode: true },
      error: null,
    });

    const { result } = renderHook(() => useLiveSubscription());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mocks.legacySupabase.from).toHaveBeenCalledWith("platform_settings");
    expect(mocks.legacySettingsQuery.select).toHaveBeenCalledWith("test_mode");
    expect(mocks.storeState.settings.testMode).toBe(true);
    expect(mocks.supabase.from).not.toHaveBeenCalledWith("platform_settings");
  });

  it("does not treat a stale test subscription as paid access when legacy Test Mode is off", async () => {
    mocks.query.maybeSingle.mockResolvedValue({
      data: {
        plan: "pro",
        status: "active",
        provider: "test_mode",
        period_start: new Date().toISOString(),
        period_end: new Date(Date.now() + 86400000 * 20).toISOString(),
      },
      error: null,
    });
    mocks.legacySettingsQuery.maybeSingle.mockResolvedValue({
      data: { test_mode: false },
      error: null,
    });

    const { result } = renderHook(() => useLiveSubscription());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.activePlan).toBe("none");
  });

  it("allows temporary test subscriptions while legacy Test Mode is on", async () => {
    mocks.query.maybeSingle.mockResolvedValue({
      data: {
        plan: "pro",
        status: "active",
        provider: "test_mode",
        period_start: new Date().toISOString(),
        period_end: new Date(Date.now() + 86400000 * 20).toISOString(),
      },
      error: null,
    });
    mocks.legacySettingsQuery.maybeSingle.mockResolvedValue({
      data: { test_mode: true },
      error: null,
    });

    const { result } = renderHook(() => useLiveSubscription());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.activePlan).toBe("pro");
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

  it("creates distinct Realtime channels when multiple dashboard components use the hook", async () => {
    mocks.query.maybeSingle.mockResolvedValue({ data: null, error: null });

    const { result } = renderHook(() => [useLiveSubscription(), useLiveSubscription()]);

    await waitFor(() => expect(result.current.every((item) => !item.loading)).toBe(true));

    expect(mocks.supabase.channel).toHaveBeenCalledTimes(2);
    expect(new Set(mocks.channels.map((channel) => channel.name)).size).toBe(2);
    expect(mocks.channels.filter((channel) => channel.name.startsWith("subscriptions-"))).toHaveLength(2);
    for (const channel of mocks.channels) {
      expect(channel.on).toHaveBeenCalledTimes(1);
      expect(channel.subscribe).toHaveBeenCalledTimes(1);
      expect(channel.on.mock.invocationCallOrder[0]).toBeLessThan(
        channel.subscribe.mock.invocationCallOrder[0],
      );
    }
  });
});
