import { describe, it, expect, beforeEach, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { ScreenSaver } from "@/components/ScreenSaver";
import Login from "@/pages/Login";
import { useApp } from "@/lib/store";
import type { User } from "@/lib/types";

const dummyUser: User = {
  id: "usr-screensaver-test",
  adesuaId: "AS-123-4567",
  recoveryCode: "REC123456",
  email: "test.learner@adesua.org",
  name: "Kofi Mensah",
  institution: "University of Ghana",
  level: "Tertiary",
  accountType: "individual",
  status: "approved",
  lastSeen: new Date().toISOString(),
  skills: [],
  goals: [],
  careerInterests: [],
  documents: [],
  online: true,
  createdAt: new Date().toISOString(),
  plan: "basic",
};

describe("ScreenSaver PIN Retry Limit & Login Session Status", () => {
  beforeEach(() => {
    localStorage.clear();
    useApp.setState({
      currentUserId: dummyUser.id,
      users: [dummyUser],
      signInWithAdesuaId: vi.fn().mockImplementation(async (id: string, pin: string) => {
        if (pin === "123456") return { ok: true };
        return { ok: false, error: "Invalid Adesua ID or PIN." };
      }),
      signOut: vi.fn().mockImplementation(async (reason?: string) => {
        if (reason) localStorage.setItem("adesua_logout_reason", reason);
        useApp.setState({ currentUserId: null });
      }),
    });
  });

  it("renders screen saver when open and unlocks on correct PIN", async () => {
    const onUnlock = vi.fn();
    render(
      <BrowserRouter>
        <ScreenSaver open={true} onUnlock={onUnlock} />
      </BrowserRouter>
    );

    expect(screen.getByTestId("screensaver-overlay")).toBeInTheDocument();
    expect(screen.getByText("Kofi Mensah")).toBeInTheDocument();

    const pinInput = screen.getByTestId("screensaver-pin-input");
    fireEvent.change(pinInput, { target: { value: "123456" } });

    const unlockBtn = screen.getByTestId("screensaver-unlock-btn");
    fireEvent.click(unlockBtn);

    await waitFor(() => {
      expect(onUnlock).toHaveBeenCalled();
    });
  });

  it("enforces PIN retry limit: after 3 failed attempts, signs out user and sets 60-second lockout", async () => {
    const onUnlock = vi.fn();
    render(
      <BrowserRouter>
        <ScreenSaver open={true} onUnlock={onUnlock} />
      </BrowserRouter>
    );

    const pinInput = screen.getByTestId("screensaver-pin-input");
    const unlockBtn = screen.getByTestId("screensaver-unlock-btn");

    // Attempt 1: Failed
    fireEvent.change(pinInput, { target: { value: "000000" } });
    fireEvent.click(unlockBtn);
    await waitFor(() => {
      expect(screen.getByText(/2 attempts remaining/i)).toBeInTheDocument();
    });

    // Attempt 2: Failed
    fireEvent.change(pinInput, { target: { value: "111111" } });
    fireEvent.click(unlockBtn);
    await waitFor(() => {
      expect(screen.getByText(/1 attempt remaining/i)).toBeInTheDocument();
    });

    // Attempt 3: Failed -> Trigger lockout & signout
    fireEvent.change(pinInput, { target: { value: "999999" } });
    fireEvent.click(unlockBtn);

    await waitFor(() => {
      const lockoutUntil = localStorage.getItem("adesua_lockout_until");
      expect(lockoutUntil).not.toBeNull();
      expect(Number(lockoutUntil)).toBeGreaterThan(Date.now());
      expect(localStorage.getItem("adesua_logout_reason")).toBe("pin_retry_limit");
    });
  });

  it("displays visible session status notice on Login screen when signed out due to login on another device", async () => {
    localStorage.setItem("adesua_logout_reason", "another_device");

    render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId("another-device-notice")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Your account was signed out because your Adesua ID was signed into from another device."
        )
      ).toBeInTheDocument();
    });
  });

  it("displays 60-second lockout timer notice on Login screen when screen saver retry limit was reached", async () => {
    const lockoutUntil = Date.now() + 60 * 1000;
    localStorage.setItem("adesua_lockout_until", lockoutUntil.toString());

    render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId("lockout-notice")).toBeInTheDocument();
      expect(screen.getByText(/Exceeded 3 failed PIN attempts on the screen saver/i)).toBeInTheDocument();
      expect(screen.getByText(/Try again in/i)).toBeInTheDocument();
    });

    const submitBtn = screen.getByRole("button", { name: /Account Locked/i });
    expect(submitBtn).toBeDisabled();
  });
});
