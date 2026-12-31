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
import { cloudWrite } from "@/lib/cloudDocuments";

describe("Admin Settings Persistence on legacy Supabase", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it("updates the three platform toggle states without changing theme", async () => {
    const theme = useApp.getState().settings.theme;
    await useApp.getState().setSettings({
      testMode: true,
      dipaEnabled: false,
      pwaPrompt: false,
    });

    expect(useApp.getState().settings).toMatchObject({
      testMode: true,
      dipaEnabled: false,
      pwaPrompt: false,
      theme,
    });
  });

  it("sends all platform settings fields through the legacy Supabase cloud-data function", async () => {
    await cloudWrite("platform_settings", "true", {
      test_mode: true,
      dipa_enabled: false,
      pwa_prompt: false,
    });

    expect(legacyInvoke).toHaveBeenCalledWith("cloud-data", {
      body: {
        action: "admin_write",
        collection: "platform_settings",
        id: "true",
        data: {
          test_mode: true,
          dipa_enabled: false,
          pwa_prompt: false,
        },
        create: false,
      },
    });
  });

  it("surfaces an unavailable legacy settings function instead of reporting success", async () => {
    legacyInvoke.mockResolvedValue({
      data: null,
      error: new Error("Legacy settings endpoint unavailable"),
    });

    await expect(
      cloudWrite("platform_settings", "true", { test_mode: true }),
    ).rejects.toThrow("Legacy settings endpoint unavailable");
  });
});
