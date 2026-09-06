import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, AlertCircle } from "lucide-react";
import logo from "@/assets/adesua-logo.png";

const IDLE_MS = 20 * 60 * 1000; // 20 minutes
const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "wheel"];

/**
 * Locks the workspace after 20 minutes of inactivity. The learner unlocks with
 * their 6-digit PIN only; a failed PIN drops them back to the main login page.
 */
export function IdleScreenSaver() {
  const navigate = useNavigate();
  const currentUserId = useApp((s) => s.currentUserId);
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));

  const [locked, setLocked] = useState(false);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<number>();

  const reset = useCallback(() => {
    window.clearTimeout(timer.current);
    if (!currentUserId || locked) return;
    timer.current = window.setTimeout(() => setLocked(true), IDLE_MS);
  }, [currentUserId, locked]);

  useEffect(() => {
    if (!currentUserId) {
      setLocked(false);
      window.clearTimeout(timer.current);
      return;
    }
    reset();
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      window.clearTimeout(timer.current);
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [currentUserId, reset]);

  if (!locked || !currentUserId) return null;

  const bailToLogin = async () => {
    await useApp.getState().signOut();
    setLocked(false);
    setPin("");
    navigate("/login", { replace: true });
  };

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(pin)) {
      setError("Enter your 6-digit PIN.");
      return;
    }
    setBusy(true);
    const res = await useApp.getState().signInWithAdesuaId(user?.adesuaId ?? "", pin);
    setBusy(false);
    if (res.ok) {
      setPin("");
      setLocked(false);
      reset();
      return;
    }
    setError("Incorrect PIN. Please try again or sign in with a different account.");
  };

  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#0F172A] px-6 text-white">
      <img
        src={logo}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute w-[520px] max-w-[80vw] opacity-[0.07] blur-[1px]"
      />

      <div className="relative z-10 w-full max-w-sm text-center">
        <p className="font-serif text-3xl font-bold leading-snug tracking-tight">
          Guide Your Career to Success
        </p>
        <p className="mt-2 text-xs uppercase tracking-[0.25em] text-white/50">Adesua</p>

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
          <div className="flex items-center justify-center gap-2 text-sm font-semibold">
            <Lock className="h-4 w-4 text-[#E87A24]" />
            Session locked
          </div>
          <p className="mt-1 text-xs text-white/60">
            {user?.name ? `Welcome back, ${user.name.split(" ")[0]}. ` : ""}
            Enter your PIN to continue.
          </p>

          <form onSubmit={unlock} className="mt-5 space-y-3">
            <Input
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              disabled={busy}
              className="h-12 border-white/20 bg-white/10 text-center text-lg tracking-[0.6em] text-white placeholder:text-white/30"
            />

            {error && (
              <div className="flex items-center justify-center gap-2 text-xs text-amber-300">
                <AlertCircle className="h-3.5 w-3.5" /> {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={busy}
              className="h-11 w-full bg-[#E87A24] font-bold text-white hover:bg-[#d06a19]"
            >
              {busy ? "Unlocking..." : "Unlock"}
            </Button>
          </form>

          <button
            type="button"
            onClick={bailToLogin}
            className="mt-4 text-xs text-white/50 underline-offset-4 hover:text-white hover:underline"
          >
            Sign in with a different account
          </button>
        </div>
      </div>
    </div>
  );
}
