import { describe, it, expect, vi, beforeEach } from "vitest";

const { legacyFrom, legacyInvoke } = vi.hoisted(() => ({
  legacyFrom: vi.fn(),
  legacyInvoke: vi.fn(),
}));

vi.mock("@/integrations/supabase/legacyClient", () => ({
  legacySupabase: {
    from: legacyFrom,
    functions: { invoke: legacyInvoke },
  },
}));

import { useApp } from "@/lib/store";

describe("Admin Settings Persistence on legacy Supabase", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    legacyFrom.mockReset();
    legacyInvoke.mockReset();
    localStorage.clear();

    legacyFrom.mockReturnValue({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({ data: { id: true }, error: null }),
      }),
    });
    legacyInvoke.mockResolvedValue({ data: { ok: true }, error: null });

    useApp.setState({
      settings: {
        ...useApp.getState().settings,
        platformName: "Adesua",
        supportEmail: "support@amineva.com",
        testMode: false,
        dipaEnabled: true,
        paymentsEnabled: true,
        pwaPrompt: true,
      },
    });
  });

  it("persists Test Mode, Dipa and PWA toggles through the legacy Supabase settings function", async () => {
    await useApp.getState().setSettings({
      testMode: true,
      dipaEnabled: false,
      pwaPrompt: false,
    });

    expect(useApp.getState().settings).toMatchObject({
      testMode: true,
      dipaEnabled: false,
      pwaPrompt: false,
    });
    expect(legacyFrom).toHaveBeenCalledWith("platform_settings");
    expect(legacyInvoke).toHaveBeenCalledWith("cloud-data", {
      action: "admin_write",
      collection: "platform_settings",
      id: "true",
      data: {
        test_mode: true,
        dipa_enabled: false,
        pwa_prompt: false,
      },
      create: false,
    });
  });

  it("rolls settings state back when the legacy write fails", async () => {
    legacyInvoke.mockResolvedValue({
      data: null,
      error: new Error("Legacy settings endpoint unavailable"),
    });

    await expect(useApp.getState().setSettings({ testMode: true })).rejects.toThrow(
      "Legacy settings endpoint unavailable",
    );
    expect(useApp.getState().settings.testMode).toBe(false);
  });
});
