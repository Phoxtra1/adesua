// @ts-nocheck -- test fixtures use partial user/opportunity shapes
import { describe, it, expect, beforeEach, vi } from "vitest";
import { useApp } from "../lib/store";
import { useDipaVoice } from "../lib/useDipaVoice";

// Mock localStorage if running under test environment without DOM
if (typeof globalThis.localStorage === "undefined") {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, String(value)),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe("Dipa Player Auto-Play & Multi-User Sign-In Owner Acceptance", () => {
  beforeEach(() => {
    // Reset Zustand store state
    useApp.setState({
      currentUserId: null,
      users: [],
    });
    useDipaVoice.getState().stop();
  });

  describe("Dipa Voice Reader Auto-Play", () => {
    it("auto-plays new chapter text as soon as reader navigates to next chapter when Dipa Voice was active", () => {
      // 1. Activate Dipa Voice for chapter 0
      useDipaVoice.getState().startListening({
        id: "book_1_ch0",
        title: "Chapter 1: Intro",
        subtitle: "Lesson 1 of 2",
        category: "ICT",
        text: "This is the content for chapter 1.",
      });

      expect(useDipaVoice.getState().activeContent).not.toBeNull();
      expect(useDipaVoice.getState().activeContent?.title).toBe("Chapter 1: Intro");

      // 2. Simulate user reading to the end of chapter 1 (where Dipa Voice stops playing)
      useDipaVoice.setState({ isPlaying: false, isPaused: false });

      // 3. Reader moves to next chapter (chapter 1 -> chapter 2)
      const voiceState = useDipaVoice.getState();
      if (voiceState.activeContent) {
        voiceState.startListening({
          id: "book_1_ch1",
          title: "Chapter 2: Systems",
          subtitle: "Lesson 2 of 2",
          category: "ICT",
          text: "This is the content for chapter 2.",
        });
      }

      // 4. Verify Dipa Voice immediately auto-plays new chapter
      expect(useDipaVoice.getState().activeContent?.title).toBe("Chapter 2: Systems");
      expect(useDipaVoice.getState().isPlaying).toBe(true);
    });
  });

  describe("Owner Access Alert Confirmation", () => {
    it("prompts original account owner when a third party attempts sign in and aborts if declined", async () => {
      const userA = {
        id: "user_a_id",
        adesuaId: "AS-AMN-1001",
        name: "Kwame Owner",
        pin: "111111",
        pinHash: undefined,
        institution: "Amineva",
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
        primaryDeviceId: "owner_laptop_001",
        trustedDeviceIds: ["owner_laptop_001"],
      };

      useApp.setState({
        currentUserId: userA.id,
        users: [userA],
      });

      // Mock window.confirm to simulate DECLINED by current owner
      let confirmCalled = false;
      let promptMessage = "";
      (globalThis as any).window = {
        ...(globalThis as any).window,
        setTimeout: globalThis.setTimeout,
        clearTimeout: globalThis.clearTimeout,
        confirm: (msg: string) => {
          confirmCalled = true;
          promptMessage = msg;
          return false; // Owner declines!
        },
      };

      // Third-party (friend/brother on their own device) tries to sign in with User A's ID + PIN
      const res = await useApp.getState().signInWithAdesuaId(userA.adesuaId, userA.pin, {
        deviceId: "friends_phone_999",
      });

      expect(confirmCalled).toBe(true);
      expect(promptMessage).toContain("Account Access Confirmation");
      expect(promptMessage).toContain("Kwame Owner");
      expect(res.ok).toBe(false);
      expect(res.error).toBe("Sign-in request declined by account owner.");
    });

    it("allows sign-in access to proceed if account owner confirms access", async () => {
      const userA = {
        id: "user_a_id",
        adesuaId: "AS-AMN-1001",
        name: "Kwame Owner",
        pin: "111111",
        institution: "Amineva",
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
        primaryDeviceId: "owner_laptop_001",
        trustedDeviceIds: ["owner_laptop_001"],
      };

      useApp.setState({
        currentUserId: userA.id,
        users: [userA],
      });

      // Mock window.confirm to simulate CONFIRMED by owner
      let confirmCalled = false;
      (globalThis as any).window = {
        ...(globalThis as any).window,
        setTimeout: globalThis.setTimeout,
        clearTimeout: globalThis.clearTimeout,
        confirm: () => {
          confirmCalled = true;
          return true; // Owner confirms/accepts!
        },
      };

      const res = await useApp.getState().signInWithAdesuaId(userA.adesuaId, userA.pin, {
        deviceId: "friends_phone_999",
      });

      expect(confirmCalled).toBe(true);
      expect(res.ok).toBe(true);
      expect(useApp.getState().currentUserId).toBe(userA.id);
    });

    it("does NOT prompt owner when unlocking idle screen saver", async () => {
      const userA = {
        id: "user_a_id",
        adesuaId: "AS-AMN-1001",
        name: "Kwame Owner",
        pin: "111111",
        institution: "Amineva",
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
        primaryDeviceId: "owner_laptop_001",
        trustedDeviceIds: ["owner_laptop_001"],
      };

      useApp.setState({
        currentUserId: userA.id,
        users: [userA],
      });

      let confirmCalled = false;
      (globalThis as any).window = {
        ...(globalThis as any).window,
        confirm: () => {
          confirmCalled = true;
          return true;
        },
      };

      // Owner unlocking screen saver with their PIN
      const res = await useApp.getState().signInWithAdesuaId(userA.adesuaId, userA.pin, {
        isUnlock: true,
      });

      expect(confirmCalled).toBe(false);
      expect(res.ok).toBe(true);
      expect(useApp.getState().currentUserId).toBe(userA.id);
    });

    it("does NOT prompt owner when signing in on their recognized trusted device", async () => {
      const userA = {
        id: "user_a_id",
        adesuaId: "AS-AMN-1001",
        name: "Kwame Owner",
        pin: "111111",
        institution: "Amineva",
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
        primaryDeviceId: "owner_laptop_001",
        trustedDeviceIds: ["owner_laptop_001"],
      };

      useApp.setState({
        currentUserId: null,
        users: [userA],
      });

      let confirmCalled = false;
      (globalThis as any).window = {
        ...(globalThis as any).window,
        confirm: () => {
          confirmCalled = true;
          return true;
        },
      };

      // Owner signing in on their recognized primary device
      const res = await useApp.getState().signInWithAdesuaId(userA.adesuaId, userA.pin, {
        deviceId: "owner_laptop_001",
      });

      expect(confirmCalled).toBe(false);
      expect(res.ok).toBe(true);
      expect(useApp.getState().currentUserId).toBe(userA.id);
    });
  });
});
