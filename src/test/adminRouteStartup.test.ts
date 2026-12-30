import { beforeEach, describe, expect, it, vi } from "vitest";
import { resolveSupabaseRuntimeConfig, DEFAULT_SUPABASE_RUNTIME_CONFIG } from "@/integrations/supabase/runtimeConfig";

describe("Admin route startup configuration", () => {
  it("keeps Career Center on Lovable Cloud when deployment variables are missing", () => {
    expect(DEFAULT_SUPABASE_RUNTIME_CONFIG).toEqual({
      url: "https://oktygrjgcipplasmxxzp.supabase.co",
      publishableKey: "sb_publishable_jFz8rlTjjtuh8d20WUeewQ_DEytoju_",
    });
    expect(resolveSupabaseRuntimeConfig({ mode: "production" })).toEqual(
      DEFAULT_SUPABASE_RUNTIME_CONFIG,
    );
  });

  it("does not restore the deactivated connection when deployment values are blank", () => {
    expect(resolveSupabaseRuntimeConfig({ mode: "production", url: " ", publishableKey: " " }))
      .toEqual(DEFAULT_SUPABASE_RUNTIME_CONFIG);
  });

  it("prefers explicitly configured production values", () => {
    expect(
      resolveSupabaseRuntimeConfig({
        mode: "production",
        url: " https://configured.supabase.co ",
        publishableKey: " sb_publishable_configured ",
      }),
    ).toEqual({
      url: "https://configured.supabase.co",
      publishableKey: "sb_publishable_configured",
    });
  });

  it("uses local non-secret placeholders in test mode", () => {
    expect(resolveSupabaseRuntimeConfig({ mode: "test" })).toEqual({
      url: "http://127.0.0.1:54321",
      publishableKey: "test-publishable-key",
    });
  });
});

describe("Admin overview phase storage", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  it("starts with safe defaults when saved phase state is malformed", async () => {
    localStorage.setItem("adesua-phase-config-v2", "{not-json");

    const { usePhaseStore } = await import("@/lib/phaseStore");
    const state = usePhaseStore.getState();

    expect(state.phase3Active).toBe(true);
    expect(state.phase4Active).toBe(true);
    expect(Number.isFinite(Date.parse(state.scheduledPhase3Time))).toBe(true);
    expect(Number.isFinite(Date.parse(state.scheduledPhase4Time))).toBe(true);
    expect(localStorage.getItem("adesua-phase-config-v2")).toBeNull();
  });

  it("still initializes when browser storage is unavailable", async () => {
    vi.spyOn(localStorage, "getItem").mockImplementation(() => {
      throw new Error("Storage is blocked");
    });

    const { usePhaseStore } = await import("@/lib/phaseStore");
    expect(usePhaseStore.getState().phase3Active).toBe(true);
    expect(usePhaseStore.getState().phase4Active).toBe(true);
  });
});
