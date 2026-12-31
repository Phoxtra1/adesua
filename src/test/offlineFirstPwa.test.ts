// @ts-nocheck -- test fixtures use partial user/opportunity shapes
import { describe, it, expect, beforeEach, vi } from "vitest";
import { useApp } from "@/lib/store";
import { hashPinSync, generateAdesuaId } from "@/lib/id-generator";
import { queueOfflineSubmission, getOfflineQueue, processOfflineQueue } from "@/lib/offlineSync";

describe("True Offline-First PWA & Synchronization Engine Test Suite", () => {
  beforeEach(() => {
    localStorage.clear();
    useApp.setState({
      users: [],
      currentUserId: null,
      ready: true,
      progress: {},
    });
  });

  it("computes secure salted PIN hashes without plain text exposure", () => {
    const pin = "123456";
    const hash1 = hashPinSync(pin);
    const hash2 = hashPinSync(pin);
    const wrongHash = hashPinSync("654321");

    expect(hash1).toBeTruthy();
    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(pin);
    expect(hash1).not.toBe(wrongHash);
  });

  it("authenticates an existing user with ID + PIN when offline using local hashed credentials", async () => {
    const store = useApp.getState();
    const testAdesuaId = "AS-9K3-M8P2";
    const testPin = "654321";
    const cleanId = "as9k3m8p2";
    const hashedPin = hashPinSync(testPin);

    // Pre-populate cached user & hashed PIN
    localStorage.setItem(`adesua_pinhash_${cleanId}`, hashedPin);
    localStorage.setItem(`adesua_pinhash_by_id_${testAdesuaId}`, hashedPin);

    const testUser = {
      id: "usr_offline_test_123",
      adesuaId: testAdesuaId,
      recoveryCode: "RC-111-2222",
      email: "adesua_as9k3m8p2@adesua.app",
      name: "Kwame Mensah",
      institution: "Prempeh College",
      level: "SHS" as const,
      accountType: "individual" as const,
      status: "approved" as const,
      createdAt: new Date().toISOString(),
      lastSeen: new Date().toISOString(),
      plan: "free" as const,
      online: false,
      skills: [],
      goals: [],
      careerInterests: [],
      documents: [],
      verificationHistory: [],
    };

    useApp.setState({ users: [testUser] });

    // Mock offline state
    const originalOnline = navigator.onLine;
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });

    const loginRes = await useApp.getState().signInWithAdesuaId(testAdesuaId, testPin);
    expect(loginRes.ok).toBe(true);
    expect(useApp.getState().currentUserId).toBe("usr_offline_test_123");

    // Attempting wrong PIN offline should reject
    const wrongRes = await useApp.getState().signInWithAdesuaId(testAdesuaId, "000000");
    expect(wrongRes.ok).toBe(false);
    expect(wrongRes.error).toContain("incorrect");

    Object.defineProperty(navigator, "onLine", { configurable: true, value: originalOnline });
  });

  it("creates a pending registration and queues server sync when registering offline", async () => {
    const originalOnline = navigator.onLine;
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });

    const regResult = await useApp.getState().signUpWithPin({
      name: "Akosua Addo",
      institution: "Wesley Girls",
      level: "SHS",
      pin: "888999",
    });

    expect(regResult.ok).toBe(true);
    expect(regResult.adesuaId).toBeTruthy();
    expect(regResult.recoveryId).toBeTruthy();
    expect(regResult.isOffline).toBe(true);

    const currentUserId = useApp.getState().currentUserId;
    expect(currentUserId).toBeTruthy();

    const currentUser = useApp.getState().currentUser();
    expect(currentUser?.name).toBe("Akosua Addo");
    expect(currentUser?.institution).toBe("Wesley Girls");
    expect(currentUser?.careerAssessmentRequired).toBe(true);

    // Verify hashed PIN storage
    const cleanId = regResult.adesuaId!.toLowerCase().replace(/[^a-z0-9]/g, "");
    const storedHash = localStorage.getItem(`adesua_pinhash_${cleanId}`);
    expect(storedHash).toBe(hashPinSync("888999"));

    // Verify offline queue entry
    const queue = getOfflineQueue();
    expect(queue.length).toBeGreaterThan(0);
    const regItem = queue.find((q) => q.type === "user_registration");
    expect(regItem).toBeDefined();
    expect(regItem?.payload.name).toBe("Akosua Addo");

    Object.defineProperty(navigator, "onLine", { configurable: true, value: originalOnline });
  });

  it("queues user progress and assessment submissions when working offline", async () => {
    const testUser = {
      id: "usr_progress_123",
      adesuaId: "AS-111-2222",
      recoveryCode: "RC-111-2222",
      email: "test@adesua.app",
      name: "Test Learner",
      institution: "Test High",
      level: "SHS" as const,
      accountType: "individual" as const,
      status: "approved" as const,
      createdAt: new Date().toISOString(),
      lastSeen: new Date().toISOString(),
      plan: "free" as const,
      online: true,
      skills: [],
      goals: [],
      careerInterests: [],
      documents: [],
      verificationHistory: [],
    };

    useApp.setState({ users: [testUser], currentUserId: "usr_progress_123" });

    const originalOnline = navigator.onLine;
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });

    // Update progress offline
    await useApp.getState().setProgress({ streak: 5, completedLessons: ["mth_101"] });

    // Record assessment offline. The answers must be queued, but the
    // caller must not treat the assessment as completed until it is saved online.
    await expect(
      useApp.getState().recordAssessment("Mathematics", 8, 10, { q1: "A", q2: "C" })
    ).rejects.toThrow("queued on this device");

    const queue = getOfflineQueue();
    expect(queue.some((q) => q.type === "user_progress")).toBe(true);
    expect(queue.some((q) => q.type === "assessment_submission")).toBe(true);

    Object.defineProperty(navigator, "onLine", { configurable: true, value: originalOnline });
  });

  it("drains and synchronizes queued offline submissions upon reconnection", async () => {
    queueOfflineSubmission({
      type: "user_progress",
      payload: { user_id: "usr_sync_test", streak: 10 },
    });

    expect(getOfflineQueue().length).toBeGreaterThan(0);

    // Simulate the browser reconnecting before asking the queue to synchronise.
    const originalOnline = navigator.onLine;
    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
    try {
      await processOfflineQueue();
      expect(getOfflineQueue().length).toBe(0);
    } finally {
      Object.defineProperty(navigator, "onLine", { configurable: true, value: originalOnline });
    }
  });
});
