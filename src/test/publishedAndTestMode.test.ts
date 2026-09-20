import { describe, it, expect, beforeEach, vi } from "vitest";
import { useApp } from "@/lib/store";
import { appwrite } from "@/lib/appwrite";
import { setSimulatedPlan, getSimulatedPlan } from "@/hooks/useLiveSubscription";
import { supabase } from "@/integrations/supabase/client";

vi.mock("@/lib/edgeFn", () => ({
  callAdminFn: vi.fn().mockResolvedValue({ success: true }),
}));

describe("Published Content Stability & Test Mode Tests", () => {
  beforeEach(() => {
    localStorage.clear();

    // Mock supabase calls to resolve immediately without network delay
    vi.spyOn(supabase, "from").mockImplementation((table: string) => {
      const builder: any = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        then: (resolve: any) => Promise.resolve({ data: [], error: null }).then(resolve),
      };
      return builder;
    });

    // Reset store state
    useApp.setState({
      books: [],
      careers: [],
      opportunities: [],
      scholarships: [],
      institutions: [],
      settings: {
        platformName: "Adesua",
        supportEmail: "support@amineva.com",
        testMode: false,
        dipaEnabled: true,
        paymentsEnabled: false,
        pwaPrompt: true,
        theme: "light",
        language: "en",
        notifications: true,
        demoVideoUrl: "",
        demoVideoEnabled: true,
        demoVideoProvider: "youtube",
        demoVideoTitle: "Overview",
      },
    });
  });

  it("does not revive local published items after an authoritative refresh", async () => {
    const sampleBook = {
      id: "book-101",
      title: "Ghanaian Literature Standard Edition",
      author: "Kofi Mensah",
      kind: "adesua" as const,
      category: "English",
      level: "SHS" as const,
      description: "Comprehensive SHS study guide",
      lessons: [],
      status: "published" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      versions: [],
      access: "free" as const,
    };

    useApp.setState({ books: [sampleBook] });

    // Trigger refresh
    await useApp.getState().refresh();

    // A successful Appwrite response is authoritative, even when it is empty.
    const currentBooks = useApp.getState().books;
    expect(currentBooks.some((b) => b.id === "book-101")).toBe(false);
  });

  it("persists testMode setting when configured locally", async () => {
    // Set testMode to true
    await useApp.getState().setSettings({ testMode: true });
    expect(useApp.getState().settings.testMode).toBe(true);

    // Refresh store
    await useApp.getState().refresh();

    // Verify testMode remains true
    expect(useApp.getState().settings.testMode).toBe(true);
  });

  it("handles simulated plan storage correctly", () => {
    setSimulatedPlan("pro");
    expect(getSimulatedPlan()).toBe("pro");

    setSimulatedPlan("free");
    expect(getSimulatedPlan()).toBe("none");
  });

  it("prevents removed items from reappearing even when remote backend returns them", async () => {
    const sampleBook = {
      id: "book-to-delete-101",
      title: "Temporary Study Module",
      author: "Test Author",
      kind: "adesua" as const,
      category: "Science",
      level: "SHS" as const,
      description: "Will be deleted",
      lessons: [],
      status: "published" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      versions: [],
      access: "free" as const,
    };

    useApp.setState({ books: [sampleBook] });

    // Remove book via store
    await useApp.getState().removeBook("book-to-delete-101");
    expect(useApp.getState().books.some((b) => b.id === "book-to-delete-101")).toBe(false);

    // Mock remote backend returning the deleted item as if remote delete failed
    vi.spyOn(supabase, "from").mockImplementation((table: string) => {
      const builder: any = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        then: (resolve: any) =>
          Promise.resolve({
            data: table === "books" ? [sampleBook] : [],
            error: null,
          }).then(resolve),
      };
      return builder;
    });

    // Refresh store
    await useApp.getState().refresh();

    // Verify deleted book is tombstoned and DOES NOT reappear in store state
    expect(useApp.getState().books.some((b) => b.id === "book-to-delete-101")).toBe(false);
  });

  it("ensures remote test_mode=true overrides stale local false in PWA mode", async () => {
    // Pre-populate stale local storage as false (e.g. initial PWA state)
    localStorage.setItem("adesua-test-mode", "false");

    // Mock appwrite platform_settings return test_mode = true
    vi.spyOn(appwrite, "listDocuments").mockImplementation(async (collection: string) => {
      if (collection === "platform_settings") {
        return { documents: [{ test_mode: true }] } as any;
      }
      return { documents: [] } as any;
    });

    await useApp.getState().refresh();

    // Verify testMode resolves to true and writes back to localStorage
    expect(useApp.getState().settings.testMode).toBe(true);
    expect(localStorage.getItem("adesua-test-mode")).toBe("true");
  });

  it("verifies hasAccess grants full access when testMode is true", () => {
    useApp.setState({ settings: { ...useApp.getState().settings, testMode: true } });

    expect(useApp.getState().hasAccess("free")).toBe(true);
    expect(useApp.getState().hasAccess("basic")).toBe(true);
    expect(useApp.getState().hasAccess("growth")).toBe(true);
    expect(useApp.getState().hasAccess("pro")).toBe(true);
  });
});
