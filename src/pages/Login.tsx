import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, ShieldCheck, WifiOff, RotateCcw, Laptop, Lock, Clock } from "lucide-react";
import { isValidPin } from "@/lib/id-generator";

function checkNetworkError(errMessage?: string) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  if (!errMessage) return false;
  const lower = errMessage.toLowerCase();
  return (
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("network error") ||
    lower.includes("could not reach") ||
    lower.includes("offline") ||
    lower.includes("unable to connect") ||
    lower.includes("connection")
  );
}

function getInitialLogoutReason(): string {
  if (typeof window === "undefined") return "";
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const reasonParam = searchParams.get("reason");
    const storedReason = localStorage.getItem("adesua_logout_reason");
    if (reasonParam === "another_device" || storedReason === "another_device") {
      return "another_device";
    }
    if (reasonParam === "lockout" || storedReason === "pin_retry_limit") {
      return "pin_retry_limit";
    }
    return reasonParam || storedReason || "";
  } catch {
    return "";
  }
}

function getInitialLockoutRemaining(): number {
  if (typeof window === "undefined") return 0;
  try {
    const lockoutUntilRaw = localStorage.getItem("adesua_lockout_until");
    if (lockoutUntilRaw) {
      const lockoutUntil = Number(lockoutUntilRaw);
      const now = Date.now();
      if (lockoutUntil > now) {
        return Math.ceil((lockoutUntil - now) / 1000);
      }
    }
  } catch {}
  return 0;
}

export default function Login() {
  const navigate = useNavigate();
  const signInWithAdesuaId = useApp((s) => s.signInWithAdesuaId);

  const [adesuaId, setAdesuaId] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [isNetworkErr, setIsNetworkErr] = useState(false);

  const [sessionStatusMsg, setSessionStatusMsg] = useState("");
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  useEffect(() => {
    const reason = getInitialLogoutReason();
    if (reason === "another_device") {
      setSessionStatusMsg(
        "Your account was signed out because your Adesua ID was signed into from another device."
      );
    }
    const remaining = getInitialLockoutRemaining();
    if (remaining > 0) {
      setLockoutSeconds(remaining);
    }
  }, []);

  // Ticking countdown timer for lockout duration
  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const interval = setInterval(() => {
      setLockoutSeconds((prev) => {
        if (prev <= 1) {
          try {
            localStorage.removeItem("adesua_lockout_until");
          } catch {}
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [lockoutSeconds]);

  const submitSignin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;

    setError("");
    setIsNetworkErr(false);
    if (!adesuaId.trim()) {
      return setError("Please enter your Adesua ID (AS-XXX-XXXX).");
    }
    if (!isValidPin(pin)) {
      return setError("PIN must be exactly 6 numeric digits.");
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIsNetworkErr(true);
      return;
    }

    setBusy(true);
    try {
      const res = await signInWithAdesuaId(adesuaId, pin);
      setBusy(false);

      if (!res.ok) {
        if (checkNetworkError(res.error)) {
          setIsNetworkErr(true);
        } else {
          setError(res.error ?? "Invalid Adesua ID or PIN.");
        }
        return;
      }
    } catch (err: any) {
      setBusy(false);
      if (checkNetworkError(err?.message)) {
        setIsNetworkErr(true);
      } else {
        setError(err?.message ?? "An unexpected error occurred.");
      }
      return;
    }

    // Clear session status messages upon successful sign-in
    try {
      localStorage.removeItem("adesua_logout_reason");
      localStorage.removeItem("adesua_lockout_until");
    } catch {}

    const state = useApp.getState();
    if (state.isAdmin) {
      navigate("/admin");
    } else if (state.currentUser()?.status === "approved") {
      navigate("/dashboard");
    } else {
      navigate("/pending");
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-slate-900">
      <div className="mb-6">
        <Logo withText={true} size={48} />
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/50 p-8 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
        <div className="mb-6 space-y-1.5 text-center">
          <h1 className="text-2xl font-bold font-serif flex items-center justify-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[#E87A24]" /> Adesua Access Portal
          </h1>
          <p className="text-xs text-muted-foreground">
            Sign in using your Adesua ID and 6-digit PIN.
          </p>
        </div>

        {/* Another device sign out alert notice */}
        {sessionStatusMsg && (
          <div
            data-testid="another-device-notice"
            className="flex items-start gap-3 rounded-xl border border-purple-200 bg-purple-50 p-4 text-xs text-purple-900 shadow-sm mb-4 animate-in fade-in"
          >
            <Laptop className="h-5 w-5 shrink-0 text-[#5B3E96] mt-0.5" />
            <div>
              <p className="font-bold text-[#5B3E96]">Signed Out on Another Device</p>
              <p className="text-purple-800 text-[11.5px] mt-0.5">{sessionStatusMsg}</p>
            </div>
          </div>
        )}

        {/* 60-Second Screen Saver PIN Lockout notice */}
        {lockoutSeconds > 0 && (
          <div
            data-testid="lockout-notice"
            className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 shadow-sm mb-4 animate-in fade-in"
          >
            <Lock className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="font-bold text-amber-900">Screen Saver Lockout Active</p>
              <p className="text-amber-800 text-[11.5px] mt-0.5">
                Exceeded 3 failed PIN attempts on the screen saver. Account access is locked out for 60 seconds.
              </p>
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-200/80 font-mono text-amber-950 font-bold text-[11px]">
                <Clock className="h-3.5 w-3.5 text-amber-700 animate-spin" />
                Try again in {lockoutSeconds} second{lockoutSeconds === 1 ? "" : "s"}
              </div>
            </div>
          </div>
        )}

        <form onSubmit={submitSignin} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="adesua-id" className="text-xs font-semibold">Adesua ID</Label>
            <Input
              id="adesua-id"
              value={adesuaId}
              onChange={(e) => setAdesuaId(e.target.value.toUpperCase())}
              placeholder="AS-XXX-XXXX"
              className="font-mono uppercase tracking-wider h-11 text-sm"
              disabled={busy || lockoutSeconds > 0}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="pin" className="text-xs font-semibold">6-digit PIN</Label>
              <Link to="/reset-pin" className="text-xs text-[#E87A24] hover:underline">
                Forgot PIN?
              </Link>
            </div>
            <Input
              id="pin"
              type="password"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              className="h-11 text-sm tracking-widest"
              disabled={busy || lockoutSeconds > 0}
            />
          </div>

          {isNetworkErr ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 shadow-sm">
              <div className="flex items-center gap-2.5">
                <WifiOff className="h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold text-amber-900">Connection error</p>
                  <p className="text-amber-800 text-[11px] mt-0.5">
                    Could not connect to Adesua services. Please check your network connection and try again.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={(e) => submitSignin(e)}
                className="shrink-0 h-8 border-amber-300 bg-white hover:bg-amber-100 text-amber-900 text-xs font-semibold"
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                Try again
              </Button>
            </div>
          ) : error ? (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <Button
            type="submit"
            className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-11 mt-2 shadow-sm transition-all"
            disabled={busy || lockoutSeconds > 0}
          >
            {lockoutSeconds > 0
              ? `Account Locked (${lockoutSeconds}s)`
              : busy
              ? "Authenticating..."
              : "Sign In"}
          </Button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center">
          <p className="text-xs text-muted-foreground">
            New to Adesua?{" "}
            <Link to="/register" className="font-bold text-[#E87A24] hover:underline">
              Create an Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
