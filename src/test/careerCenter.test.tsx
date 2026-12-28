import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import * as edgeFn from "@/lib/edgeFn";
import CareerCenter, { plain, getLocationGreeting, resolveLocationLabel } from "@/pages/dashboard/CareerCenter";

vi.mock("@/lib/edgeFn", () => ({
  callCloudFn: vi.fn(),
}));

vi.mock("@/pages/dashboard/UserLayout", () => ({
  UserLayout: ({ children }: { children: React.ReactNode }) => <div data-testid="user-layout">{children}</div>,
}));

vi.mock("@/lib/store", () => ({
  useApp: (selector: (s: { currentUser: () => { name: string } | null }) => unknown) =>
    selector({ currentUser: () => ({ name: "Ama Mensah" }) }),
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
    vi.mocked(edgeFn.callCloudFn).mockReset();
  });

  it("calls Lovable Supabase dipa-chat career_center_search and renders zero asterisks", async () => {
    vi.mocked(edgeFn.callCloudFn).mockResolvedValueOnce({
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
    });

    const { container } = render(
      <MemoryRouter>
        <CareerCenter />
      </MemoryRouter>
    );

    expect(screen.getByText(/Good (morning|afternoon|evening), Ama/)).toBeInTheDocument();
    expect(screen.getByText("Explore career pathways, professional requirements and relevant opportunities.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search career or field"), {
      target: { value: "Software Engineering" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Software Engineering" })).toBeInTheDocument();
    });

    expect(edgeFn.callCloudFn).toHaveBeenCalledWith(
      "dipa-chat",
      expect.objectContaining({
        mode: "career_center_search",
        messages: [{ role: "user", content: "Software Engineering" }],
      })
    );

    expect(container.textContent).not.toContain("*");

    fireEvent.click(screen.getByRole("tab", { name: "Education" }));
    expect(screen.getByText("KNUST")).toBeInTheDocument();
    expect(container.textContent).not.toContain("*");

    fireEvent.click(screen.getByRole("tab", { name: "Opportunities" }));
    expect(screen.getByText("STEM Award")).toBeInTheDocument();
    expect(container.textContent).not.toContain("*");

    fireEvent.click(screen.getByRole("tab", { name: "Professional practice" }));
    expect(screen.getByText("Protect user privacy")).toBeInTheDocument();
    expect(container.textContent).not.toContain("*");
  });

  it("handles empty sources array gracefully when served by Lovable AI fallback", async () => {
    vi.mocked(edgeFn.callCloudFn).mockResolvedValueOnce({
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
    });

    render(
      <MemoryRouter>
        <CareerCenter />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Search career or field"), {
      target: { value: "Renewable Energy" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Renewable Energy Engineering" })).toBeInTheDocument();
    });
    expect(screen.getByText("No external source links returned for this search.")).toBeInTheDocument();
  });
});
