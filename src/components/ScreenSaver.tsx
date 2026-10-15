import React, { useState, useEffect } from "react";
import { useApp } from "@/lib/store";
import { useNavigate } from "react-router-dom";
import { Lock, ShieldAlert, KeyRound, ArrowRight, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isValidPin } from "@/lib/id-generator";

interface ScreenSaverProps {
  open: boolean;
  onUnlock: () => void;
}

export function ScreenSaver({ open, onUnlock }: ScreenSaverProps) {
  const navigate = useNavigate();
  const { currentUserId, users, signInWithAdesuaId, signOut } = useApp();
  const user = users.find((u) => u.id === currentUserId);

  // Cache user metadata to guarantee instant render even during cold reloads
  useEffect(() => {
    if (user?.photo) {
      try {
        localStorage.setItem("adesua_user_photo", user.photo);
      } catch (e) { /* ignore */ }
    }
    if (user?.name) {
      try {
        localStorage.setItem("adesua_user_name", user.name);
      } catch (e) { /* ignore */ }
    }
  }, [user]);

  const cachedPhoto = typeof window !== "undefined" ? localStorage.getItem("adesua_user_photo") || undefined : undefined;
  const cachedName = typeof window !== "undefined" ? localStorage.getItem("adesua_user_name") || undefined : undefined;
  const displayPhoto = user?.photo || cachedPhoto;
  const displayName = user?.name || cachedName || "Adesua Account Owner";

  const [pin, setPin] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [timeStr, setTimeStr] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [isShaking, setIsShaking] = useState(false);

  // Update clock every second while open
  useEffect(() => {
    if (!open) return;
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      );
      setDateStr(
        now.toLocaleDateString(undefined, {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [open]);

  // Reset PIN and errors when screen saver opens
  useEffect(() => {
    if (open) {
      setPin("");
      setError("");
      setIsShaking(false);
    }
  }, [open]);

  if (!open) return null;

  const remainingAttempts = Math.max(0, 3 - failedAttempts);

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 600);
  };

  const handleSubmitPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!isValidPin(pin)) {
      setError("PIN must be exactly 6 numeric digits.");
      triggerShake();
      return;
    }

    // Resolve user's Adesua ID from active user object or fallback to cached state / active user ID
    let adesuaId = user?.adesuaId;
    if (!adesuaId && currentUserId) {
      const matched = users.find((u) => u.id === currentUserId);
      adesuaId = matched?.adesuaId;
    }
    if (!adesuaId) {
      // Check stored PIN flags or last active user cached ID if user object is temporarily re-evaluating
      const lastActiveId = localStorage.getItem("adesua_current_user_id") || localStorage.getItem("adesua-last-active-user-id");
      if (lastActiveId) {
        const matched = users.find((u) => u.id === lastActiveId);
        adesuaId = matched?.adesuaId;
      }
    }

    if (!adesuaId) {
      // Final fallback if profile not loaded at all
      try {
        localStorage.removeItem("adesua_screen_locked");
      } catch (e) { /* ignore */ }
      await signOut("pin_retry_limit");
      navigate("/login?reason=lockout");
      return;
    }

    setBusy(true);

    try {
      const res = await signInWithAdesuaId(adesuaId, pin, { isUnlock: true });
      setBusy(false);

      if (res.ok) {
        setFailedAttempts(0);
        setPin("");
        setError("");
        try {
          localStorage.setItem("adesua_screen_locked", "false");
        } catch (e) { /* ignore */ }
        onUnlock();
      } else {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        setPin("");
        triggerShake();

        if (nextAttempts >= 3) {
          // Exceeded retry limit! Lockout for 60 seconds and sign out to sign-in page
          const lockoutUntil = Date.now() + 60 * 1000;
          try {
            localStorage.setItem("adesua_lockout_until", lockoutUntil.toString());
            localStorage.setItem("adesua_logout_reason", "pin_retry_limit");
            localStorage.removeItem("adesua_screen_locked");
          } catch (e) { /* ignore */ }

          await signOut("pin_retry_limit");
          navigate("/login?reason=lockout");
        } else {
          const left = 3 - nextAttempts;
          setError(`Incorrect PIN. ${left} attempt${left === 1 ? "" : "s"} remaining.`);
        }
      }
    } catch (err: any) {
      setBusy(false);
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      setPin("");
      triggerShake();

      if (nextAttempts >= 3) {
        const lockoutUntil = Date.now() + 60 * 1000;
        try {
          localStorage.setItem("adesua_lockout_until", lockoutUntil.toString());
          localStorage.setItem("adesua_logout_reason", "pin_retry_limit");
          localStorage.removeItem("adesua_screen_locked");
        } catch (e) { /* ignore */ }

        await signOut("pin_retry_limit");
        navigate("/login?reason=lockout");
      } else {
        const left = 3 - nextAttempts;
        setError(`Incorrect PIN. ${left} attempt${left === 1 ? "" : "s"} remaining.`);
      }
    }
  };

  return (
    <div
      data-testid="screensaver-overlay"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-[#1D0C33] bg-gradient-to-br from-[#270E47] via-[#1B0A33] to-[#120424] backdrop-blur-2xl text-white p-6 sm:p-10 select-none overflow-hidden animate-in fade-in duration-300"
    >
      {/* Dynamic Animated Particles & Deep Mauve Glow Accents */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[30rem] h-[30rem] bg-[#5B3E96]/30 rounded-full blur-[100px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute bottom-1/4 right-10 w-96 h-96 bg-[#7C3AED]/20 rounded-full blur-[100px] pointer-events-none animate-pulse duration-700" />

      {/* Floating Animated Dots */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-40">
        <div className="absolute top-12 left-1/6 w-3 h-3 bg-purple-400/40 rounded-full animate-ping duration-1000" />
        <div className="absolute top-1/3 right-1/4 w-2 h-2 bg-amber-400/50 rounded-full animate-bounce duration-1000" />
        <div className="absolute bottom-1/3 left-1/3 w-4 h-4 bg-purple-300/30 rounded-full animate-pulse duration-700" />
      </div>

      {/* Top Bar - Live Clock & Date */}
      <div className="w-full max-w-4xl flex flex-col sm:flex-row items-center justify-between gap-2 border-b border-purple-500/20 pb-6 z-10">
        <div className="flex items-center gap-3 text-purple-300">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/20 border border-purple-500/30 shadow-inner">
            <Lock className="h-5 w-5 text-purple-300 animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-wider text-purple-100 uppercase">Screen Locker</h2>
            <p className="text-xs text-purple-300/70">Adesua Security Shield Active</p>
          </div>
        </div>

        <div className="text-center sm:text-right">
          <p className="text-2xl font-mono font-bold tracking-widest text-purple-100">{timeStr}</p>
          <p className="text-xs text-purple-300/80">{dateStr}</p>
        </div>
      </div>

      {/* Center - User Info & PIN Entry Card */}
      <div
        className={`w-full max-w-md bg-white/10 border border-purple-400/20 rounded-3xl p-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl z-10 transition-transform ${
          isShaking ? "animate-bounce border-red-500/50" : ""
        }`}
      >
        <div className="flex flex-col items-center text-center space-y-4 mb-6">
          <div className="relative">
            {displayPhoto ? (
              <img
                src={displayPhoto}
                alt={displayName}
                className="h-20 w-20 rounded-full object-cover border-2 border-purple-300/30 shadow-lg"
              />
            ) : (
              <div className="h-20 w-20 rounded-full bg-gradient-to-tr from-[#5B3E96] to-[#E87A24] flex items-center justify-center text-white text-2xl font-bold font-serif shadow-lg border-2 border-purple-300/30">
                {displayName ? displayName.charAt(0).toUpperCase() : <UserIcon className="h-8 w-8" />}
              </div>
            )}
            <div className="absolute -bottom-1 -right-1 bg-[#E87A24] text-white p-1.5 rounded-full border-2 border-[#1D0C33]">
              <Lock className="h-3.5 w-3.5" />
            </div>
          </div>

          <div>
            <h3 className="text-xl font-bold font-serif text-white">{displayName}</h3>
          </div>
        </div>

        <form onSubmit={handleSubmitPin} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-purple-200 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-[#E87A24]" /> Enter 6-digit PIN to unlock
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  failedAttempts >= 2
                    ? "text-red-400"
                    : failedAttempts === 1
                    ? "text-amber-300"
                    : "text-purple-300/70"
                }`}
              >
                {failedAttempts > 0 ? `${remainingAttempts} attempt${remainingAttempts === 1 ? "" : "s"} left` : "3 attempts max"}
              </span>
            </label>

            <Input
              data-testid="screensaver-pin-input"
              type="password"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              autoFocus
              disabled={busy}
              className="h-12 text-center text-xl tracking-[0.5em] font-mono bg-black/40 border-purple-400/30 text-white placeholder:text-white/20 focus:border-[#E87A24] focus:ring-[#E87A24]/30"
            />
          </div>

          {error && (
            <div
              data-testid="screensaver-error-msg"
              className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/20 p-3 text-xs text-red-200 animate-in fade-in"
            >
              <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <Button
            data-testid="screensaver-unlock-btn"
            type="submit"
            disabled={busy || pin.length !== 6}
            className="w-full h-11 bg-gradient-to-r from-[#E87A24] to-[#5B3E96] hover:from-[#d46613] hover:to-[#4a327d] text-white font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
          >
            {busy ? "Verifying..." : "Unlock Session"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      </div>

      {/* Bottom Footer Info */}
      <div className="w-full max-w-4xl text-center text-xs text-purple-300/60 z-10">
        <p>Adesua Platform · Idle Security Mode · 3 Failed Attempts will log out session for 60s</p>
      </div>
    </div>
  );
}
