import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { isValidPin } from "@/lib/id-generator";

export default function ResetPin() {
  const navigate = useNavigate();
  const resetPinWithRecoveryId = useApp((s) => s.resetPinWithRecoveryId);

  const [recoveryId, setRecoveryId] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submitResetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!recoveryId.trim()) {
      return setError("Please enter your Recovery ID (RC-XXX-XXXX).");
    }
    if (!isValidPin(newPin)) {
      return setError("New PIN must be exactly 6 numeric digits.");
    }
    if (newPin !== confirmPin) {
      return setError("PINs do not match.");
    }

    setBusy(true);
    const res = await resetPinWithRecoveryId(recoveryId, newPin);
    setBusy(false);

    if (!res.ok) {
      return setError(res.error ?? "Invalid Recovery ID.");
    }

    toast.success("PIN reset successfully! Sign in with your new 6-digit PIN.");
    navigate("/login");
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
            <ShieldCheck className="h-6 w-6 text-[#E87A24]" /> Reset Private PIN
          </h1>
          <p className="text-xs text-muted-foreground">
            Enter your Recovery ID (RC-XXX-XXXX) to set a new 6-digit access PIN.
          </p>
        </div>

        <form onSubmit={submitResetPin} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="recovery-id" className="text-xs font-semibold">Recovery ID</Label>
            <Input
              id="recovery-id"
              value={recoveryId}
              onChange={(e) => setRecoveryId(e.target.value.toUpperCase())}
              placeholder="RC-XXX-XXXX"
              className="font-mono uppercase tracking-wider h-11 text-sm"
              disabled={busy}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-pin" className="text-xs font-semibold">New 6-digit PIN</Label>
              <Input
                id="new-pin"
                type="password"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="h-10 text-sm tracking-widest"
                disabled={busy}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-pin" className="text-xs font-semibold">Confirm New PIN</Label>
              <Input
                id="confirm-pin"
                type="password"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="h-10 text-sm tracking-widest"
                disabled={busy}
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="w-1/2 h-11 font-semibold text-xs border-slate-200"
              disabled={busy}
              onClick={() => navigate("/login")}
            >
              Back to Sign In
            </Button>
            <Button
              type="submit"
              className="w-1/2 bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-11 shadow-sm transition-all"
              disabled={busy}
            >
              Reset PIN
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
