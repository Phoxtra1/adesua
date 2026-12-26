import { showCredentials } from "./CredentialsModal";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useApp } from "@/lib/store";
import type { Level } from "@/lib/types";
import {
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
  KeyRound,
  UserCheck,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { isValidPin } from "@/lib/id-generator";

const LEVELS: Level[] = ["JHS", "SHS", "Tertiary", "Professional"];

const EMPTY_SIGNUP = {
  name: "",
  institution: "",
  level: "SHS" as Level,
  pin: "",
  confirmPin: "",
};

const EMPTY_SIGNIN = {
  adesuaId: "",
  pin: "",
};

const EMPTY_RESET = {
  recoveryId: "",
  newPin: "",
  confirmPin: "",
};

export function AuthDialog({
  open,
  onOpenChange,
  defaultTab = "signup",
  externalCredentials: _externalCredentials,
  onExternalCredentialsChange: _onExternalCredentialsChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultTab?: "signin" | "signup";
  externalCredentials?: { adesuaId: string; recoveryId: string } | null;
  onExternalCredentialsChange?: (v: { adesuaId: string; recoveryId: string } | null) => void;
}) {
  const navigate = useNavigate();
  const signUpWithPin = useApp((s) => s.signUpWithPin);
  const signInWithAdesuaId = useApp((s) => s.signInWithAdesuaId);
  const resetPinWithRecoveryId = useApp((s) => s.resetPinWithRecoveryId);

  const [tab, setTab] = useState<"signin" | "signup" | "reset">(defaultTab);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Signup form state
  const [signupForm, setSignupForm] = useState(EMPTY_SIGNUP);

  // Signin form state
  const [signinForm, setSigninForm] = useState(EMPTY_SIGNIN);

  // Reset PIN form state
  const [resetForm, setResetForm] = useState(EMPTY_RESET);

  // Always reset transient auth state when opening/closing the portal so the
  // submit button can never appear stuck on "Generating IDs..." before input.
  useEffect(() => {
    setBusy(false);
    setError("");
    if (open) {
      setTab(defaultTab);
    } else {
      setSignupForm(EMPTY_SIGNUP);
      setSigninForm(EMPTY_SIGNIN);
      setResetForm(EMPTY_RESET);
    }
  }, [open, defaultTab]);

  // Sequential validation state for Create Account
  const hasName = signupForm.name.trim().length > 0;
  const hasInstitution = signupForm.institution.trim().length > 0;
  const stepIdentityDone = hasName && hasInstitution;
  const stepLevelDone = Boolean(signupForm.level);
  const pinValid = isValidPin(signupForm.pin);
  const pinsMatch = pinValid && signupForm.pin === signupForm.confirmPin;
  const stepPinDone = pinsMatch;
  const signupReady = stepIdentityDone && stepLevelDone && stepPinDone;

  const signupButtonLabel = busy
    ? "Generating IDs..."
    : !stepIdentityDone
    ? "Step 1: Enter Name & Institution"
    : !pinValid
    ? "Step 2: Set 6-Digit PIN"
    : !pinsMatch
    ? "Step 2: Confirm Matching PIN"
    : "Create Account & Generate IDs";

  // Sign-in readiness
  const signinReady = signinForm.adesuaId.trim().length > 0 && isValidPin(signinForm.pin);

  // Reset PIN readiness
  const resetReady =
    resetForm.recoveryId.trim().length > 0 &&
    isValidPin(resetForm.newPin) &&
    resetForm.newPin === resetForm.confirmPin;

  const handleTabChange = (value: string) => {
    if (busy) return;
    setTab(value as typeof tab);
    setError("");
  };

  const submitSignup = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    setError("");

    if (!stepIdentityDone) {
      return setError("Please enter your full name and institution first.");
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
        name: signupForm.name.trim(),
        institution: signupForm.institution.trim(),
        level: signupForm.level,
        pin: signupForm.pin,
      });

      if (!res.ok || !res.adesuaId || !res.recoveryId) {
        setError(res.error ?? "Could not create your account.");
        return;
      }

      // Reset sensitive form values only after IDs are successfully generated
      setSignupForm(EMPTY_SIGNUP);
      showCredentials({ adesuaId: res.adesuaId, recoveryId: res.recoveryId });
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.message ?? "Could not create your account. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const submitSignin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    setError("");

    if (!signinForm.adesuaId.trim()) {
      return setError("Please enter your Adesua ID (AS-XXX-XXXX).");
    }
    if (!isValidPin(signinForm.pin)) {
      return setError("PIN must be 6 numeric digits.");
    }

    setBusy(true);
    try {
      const res = await signInWithAdesuaId(signinForm.adesuaId, signinForm.pin);

      if (!res.ok) {
        setError(res.error ?? "Invalid Adesua ID or PIN.");
        return;
      }

      const state = useApp.getState();
      setSigninForm(EMPTY_SIGNIN);
      onOpenChange(false);
      if (state.isAdmin) navigate("/admin");
      else if (state.currentUser()?.status === "approved") navigate("/dashboard");
      else navigate("/pending");
    } catch (err: any) {
      setError(err?.message ?? "Could not sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const submitResetPin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    setError("");

    if (!resetForm.recoveryId.trim()) {
      return setError("Please enter your Recovery ID (RC-XXX-XXXX).");
    }
    if (!isValidPin(resetForm.newPin)) {
      return setError("New PIN must be 6 numeric digits.");
    }
    if (resetForm.newPin !== resetForm.confirmPin) {
      return setError("PINs do not match.");
    }

    setBusy(true);
    try {
      const res = await resetPinWithRecoveryId(resetForm.recoveryId, resetForm.newPin);

      if (!res.ok) {
        setError(res.error ?? "Invalid Recovery ID.");
        return;
      }

      toast.success("PIN reset successfully! Sign in with your new 6-digit PIN.");
      setResetForm(EMPTY_RESET);
      setTab("signin");
    } catch (err: any) {
      setError(err?.message ?? "Could not reset PIN. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const stepItems = [
    { label: "Details", done: stepIdentityDone, icon: UserCheck },
    { label: "6-Digit PIN", done: stepPinDone, icon: Lock },
    { label: "Generate IDs", done: false, active: signupReady, icon: KeyRound },
  ];

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next); }}>
      <DialogContent className="sm:max-w-md border-slate-200/80 dark:border-slate-800 shadow-2xl">
        <Tabs value={tab} onValueChange={handleTabChange}>
          <DialogHeader className="mb-2">
            <DialogTitle className="display flex items-center gap-2 text-xl font-semibold">
              <ShieldCheck className="h-5 w-5 text-action" /> Adesua Access Portal
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Enter your details first, set a 6-digit PIN, then generate your Adesua ID and Recovery ID.
            </DialogDescription>
          </DialogHeader>

          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signup" disabled={busy}>Create Account</TabsTrigger>
            <TabsTrigger value="signin" disabled={busy}>Sign In</TabsTrigger>
          </TabsList>

          {/* CREATE ACCOUNT */}
          <TabsContent value="signup" className="pt-3">
            {/* Sequential progress indicator */}
            <div className="mb-3.5 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2 dark:border-slate-800 dark:bg-slate-900/60">
              {stepItems.map((step, idx) => {
                const Icon = step.icon;
                const isActive = step.active || (idx === 0 && !stepIdentityDone) || (idx === 1 && stepIdentityDone && !stepPinDone);
                return (
                  <div
                    key={step.label}
                    className={`flex items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wide transition-colors ${
                      step.done
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : isActive
                        ? "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
                        : "text-muted-foreground"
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

            <form onSubmit={submitSignup} className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="auth-signup-name" className="text-xs">Full Name</Label>
                <Input
                  id="auth-signup-name"
                  value={signupForm.name}
                  disabled={busy}
                  onChange={(e) => {
                    setError("");
                    setSignupForm({ ...signupForm, name: e.target.value });
                  }}
                  placeholder="e.g. Ama Mensah"
                  autoComplete="name"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="auth-signup-institution" className="text-xs">Institution</Label>
                <Input
                  id="auth-signup-institution"
                  value={signupForm.institution}
                  disabled={busy}
                  onChange={(e) => {
                    setError("");
                    setSignupForm({ ...signupForm, institution: e.target.value });
                  }}
                  placeholder="e.g. Accra Academy / University of Ghana"
                  autoComplete="organization"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Level of Education</Label>
                <Select
                  value={signupForm.level}
                  disabled={busy}
                  onValueChange={(v) => setSignupForm({ ...signupForm, level: v as Level })}
                >
                  <SelectTrigger>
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

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="auth-signup-pin" className="text-xs">Create 6-digit PIN</Label>
                  <Input
                    id="auth-signup-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    disabled={busy}
                    value={signupForm.pin}
                    onChange={(e) => {
                      setError("");
                      setSignupForm({ ...signupForm, pin: e.target.value.replace(/\D/g, "") });
                    }}
                    placeholder="123456"
                    autoComplete="new-password"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="auth-signup-confirm-pin" className="text-xs">Confirm PIN</Label>
                  <Input
                    id="auth-signup-confirm-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    disabled={busy}
                    value={signupForm.confirmPin}
                    onChange={(e) => {
                      setError("");
                      setSignupForm({
                        ...signupForm,
                        confirmPin: e.target.value.replace(/\D/g, ""),
                      });
                    }}
                    placeholder="123456"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              {signupForm.confirmPin.length > 0 && signupForm.pin !== signupForm.confirmPin && (
                <p className="text-[11px] font-medium text-destructive">
                  PINs do not match yet.
                </p>
              )}

              <p className="text-[11px] text-muted-foreground">
                Your Adesua ID (<span className="font-mono">AS-XXX-XXXX</span>) and Recovery ID (<span className="font-mono">RC-XXX-XXXX</span>) are generated only after you submit this form.
              </p>

              {error && (
                <div className="flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                className="w-full action-bg mt-1 font-semibold"
                disabled={busy || !signupReady}
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {signupButtonLabel}
              </Button>
            </form>
          </TabsContent>

          {/* SIGN IN */}
          <TabsContent value="signin" className="pt-3">
            <form onSubmit={submitSignin} className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="auth-signin-id" className="text-xs">Adesua ID</Label>
                <Input
                  id="auth-signin-id"
                  value={signinForm.adesuaId}
                  disabled={busy}
                  onChange={(e) => {
                    setError("");
                    setSigninForm({ ...signinForm, adesuaId: e.target.value.toUpperCase() });
                  }}
                  placeholder="AS-XXX-XXXX"
                  className="font-mono uppercase tracking-wider"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auth-signin-pin" className="text-xs">6-digit PIN</Label>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setTab("reset");
                      setError("");
                    }}
                    className="text-xs text-action hover:underline disabled:opacity-50"
                  >
                    Forgot PIN?
                  </button>
                </div>
                <Input
                  id="auth-signin-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  disabled={busy}
                  value={signinForm.pin}
                  onChange={(e) => {
                    setError("");
                    setSigninForm({ ...signinForm, pin: e.target.value.replace(/\D/g, "") });
                  }}
                  placeholder="••••••"
                />
              </div>

              {error && (
                <div className="flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                className="w-full action-bg mt-1 font-semibold"
                disabled={busy || !signinReady}
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? "Authenticating..." : "Sign In"}
              </Button>
            </form>
          </TabsContent>

          {/* RESET PIN */}
          <TabsContent value="reset" className="pt-3">
            <form onSubmit={submitResetPin} className="space-y-3.5">
              <div className="rounded-lg border bg-muted/40 p-2.5 text-xs text-muted-foreground">
                Enter your Recovery ID (RC-XXX-XXXX) to set a new 6-digit PIN.
              </div>

              <div className="space-y-1">
                <Label htmlFor="auth-reset-recovery" className="text-xs">Recovery ID</Label>
                <Input
                  id="auth-reset-recovery"
                  value={resetForm.recoveryId}
                  disabled={busy}
                  onChange={(e) => {
                    setError("");
                    setResetForm({ ...resetForm, recoveryId: e.target.value.toUpperCase() });
                  }}
                  placeholder="RC-XXX-XXXX"
                  className="font-mono uppercase tracking-wider"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="auth-reset-pin" className="text-xs">New 6-digit PIN</Label>
                  <Input
                    id="auth-reset-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    disabled={busy}
                    value={resetForm.newPin}
                    onChange={(e) => {
                      setError("");
                      setResetForm({ ...resetForm, newPin: e.target.value.replace(/\D/g, "") });
                    }}
                    placeholder="123456"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="auth-reset-confirm" className="text-xs">Confirm New PIN</Label>
                  <Input
                    id="auth-reset-confirm"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    disabled={busy}
                    value={resetForm.confirmPin}
                    onChange={(e) => {
                      setError("");
                      setResetForm({
                        ...resetForm,
                        confirmPin: e.target.value.replace(/\D/g, ""),
                      });
                    }}
                    placeholder="123456"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  className="w-1/2"
                  disabled={busy}
                  onClick={() => {
                    setTab("signin");
                    setError("");
                  }}
                >
                  Back to Sign In
                </Button>
                <Button
                  type="submit"
                  className="w-1/2 action-bg font-semibold"
                  disabled={busy || !resetReady}
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Reset PIN
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
