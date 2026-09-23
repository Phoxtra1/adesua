import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Smartphone,
  CreditCard,
  Landmark,
  ShieldCheck,
  Loader2,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Building2,
  PhoneCall,
  User,
  MapPin,
  Globe,
} from "lucide-react";
import sikasemLogo from "@/assets/sikasem-logo.png";
import { formatMoney } from "@/lib/pricing";
import { startCheckout, verifyPayment, isBillableEmail, getBanks } from "@/lib/paystack";
import { useApp } from "@/lib/store";
import { BillingEmailDialog } from "@/components/BillingEmailDialog";

export type PaymentMethod = "mobile_money" | "card" | "bank_transfer";
export type MoMoProvider = "mtn" | "vod" | "tgo";

async function ensurePaystackInlineLoaded(): Promise<boolean> {
  if (typeof window !== "undefined" && (window as any).PaystackPop) return true;
  const existing = document.querySelector<HTMLScriptElement>('script[data-paystack="v2"]');
  if (existing) {
    return new Promise((resolve) => {
      existing.addEventListener("load", () => resolve(!!(window as any).PaystackPop));
      existing.addEventListener("error", () => resolve(false));
    });
  }
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v2/inline.js";
    script.async = true;
    script.dataset.paystack = "v2";
    script.onload = () => resolve(!!(window as any).PaystackPop);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function SikasemCheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const refreshStore = useApp((s) => s.refresh);

  const planKey = searchParams.get("plan") || "basic";
  const amountStr = searchParams.get("amount") || "";
  const currency = searchParams.get("currency") || "GHS";
  const itemTitle = searchParams.get("title") || `Adesua ${planKey.charAt(0).toUpperCase() + planKey.slice(1)}`;
  const itemType = searchParams.get("itemType") || "plan";
  const itemId = searchParams.get("itemId") || undefined;

  const defaultUsd = planKey === "pro" ? 19.99 : planKey === "growth" ? 12.99 : 6.99;
  const amountUsdStr = searchParams.get("amountUsd");
  const amountUsd = amountUsdStr ? Number(amountUsdStr) : defaultUsd;
  const amountLocal = amountStr ? Number(amountStr) : (currency === "GHS" ? Math.ceil(amountUsd * 15) : amountUsd);

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("mobile_money");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState<boolean>(false);

  // MoMo Form Fields
  const [momoProvider, setMomoProvider] = useState<MoMoProvider>("mtn");
  const [momoPhone, setMomoPhone] = useState<string>("");

  // Card Form Fields
  const [cardName, setCardName] = useState<string>("");
  const [cardNumber, setCardNumber] = useState<string>("");
  const [cardExpiry, setCardExpiry] = useState<string>("");
  const [cardCvv, setCardCvv] = useState<string>("");

  // Bank Form Fields
  const [banksList, setBanksList] = useState<Array<{ name: string; code: string }>>([]);
  const [bankNameInput, setBankNameInput] = useState<string>("");
  const [bankAccountName, setBankAccountName] = useState<string>("");
  const [bankAccountNumber, setBankAccountNumber] = useState<string>("");
  const [bankBillingAddress, setBankBillingAddress] = useState<string>("");
  const [bankSwiftCode, setBankSwiftCode] = useState<string>("");

  // Payment Active / Verification State
  const [activeReference, setActiveReference] = useState<string | null>(null);
  const [authorizationUrl, setAuthorizationUrl] = useState<string | null>(null);
  const [paymentState, setPaymentState] = useState<"idle" | "awaiting_momo" | "awaiting_bank" | "verifying" | "success">("idle");
  const [pollingStatusText, setPollingStatusText] = useState<string>("");

  const formattedPrice = formatMoney(amountLocal, currency);

  // Load Banks List
  useEffect(() => {
    let mounted = true;
    void (async () => {
      const bList = await getBanks(currency === "NGN" ? "nigeria" : "ghana");
      if (mounted) {
        setBanksList(bList);
        if (bList.length > 0 && !bankNameInput) {
          setBankNameInput(bList[0].name);
        }
      }
    })();
    return () => { mounted = false; };
  }, [currency]);

  // Card Number Formatting
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 16);
    const formatted = raw.replace(/(.{4})/g, "$1 ").trim();
    setCardNumber(formatted);
  };

  // Card Expiry Formatting
  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 4);
    if (raw.length >= 3) {
      setCardExpiry(`${raw.slice(0, 2)}/${raw.slice(2)}`);
    } else {
      setCardExpiry(raw);
    }
  };

  // Auto Poller for Active Reference Verification
  useEffect(() => {
    if (!activeReference || paymentState === "success") return;

    const interval = setInterval(async () => {
      try {
        setPollingStatusText("Verifying payment status...");
        const vRes = await verifyPayment(activeReference);
        if (vRes.status === "success") {
          setPaymentState("success");
          setActiveReference(null);
          await refreshStore();
        }
      } catch {
        /* ignore polling errors */
      } finally {
        setPollingStatusText("");
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [activeReference, paymentState, refreshStore]);

  useEffect(() => {
    // Sikasem UI is deactivated — route immediately via Paystack direct checkout
    void handleExecutePayment(undefined, true);
  }, []);

  const handleManualVerify = async () => {
    if (!activeReference) return;
    setBusy(true);
    setError(null);
    try {
      const vRes = await verifyPayment(activeReference);
      if (vRes.status === "success") {
        setPaymentState("success");
        setActiveReference(null);
        await refreshStore();
      } else {
        setError(vRes.message || "Payment is still pending verification.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification check failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleExecutePayment = async (emailOverride?: string, directPaystack = false) => {
    setBusy(true);
    setError(null);

    if (!directPaystack && selectedMethod === "mobile_money") {
      const cleanPhone = momoPhone.trim().replace(/\s/g, "");
      if (!cleanPhone || cleanPhone.length < 9) {
        setBusy(false);
        setError("Please enter a valid Mobile Money phone number (e.g. 0241234567).");
        return;
      }
    }

    try {
      const emailToUse = emailOverride || (isBillableEmail(user?.email) ? user?.email! : undefined);

      const res = await startCheckout({
        plan: itemType === "plan" || !itemType ? planKey : undefined,
        amountUsd,
        itemType: itemType !== "plan" ? itemType : undefined,
        itemId,
        itemTitle,
        email: emailToUse,
        paymentMethod: directPaystack ? undefined : selectedMethod,
        phone: selectedMethod === "mobile_money" ? momoPhone : undefined,
        provider: selectedMethod === "mobile_money" ? momoProvider : undefined,
      });

      if (!res?.reference) {
        throw new Error("Failed to create Sikasɛm payment session.");
      }

      setActiveReference(res.reference);
      if (res.authorization_url) setAuthorizationUrl(res.authorization_url);

      if (directPaystack && res.authorization_url) {
        window.location.href = res.authorization_url;
        return;
      }

      if (selectedMethod === "mobile_money") {
        setPaymentState("awaiting_momo");
        setBusy(false);
        return;
      }

      const loaded = await ensurePaystackInlineLoaded();
      const PaystackPopCtor = (window as any).PaystackPop;

      if (loaded && PaystackPopCtor && res.access_code) {
        try {
          const popup = new PaystackPopCtor();
          popup.resumeTransaction(res.access_code, {
            onSuccess: async (response: any) => {
              const ref = response?.reference || res.reference;
              try {
                const vRes = await verifyPayment(ref);
                if (vRes.status === "success") {
                  setPaymentState("success");
                  setActiveReference(null);
                  await refreshStore();
                } else {
                  setError(vRes.message || "Payment verification failed.");
                }
              } catch {
                setError("Payment verification failed.");
              }
            },
            onLoad: () => {
              setBusy(false);
            },
            onCancel: () => {
              setBusy(false);
            },
            onError: (err: any) => {
              setBusy(false);
              if (res.authorization_url) {
                window.location.href = res.authorization_url;
              } else {
                setError(err?.message || "Payment popup could not be displayed.");
              }
            },
          });
        } catch {
          if (res.authorization_url) {
            window.location.href = res.authorization_url;
          }
        }
      } else if (res.authorization_url) {
        window.location.href = res.authorization_url;
      } else {
        throw new Error("Checkout failed to initialize authorization URL.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Checkout failed.";
      if (/email/i.test(msg)) {
        setPendingSubmit(true);
        setEmailOpen(true);
        return;
      }
      if (msg.toLowerCase().includes("invalid key")) {
        setError("Payment gateway configuration error. Secret API Key is unconfigured or invalid. Please check backend settings.");
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900 flex flex-col justify-center items-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200/80">
        {/* Royal Blue Top Bar Header */}
        <div className="bg-[#1D68F2] px-6 pt-6 pb-6 text-white relative">
          <button
            onClick={() => navigate("/dashboard/subscription")}
            className="flex items-center gap-1.5 text-xs font-semibold text-blue-100 hover:text-white mb-4 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Subscriptions
          </button>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 overflow-hidden rounded-2xl bg-white/10 p-1 shadow-inner backdrop-blur-md flex items-center justify-center border border-white/20">
                <img
                  src={sikasemLogo}
                  alt="Sikasɛm"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-1.5 font-sans">
                  SIKASƐM
                </h1>
                <p className="text-xs font-medium text-blue-100/90">
                  Complete your payment
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wide text-white border border-white/20">
              Secure Checkout
            </span>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Order Summary Box */}
          <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200/70 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Order Summary
            </span>
            <div className="flex items-baseline justify-between pt-1">
              <div>
                <p className="font-bold text-slate-900 text-lg">{itemTitle}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Subscription plan for Adesua
                </p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-[#1D68F2]">
                  {formattedPrice}
                </span>
                <span className="text-xs text-slate-500 block">/ month</span>
              </div>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex items-start gap-3">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold leading-snug">{error}</p>
                <button
                  onClick={() => setError(null)}
                  className="text-[11px] font-semibold text-rose-700 underline mt-1.5 block hover:text-rose-900"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* SUCCESS CONFIRMATION STATE */}
          {paymentState === "success" ? (
            <div className="py-8 text-center space-y-4">
              <div className="h-16 w-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Payment Verified Successfully!
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Your Adesua <strong>{itemTitle}</strong> is now active on your account.
                </p>
              </div>
              <Button
                onClick={() => navigate("/dashboard")}
                className="bg-[#1D68F2] hover:bg-[#1853C3] text-white font-bold py-3 px-8 rounded-xl text-xs shadow-md mt-2"
              >
                Go to Dashboard
              </Button>
            </div>
          ) : paymentState === "awaiting_momo" ? (
            /* AWAITING MOBILE MONEY PROMPT */
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5 space-y-4">
              <div className="flex items-center gap-3 text-[#1D68F2]">
                <Smartphone className="h-6 w-6 animate-pulse shrink-0" />
                <div>
                  <h4 className="font-bold text-sm text-slate-900">
                    Mobile Money Prompt Sent
                  </h4>
                  <p className="text-xs text-slate-600">
                    Please approve the payment request on your phone.
                  </p>
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-blue-100 text-xs text-slate-700 space-y-1">
                <p>
                  <strong>Phone:</strong> {momoPhone || "024 XXX XXXX"}
                </p>
                <p>
                  <strong>Amount:</strong> {formattedPrice}
                </p>
                <p>
                  <strong>Reference:</strong> {activeReference}
                </p>
              </div>

              <p className="text-[11px] text-slate-500 italic">
                {pollingStatusText || "Waiting for PIN approval on your device..."}
              </p>

              <div className="flex gap-2">
                <Button
                  onClick={handleManualVerify}
                  disabled={busy}
                  className="flex-1 bg-[#1D68F2] hover:bg-[#1853C3] text-white font-bold text-xs py-3 rounded-xl shadow-sm"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : "I Have Approved on My Phone"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setPaymentState("idle")}
                  className="text-xs font-semibold text-slate-600"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : paymentState === "awaiting_bank" ? (
            /* AWAITING BANK TRANSFER */
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 space-y-4">
              <div className="flex items-center gap-3 text-indigo-700">
                <Landmark className="h-6 w-6 shrink-0" />
                <div>
                  <h4 className="font-bold text-sm text-slate-900">
                    Bank Payment Details Saved
                  </h4>
                  <p className="text-xs text-slate-600">
                    Complete your payment using the details below.
                  </p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-indigo-100 text-xs text-slate-800 space-y-2 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Bank Name:</span>
                  <span className="font-bold">{bankNameInput || "Guaranty Trust Bank"}</span>
                </div>
                {bankAccountName && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-sans">Account Name:</span>
                    <span className="font-bold">{bankAccountName}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Account / IBAN:</span>
                  <span className="font-bold">{bankAccountNumber || "XXXXXX"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Amount:</span>
                  <span className="font-bold text-[#1D68F2]">{formattedPrice}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Reference:</span>
                  <span className="font-bold">{activeReference}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleManualVerify}
                  disabled={busy}
                  className="flex-1 bg-[#1D68F2] hover:bg-[#1853C3] text-white font-bold text-xs py-3 rounded-xl shadow-sm"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : "Verify Bank Payment"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setPaymentState("idle")}
                  className="text-xs font-semibold text-slate-600"
                >
                  Change Details
                </Button>
              </div>
            </div>
          ) : paymentState === "verifying" && authorizationUrl ? (
            /* SECURE AUTHORIZATION FRAME */
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-600 font-medium">
                <span>Secure Card Verification</span>
                <button
                  onClick={() => setPaymentState("idle")}
                  className="text-[#1D68F2] underline hover:text-blue-800"
                >
                  Cancel
                </button>
              </div>
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-inner h-[420px] bg-slate-50">
                <iframe
                  src={authorizationUrl}
                  title="Secure Payment Verification"
                  className="w-full h-full border-none"
                />
              </div>
            </div>
          ) : (
            /* REGULAR FORM SELECTION */
            <>
              {/* Payment Method Selector Tab Buttons */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-700 block tracking-tight">
                  Select Payment Method
                </label>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedMethod("mobile_money")}
                    className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border transition-all text-xs font-bold ${
                      selectedMethod === "mobile_money"
                        ? "border-[#1D68F2] bg-blue-50/70 text-[#1D68F2] ring-2 ring-[#1D68F2]/20"
                        : "border-slate-200 hover:border-slate-300 bg-white text-slate-600"
                    }`}
                  >
                    <Smartphone className="h-5 w-5" />
                    Mobile Money
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMethod("card")}
                    className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border transition-all text-xs font-bold ${
                      selectedMethod === "card"
                        ? "border-[#1D68F2] bg-blue-50/70 text-[#1D68F2] ring-2 ring-[#1D68F2]/20"
                        : "border-slate-200 hover:border-slate-300 bg-white text-slate-600"
                    }`}
                  >
                    <CreditCard className="h-5 w-5" />
                    Card
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMethod("bank_transfer")}
                    className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border transition-all text-xs font-bold ${
                      selectedMethod === "bank_transfer"
                        ? "border-[#1D68F2] bg-blue-50/70 text-[#1D68F2] ring-2 ring-[#1D68F2]/20"
                        : "border-slate-200 hover:border-slate-300 bg-white text-slate-600"
                    }`}
                  >
                    <Landmark className="h-5 w-5" />
                    Bank
                  </button>
                </div>
              </div>

              {/* METHOD FORM INPUTS */}
              {selectedMethod === "mobile_money" && (
                <div className="space-y-4 rounded-2xl bg-slate-50 p-4 border border-slate-200/70">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Network Provider
                    </label>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setMomoProvider("mtn")}
                        className={`py-2 px-3 rounded-xl border text-center font-bold transition-all ${
                          momoProvider === "mtn"
                            ? "bg-amber-400 text-slate-900 border-amber-500 shadow-xs"
                            : "bg-white text-slate-700 border-slate-200"
                        }`}
                      >
                        MTN MoMo
                      </button>
                      <button
                        type="button"
                        onClick={() => setMomoProvider("vod")}
                        className={`py-2 px-3 rounded-xl border text-center font-bold transition-all ${
                          momoProvider === "vod"
                            ? "bg-rose-600 text-white border-rose-700 shadow-xs"
                            : "bg-white text-slate-700 border-slate-200"
                        }`}
                      >
                        Telecel
                      </button>
                      <button
                        type="button"
                        onClick={() => setMomoProvider("tgo")}
                        className={`py-2 px-3 rounded-xl border text-center font-bold transition-all ${
                          momoProvider === "tgo"
                            ? "bg-blue-600 text-white border-blue-700 shadow-xs"
                            : "bg-white text-slate-700 border-slate-200"
                        }`}
                      >
                        AirtelTigo
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Mobile Money Number
                    </label>
                    <div className="relative">
                      <PhoneCall className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                      <Input
                        type="tel"
                        placeholder="e.g. 024 123 4567"
                        value={momoPhone}
                        onChange={(e) => setMomoPhone(e.target.value)}
                        className="pl-10 h-11 text-sm rounded-xl border-slate-200 bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedMethod === "card" && (
                <div className="space-y-3.5 rounded-2xl bg-slate-50 p-4 border border-slate-200/70">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Cardholder Name
                    </label>
                    <div className="relative">
                      <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <Input
                        type="text"
                        placeholder="e.g. Kwame Mensah"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        className="pl-10 h-11 text-sm rounded-xl border-slate-200 bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Card Number
                    </label>
                    <div className="relative">
                      <CreditCard className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <Input
                        type="text"
                        placeholder="4532 0192 8374 9182"
                        value={cardNumber}
                        onChange={handleCardNumberChange}
                        className="pl-10 h-11 text-sm rounded-xl border-slate-200 bg-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 block">
                        Expiry Date
                      </label>
                      <Input
                        type="text"
                        placeholder="MM/YY"
                        value={cardExpiry}
                        onChange={handleExpiryChange}
                        className="h-11 text-sm rounded-xl border-slate-200 bg-white font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 block">
                        CVV / CVC
                      </label>
                      <div className="relative">
                        <Lock className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-3.5" />
                        <Input
                          type="password"
                          maxLength={4}
                          placeholder="123"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ""))}
                          className="pl-9 h-11 text-sm rounded-xl border-slate-200 bg-white font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedMethod === "bank_transfer" && (
                <div className="space-y-3.5 rounded-2xl bg-slate-50 p-4 border border-slate-200/70">
                  {/* Bank Name (Typeable Input + Datalist) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Bank Name / Financial Institution
                    </label>
                    <div className="relative">
                      <Building2 className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                      <Input
                        list="global-bank-list"
                        type="text"
                        placeholder="e.g. Guaranty Trust Bank (GTBank), Barclays, Chase, Ecobank..."
                        value={bankNameInput}
                        onChange={(e) => setBankNameInput(e.target.value)}
                        className="pl-10 h-11 text-sm rounded-xl border-slate-200 bg-white font-medium"
                      />
                      <datalist id="global-bank-list">
                        {banksList.map((b) => (
                          <option key={b.code} value={b.name} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  {/* Account Name */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Account Name / Account Holder
                    </label>
                    <div className="relative">
                      <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <Input
                        type="text"
                        placeholder="e.g. Kwame Mensah / Company Ltd"
                        value={bankAccountName}
                        onChange={(e) => setBankAccountName(e.target.value)}
                        className="pl-10 h-11 text-sm rounded-xl border-slate-200 bg-white"
                      />
                    </div>
                  </div>

                  {/* Account Number / IBAN */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Account Number / IBAN
                    </label>
                    <div className="relative">
                      <Landmark className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <Input
                        type="text"
                        placeholder="e.g. 20110293847 or GB82 WEST 1234 5698 7654 32"
                        value={bankAccountNumber}
                        onChange={(e) => setBankAccountNumber(e.target.value)}
                        className="pl-10 h-11 text-sm rounded-xl border-slate-200 bg-white font-mono"
                      />
                    </div>
                  </div>

                  {/* Billing Address & Country */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 block">
                        Billing Address
                      </label>
                      <div className="relative">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-3.5" />
                        <Input
                          type="text"
                          placeholder="e.g. 12 Independence Ave"
                          value={bankBillingAddress}
                          onChange={(e) => setBankBillingAddress(e.target.value)}
                          className="pl-9 h-11 text-xs rounded-xl border-slate-200 bg-white"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 block">
                        SWIFT / Routing Code (Optional)
                      </label>
                      <div className="relative">
                        <Globe className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-3.5" />
                        <Input
                          type="text"
                          placeholder="e.g. GTBGHAC"
                          value={bankSwiftCode}
                          onChange={(e) => setBankSwiftCode(e.target.value)}
                          className="pl-9 h-11 text-xs rounded-xl border-slate-200 bg-white font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Pay Button */}
              <div className="pt-2 space-y-2">
                <Button
                  onClick={() => handleExecutePayment(undefined, false)}
                  disabled={busy}
                  className="w-full bg-[#1D68F2] hover:bg-[#1853C3] text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 text-sm"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Processing Sikasɛm Payment...
                    </>
                  ) : (
                    <>
                      <img src={sikasemLogo} alt="" className="h-5 w-5 object-contain rounded" />
                      Pay {formattedPrice} with Sikasɛm
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  onClick={() => handleExecutePayment(undefined, true)}
                  disabled={busy}
                  className="w-full border-slate-300 text-slate-700 hover:bg-slate-50 font-bold py-3 rounded-2xl text-xs flex items-center justify-center gap-2"
                >
                  Or Pay Directly with Paystack →
                </Button>
              </div>
            </>
          )}

          {/* Secure Payment Footer */}
          <div className="flex items-center justify-center gap-2 pt-2 text-[11px] text-slate-400 font-medium">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Encrypted & Secured by Sikasɛm</span>
          </div>
        </div>
      </div>

      <BillingEmailDialog
        open={emailOpen}
        onOpenChange={setEmailOpen}
        defaultEmail={user?.email ?? ""}
        busy={busy}
        onConfirm={(email) => {
          setEmailOpen(false);
          if (pendingSubmit) {
            setPendingSubmit(false);
            void handleExecutePayment(email);
          }
        }}
      />
    </div>
  );
}
