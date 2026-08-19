import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Lock, ShieldCheck, KeyRound, Clock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useStripeStore } from "@/lib/stripeStore";

interface StripeKeyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StripeKeyModal({ open, onOpenChange }: StripeKeyModalProps) {
  const stripeStore = useStripeStore();

  const [pubKey, setPubKey] = useState(stripeStore.publishableKey);
  const [secKey, setSecKey] = useState(stripeStore.secretKey);
  const [hoursOption, setHoursOption] = useState<string>("24");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPubKey(stripeStore.publishableKey);
    setSecKey(stripeStore.secretKey);
  }, [stripeStore.publishableKey, stripeStore.secretKey, open]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubKey.trim() || !secKey.trim()) {
      toast.error("Both Publishable Key and Secret Key are required.");
      return;
    }

    setSaving(true);
    try {
      stripeStore.setStripeKeys(pubKey, secKey);
      toast.success("Stripe API Keys integrated successfully! Global card payments are now active.");
      onOpenChange(false);
    } catch {
      toast.error("Could not save Stripe configuration.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSchedule = (hours: number) => {
    stripeStore.setActivationSchedule(hours);
    toast.success(`Scheduled Stripe activation updated to ${hours} hours from now.`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden border-0 shadow-2xl rounded-2xl bg-white">
        {/* Stripe Header */}
        <div className="bg-[#635BFF] text-white p-6 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center font-bold text-[#635BFF] text-xl font-sans shadow-sm">
                S
              </div>
              <div>
                <h3 className="font-bold text-base leading-tight tracking-wide">Stripe API Key Integration</h3>
                <p className="text-[11px] text-indigo-100">Global Credit / Debit Card Gateway</p>
              </div>
            </div>
            <Badge className="bg-white/20 text-white border-0 text-[10px] font-bold tracking-wider uppercase">
              {stripeStore.isConfigured ? "Active" : "Pending Keys"}
            </Badge>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-slate-700 space-y-1">
            <p className="font-bold text-indigo-900 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#635BFF]" /> Scheduled Key Activation Prompt
            </p>
            <p className="text-[11px] leading-relaxed">
              Target Activation Deadline:{" "}
              <strong className="text-indigo-950 font-mono">
                {new Date(stripeStore.scheduledActivationTime).toLocaleString()}
              </strong>
            </p>
          </div>

          <div className="space-y-1">
            <Label htmlFor="s-pub" className="font-bold text-slate-800 flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-[#635BFF]" /> Stripe Publishable Key (pk_live_...) *
            </Label>
            <Input
              id="s-pub"
              value={pubKey}
              onChange={(e) => setPubKey(e.target.value)}
              placeholder="pk_live_51M..."
              className="h-10 text-xs font-mono bg-slate-50"
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="s-sec" className="font-bold text-slate-800 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#635BFF]" /> Stripe Secret Key (sk_live_...) *
            </Label>
            <Input
              id="s-sec"
              type="password"
              value={secKey}
              onChange={(e) => setSecKey(e.target.value)}
              placeholder="sk_live_51M..."
              className="h-10 text-xs font-mono bg-slate-50"
              required
            />
          </div>

          {/* Activation Delay Preset */}
          <div className="space-y-1.5 pt-2 border-t">
            <Label className="font-bold text-slate-700 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-slate-500" /> Reset Activation Deadline
            </Label>
            <div className="grid grid-cols-3 gap-2">
              {[1, 12, 24].map((hrs) => (
                <Button
                  key={hrs}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateSchedule(hrs)}
                  className="text-[11px] h-8 font-semibold border-slate-200"
                >
                  +{hrs} Hours
                </Button>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            disabled={saving}
            className="w-full bg-[#635BFF] hover:bg-[#4B44C6] text-white font-bold h-11 text-xs shadow-md mt-4"
          >
            {saving ? "Integrating Keys..." : "Save & Activate Stripe Gateway"}
          </Button>

          <p className="text-[10px] text-center text-muted-foreground flex items-center justify-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>256-bit encrypted API credential store</span>
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
