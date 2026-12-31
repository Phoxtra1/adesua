import { describe, it, expect, vi, beforeEach } from "vitest";
import { useApp } from "@/lib/store";
import { cloudWrite } from "@/lib/cloudDocuments";
import { legacySupabase } from "@/integrations/supabase/legacyClient";

describe("Admin Settings Persistence on legacy Supabase", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    vi.spyOn(legacySupabase, "from").mockReturnValue({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({ data: { id: "settings_main" }, error: null }),
      }),
    } as any);
    vi.spyOn(legacySupabase.functions, "invoke").mockResolvedValue({
      data: { ok: true },
      error: null,
    } as any);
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

  it("updates Test Mode in the central application state", async () => {
    await useApp.getState().setSettings({ testMode: true });
    expect(useApp.getState().settings.testMode).toBe(true);
  });

  it("persists platform settings through the legacy Supabase cloud-data function", async () => {
    const invoke = vi.spyOn(legacySupabase.functions, "invoke").mockResolvedValue({
      data: { ok: true },
      error: null,
    } as any);

    await cloudWrite("platform_settings", "settings_main", { test_mode: true });

    expect(invoke).toHaveBeenCalledWith("cloud-data", {
      action: "admin_write",
      collection: "platform_settings",
      id: "settings_main",
      data: { test_mode: true },
      create: false,
    });
  });
});
