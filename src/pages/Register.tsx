import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { Logo } from "@/components/site/Logo";
import { AuthDialog } from "@/components/site/AuthDialog";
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
import { AlertCircle, ShieldCheck, WifiOff, RotateCcw, Sparkles } from "lucide-react";
import type { Level } from "@/lib/types";
import { isValidPin } from "@/lib/id-generator";
import { captureReferralParam, linkLearnerReferral, getStoredReferralCode } from "@/lib/referral";

const LEVELS: Level[] = ["JHS", "SHS", "Tertiary", "Professional"];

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

export default function Register() {
  const navigate = useNavigate();
  const signUpWithPin = useApp((s) => s.signUpWithPin);

  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [level, setLevel] = useState<Level>("SHS");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [refCode, setRefCode] = useState(() => getStoredReferralCode() || "");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [isNetworkErr, setIsNetworkErr] = useState(false);

  // External credentials for mounting the AuthDialog post-registration success modal
  const [externalCredentials, setExternalCredentials] = useState<{
    adesuaId: string;
    recoveryId: string;
  } | null>(null);

  useEffect(() => {
    const code = captureReferralParam();
    if (code) setRefCode(code);
  }, []);

  const submitSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsNetworkErr(false);

    if (!name.trim() || !institution.trim()) {
      return setError("Full name and institution are required.");
    }
    if (!isValidPin(pin)) {
      return setError("PIN must be exactly 6 numeric digits.");
    }
    if (pin !== confirmPin) {
      return setError("PINs do not match.");
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIsNetworkErr(true);
      return;
    }

    setBusy(true);
    try {
      const res = await signUpWithPin({
        name: name.trim(),
        institution: institution.trim(),
        level,
        pin,
      });
      setBusy(false);

      if (!res.ok || !res.adesuaId || !res.recoveryId) {
        if (checkNetworkError(res.error)) {
          setIsNetworkErr(true);
        } else {
          setError(res.error ?? "Could not create your account.");
        }
        return;
      }

      // Link referral if referred
      linkLearnerReferral(res.adesuaId);

      setExternalCredentials({
        adesuaId: res.adesuaId,
        recoveryId: res.recoveryId,
      });
    } catch (err: any) {
      setBusy(false);
      if (checkNetworkError(err?.message)) {
        setIsNetworkErr(true);
      } else {
        setError(err?.message ?? "Could not create your account.");
      }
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
            <ShieldCheck className="h-6 w-6 text-[#E87A24]" /> Create Adesua Account
          </h1>
          <p className="text-xs text-muted-foreground">
            No email or password required. Set up your login using a secure 6-digit PIN.
          </p>
        </div>

        <form onSubmit={submitSignup} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs font-semibold">Full Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ama Mensah"
              className="h-10 text-sm"
              disabled={busy}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="institution" className="text-xs font-semibold">Institution Name</Label>
            <Input
              id="institution"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="e.g. Accra Academy / University of Ghana"
              className="h-10 text-sm"
              disabled={busy}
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
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="h-10 text-sm tracking-widest"
                disabled={busy}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPin" className="text-xs font-semibold">Confirm PIN</Label>
              <Input
                id="confirmPin"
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

          <div className="space-y-1.5 pt-1">
            <Label htmlFor="refCode" className="text-xs font-semibold flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-[#E87A24]" />
                Referral Code (Optional)
              </span>
              {refCode && <span className="text-[10px] text-emerald-600 font-bold">Partner Code Applied</span>}
            </Label>
            <Input
              id="refCode"
              value={refCode}
              onChange={(e) => {
                const val = e.target.value.toUpperCase();
                setRefCode(val);
                try {
                  if (val) localStorage.setItem("adesua_ref_code", val);
                  else localStorage.removeItem("adesua_ref_code");
                } catch {}
              }}
              placeholder="e.g. ADESUA-8492"
              className="h-10 text-sm uppercase tracking-wider border-amber-200 focus:border-[#E87A24]"
              disabled={busy}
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
                onClick={(e) => submitSignup(e)}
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

          <Button type="submit" className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-11 mt-2 shadow-sm transition-all" disabled={busy}>
            {busy ? "Generating IDs..." : "Create Account & Get IDs"}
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

      <AuthDialog
        open={externalCredentials !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setExternalCredentials(null);
            navigate("/pending");
          }
        }}
        externalCredentials={externalCredentials}
        onExternalCredentialsChange={setExternalCredentials}
      />
    </div>
  );
}
