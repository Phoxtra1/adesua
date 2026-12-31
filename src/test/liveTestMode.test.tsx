import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => {
  const query: any = {};
  query.select = vi.fn(() => query);
  query.maybeSingle = vi.fn();

  const channel: any = {};
  channel.on = vi.fn(() => channel);
  channel.subscribe = vi.fn(() => channel);

  return {
    query,
    channel,
    supabase: {
      from: vi.fn(() => query),
      channel: vi.fn(() => channel),
      removeChannel: vi.fn(),
    },
  };
});

vi.mock("@/integrations/supabase/client", () => ({ supabase: mocks.supabase }));

import { useLiveTestMode } from "@/hooks/useLiveTestMode";

describe("primary Test Mode entitlement source", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
});
