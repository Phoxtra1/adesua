import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useEntitlement } from "@/hooks/useEntitlement";
import { useApp } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";

// Mock Supabase client
vi.mock("@/integrations/supabase/client", () => {
  let postgresCallback: (() => void) | null = null;

  return {
    supabase: {
      from: vi.fn(),
      channel: vi.fn(() => ({
        on: vi.fn().mockImplementation((event, filter, cb) => {
          postgresCallback = cb;
          return {
            on: vi.fn().mockImplementation((e2, f2, cb2) => {
              return {
                subscribe: vi.fn(),
              };
            }),
            subscribe: vi.fn(),
          };
        }),
      })),
      removeChannel: vi.fn(),
      __triggerRealtimeUpdate: () => {
        if (postgresCallback) postgresCallback();
      },
    },
  };
});

vi.mock("@/lib/pricing", async (importOriginal) => {
  const actual = await importOriginal<any>();
  return {
    ...actual,
    PAYWALL_ACTIVE: true,
  };
});

describe("paystackEntitlement timing and verification", () => {
  const TEST_USER_ID = "test-user-paystack-123";

  beforeEach(() => {
    vi.clearAllMocks();

    // Force testMode: false so entitlement gating is strictly enforced
    useApp.setState({
      currentUserId: TEST_USER_ID,
      settings: {
        ...useApp.getState().settings,
        testMode: false,
      },
    });
  });

  it("keeps ready: false / hasAccess: false before webhook lands after Paystack redirect", async () => {
    let resolveQuery: (value: any) => void;
    const pendingPromise = new Promise((res) => {
      resolveQuery = res;
    });

    // Mock query in flight (webhook has not landed, DB lookup pending)
    (supabase.from as any).mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockReturnValue(pendingPromise),
    });

    const { result } = renderHook(() => useEntitlement());

    // Before initial query resolves, ready is false and access is false
    expect(result.current.ready).toBe(false);
    expect(result.current.hasAccess("basic")).toBe(false);
    expect(result.current.hasAccess("pro")).toBe(false);

    // Now resolve query with no active subscription row yet (webhook delayed)
    await act(async () => {
      resolveQuery({ data: null, error: null });
    });

    await vi.waitFor(() => {
      expect(result.current.ready).toBe(true);
    });

    // Still no access because webhook hasn't created/activated subscription row
    expect(result.current.plan).toBe("none");
    expect(result.current.hasAccess("basic")).toBe(false);
    expect(result.current.hasAccess("pro")).toBe(false);
  });

  it("never unlocks entitlement on a pending payment or invalid-signature event", async () => {
    // Mock query returning a pending / unverified subscription row (e.g. invalid signature or incomplete payment)
    (supabase.from as any).mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: {
          plan: "pro",
          status: "pending",
          provider: "paystack",
          period_start: new Date().toISOString(),
          period_end: new Date(Date.now() + 86400000).toISOString(),
        },
        error: null,
      }),
    });

    const { result } = renderHook(() => useEntitlement());

    await vi.waitFor(() => {
      expect(result.current.ready).toBe(true);
    });

    // Pending payment MUST NOT grant access
    expect(result.current.plan).toBe("none");
    expect(result.current.hasAccess("basic")).toBe(false);
    expect(result.current.hasAccess("growth")).toBe(false);
    expect(result.current.hasAccess("pro")).toBe(false);
  });

  it("unlocks access only when a verified subscriptions row with status: active arrives", async () => {
    let mockSubRow: any = null;

    (supabase.from as any).mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockImplementation(() => Promise.resolve({ data: mockSubRow, error: null })),
    }));

    const { result } = renderHook(() => useEntitlement());

    await vi.waitFor(() => {
      expect(result.current.ready).toBe(true);
    });

    expect(result.current.plan).toBe("none");
    expect(result.current.hasAccess("pro")).toBe(false);

    // Simulate Paystack webhook signature verified, inserting active subscription row into DB
    await act(async () => {
      mockSubRow = {
        plan: "pro",
        status: "active",
        provider: "paystack",
        period_start: new Date().toISOString(),
        period_end: new Date(Date.now() + 30 * 86400000).toISOString(),
      };
      (supabase as any).__triggerRealtimeUpdate();
    });

    await vi.waitFor(() => {
      expect(result.current.plan).toBe("pro");
    });

    expect(result.current.ready).toBe(true);
    expect(result.current.hasAccess("free")).toBe(true);
    expect(result.current.hasAccess("basic")).toBe(true);
    expect(result.current.hasAccess("growth")).toBe(true);
    expect(result.current.hasAccess("pro")).toBe(true);
  });
});
