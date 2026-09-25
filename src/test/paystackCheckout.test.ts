import { describe, it, expect, beforeEach, vi } from "vitest";
import { startCheckout, verifyPayment, detectBillingCountry, isBillableEmail } from "@/lib/paystack";
import * as edgeFn from "@/lib/edgeFn";

vi.mock("@/lib/edgeFn", () => ({
  callAdminFn: vi.fn(),
  callCloudFn: vi.fn(),
}));

describe("Paystack Subscription Checkout Rewiring & Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it("correctly identifies billable vs synthetic internal email addresses", () => {
    expect(isBillableEmail("student@adesua.internal")).toBe(false);
    expect(isBillableEmail("learner@learners.adesua.app")).toBe(false);
    expect(isBillableEmail("test@localhost")).toBe(false);
    expect(isBillableEmail("user@gmail.com")).toBe(true);
    expect(isBillableEmail("john.doe@amineva.com")).toBe(true);
  });

  it("detects billing country reliably without external network errors", async () => {
    const country = await detectBillingCountry();
    expect(country).toBeDefined();
    expect(country.length).toBe(2);
  });

  it("initiates Paystack subscription checkout via edge function", async () => {
    const mockCheckoutRes = {
      authorization_url: "https://checkout.paystack.com/auth-ref-123",
      reference: "ADS-123456789",
      currency: "GHS",
      amount_local: 299.85,
      amount_usd: 19.99,
      country: "GH",
    };

    (edgeFn.callCloudFn as any).mockResolvedValueOnce(mockCheckoutRes);

    const result = await startCheckout({
      plan: "pro",
      email: "billing@amineva.com",
    });

    expect(edgeFn.callCloudFn).toHaveBeenCalledWith(
      "paystack-checkout",
      expect.objectContaining({
        action: "init",
        plan: "pro",
        email: "billing@amineva.com",
      }),
    );
    expect(result.authorization_url).toContain("https://checkout.paystack.com/");
    expect(result.reference).toBe("ADS-123456789");
  });

  it("verifies completed payment reference and provisions active subscription", async () => {
    const mockVerifyRes = {
      status: "success",
      plan: "pro",
      message: "Payment confirmed",
    };

    (edgeFn.callCloudFn as any).mockResolvedValueOnce(mockVerifyRes);

    const result = await verifyPayment("ADS-123456789");

    expect(edgeFn.callCloudFn).toHaveBeenCalledWith(
      "paystack-checkout",
      expect.objectContaining({ action: "verify", reference: "ADS-123456789" }),
    );
    expect(result.status).toBe("success");
    expect(result.plan).toBe("pro");
  });
});
