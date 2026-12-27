import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "@/App";
import { useApp } from "@/lib/store";

describe("Admin route startup", () => {
  beforeEach(() => {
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

  it("keeps the system manager console accessible without a route-level login gate", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Admin Console" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Platform management, stats, and real-time user configurations"),
    ).toBeInTheDocument();
  });
});
