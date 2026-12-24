import { describe, it, expect, beforeEach, vi } from "vitest";
import { useApp, recordDeletedId, readDeletedIds, unrecordDeletedId } from "@/lib/store";
import { deletePromotion } from "@/lib/discount";
import { useExaminer } from "@/lib/examinerStore";

vi.mock("@/lib/edgeFn", () => ({
  callAdminFn: vi.fn().mockResolvedValue({ ok: true }),
  callCloudFn: vi.fn().mockResolvedValue({ ok: true }),
}));

describe("Admin Deletion Persistence Test Suite", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("records deleted item IDs persistently and reads them back", () => {
    const testId = "test-delete-item-999";
    recordDeletedId(testId);

    const deletedSet = readDeletedIds();
    expect(deletedSet.has(testId)).toBe(true);

    unrecordDeletedId(testId);
    expect(readDeletedIds().has(testId)).toBe(false);
  });

  it("filters out deleted promotion items", async () => {
    const promoId = "promo-del-777";
    await deletePromotion(promoId).catch(() => {});
    expect(readDeletedIds().has(promoId)).toBe(true);
  });

  it("filters out deleted examiner accounts", async () => {
    const user = {
      id: "ex-user-123",
      examinerId: "AS-TEST-9999",
      name: "Test Examiner",
      institutionId: "ORG-1",
      role: "examiner" as const,
      accountType: "individual" as const,
      status: "active" as const,
      createdAt: new Date().toISOString(),
    } as any;

    useExaminer.setState({ users: [user] });
    expect(useExaminer.getState().users.some((u) => u.id === user.id)).toBe(true);

    await useExaminer.getState().deleteExaminerAccount(user.id);
    expect(useExaminer.getState().users.some((u) => u.id === user.id)).toBe(false);
    expect(readDeletedIds().has(user.id)).toBe(true);
    expect(readDeletedIds().has(user.examinerId)).toBe(true);
  });
});
