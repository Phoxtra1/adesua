import { describe, it, expect, beforeEach } from "bun:test";
import { useApp } from "../lib/store";
import { useDipaVoice } from "../lib/useDipaVoice";

// Mock localStorage if running under Node/Bun test environment without DOM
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
      // Simulating what happens in BookReader / LearnerReader when reader moves to next page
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

  describe("Owner Acceptance Prompt on Account Switch", () => {
    it("prompts active account owner when signing in with a different user ID and aborts if declined", async () => {
      // Setup active user (User A - Owner)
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
      };

      const userB = {
        id: "user_b_id",
        adesuaId: "AS-AMN-1002",
        name: "Ama Visitor",
        pin: "222222",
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
      };

      useApp.setState({
        currentUserId: userA.id,
        users: [userA, userB],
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

      // User B tries to sign in with User B's ID + PIN while User A is logged in
      const res = await useApp.getState().signInWithAdesuaId(userB.adesuaId, userB.pin);

      expect(confirmCalled).toBe(true);
      expect(promptMessage).toContain("Account Switch Request");
      expect(promptMessage).toContain("Kwame Owner");
      expect(res.ok).toBe(false);
      expect(res.error).toBe("Sign-in request declined by current account owner.");
      // Verify User A remains signed in!
      expect(useApp.getState().currentUserId).toBe(userA.id);
    });

    it("allows sign-in to proceed if active account owner accepts the switch request", async () => {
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
      };

      const userB = {
        id: "user_b_id",
        adesuaId: "AS-AMN-1002",
        name: "Ama Visitor",
        pin: "222222",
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
      };

      useApp.setState({
        currentUserId: userA.id,
        users: [userA, userB],
      });

      // Mock window.confirm to simulate ACCEPTED by current owner
      (globalThis as any).window = {
        ...(globalThis as any).window,
        setTimeout: globalThis.setTimeout,
        clearTimeout: globalThis.clearTimeout,
        confirm: () => true, // Owner accepts!
      };

      const res = await useApp.getState().signInWithAdesuaId(userB.adesuaId, userB.pin);

      expect(res.ok).toBe(true);
      // Verify active user changed to User B!
      expect(useApp.getState().currentUserId).toBe(userB.id);
    });
  });
});
