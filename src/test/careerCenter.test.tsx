import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CareerCenter, { plain, getLocationGreeting, resolveLocationLabel } from "@/pages/dashboard/CareerCenter";
import { supabase } from "@/integrations/supabase/client";
import { legacySupabase } from "@/integrations/supabase/legacyClient";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
    },
    functions: {
      invoke: vi.fn(),
    },
  },
}));

vi.mock("@/integrations/supabase/legacyClient", () => ({
  legacySupabase: {
    functions: {
      invoke: vi.fn(),
    },
  },
}));

vi.mock("@/pages/dashboard/UserLayout", () => ({
  UserLayout: ({ children }: { children: React.ReactNode }) => <div data-testid="user-layout">{children}</div>,
}));

vi.mock("@/lib/store", () => ({
  useApp: (selector: (s: { currentUser: () => { id: string; name: string; level: string } | null }) => unknown) =>
    selector({ currentUser: () => ({ id: "user-1", name: "Ama Mensah", level: "SHS" }) }),
}));

describe("CareerCenter helpers", () => {
  it("strips all markdown asterisks, bullets, headings, and emphasis noise", () => {
    expect(plain("**Software *Engineering***")).toBe("Software Engineering");
    expect(plain("* *Lead* backend architect*")).toBe("Lead backend architect");
    expect(plain("• ### **Data** `Science` __track__")).toBe("Data Science track");
    expect(plain("Salary: GHS 120,000* per year**")).toBe("Salary: GHS 120,000 per year");
    expect(plain("- Build resilient APIs")).toBe("Build resilient APIs");
  });

  it("derives friendly location-based greetings from timezone and hour", () => {
    expect(resolveLocationLabel("Africa/Accra")).toBe("Accra, Ghana");
    expect(resolveLocationLabel("Africa/Lagos")).toBe("Lagos, Nigeria");
    expect(resolveLocationLabel("America/New_York")).toBe("New York");

    expect(getLocationGreeting({ hour: 9, timeZone: "Africa/Accra", firstName: "Ama" }).text).toBe(
      "Good morning, Ama · Accra, Ghana"
    );
    expect(getLocationGreeting({ hour: 14, timeZone: "Africa/Lagos" }).text).toBe(
      "Good afternoon · Lagos, Nigeria"
    );
    expect(getLocationGreeting({ hour: 20, timeZone: "Europe/London", firstName: "Kwame" }).text).toBe(
      "Good evening, Kwame · London, UK"
    );
  });
});

