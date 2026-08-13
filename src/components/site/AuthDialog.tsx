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
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";

const LEVELS: Level[] = ["JHS", "SHS", "Tertiary", "Professional"];

export function AuthDialog({
  open,
  onOpenChange,
  defaultTab = "signup",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultTab?: "signin" | "signup";
}) {
  const navigate = useNavigate();
  const signUp = useApp((s) => s.signUp);
  const signIn = useApp((s) => s.signIn);
  const signInWithGoogle = useApp((s) => s.signInWithGoogle);

  const [tab, setTab] = useState(defaultTab);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    institution: "",
    level: "SHS" as Level,
    email: "",
    password: "",
    confirm: "",
  });
  const [creds, setCreds] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) setTab(defaultTab);
  }, [open, defaultTab]);

  const submitSignup = async () => {
    setError("");
    if (!form.name.trim() || !form.institution.trim())
      return setError("Full name and institution are required.");
    if (form.password.length < 8)
      return setError("Password must be at least 8 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    setBusy(true);
    const res = await signUp({
      email: form.email.trim(),
      password: form.password,
      name: form.name.trim(),
      institution: form.institution.trim(),
      level: form.level,
    });
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Could not create your account.");
    onOpenChange(false);
    if (res.needsConfirmation) {
      toast.success("Check your email to confirm your Adesua account.");
      return;
    }
    navigate("/pending");
  };

  const submitSignin = async () => {
    setError("");
    setBusy(true);
    const res = await signIn(creds.email.trim(), creds.password);
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Could not sign you in.");
    const state = useApp.getState();
    onOpenChange(false);
    if (state.isAdmin) navigate("/admin");
    else if (state.currentUser()?.status === "approved") navigate("/dashboard");
    else navigate("/pending");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <DialogHeader className="mb-2">
            <DialogTitle className="display flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-accent" /> Adesua access
            </DialogTitle>
            <DialogDescription>
              Your Adesua ID is issued automatically once your account is created.
            </DialogDescription>
          </DialogHeader>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signup">Create account</TabsTrigger>
            <TabsTrigger value="signin">Sign in</TabsTrigger>
          </TabsList>

          <TabsContent value="signup" className="space-y-3 pt-4">
            <div className="space-y-1.5">
              <Label>Full name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ama Mensah"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Institution</Label>
              <Input
                value={form.institution}
                onChange={(e) =>
                  setForm({ ...form, institution: e.target.value })
                }
                placeholder="Accra Academy"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Level of education</Label>
              <Select
                value={form.level}
                onValueChange={(v) => setForm({ ...form, level: v as Level })}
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
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Password</Label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Confirm</Label>
                <Input
                  type="password"
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                />
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button
              className="w-full action-bg"
              disabled={busy}
              onClick={submitSignup}
            >
              Create my Adesua account
            </Button>
            <Button
              variant="outline"
              className="w-full"
              disabled={busy}
              onClick={() => void signInWithGoogle()}
            >
              Continue with Google
            </Button>
          </TabsContent>

          <TabsContent value="signin" className="space-y-3 pt-4">
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                value={creds.email}
                onChange={(e) => setCreds({ ...creds, email: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Password</Label>
              <Input
                type="password"
                value={creds.password}
                onChange={(e) =>
                  setCreds({ ...creds, password: e.target.value })
                }
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button
              className="w-full action-bg"
              disabled={busy}
              onClick={submitSignin}
            >
              Sign in
            </Button>
            <Button
              variant="outline"
              className="w-full"
              disabled={busy}
              onClick={() => void signInWithGoogle()}
            >
              Continue with Google
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
