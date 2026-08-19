import { useState, useEffect } from "react";
import { AlertTriangle, Clock, KeyRound, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStripeStore } from "@/lib/stripeStore";
import { StripeKeyModal } from "./StripeKeyModal";
import { useLanguage } from "@/lib/i18n";

export function StripeActivationPrompt() {
  const stripeStore = useStripeStore();
  const { t } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);

  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number; isOverdue: boolean }>({
    hours: 0,
    minutes: 0,
    seconds: 0,
    isOverdue: false,
  });

  useEffect(() => {
    const updateCountdown = () => {
      const target = new Date(stripeStore.scheduledActivationTime).getTime();
      const diff = target - Date.now();

      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0, isOverdue: true });
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft({ hours, minutes, seconds, isOverdue: false });
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [stripeStore.scheduledActivationTime]);

  if (stripeStore.isConfigured) return null;

  return (
    <>
      <div className={`p-4 rounded-2xl border mb-6 transition-all ${
        timeLeft.isOverdue
          ? "bg-rose-50 border-rose-200 text-rose-950 shadow-sm"
          : "bg-indigo-50/90 border-indigo-200 text-indigo-950 shadow-xs"
      }`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl text-white shadow-xs ${timeLeft.isOverdue ? "bg-rose-600" : "bg-[#635BFF]"}`}>
              {timeLeft.isOverdue ? <AlertTriangle className="h-5 w-5 animate-bounce" /> : <Clock className="h-5 w-5 animate-pulse" />}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-xs uppercase tracking-wider">
                  {timeLeft.isOverdue ? "⚠️ Action Required: Stripe API Keys Overdue" : t("stripe_activation_notice", "Stripe API Key Activation Timer")}
                </h4>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  timeLeft.isOverdue ? "bg-rose-200 text-rose-900" : "bg-indigo-200 text-indigo-900"
                }`}>
                  {timeLeft.isOverdue ? "DUE NOW" : "SCHEDULED"}
                </span>
              </div>

              <p className="text-xs mt-0.5">
                {timeLeft.isOverdue ? (
                  <span>The activation deadline has arrived. Please integrate live/test Stripe API Keys to process global card payments.</span>
                ) : (
                  <span>
                    Mandatory Stripe API key activation deadline:{" "}
                    <strong className="font-mono">
                      {String(timeLeft.hours).padStart(2, "0")}h {String(timeLeft.minutes).padStart(2, "0")}m {String(timeLeft.seconds).padStart(2, "0")}s
                    </strong>
                  </span>
                )}
              </p>
            </div>
          </div>

          <Button
            onClick={() => setModalOpen(true)}
            className={`font-bold text-xs px-4 h-9 shadow-sm ${
              timeLeft.isOverdue ? "bg-rose-600 hover:bg-rose-700 text-white" : "bg-[#635BFF] hover:bg-[#4B44C6] text-white"
            }`}
          >
            <KeyRound className="h-4 w-4 mr-1.5" />
            {t("integrate_keys_now", "Integrate Stripe API Keys Now")}
          </Button>
        </div>
      </div>

      <StripeKeyModal open={modalOpen} onOpenChange={setModalOpen} />
    </>
  );
}
