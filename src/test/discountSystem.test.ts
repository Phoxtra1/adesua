import { describe, it, expect, beforeEach, vi } from "vitest";
import { evaluateDiscount, listPromotions, Promotion } from "@/lib/discount";
import { evaluateBackendDiscount } from "../../supabase/functions/_shared/discount";
import * as edgeFnModule from "@/lib/edgeFn";

vi.mock("@/lib/edgeFn", () => ({
  callCloudFn: vi.fn(),
  callAdminFn: vi.fn(),
}));

describe("Reusable Discount System Test Suite", () => {
  let mockPromotions: Promotion[] = [];

  beforeEach(() => {
    mockPromotions = [
      {
        id: "promo-examiner-1",
        code: "EXAMINER_INITIAL",
        title: "Examiner Launch Promotion",
        product: "EXAMINER",
        is_active: true,
        discount_percent: 34,
        eligibility_type: "everyone",
        target_institution_ids: [],
        target_user_ids: [],
        start_date: null,
        end_date: null,
        max_redemptions: null,
        current_redemptions: 0,
        first_period_only: true,
        renewal_behavior: "normal_price",
      },
      {
        id: "promo-career-1",
        code: "CAREER_INITIAL",
        title: "Career Launch Promotion",
        product: "CAREER_DEVELOPMENT",
        is_active: true,
        discount_percent: 50,
        eligibility_type: "everyone",
        target_institution_ids: [],
        target_user_ids: [],
        start_date: null,
        end_date: null,
        max_redemptions: null,
        current_redemptions: 0,
        first_period_only: true,
        renewal_behavior: "normal_price",
      },
    ];

    const mockHandler = async (name: string, body: any) => {
      if ((name === "appwrite-admin" || name === "discount") && body.action === "list_documents") {
        const docs = mockPromotions.map((p) => ({
          $id: p.id,
          $createdAt: p.created_at || new Date().toISOString(),
          data_json: JSON.stringify(p),
        }));
        return { documents: docs };
      }
      return {};
    };

    vi.mocked(edgeFnModule.callCloudFn).mockImplementation(mockHandler);
    vi.mocked(edgeFnModule.callAdminFn).mockImplementation(mockHandler);
  });

  // 1. Examiner with and without discount
  it("1. Examiner with and without discount", async () => {
    // With discount
    const withDisc = await evaluateDiscount({ product: "EXAMINER", originalPrice: 150 });
    expect(withDisc.applicable).toBe(true);
    expect(withDisc.discountPercent).toBe(34);
    expect(withDisc.finalAmount).toBe(99);

    const withDiscPremium = await evaluateDiscount({ product: "EXAMINER", originalPrice: 300 });
    expect(withDiscPremium.applicable).toBe(true);
    expect(withDiscPremium.discountPercent).toBe(34);
    expect(withDiscPremium.finalAmount).toBe(198);

    // Without discount (turn active false)
    mockPromotions[0].is_active = false;
    const withoutDisc = await evaluateDiscount({ product: "EXAMINER", originalPrice: 150 });
    expect(withoutDisc.applicable).toBe(false);
    expect(withoutDisc.finalAmount).toBe(150);
  });

  // 2. Career Development with and without discount
  it("2. Career Development with and without discount", async () => {
    const res699 = await evaluateDiscount({ product: "CAREER_DEVELOPMENT", originalPrice: 6.99 });
    expect(res699.applicable).toBe(true);
    expect(res699.discountPercent).toBe(50);
    expect(res699.finalAmount).toBe(3.50);

    const res1299 = await evaluateDiscount({ product: "CAREER_DEVELOPMENT", originalPrice: 12.99 });
    expect(res1299.applicable).toBe(true);
    expect(res1299.discountPercent).toBe(50);
    expect(res1299.finalAmount).toBe(6.50);

    const res1999 = await evaluateDiscount({ product: "CAREER_DEVELOPMENT", originalPrice: 19.99 });
    expect(res1999.applicable).toBe(true);
    expect(res1999.discountPercent).toBe(50);
    expect(res1999.finalAmount).toBe(10.00);

    // Without discount
    mockPromotions[1].is_active = false;
    const noDisc = await evaluateDiscount({ product: "CAREER_DEVELOPMENT", originalPrice: 19.99 });
    expect(noDisc.applicable).toBe(false);
    expect(noDisc.finalAmount).toBe(19.99);
  });

  // 3. Editable percentage changes (e.g. 10%, 25%, 34%, 40%, 50%, 75%)
  it("3. Editable percentage changes work dynamically for any valid percentage", async () => {
    const percentages = [10, 25, 34, 40, 50, 75];
    for (const pct of percentages) {
      mockPromotions[0].discount_percent = pct;
      const res = await evaluateDiscount({ product: "EXAMINER", originalPrice: 150 });
      expect(res.applicable).toBe(true);
      expect(res.discountPercent).toBe(pct);
      const expectedFinal = Math.max(0, Math.round((150 * (1 - pct / 100)) * 100) / 100);
      expect(res.finalAmount).toBe(expectedFinal);
    }
  });

  // 4. Discount ON/OFF
  it("4. Discount ON/OFF toggle state controls promotion activation", async () => {
    mockPromotions[0].is_active = true;
    let res = await evaluateDiscount({ product: "EXAMINER", originalPrice: 150 });
    expect(res.applicable).toBe(true);

    mockPromotions[0].is_active = false;
    res = await evaluateDiscount({ product: "EXAMINER", originalPrice: 150 });
    expect(res.applicable).toBe(false);
    expect(res.finalAmount).toBe(150);
  });

  // 5. Everyone eligibility
  it("5. Everyone eligibility applies to all users", async () => {
    mockPromotions[0].eligibility_type = "everyone";
    const res = await evaluateDiscount({ product: "EXAMINER", originalPrice: 150, userId: "any-user-id" });
    expect(res.applicable).toBe(true);
  });

  // 6, 7, 8. Selected school eligibility / Student belonging to or outside selected school
  it("6, 7, 8. Selected school eligibility applies only to students belonging to selected school", async () => {
    mockPromotions[0].eligibility_type = "selected_institutions";
    mockPromotions[0].target_institution_ids = ["INST_ACCRA_ACADEMY"];

    // Student belonging to selected school
    const eligibleRes = await evaluateDiscount({
      product: "EXAMINER",
      originalPrice: 150,
      organizationId: "INST_ACCRA_ACADEMY",
    });
    expect(eligibleRes.applicable).toBe(true);

    // Student outside selected school
    const ineligibleRes = await evaluateDiscount({
      product: "EXAMINER",
      originalPrice: 150,
      organizationId: "INST_OTHER_SCHOOL",
    });
    expect(ineligibleRes.applicable).toBe(false);
    expect(ineligibleRes.finalAmount).toBe(150);
  });

  // 9, 10. Selected individual user vs Non-selected user
  it("9, 10. Selected individual user qualifies while non-selected user receives normal price", async () => {
    mockPromotions[1].eligibility_type = "selected_users";
    mockPromotions[1].target_user_ids = ["USER_KWAME_123", "AS-2026-9999"];

    // Selected user by ID
    const selectedRes = await evaluateDiscount({
      product: "CAREER_DEVELOPMENT",
      originalPrice: 12.99,
      userId: "USER_KWAME_123",
    });
    expect(selectedRes.applicable).toBe(true);
    expect(selectedRes.finalAmount).toBe(6.50);

    // Non-selected user
    const nonSelectedRes = await evaluateDiscount({
      product: "CAREER_DEVELOPMENT",
      originalPrice: 12.99,
      userId: "USER_OTHER_456",
    });
    expect(nonSelectedRes.applicable).toBe(false);
    expect(nonSelectedRes.finalAmount).toBe(12.99);
  });

  // 13. Discount expiry
  it("13. Discount expiry date bounds prevent redemption after end_date", async () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    mockPromotions[0].end_date = yesterday;

    const expiredRes = await evaluateDiscount({ product: "EXAMINER", originalPrice: 150 });
    expect(expiredRes.applicable).toBe(false);
    expect(expiredRes.reason).toContain("expired");
    expect(expiredRes.finalAmount).toBe(150);
  });

  // 14. First-period discount and normal renewal
  it("14. First-period discount applies to first purchase and returns to normal price on renewal", async () => {
    mockPromotions[0].first_period_only = true;

    // Initial purchase (isRenewal = false)
    const firstPeriodRes = await evaluateDiscount({
      product: "EXAMINER",
      originalPrice: 150,
      isRenewal: false,
    });
    expect(firstPeriodRes.applicable).toBe(true);
    expect(firstPeriodRes.finalAmount).toBe(99);

    // Renewal (isRenewal = true)
    const renewalRes = await evaluateDiscount({
      product: "EXAMINER",
      originalPrice: 150,
      isRenewal: true,
    });
    expect(renewalRes.applicable).toBe(false);
    expect(renewalRes.finalAmount).toBe(150);

    // Maintain discount on renewal when renewal_behavior = "discounted"
    mockPromotions[0].renewal_behavior = "discounted";
    const maintainedRes = await evaluateDiscount({
      product: "EXAMINER",
      originalPrice: 150,
      isRenewal: true,
    });
    expect(maintainedRes.applicable).toBe(true);
    expect(maintainedRes.finalAmount).toBe(99);
  });

  it("14b. Matches selected_users Adesua IDs case-insensitively", async () => {
    mockPromotions[1].eligibility_type = "selected_users";
    mockPromotions[1].target_user_ids = ["AS-ABC-1234"];
    const res = await evaluateDiscount({
      product: "CAREER_DEVELOPMENT",
      originalPrice: 10,
      adesuaId: "as-abc-1234",
    });
    expect(res.applicable).toBe(true);
    expect(res.discountPercent).toBe(50);
    expect(res.finalAmount).toBe(5);
  });

  // 15 & 16. Authoritative Backend Calculation
  it("15, 16. Backend evaluateBackendDiscount calculates authoritative payable amount", async () => {
    // The backend now reads the authoritative Supabase promotions table.
    const originalFetch = global.fetch;
    const originalSupabaseUrl = process.env.SUPABASE_URL;
    const originalServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.SUPABASE_URL = "https://supabase.test";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
    global.fetch = vi.fn().mockImplementation(async () => ({
      ok: true,
      json: async () => mockPromotions.map((promotion) => ({
        id: promotion.id,
        data: promotion,
      })),
    }));

    try {
      const backendRes = await evaluateBackendDiscount(null, {
        product: "EXAMINER",
        originalPrice: 150,
      });

      expect(backendRes.applicable).toBe(true);
      expect(backendRes.originalPrice).toBe(150);
      expect(backendRes.discountPercent).toBe(34);
      expect(backendRes.finalAmount).toBe(99);
    } finally {
      global.fetch = originalFetch;
      if (originalSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = originalSupabaseUrl;
      if (originalServiceKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = originalServiceKey;
    }
  });
});
