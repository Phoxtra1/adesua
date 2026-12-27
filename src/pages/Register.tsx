import { useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "@/lib/store";
import { Logo } from "@/components/site/Logo";
import { showCredentials } from "@/components/site/CredentialsModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import type { Level } from "@/lib/types";
import { isValidPin } from "@/lib/id-generator";

const LEVELS: Level[] = ["JHS", "SHS", "Tertiary", "Professional"];

export default function Register() {
  const signUpWithPin = useApp((s) => s.signUpWithPin);

  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [level, setLevel] = useState<Level>("SHS");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const stepIdentityDone = name.trim().length > 0 && institution.trim().length > 0;
  const pinValid = isValidPin(pin);
  const pinsMatch = pinValid && pin === confirmPin;
  const formReady = stepIdentityDone && pinValid && pinsMatch;

  const submitLabel = busy
    ? "Generating IDs..."
    : !stepIdentityDone
    ? "Step 1: Enter Name & Institution"
    : !pinValid
    ? "Step 2: Set 6-Digit PIN"
    : !pinsMatch
    ? "Step 2: Confirm Matching PIN"
    : "Create Account & Generate IDs";

  const submitSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");

    if (!stepIdentityDone) {
      return setError("Full name and institution are required.");
    }
    if (!pinValid) {
      return setError("PIN must be exactly 6 numeric digits.");
    }
    if (!pinsMatch) {
      return setError("PINs do not match.");
    }

    setBusy(true);
    try {
      const res = await signUpWithPin({
        name: name.trim(),
        institution: institution.trim(),
        level,
        pin,
      });

      if (!res.ok || !res.adesuaId || !res.recoveryId) {
        setError(res.error ?? "Could not create your account.");
        return;
      }

      setName("");
      setInstitution("");
      setPin("");
      setConfirmPin("");
      showCredentials({ adesuaId: res.adesuaId, recoveryId: res.recoveryId });
    } catch (err: any) {
      setError(err?.message ?? "Could not create your account.");
    } finally {
      setBusy(false);
    }
  };

  const stepItems = [
    { label: "Details", done: stepIdentityDone, icon: UserCheck },
    { label: "6-Digit PIN", done: pinsMatch, icon: Lock },
    { label: "Generate IDs", done: false, active: formReady, icon: KeyRound },
  ];

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-slate-900">
      <div className="mb-6">
        <Link to="/" className="flex items-center gap-2">
          <Logo withText={true} size={48} />
        </Link>
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/50 p-8 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
        <div className="mb-5 space-y-1.5 text-center">
          <h1 className="text-2xl font-bold font-serif flex items-center justify-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[#E87A24]" /> Create Adesua Account
          </h1>
          <p className="text-xs text-muted-foreground">
            Enter your details and 6-digit PIN first. Your Adesua ID and Recovery ID are generated when you submit.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2">
          {stepItems.map((step, idx) => {
            const Icon = step.icon;
            const isActive =
              step.active ||
              (idx === 0 && !stepIdentityDone) ||
              (idx === 1 && stepIdentityDone && !pinsMatch);
            return (
              <div
                key={step.label}
                className={`flex items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wide transition-colors ${
                  step.done
                    ? "bg-emerald-100 text-emerald-800"
                    : isActive
                    ? "bg-amber-100 text-amber-900"
                    : "text-slate-500"
                }`}
              >
                {step.done ? (
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                ) : (
                  <Icon className="h-3 w-3 shrink-0" />
                )}
                <span className="truncate">{idx + 1}. {step.label}</span>
              </div>
            );
          })}
        </div>

        <form onSubmit={submitSignup} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs font-semibold">Full Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => {
                setError("");
                setName(e.target.value);
              }}
              placeholder="e.g. Ama Mensah"
              className="h-10 text-sm"
              disabled={busy}
              autoComplete="name"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="institution" className="text-xs font-semibold">Institution Name</Label>
            <Input
              id="institution"
              value={institution}
              onChange={(e) => {
                setError("");
                setInstitution(e.target.value);
              }}
              placeholder="e.g. Accra Academy / University of Ghana"
              className="h-10 text-sm"
              disabled={busy}
              autoComplete="organization"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="level" className="text-xs font-semibold">Level of Education</Label>
            <Select
              value={level}
              onValueChange={(v) => setLevel(v as Level)}
              disabled={busy}
            >
              <SelectTrigger className="h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LEVELS.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="pin" className="text-xs font-semibold">6-digit PIN</Label>
              <Input
                id="pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => {
                  setError("");
                  setPin(e.target.value.replace(/\D/g, ""));
                }}
                placeholder="123456"
                className="h-10 text-sm tracking-widest"
                disabled={busy}
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPin" className="text-xs font-semibold">Confirm PIN</Label>
              <Input
                id="confirmPin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => {
                  setError("");
                  setConfirmPin(e.target.value.replace(/\D/g, ""));
                }}
                placeholder="123456"
                className="h-10 text-sm tracking-widest"
                disabled={busy}
                autoComplete="new-password"
              />
            </div>
          </div>

          {confirmPin.length > 0 && pin !== confirmPin && (
            <p className="text-[11px] font-medium text-destructive">
              PINs do not match yet.
            </p>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button
            type="submit"
            className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-11 mt-2 shadow-sm transition-all"
            disabled={busy || !formReady}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitLabel}
          </Button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center">
          <p className="text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="font-bold text-[#E87A24] hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
