import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Copy, KeyRound } from "lucide-react";
import { toast } from "sonner";

const KEY = "adesua_pending_credentials";
const EVT = "adesua:credentials";

type Creds = { adesuaId: string; recoveryId: string; copied?: { adesua?: boolean; recovery?: boolean } };

function read(): Creds | null {
  try { const v = localStorage.getItem(KEY); return v ? JSON.parse(v) : null; } catch { return null; }
}
function write(c: Creds | null) {
  try { c ? localStorage.setItem(KEY, JSON.stringify(c)) : localStorage.removeItem(KEY); } catch { /* storage blocked */ }
  window.dispatchEvent(new CustomEvent(EVT, { detail: c }));
}

/** Opens the persistent "save your IDs" window. Survives refresh, route changes and lost connection. */
export function showCredentials(c: { adesuaId: string; recoveryId: string }) {
  write({ ...c, copied: {} });
}
export const hasPendingCredentials = () => !!read();

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for insecure contexts / denied clipboard permission (works offline).
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
}

export function CredentialsModal() {
  const navigate = useNavigate();
  const [creds, setCreds] = useState<Creds | null>(() => read());

  useEffect(() => {
    const on = (e: Event) => setCreds((e as CustomEvent).detail ?? read());
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) setCreds(read()); };
    window.addEventListener(EVT, on);
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener(EVT, on); window.removeEventListener("storage", onStorage); };
  }, []);

  if (!creds) return null;
  const copied = creds.copied || {};
  const bothCopied = !!copied.adesua && !!copied.recovery;

  const copy = async (which: "adesua" | "recovery") => {
    const text = which === "adesua" ? creds.adesuaId : creds.recoveryId;
    const ok = await copyToClipboard(text);
    // Mark as copied even if the clipboard is blocked, so the learner can write it down and proceed.
    const next = { ...creds, copied: { ...copied, [which]: true } };
    write(next);
    if (ok) toast.success(`${which === "adesua" ? "Adesua Login ID" : "Recovery ID"} copied`);
    else toast.info("Copy is blocked on this device — please write the ID down.");
  };

  const finish = () => {
    write(null);
    navigate("/pending");
  };

  const row = (label: string, value: string, which: "adesua" | "recovery") => (
    <div className="space-y-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="flex items-center justify-between rounded-lg border bg-card p-3 shadow-sm">
        <span className="font-mono text-lg font-bold tracking-widest text-primary select-all">{value}</span>
        <Button size="sm" variant="outline" onClick={() => copy(which)} className="h-8 gap-1 text-xs">
          {copied[which] ? <><Check className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
        </Button>
      </div>
    </div>
  );

  return (
    <Dialog open={true} onOpenChange={() => { /* cannot be dismissed */ }}>
      <DialogContent
        className="sm:max-w-md [&>button.absolute]:hidden"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="display flex items-center gap-2 text-xl font-semibold">
            <KeyRound className="h-5 w-5" /> Account Created Successfully!
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Copy and save both IDs. You need your Adesua ID to sign in and your Recovery ID to reset your PIN.
          </DialogDescription>
        </DialogHeader>
        <div className="my-2 space-y-4 rounded-xl border bg-muted/30 p-4">
          {row("Adesua Login ID (AS-XXX-XXXX)", creds.adesuaId, "adesua")}
          {row("Recovery ID (RC-XXX-XXXX)", creds.recoveryId, "recovery")}
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-foreground">
            <strong>IMPORTANT:</strong> Adesua does not use email or passwords. Store these IDs in a safe place.
          </div>
        </div>
        <Button className="w-full action-bg font-semibold" disabled={!bothCopied} onClick={finish}>
          {bothCopied ? "I Have Saved My IDs & Continue" : "Copy both IDs to continue"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
