import { describe, it, expect } from "vitest";
import { isLegacyEdgeFunction } from "@/lib/edgeFn";

describe("Dual-backend Edge Function routing", () => {
  it("routes payments, promotions, and platform_settings to the legacy Supabase project (oktygrjgcipplasmxxzp)", () => {
    expect(isLegacyEdgeFunction("paystack-checkout", { action: "init" })).toBe(true);
    expect(isLegacyEdgeFunction("stripe-checkout", { action: "init" })).toBe(true);
    expect(
      isLegacyEdgeFunction("cloud-data", { action: "list_documents", collection: "promotions" })
    ).toBe(true);
    expect(
      isLegacyEdgeFunction("appwrite-admin", { action: "upsert_document", collection: "promotions" })
    ).toBe(true);
    expect(
      isLegacyEdgeFunction("cloud-data", { action: "admin_write", collection: "platform_settings" })
    ).toBe(true);
  });

  it("keeps auth, approvals, notifications, and Career Center on the primary Supabase project (xgiitouvyifxrjvrxokb)", () => {
    expect(isLegacyEdgeFunction("cloud-accounts", { action: "login" })).toBe(false);
    expect(isLegacyEdgeFunction("career-search", { query: "Electrician" })).toBe(false);
    expect(isLegacyEdgeFunction("cloud-data", { action: "list_users" })).toBe(false);
    expect(
      isLegacyEdgeFunction("cloud-data", { action: "list_notifications" })
    ).toBe(false);
    expect(
      isLegacyEdgeFunction("cloud-data", { action: "admin_list", collection: "verification_docs" })
    ).toBe(false);
    expect(isLegacyEdgeFunction("reset-pin", { action: "reset_pin" })).toBe(false);
  });
});
