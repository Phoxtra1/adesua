import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CareerCenter, { plain, getLocationGreeting, resolveLocationLabel } from "@/pages/dashboard/CareerCenter";
import { supabase } from "@/integrations/supabase/client";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      refreshSession: vi.fn(),
    },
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
  it("strips all markdown asterisks, bullets, headings, emphasis noise, and internal provider names", () => {
    expect(plain("**Software *Engineering***")).toBe("Software Engineering");
    expect(plain("* *Lead* backend architect*")).toBe("Lead backend architect");
    expect(plain("• ### **Data** `Science` __track__")).toBe("Data Science track");
    expect(plain("Salary: GHS 120,000* per year**")).toBe("Salary: GHS 120,000 per year");
    expect(plain("- Build resilient APIs")).toBe("Build resilient APIs");
    expect(plain("Hello! I am Gemini, a large language model built by Google.")).toBe(
      "Hello! I am Dipa, Adesua's AI career guide."
    );
    expect(plain("Powered by Lovable AI and Supabase")).toBe(
      "Powered by Dipa and Adesua"
    );
    expect(plain("Google Cloud and Google Career Certificates")).toBe(
      "Google Cloud and Google Career Certificates"
    );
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
    vi.mocked(supabase.auth.refreshSession).mockReset();
    vi.mocked(supabase.functions.invoke).mockReset();
  });

  it("invokes the dedicated Dipa career-search function on primary Supabase with the learner session", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({
      data: { session: { access_token: "test-token" } },
      error: null,
    } as any);
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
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

    expect(supabase.functions.invoke).toHaveBeenCalledWith(
      "career-search",
      expect.objectContaining({
        body: expect.objectContaining({
          query: "I want to build backends, manage databases and run my own cloud-based business",
          user_level: "SHS",
          messages: [{ role: "user", content: "I want to build backends, manage databases and run my own cloud-based business" }],
        }),
        headers: {
          Authorization: "Bearer test-token",
        },
      })
    );

    expect(container.textContent).not.toContain("*");
    expect(screen.getByText("KNUST")).toBeInTheDocument();
    expect(screen.getByText("STEM Award")).toBeInTheDocument();
    expect(screen.getByText("Protect user privacy")).toBeInTheDocument();
  });

  it("handles empty further-reading links gracefully", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({
      data: { session: { access_token: "test-token" } },
      error: null,
    } as any);
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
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

  it("refreshes an expiring Adesua session token before invoking career-search", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({
      data: {
        session: {
          access_token: "stale-token",
          expires_at: Math.floor(Date.now() / 1000) - 10,
        },
      },
      error: null,
    } as any);
    vi.mocked(supabase.auth.refreshSession).mockResolvedValueOnce({
      data: { session: { access_token: "fresh-token" } },
      error: null,
    } as any);
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: {
        result: {
          title: "Civil Engineering",
          overview: "Build safe public infrastructure.",
          roles: ["Structural Engineer"],
          benefits: ["Tangible impact"],
          duration: "4 years",
          income: "Unavailable",
          education: ["BSc Civil Engineering"],
          jurisdiction: ["Ghana Institution of Engineering"],
          institutions: [],
          scholarships: [],
          training: [],
          risks: ["Site safety"],
          ethics: ["Public safety first"],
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
      target: { value: "Civil Engineering" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search career" }));
    await waitFor(() => expect(screen.getByText("Your Adesua session has expired. Please sign in again.")).toBeInTheDocument());
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
  });

  it("refreshes an expiring Adesua session token before invoking career-search", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({
      data: {
        session: {
          access_token: "stale-token",
          expires_at: Math.floor(Date.now() / 1000) - 10,
        },
      },
      error: null,
    } as any);
    vi.mocked(supabase.auth.refreshSession).mockResolvedValueOnce({
      data: { session: { access_token: "fresh-token" } },
      error: null,
    } as any);
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: {
        result: {
          title: "Civil Engineering",
          overview: "Build safe public infrastructure.",
          roles: ["Structural Engineer"],
          benefits: ["Tangible impact"],
          duration: "4 years",
          income: "Unavailable",
          education: ["BSc Civil Engineering"],
          jurisdiction: ["Ghana Institution of Engineering"],
          institutions: [],
          scholarships: [],
          training: [],
          risks: ["Site safety"],
          ethics: ["Public safety first"],
        },
        sources: [],
      },
      error: null,
    } as any);

    render(<MemoryRouter><CareerCenter /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("Search a career"), { target: { value: "Civil Engineering" } });
    fireEvent.click(screen.getByRole("button", { name: "Search career" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "Civil Engineering" })).toBeInTheDocument());
    expect(supabase.auth.refreshSession).toHaveBeenCalledTimes(1);
    expect(supabase.functions.invoke).toHaveBeenCalledWith(
      "career-search",
      expect.objectContaining({
        body: expect.objectContaining({ query: "Civil Engineering" }),
        headers: { Authorization: "Bearer fresh-token" },
      })
    );
  });

  it("shows the Dipa error without leaking internal provider names and permits a manual retry", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: { access_token: "test-token" } }, error: null } as any);
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({ data: null, error: { message: "Request failed", context: { json: async () => ({ error: "Dipa is momentarily busy. Please try your search again in a few seconds." }) } } } as any);
    const { container } = render(<MemoryRouter><CareerCenter /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("Search a career"), { target: { value: "Medicine" } });
    fireEvent.click(screen.getByRole("button", { name: "Search career" }));
    await waitFor(() => expect(screen.getByText("Dipa is momentarily busy. Please try your search again in a few seconds.")).toBeInTheDocument());
    expect(supabase.functions.invoke).toHaveBeenCalledTimes(1);
    expect(container.textContent).not.toMatch(/gemini|supabase|lovable/i);
    expect(screen.getByLabelText("Search a career")).toHaveValue("Medicine");
    expect(screen.getByRole("button", { name: "Search career" })).toBeEnabled();
  });
});
