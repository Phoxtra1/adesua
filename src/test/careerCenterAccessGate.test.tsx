import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const mocks = vi.hoisted(() => ({
  useApp: vi.fn(),
  from: vi.fn(),
}));

vi.mock("@/lib/store", () => ({ useApp: mocks.useApp }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from },
}));

import { CareerCenterAccessGate } from "@/components/user/CareerCenterAccessGate";

function renderGate() {
  return render(
    <MemoryRouter initialEntries={["/career-center"]}>
      <Routes>
        <Route
          path="/career-center"
          element={
            <CareerCenterAccessGate>
              <p>Career Center unlocked</p>
            </CareerCenterAccessGate>
          }
        />
        <Route path="/assessment" element={<p>Assessment required route</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Career Center assessment access gate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useApp.mockImplementation((selector: (state: any) => unknown) =>
      selector({
        currentUserId: "user-1",
        currentUser: () => ({
          id: "user-1",
          level: "JHS",
          createdAt: "2025-08-10T10:00:00.000Z",
        }),
      }),
    );
  });

  it("immediately releases existing JHS accounts without checking assessment records", async () => {
    renderGate();

    expect(await screen.findByText("Career Center unlocked")).toBeInTheDocument();
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("does not enforce assessment for an existing SHS account with a false flag", async () => {
    mocks.useApp.mockImplementation((selector: (state: any) => unknown) =>
      selector({
        currentUserId: "user-1",
        currentUser: () => ({
          id: "user-1",
          level: "SHS",
          careerAssessmentRequired: false,
          createdAt: "2024-03-01T09:00:00.000Z",
        }),
      }),
    );

    renderGate();

    expect(await screen.findByText("Career Center unlocked")).toBeInTheDocument();
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it.each(["JHS", "SHS"])("still redirects a newly enforced %s account in Test Mode until assessment completion", async (level) => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
    const limit = vi.fn(() => ({ maybeSingle }));
    const eqSection = vi.fn(() => ({ limit }));
    const eqUser = vi.fn(() => ({ eq: eqSection }));
    const select = vi.fn(() => ({ eq: eqUser }));
    mocks.from.mockReturnValue({ select });

    mocks.useApp.mockImplementation((selector: (state: any) => unknown) =>
      selector({
        currentUserId: "user-1",
        settings: { testMode: true },
        currentUser: () => ({
          id: "user-1",
          level,
          careerAssessmentRequired: true,
          createdAt: new Date().toISOString(),
        }),
      }),
    );

    renderGate();

    expect(await screen.findByText("Assessment required route")).toBeInTheDocument();
    expect(mocks.from).toHaveBeenCalledWith("assessments");
  });

  it.each(["JHS", "SHS"])("releases a new %s learner after compulsory assessment completion in Test Mode", async (level) => {
    const query: any = {};
    for (const method of ["select", "eq", "limit"]) query[method] = vi.fn(() => query);
    query.maybeSingle = vi.fn().mockResolvedValue({ data: { id: "completed-assessment" }, error: null });
    mocks.from.mockReturnValue(query);
    mocks.useApp.mockImplementation((selector: (state: any) => unknown) => selector({
      currentUserId: "user-1",
      settings: { testMode: true },
      currentUser: () => ({ id: "user-1", level, careerAssessmentRequired: true }),
    }));
    renderGate();
    expect(await screen.findByText("Career Center unlocked")).toBeInTheDocument();
    expect(query.eq).toHaveBeenCalledWith("section", "Multi-Stage Profile");
  });
});
