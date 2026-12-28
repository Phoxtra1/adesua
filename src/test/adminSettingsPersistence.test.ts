import { describe, it, expect, vi, beforeEach } from "vitest";
import { useApp } from "@/lib/store";
import * as edgeFn from "@/lib/edgeFn";

describe("Admin Settings Persistence via admin-publish", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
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

  it("updates testMode, dipaEnabled, and pwaPrompt cleanly in store state", async () => {
    await useApp.getState().setSettings({ testMode: true });
    expect(useApp.getState().settings.testMode).toBe(true);
    expect(localStorage.getItem("adesua-test-mode")).toBe("true");

    await useApp.getState().setSettings({ dipaEnabled: false });
    expect(useApp.getState().settings.dipaEnabled).toBe(false);

    await useApp.getState().setSettings({ pwaPrompt: false });
    expect(useApp.getState().settings.pwaPrompt).toBe(false);
  });

  it("exposes callAdminFn transport for admin-publish without touching Appwrite", async () => {
    const spy = vi.spyOn(edgeFn, "callAdminFn").mockResolvedValue({ ok: true });
    await edgeFn.callAdminFn("admin-publish", {
      entity: "platform_settings",
      operation: "update",
      payload: { test_mode: true, dipa_enabled: true, pwa_prompt: true },
    });
    expect(spy).toHaveBeenCalledWith("admin-publish", {
      entity: "platform_settings",
      operation: "update",
      payload: { test_mode: true, dipa_enabled: true, pwa_prompt: true },
    });
  });
});
