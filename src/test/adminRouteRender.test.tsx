import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "@/App";
import { useApp } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";

describe("Admin route protection", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    window.history.replaceState({}, "", "/admin");
    useApp.setState({
      users: [],
      books: [],
      currentUserId: null,
      ready: true,
      isAdmin: false,
    });
  });

  it("redirects to sign-in when the server does not authorize administrator access", async () => {
    vi.spyOn(supabase.functions, "invoke").mockResolvedValue({
      data: { authorized: false },
      error: null,
    } as any);

    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Adesua Access Portal" }),
    ).toBeInTheDocument();
    expect(supabase.functions.invoke).toHaveBeenCalledWith("cloud-data", {
      body: { action: "admin_session_check" },
      headers: {},
    });
  });

  it("renders the administrator console only after server authorization", async () => {
    vi.spyOn(supabase.functions, "invoke").mockResolvedValue({
      data: { authorized: true },
      error: null,
    } as any);

    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Admin Console" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Platform management, stats, and real-time user configurations"),
    ).toBeInTheDocument();
  });
});
