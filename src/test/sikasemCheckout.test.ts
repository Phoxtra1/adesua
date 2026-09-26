import { describe, it, expect, beforeEach, vi } from "vitest";
import { startCheckout, verifyPayment, getQuote, detectBillingCountry, isBillableEmail } from "@/lib/paystack";
import { startStripeCheckout, verifyStripePayment } from "@/lib/stripe";
import { getSimulatedPlan, setSimulatedPlan } from "@/hooks/useLiveSubscription";
import { PLANS, formatMoney } from "@/lib/pricing";
import * as edgeFn from "@/lib/edgeFn";

vi.mock("@/lib/edgeFn", () => ({
  callAdminFn: vi.fn(),
  callCloudFn: vi.fn(),
}));

describe("Sikasɛm Checkout Layer & Localized Pricing Engine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it("maintains canonical USD base prices for subscription plans", () => {
    const basic = PLANS.find((p) => p.key === "basic");
    const growth = PLANS.find((p) => p.key === "growth");
    const pro = PLANS.find((p) => p.key === "pro");

    expect(basic?.priceUsd).toBe(6.99);
    expect(growth?.priceUsd).toBe(12.99);
    expect(pro?.priceUsd).toBe(19.99);
  });

  it("retrieves dynamic quote for customer country and calculates local prices", async () => {
    const mockQuote = {
      country: "GH",
      currency: "GHS",
      rate: 15.0,
      amount_usd: 6.99,
      amount_local: 104.85,
      plan_quotes: {
        basic: 104.85,
        growth: 194.85,
        pro: 299.85,
      },
    };

    (edgeFn.callCloudFn as any).mockResolvedValueOnce(mockQuote);

    const quote = await getQuote();

    expect(edgeFn.callCloudFn).toHaveBeenCalledWith("paystack-checkout", {
      action: "quote",
      amount_usd: 0,
      country: expect.any(String),
    });

    expect(quote.currency).toBe("GHS");
    expect(quote.plan_quotes.basic).toBe(104.85);
  });

  it("initiates Mobile Money checkout with selected payment method and snapshot data", async () => {
    const mockCheckoutRes = {
      authorization_url: "https://checkout.paystack.com/sikasem-ref-001",
      reference: "ADS-SIKASEM-001",
      currency: "GHS",
      amount_local: 104.85,
      amount_usd: 6.99,
      country: "GH",
    };

    (edgeFn.callCloudFn as any).mockResolvedValueOnce(mockCheckoutRes);

    const result = await startCheckout({
      plan: "basic",
      email: "learner@amineva.com",
      paymentMethod: "mobile_money",
    });

    expect(edgeFn.callCloudFn).toHaveBeenCalledWith(
      "paystack-checkout",
      expect.objectContaining({
        action: "init",
        plan: "basic",
        email: "learner@amineva.com",
        payment_method: "mobile_money",
      }),
    );

    expect(result.authorization_url).toBe("https://checkout.paystack.com/sikasem-ref-001");
    expect(result.reference).toBe("ADS-SIKASEM-001");
  });

  it("verifies completed payment reference server-side before activating entitlement", async () => {
    const mockVerifyRes = {
      status: "success",
      plan: "basic",
      message: "Payment confirmed",
    };

    (edgeFn.callCloudFn as any).mockResolvedValueOnce(mockVerifyRes);

    const result = await verifyPayment("ADS-SIKASEM-001");

    expect(edgeFn.callCloudFn).toHaveBeenCalledWith("paystack-checkout", expect.objectContaining({
      action: "verify",
      reference: "ADS-SIKASEM-001",
    }));

    expect(result.status).toBe("success");
    expect(result.plan).toBe("basic");
  });

  it("formats local currency correctly without breaking on supported currencies", () => {
    expect(formatMoney(104.85, "GHS")).toContain("104.85");
    expect(formatMoney(10500, "NGN")).toContain("10,500");
  });

  it("verifies Stripe card payment and activates Basic, Growth, and Pro subscription plans", async () => {
    // 1. Basic plan Stripe verification
    (edgeFn.callCloudFn as any).mockResolvedValueOnce({
      status: "success",
      plan: "basic",
      payment_status: "paid",
    });

    const basicRes = await verifyStripePayment("cs_test_basic_123");
    expect(basicRes.status).toBe("success");
    expect(basicRes.plan).toBe("basic");
    setSimulatedPlan("basic");
    expect(getSimulatedPlan()).toBe("basic");

    // 2. Growth plan Stripe verification
    (edgeFn.callCloudFn as any).mockResolvedValueOnce({
      status: "success",
      plan: "growth",
      payment_status: "paid",
    });

    const growthRes = await verifyStripePayment("cs_test_growth_456");
    expect(growthRes.status).toBe("success");
    expect(growthRes.plan).toBe("growth");
    setSimulatedPlan("growth");
    expect(getSimulatedPlan()).toBe("growth");

    // 3. Pro plan Stripe verification
    (edgeFn.callCloudFn as any).mockResolvedValueOnce({
      status: "success",
      plan: "pro",
      payment_status: "paid",
    });

    const proRes = await verifyStripePayment("cs_test_pro_789");
    expect(proRes.status).toBe("success");
    expect(proRes.plan).toBe("pro");
    setSimulatedPlan("pro");
    expect(getSimulatedPlan()).toBe("pro");
  });

  it("initiates Examiner term subscription checkout through Mobile Money with local currency", async () => {
    const mockExaminerCheckout = {
      authorization_url: "https://checkout.paystack.com/examiner-sub-001",
      reference: "ADS-EXAM-SUB-001",
      currency: "GHS",
      amount_local: 2250,
      amount_usd: 150,
      country: "GH",
    };

    (edgeFn.callCloudFn as any).mockResolvedValueOnce(mockExaminerCheckout);

    const result = await startCheckout({
      amountUsd: 150,
      itemType: "examiner_sub",
      itemId: "EXAMINER_SUB_TERM_STANDARD",
      itemTitle: "Examiner Term Standard Subscription",
      email: "chief.examiner@school.edu.gh",
      paymentMethod: "mobile_money",
    });

    expect(edgeFn.callCloudFn).toHaveBeenCalledWith(
      "paystack-checkout",
      expect.objectContaining({
        action: "init",
        amount_usd: 150,
        item_type: "examiner_sub",
        item_id: "EXAMINER_SUB_TERM_STANDARD",
        email: "chief.examiner@school.edu.gh",
        payment_method: "mobile_money",
      }),
    );

    expect(result.reference).toBe("ADS-EXAM-SUB-001");
    expect(result.amount_usd).toBe(150);
  });
});
