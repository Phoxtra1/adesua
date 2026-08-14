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
import { ShieldCheck, Copy, Check, KeyRound, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { isValidPin } from "@/lib/id-generator";

const LEVELS: Level[] = ["JHS", "SHS", "Tertiary", "Professional"];

export function AuthDialog({
  open,
  onOpenChange,
  defaultTab = "signup",
  externalCredentials,
  onExternalCredentialsChange,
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
  const [signupForm, setSignupForm] = useState({
    name: "",
    institution: "",
    level: "SHS" as Level,
    pin: "",
    confirmPin: "",
  });

  // Signin form state
  const [signinForm, setSigninForm] = useState({
    adesuaId: "",
    pin: "",
  });

  // Reset PIN form state
  const [resetForm, setResetForm] = useState({
    recoveryId: "",
    newPin: "",
    confirmPin: "",
  });

  // Post-registration modal state
  const [createdCredentialsInternal, setCreatedCredentialsInternal] = useState<{
    adesuaId: string;
    recoveryId: string;
  } | null>(null);

  const createdCredentials = externalCredentials !== undefined ? externalCredentials : createdCredentialsInternal;
  const setCreatedCredentials = (val: { adesuaId: string; recoveryId: string } | null) => {
    if (onExternalCredentialsChange !== undefined) {
      onExternalCredentialsChange(val);
    } else {
      setCreatedCredentialsInternal(val);
    }
  };

  const [copiedId, setCopiedId] = useState<"adesua" | "recovery" | null>(null);

  useEffect(() => {
    if (open) {
      setTab(defaultTab);
      setError("");
    }
  }, [open, defaultTab]);

  const submitSignup = async () => {
    setError("");
    if (!signupForm.name.trim() || !signupForm.institution.trim()) {
      return setError("Full name and institution are required.");
    }
    if (!isValidPin(signupForm.pin)) {
      return setError("PIN must be exactly 6 numeric digits.");
    }
    if (signupForm.pin !== signupForm.confirmPin) {
      return setError("PINs do not match.");
    }

    setBusy(true);
    const res = await signUpWithPin({
      name: signupForm.name.trim(),
      institution: signupForm.institution.trim(),
      level: signupForm.level,
      pin: signupForm.pin,
    });
    setBusy(false);

    if (!res.ok || !res.adesuaId || !res.recoveryId) {
      return setError(res.error ?? "Could not create your account.");
    }

    // Show credential modal
    setCreatedCredentials({
      adesuaId: res.adesuaId,
      recoveryId: res.recoveryId,
    });
  };

  const submitSignin = async () => {
    setError("");
    if (!signinForm.adesuaId.trim()) {
      return setError("Please enter your Adesua ID (AS-XXX-XXXX).");
    }
    if (!isValidPin(signinForm.pin)) {
      return setError("PIN must be 6 numeric digits.");
    }

    setBusy(true);
    const res = await signInWithAdesuaId(signinForm.adesuaId, signinForm.pin);
    setBusy(false);

    if (!res.ok) {
      return setError(res.error ?? "Invalid Adesua ID or PIN.");
    }

    const state = useApp.getState();
    onOpenChange(false);
    if (state.isAdmin) navigate("/admin");
    else if (state.currentUser()?.status === "approved") navigate("/dashboard");
    else navigate("/pending");
  };

  const submitResetPin = async () => {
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
    const res = await resetPinWithRecoveryId(resetForm.recoveryId, resetForm.newPin);
    setBusy(false);

    if (!res.ok) {
      return setError(res.error ?? "Invalid Recovery ID.");
    }

    toast.success("PIN reset successfully! Sign in with your new 6-digit PIN.");
    setTab("signin");
  };

  const copyText = (text: string, type: "adesua" | "recovery") => {
    navigator.clipboard.writeText(text);
    setCopiedId(type);
    toast.success(
      `${type === "adesua" ? "Adesua Login ID" : "Recovery ID"} copied to clipboard!`,
    );
    setTimeout(() => setCopiedId(null), 2000);
  };

  const finishRegistration = () => {
    setCreatedCredentials(null);
    onOpenChange(false);
    navigate("/pending");
  };

  return (
    <>
      {/* Auth Dialog */}
      <Dialog open={open && !createdCredentials} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
            <DialogHeader className="mb-2">
              <DialogTitle className="display flex items-center gap-2 text-xl font-semibold">
                <ShieldCheck className="h-5 w-5 text-action" /> Adesua Access Portal
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                No email or password needed. Accounts use Adesua ID and a private 6-digit PIN.
              </DialogDescription>
            </DialogHeader>

            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signup">Create Account</TabsTrigger>
              <TabsTrigger value="signin">Sign In</TabsTrigger>
            </TabsList>

            {/* CREATE ACCOUNT */}
            <TabsContent value="signup" className="space-y-3.5 pt-3">
              <div className="space-y-1">
                <Label className="text-xs">Full Name</Label>
                <Input
                  value={signupForm.name}
                  onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                  placeholder="e.g. Ama Mensah"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Institution</Label>
                <Input
                  value={signupForm.institution}
                  onChange={(e) =>
                    setSignupForm({ ...signupForm, institution: e.target.value })
                  }
                  placeholder="e.g. Accra Academy / University of Ghana"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Level of Education</Label>
                <Select
                  value={signupForm.level}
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
                  <Label className="text-xs">Create 6-digit PIN</Label>
                  <Input
                    type="password"
                    maxLength={6}
                    value={signupForm.pin}
                    onChange={(e) =>
                      setSignupForm({ ...signupForm, pin: e.target.value.replace(/\D/g, "") })
                    }
                    placeholder="123456"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Confirm PIN</Label>
                  <Input
                    type="password"
                    maxLength={6}
                    value={signupForm.confirmPin}
                    onChange={(e) =>
                      setSignupForm({
                        ...signupForm,
                        confirmPin: e.target.value.replace(/\D/g, ""),
                      })
                    }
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

              <Button className="w-full action-bg mt-1" disabled={busy} onClick={submitSignup}>
                {busy ? "Generating IDs..." : "Create Account & Get IDs"}
              </Button>
            </TabsContent>

            {/* SIGN IN */}
            <TabsContent value="signin" className="space-y-3.5 pt-3">
              <div className="space-y-1">
                <Label className="text-xs">Adesua ID</Label>
                <Input
                  value={signinForm.adesuaId}
                  onChange={(e) =>
                    setSigninForm({ ...signinForm, adesuaId: e.target.value.toUpperCase() })
                  }
                  placeholder="AS-XXX-XXXX"
                  className="font-mono uppercase tracking-wider"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">6-digit PIN</Label>
                  <button
                    type="button"
                    onClick={() => {
                      setTab("reset");
                      setError("");
                    }}
                    className="text-xs text-action hover:underline"
                  >
                    Forgot PIN?
                  </button>
                </div>
                <Input
                  type="password"
                  maxLength={6}
                  value={signinForm.pin}
                  onChange={(e) =>
                    setSigninForm({ ...signinForm, pin: e.target.value.replace(/\D/g, "") })
                  }
                  placeholder="••••••"
                />
              </div>

              {error && (
                <div className="flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button className="w-full action-bg mt-1" disabled={busy} onClick={submitSignin}>
                {busy ? "Authenticating..." : "Sign In"}
              </Button>
            </TabsContent>

            {/* RESET PIN */}
            <TabsContent value="reset" className="space-y-3.5 pt-3">
              <div className="rounded-lg border bg-muted/40 p-2.5 text-xs text-muted-foreground">
                Enter your Recovery ID (RC-XXX-XXXX) to set a new 6-digit PIN.
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Recovery ID</Label>
                <Input
                  value={resetForm.recoveryId}
                  onChange={(e) =>
                    setResetForm({ ...resetForm, recoveryId: e.target.value.toUpperCase() })
                  }
                  placeholder="RC-XXX-XXXX"
                  className="font-mono uppercase tracking-wider"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">New 6-digit PIN</Label>
                  <Input
                    type="password"
                    maxLength={6}
                    value={resetForm.newPin}
                    onChange={(e) =>
                      setResetForm({ ...resetForm, newPin: e.target.value.replace(/\D/g, "") })
                    }
                    placeholder="123456"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Confirm New PIN</Label>
                  <Input
                    type="password"
                    maxLength={6}
                    value={resetForm.confirmPin}
                    onChange={(e) =>
                      setResetForm({
                        ...resetForm,
                        confirmPin: e.target.value.replace(/\D/g, ""),
                      })
                    }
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
                  variant="outline"
                  className="w-1/2"
                  onClick={() => {
                    setTab("signin");
                    setError("");
                  }}
                >
                  Back to Sign In
                </Button>
                <Button className="w-1/2 action-bg" disabled={busy} onClick={submitResetPin}>
                  Reset PIN
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Post-Registration Success Modal containing generated IDs */}
      {createdCredentials && (
        <Dialog open={true} onOpenChange={() => finishRegistration()}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="display flex items-center gap-2 text-xl text-emerald-600 dark:text-emerald-400 font-semibold">
                <KeyRound className="h-5 w-5" /> Account Generated Successfully!
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Copy and save both of your generated IDs below. You will need your Adesua ID to log in and your Recovery ID to reset your PIN.
              </DialogDescription>
            </DialogHeader>

            <div className="my-2 space-y-4 rounded-xl border bg-muted/30 p-4">
              {/* Adesua Login ID */}
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Adesua Login ID (AS-XXX-XXXX)</span>
                <div className="flex items-center justify-between rounded-lg border bg-card p-3 shadow-sm">
                  <span className="font-mono text-lg font-bold tracking-widest text-primary">
                    {createdCredentials.adesuaId}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyText(createdCredentials.adesuaId, "adesua")}
                    className="h-8 gap-1 text-xs"
                  >
                    {copiedId === "adesua" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Recovery ID */}
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Recovery ID (RC-XXX-XXXX)</span>
                <div className="flex items-center justify-between rounded-lg border bg-card p-3 shadow-sm">
                  <span className="font-mono text-lg font-bold tracking-widest text-amber-600 dark:text-amber-400">
                    {createdCredentials.recoveryId}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyText(createdCredentials.recoveryId, "recovery")}
                    className="h-8 gap-1 text-xs"
                  >
                    {copiedId === "recovery" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                <strong>IMPORTANT:</strong> Adesua does not use email or passwords. Store these IDs in a safe place.
              </div>
            </div>

            <Button className="w-full action-bg font-semibold" onClick={finishRegistration}>
              I Have Saved My IDs & Continue
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
