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
import { Copy, ShieldCheck } from "lucide-react";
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
  const register = useApp((s) => s.register);
  const signIn = useApp((s) => s.signIn);
  const users = useApp((s) => s.users);
  const currentUserId = useApp((s) => s.currentUserId);

  const [tab, setTab] = useState(defaultTab);
  const [form, setForm] = useState({
    name: "",
    institution: "",
    level: "SHS" as Level,
    pin: "",
    confirm: "",
  });
  const [creds, setCreds] = useState<{ id: string; recovery: string } | null>(
    null,
  );
  const [signin, setSignin] = useState({ id: "", pin: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) setTab(defaultTab);
  }, [open, defaultTab]);

  const submitSignup = () => {
    setError("");
    if (!form.name.trim() || !form.institution.trim())
      return setError("Full name and institution are required.");
    if (form.pin.length < 4) return setError("PIN must be at least 4 digits.");
    if (form.pin !== form.confirm) return setError("PINs do not match.");
    const user = register({
      name: form.name.trim(),
      institution: form.institution.trim(),
      level: form.level,
      pin: form.pin,
    });
    setCreds({ id: user.adesuaId, recovery: user.recoveryCode });
  };

  const submitSignin = () => {
    setError("");
    const res = signIn(signin.id, signin.pin);
    if (!res.ok) return setError(res.error!);
    const u = useApp.getState().currentUser();
    onOpenChange(false);
    if (u?.accountType === "admin") navigate("/admin");
    else if (u?.status === "approved") navigate("/dashboard");
    else navigate("/pending");
  };

  const done = () => {
    onOpenChange(false);
    setCreds(null);
    navigate("/pending");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {creds ? (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="display">
                Save your Adesua credentials
              </DialogTitle>
              <DialogDescription>
                These identify you on Adesua. Store them safely — the recovery
                code is the only way back into your account.
              </DialogDescription>
            </DialogHeader>
            {[
              { label: "Adesua ID", value: creds.id },
              { label: "Recovery code", value: creds.recovery },
            ].map((c) => (
              <div
                key={c.label}
                className="flex items-center justify-between rounded-xl border bg-muted/50 px-4 py-3"
              >
                <div>
                  <p className="text-xs text-muted-foreground">{c.label}</p>
                  <p className="font-mono text-base font-semibold">{c.value}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    navigator.clipboard.writeText(c.value);
                    toast.success(`${c.label} copied`);
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button className="w-full action-bg" onClick={done}>
              Continue
            </Button>
          </div>
        ) : (
          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
            <DialogHeader className="mb-2">
              <DialogTitle className="display flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-accent" /> Adesua access
              </DialogTitle>
              <DialogDescription>
                No email needed. Adesua uses an ID and a private PIN.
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
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>PIN</Label>
                  <Input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.pin}
                    onChange={(e) => setForm({ ...form, pin: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Confirm PIN</Label>
                  <Input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.confirm}
                    onChange={(e) =>
                      setForm({ ...form, confirm: e.target.value })
                    }
                  />
                </div>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button className="w-full action-bg" onClick={submitSignup}>
                Create my Adesua ID
              </Button>
            </TabsContent>

            <TabsContent value="signin" className="space-y-3 pt-4">
              <div className="space-y-1.5">
                <Label>Adesua ID</Label>
                <Input
                  value={signin.id}
                  onChange={(e) => setSignin({ ...signin, id: e.target.value })}
                  placeholder="ADS-123456"
                />
              </div>
              <div className="space-y-1.5">
                <Label>PIN</Label>
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={signin.pin}
                  onChange={(e) =>
                    setSignin({ ...signin, pin: e.target.value })
                  }
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button className="w-full action-bg" onClick={submitSignin}>
                Sign in
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                {users.length} account{users.length === 1 ? "" : "s"} on this
                device{currentUserId ? " · session active" : ""}
              </p>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
