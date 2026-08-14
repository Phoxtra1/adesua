import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { isValidPin } from "@/lib/id-generator";

export default function Login() {
  const navigate = useNavigate();
  const signInWithAdesuaId = useApp((s) => s.signInWithAdesuaId);

  const [adesuaId, setAdesuaId] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submitSignin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!adesuaId.trim()) {
      return setError("Please enter your Adesua ID (AS-XXX-XXXX).");
    }
    if (!isValidPin(pin)) {
      return setError("PIN must be exactly 6 numeric digits.");
    }

    setBusy(true);
    const res = await signInWithAdesuaId(adesuaId, pin);
    setBusy(false);

    if (!res.ok) {
      return setError(res.error ?? "Invalid Adesua ID or PIN.");
    }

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
        <Link to="/" className="flex items-center gap-2">
          <Logo withText={true} size={48} />
        </Link>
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

        <form onSubmit={submitSignin} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="adesua-id" className="text-xs font-semibold">Adesua ID</Label>
            <Input
              id="adesua-id"
              value={adesuaId}
              onChange={(e) => setAdesuaId(e.target.value.toUpperCase())}
              placeholder="AS-XXX-XXXX"
              className="font-mono uppercase tracking-wider h-11 text-sm"
              disabled={busy}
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
              disabled={busy}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-11 mt-2 shadow-sm transition-all" disabled={busy}>
            {busy ? "Authenticating..." : "Sign In"}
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
