import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => {
  const query: any = {};
  query.select = vi.fn(() => query);
  query.maybeSingle = vi.fn();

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

  return { query, channels, supabase };
});

vi.mock("@/integrations/supabase/client", () => ({ supabase: mocks.supabase }));

import { useLiveTestMode } from "@/hooks/useLiveTestMode";

describe("primary Test Mode entitlement source", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.channels.length = 0;
  });

  it("reads Test Mode ON from the same primary settings record used by Career Center", async () => {
    mocks.query.maybeSingle.mockResolvedValue({ data: { test_mode: true }, error: null });

    const { result } = renderHook(() => useLiveTestMode());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mocks.supabase.from).toHaveBeenCalledWith("platform_settings");
    expect(mocks.query.select).toHaveBeenCalledWith("test_mode");
    expect(result.current.testMode).toBe(true);
  });

  it("keeps Test Mode OFF when the primary settings record says false", async () => {
    mocks.query.maybeSingle.mockResolvedValue({ data: { test_mode: false }, error: null });

    const { result } = renderHook(() => useLiveTestMode());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.testMode).toBe(false);
  });

  it("fails closed when primary settings cannot be verified", async () => {
    mocks.query.maybeSingle.mockResolvedValue({ data: null, error: new Error("settings unavailable") });

    const { result } = renderHook(() => useLiveTestMode());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.testMode).toBe(false);
  });

  it("creates distinct Realtime channels for simultaneous Test Mode consumers", async () => {
    mocks.query.maybeSingle.mockResolvedValue({ data: { test_mode: false }, error: null });

    const { result } = renderHook(() => [useLiveTestMode(), useLiveTestMode()]);

    await waitFor(() => expect(result.current.every((item) => !item.loading)).toBe(true));

    expect(mocks.supabase.channel).toHaveBeenCalledTimes(2);
    expect(mocks.channels[0]).not.toBe(mocks.channels[1]);
    expect(mocks.channels[0].name).not.toBe(mocks.channels[1].name);
    for (const channel of mocks.channels) {
      expect(channel.on).toHaveBeenCalledTimes(1);
      expect(channel.subscribe).toHaveBeenCalledTimes(1);
      expect(channel.on.mock.invocationCallOrder[0]).toBeLessThan(
        channel.subscribe.mock.invocationCallOrder[0],
      );
    }
  });
});