describe("CareerCenter component", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    vi.mocked(supabase.auth.getSession).mockReset();
    vi.mocked(supabase.functions.invoke).mockReset();
    vi.mocked(legacySupabase.functions.invoke).mockReset();
  });

  it("invokes only the dedicated Lovable Cloud Career Center AI with the learner session and preserves the existing reader", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({
      data: { session: { access_token: "test-token" } },
      error: null,
    } as any);
    vi.mocked(legacySupabase.functions.invoke).mockResolvedValueOnce({
      data: {
        result: {
          title: "**Software *Engineering***",
          overview: "Design **reliable** and *scalable* systems*.",
          roles: ["* **Backend Developer**", "- *Systems Architect*"],
          benefits: ["* Strong **global** demand"],
          duration: "**4 years** *BSc*",
          income: "Estimated *GHS 120,000* annually*",
          education: ["* **Computer Science** degree"],
          jurisdiction: ["* **Ghana** Institution of Engineering*"],
          institutions: [
            {
              name: "**KNUST***",
              programme: "*BSc Computer Science*",
              details: "Verify **admissions** directly.",
              deadline: "*May 2027*",
              url: "https://example.edu/cs",
            },
          ],
          scholarships: [
            {
              name: "**STEM Award***",
              details: "*Full tuition* grant",
              deadline: "Open*",
              url: "https://example.org/award",
            },
          ],
          training: [],
          funding: [],
          freeTraining: [],
          apprenticeships: [],
          risks: ["* **Fast-changing** tools*"],
          ethics: ["* Protect **user privacy***"],
        },
        sources: [{ uri: "https://example.edu/source", title: "**Official *Guide***" }],
        level: "SHS*",
      },
      error: null,
    } as any);

    const { container } = render(
      <MemoryRouter>
        <CareerCenter />
      </MemoryRouter>
    );

    expect(screen.getByText(/Akwaaba, Ama\./)).toBeInTheDocument();
    expect(screen.getByText("Career Intelligence")).toBeInTheDocument();

    const collapseBtn = screen.getByRole("button", { name: "Collapse search panel" });
    fireEvent.click(collapseBtn);
    expect(screen.getByRole("button", { name: "Show search panel" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show search panel" }));
    expect(screen.getByRole("button", { name: "Collapse search panel" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search a career"), {
      target: { value: "I want to build backends, manage databases and run my own cloud-based business" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search career" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Software Engineering" })).toBeInTheDocument();
    });

    expect(legacySupabase.functions.invoke).toHaveBeenCalledWith(
      "dipa-chat",
      expect.objectContaining({
        body: expect.objectContaining({
          mode: "career_center_search",
          user_level: "SHS",
          messages: [{ role: "user", content: "I want to build backends, manage databases and run my own cloud-based business" }],
        }),
        headers: {
          "x-adesua-user-token": "test-token",
        },
      })
    );
    expect(supabase.functions.invoke).not.toHaveBeenCalled();

    expect(container.textContent).not.toContain("*");
    expect(screen.getByText("KNUST")).toBeInTheDocument();
    expect(screen.getByText("STEM Award")).toBeInTheDocument();
    expect(screen.getByText("Protect user privacy")).toBeInTheDocument();
  });

  it("handles empty further-reading links gracefully when served by Lovable AI", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({
      data: { session: { access_token: "test-token" } },
      error: null,
    } as any);
    vi.mocked(legacySupabase.functions.invoke).mockResolvedValueOnce({
      data: {
        result: {
          title: "Renewable Energy Engineering",
          overview: "Work on solar and grid modernization.",
          roles: ["Solar Engineer"],
          benefits: ["Growing green sector"],
          duration: "4 years",
          income: "Unavailable",
          education: ["Electrical Engineering"],
          jurisdiction: ["Verify with Energy Commission Ghana"],
          institutions: [],
          scholarships: [],
          training: [],
          risks: ["Field safety hazards"],
          ethics: ["Environmental stewardship"],
        },
        sources: [],
      },
      error: null,
    } as any);

    render(
      <MemoryRouter>
        <CareerCenter />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Search a career"), {
      target: { value: "Renewable Energy" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search career" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Renewable Energy Engineering" })).toBeInTheDocument();
    });
    expect(screen.getByText("No source links were included in this response.")).toBeInTheDocument();
  });

  it("does not spend AI credits when the learner session is absent", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({ data: { session: null }, error: null });
    render(<MemoryRouter><CareerCenter /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("Search a career"), { target: { value: "Medicine" } });
    fireEvent.click(screen.getByRole("button", { name: "Search career" }));
    await waitFor(() => expect(screen.getByText("Your Adesua session has expired. Please sign in again.")).toBeInTheDocument());
    expect(legacySupabase.functions.invoke).not.toHaveBeenCalled();
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
  });

  it("shows the Cloud AI error and permits a manual retry without replaying the request", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: { access_token: "test-token" } }, error: null } as any);
    vi.mocked(legacySupabase.functions.invoke).mockResolvedValueOnce({ data: null, error: { message: "Request failed", context: { json: async () => ({ error: "Career research is temporarily busy. Please try again shortly." }) } } } as any);
    render(<MemoryRouter><CareerCenter /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("Search a career"), { target: { value: "Medicine" } });
    fireEvent.click(screen.getByRole("button", { name: "Search career" }));
    await waitFor(() => expect(screen.getByText("Career research is temporarily busy. Please try again shortly.")).toBeInTheDocument());
    expect(legacySupabase.functions.invoke).toHaveBeenCalledTimes(1);
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Search a career")).toHaveValue("Medicine");
    expect(screen.getByRole("button", { name: "Search career" })).toBeEnabled();
  });
});
