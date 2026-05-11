import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

// ─────────────────────────────────────────────────────────────────────────────
// UI rule: ALWAYS display USD. Local-currency conversion happens server-side
// inside the `paystack-init` edge function, so the checkout payload carries
// exactly ONE currency. We never render strings like "$59 - GHS 59".
// ─────────────────────────────────────────────────────────────────────────────
const plans = [
  {
    id: "basic", name: "Basic", price: 29,
    description: "Solo MMV operators — track money, float, profits.",
    features: ["Transactions", "Bank Deposits", "Float Tracker", "MMV Tools"],
  },
  {
    id: "growth", name: "Growth", price: 59, highlight: true,
    description: "Active vendors and SMEs running collectors and customers.",
    features: ["Everything in Basic", "Collector system", "Collector PWA", "Customer History", "Dispute Tracker", "Staff Tracker", "AI monitoring"],
  },
  {
    id: "premium", name: "Premium", price: 89,
    description: "Full operational intelligence with debt recovery + forex.",
    features: ["Everything in Growth", "Debt Collector system", "Repayment follow-up", "Operational intelligence", "Fraud monitoring", "Advanced AI insights", "Forex intelligence"],
  },
];

const PricingPage = () => {
  const { user } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [emailModal, setEmailModal] = useState<{ open: boolean; plan?: typeof plans[number] }>({ open: false });
  const [email, setEmail] = useState(user?.email ?? "");

  // Verify Paystack callback after redirect
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("reference") || params.get("trxref");
    if (!ref) return;
    supabase.functions.invoke("paystack-verify", { body: { reference: ref, user_id: user?.id, email } })
      .then(({ data, error }) => {
        if (error || !data?.success) toast.error("Payment not verified");
        else { toast.success(`Subscription activated: ${data.plan}`); window.history.replaceState({}, "", "/pricing"); }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const startCheckout = (plan: typeof plans[number]) => {
    if (user?.email) {
      setEmail(user.email);
      initPaystack(user.email, plan);
    } else {
      setEmailModal({ open: true, plan });
    }
  };

  const initPaystack = async (buyerEmail: string, plan: typeof plans[number]) => {
    if (!buyerEmail.includes("@")) return toast.error("Enter a valid email");
    setBusy(plan.id);
    try {
      console.log("[pricing] subscribe click", { plan_id: plan.id, usd: plan.price });

      // Send only the USD plan id — backend detects country, resolves the
      // Paystack-supported currency, converts, and builds a clean payload.
      const { data, error } = await supabase.functions.invoke("paystack-init", {
        body: {
          email: buyerEmail,
          plan_id: plan.id,
          plan: plan.id, // alias for older edge function shapes
          user_id: user?.id ?? null,
          callback_url: `${window.location.origin}/pricing`,
        },
      });

      const serverError = (data as any)?.error || error?.message;
      const url = (data as any)?.authorization_url || (data as any)?.data?.authorization_url;

      console.log("[pricing] paystack-init response", {
        currency: (data as any)?.currency,
        country: (data as any)?.country,
        amount: (data as any)?.amount,
        hasUrl: !!url,
      });

      if (serverError || !url) {
        throw new Error(serverError || "Could not start checkout. Please try again.");
      }
      window.location.href = url;
    } catch (e: any) {
      console.error("paystack-init failed", e);
      toast.error(e?.message || "Checkout failed");
    } finally {
      setBusy(null);
      setEmailModal({ open: false });
    }
  };

  return (
    <>
      <Navbar />
      <main className="container py-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
          <h1 className="font-display text-4xl md:text-5xl font-bold">Pricing</h1>
          <p className="text-muted-foreground mt-3">14-day free trial on every plan. No card required.</p>
          <p className="text-xs text-muted-foreground mt-1">All plans are billed in USD. Your local currency is applied at checkout.</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {plans.map((p) => (
            <div key={p.id} className={`rounded-2xl border p-6 bg-card ${p.highlight ? "border-primary shadow-lg" : "border-border"}`}>
              {p.highlight && <div className="text-xs uppercase font-semibold text-primary mb-2">Most popular</div>}
              <h3 className="font-display text-2xl font-bold">{p.name}</h3>
              <p className="text-muted-foreground text-sm mt-1">{p.description}</p>
              <div className="my-4">
                {/* USD ONLY — never append local currency here */}
                <span className="text-4xl font-bold">${p.price}</span>
                <span className="text-muted-foreground"> /month USD</span>
              </div>
              <ul className="space-y-2 mb-6">
                {p.features.map(f => <li key={f} className="flex gap-2 text-sm"><Check className="w-4 h-4 text-primary mt-0.5" /> {f}</li>)}
              </ul>
              <Button className="w-full" disabled={busy === p.id} onClick={() => startCheckout(p)}>
                {busy === p.id ? "Redirecting..." : "Subscribe"}
              </Button>
            </div>
          ))}
        </div>
      </main>
      <Footer />

      <Dialog open={emailModal.open} onOpenChange={(o) => setEmailModal({ open: o, plan: emailModal.plan })}>
        <DialogContent>
          <DialogHeader><DialogTitle>Continue to checkout</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground mb-3">Enter your email — we'll create your AminevaOps workspace after payment is verified.</p>
          <Input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button className="w-full mt-3" disabled={busy !== null} onClick={() => emailModal.plan && initPaystack(email, emailModal.plan)}>
            {busy ? "Redirecting..." : "Continue to Paystack"}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PricingPage;
