import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { isBillableEmail } from "@/lib/paystack";

interface BillingEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultEmail?: string;
  busy?: boolean;
  /** Called with the validated email once the learner confirms. */
  onConfirm: (email: string) => void;
}

/**
 * Learner accounts sign in with an Adesua ID and PIN, so many have no routable
 * email. Paystack requires one, so we collect it right before checkout.
 */
export function BillingEmailDialog({
  open,
  onOpenChange,
  defaultEmail,
  busy,
  onConfirm,
}: BillingEmailDialogProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setEmail(isBillableEmail(defaultEmail) ? defaultEmail!.trim() : "");
      setError(null);
    }
  }, [open, defaultEmail]);

  const submit = () => {
    const value = email.trim();
    if (!isBillableEmail(value)) {
      setError("Enter a valid email address so we can send your receipt.");
      return;
    }
    setError(null);
    onConfirm(value);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="display text-lg font-bold">Email for your receipt</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Paystack needs an email address to open the secure checkout and send your payment
            confirmation.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-2">
          <Label htmlFor="billing-email" className="text-xs">
            Email address
          </Label>
          <Input
            id="billing-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={255}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>

        <DialogFooter className="mt-4">
          <Button
            className="action-bg w-full text-xs font-bold"
            disabled={busy}
            onClick={submit}
          >
            {busy ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
            Continue to Paystack
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
