import { describe, it, expect, beforeEach, vi } from "vitest";
import { useApp } from "@/lib/store";
import { setSimulatedPlan, getSimulatedPlan } from "@/hooks/useLiveSubscription";
import { supabase } from "@/integrations/supabase/client";

describe("Published Content Stability & Test Mode Tests", () => {
  beforeEach(() => {
    localStorage.clear();

    // Mock supabase calls to resolve immediately without network delay
    vi.spyOn(supabase, "from").mockImplementation((table: string) => {
      const builder: any = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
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

  it("retains local published items when refresh is triggered", async () => {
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

    // Verify sampleBook is strictly retained in store state
    const currentBooks = useApp.getState().books;
    expect(currentBooks.some((b) => b.id === "book-101")).toBe(true);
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
});
