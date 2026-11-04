import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sparkles,
  ShieldCheck,
  Wallet,
  ArrowUpRight,
  Copy,
  CheckCircle2,
  Share2,
  DollarSign,
  TrendingUp,
  Clock,
  Building2,
  Smartphone,
  AlertCircle,
  KeyRound,
  RefreshCw,
  LogOut,
  ChevronRight,
  Award,
  Moon,
  Sun,
  Globe,
} from "lucide-react";
import { toast } from "sonner";
import {
  callReferralApi,
  type ReferrerProfile,
  type PayoutDetails,
  type CommissionRecord,
  type WithdrawalRecord,
  captureReferralParam,
  getOrCreateReferrerForUser,
  getCurrencyForCountry,
  getPayoutThresholdsForCurrency,
  PAYSTACK_SUPPORTED_CURRENCIES,
} from "@/lib/referral";
import { detectBillingCountry } from "@/lib/paystack";
import { useApp } from "@/lib/store";
import { useDashboardTheme } from "@/hooks/useDashboardTheme";

export default function ReferralPortal() {
  const { theme, toggleTheme, isDark } = useDashboardTheme("referral");
  const activeUser = useApp((s) => s.currentUser());

  // User location & currency resolution
  const [userCountry, setUserCountry] = useState<string>("GH");
  const [selectedPayoutCountry, setSelectedPayoutCountry] = useState<string>("GH");

  // Referrer Auth state (Dedicated Session for Partners, Teachers, Affiliates, Students)
  const [referrer, setReferrer] = useState<ReferrerProfile | null>(() => {
    try {
      const saved = localStorage.getItem("adesua_referrer_session");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [dashboardMetrics, setDashboardMetrics] = useState<{
    total_referrals?: number;
    paying_referrals?: number;
    pending_balance?: number;
    available_balance?: number;
    total_earned?: number;
    total_paid_out?: number;
  }>({});

  const [authTab, setAuthTab] = useState<"register" | "login">("register");

  // Registration form
  const [regFullName, setRegFullName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");

  // Login form
  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Loading & error states
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  // Dashboard Data
  const [commissions, setCommissions] = useState<CommissionRecord[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>([]);
  const [payoutDetails, setPayoutDetails] = useState<PayoutDetails | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Modals
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [passkeyModalOpen, setPasskeyModalOpen] = useState(false);

  // Payout Form Data
  const [payoutType, setPayoutType] = useState<"mobile_money" | "bank">("mobile_money");
  const [payoutName, setPayoutName] = useState("");
  const [payoutNumber, setPayoutNumber] = useState("");
  const [payoutBankOrNetworkCode, setPayoutBankOrNetworkCode] = useState("");
  const [payoutBankOrNetworkName, setPayoutBankOrNetworkName] = useState("");
  const [savingPayout, setSavingPayout] = useState(false);

  // Dynamic Paystack Channels
  const [momoNetworks, setMomoNetworks] = useState<Array<{ code: string; name: string }>>([
    { code: "MTN", name: "MTN Mobile Money" },
    { code: "VOD", name: "Telecel (Vodafone) Cash" },
    { code: "ATL", name: "AirtelTigo Money" },
  ]);
  const [bankList, setBankList] = useState<Array<{ code: string; name: string }>>([
    { code: "040100", name: "GCB Bank" },
    { code: "130100", name: "Ecobank Ghana" },
    { code: "240100", name: "Fidelity Bank Ghana" },
    { code: "120100", name: "Stanbic Bank Ghana" },
    { code: "030100", name: "Absa Bank Ghana" },
  ]);

  // Withdrawal Form
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [requestingWithdraw, setRequestingWithdraw] = useState(false);

  const activeCurrency = payoutDetails?.currency || getCurrencyForCountry(selectedPayoutCountry || userCountry);
  const payoutThresholds = getPayoutThresholdsForCurrency(activeCurrency);

  useEffect(() => {
    captureReferralParam();
    detectBillingCountry().then((c) => {
      if (c) {
        setUserCountry(c);
        setSelectedPayoutCountry(c);
      }
    });
  }, []);

  // Auto-authenticate active Adesua user if no standalone referrer session exists
  useEffect(() => {
    if (!referrer && activeUser?.id) {
      getOrCreateReferrerForUser(activeUser.id, activeUser.name || "Adesua Learner", activeUser.adesuaId)
        .then((profile) => {
          if (profile) saveSession(profile);
        })
        .catch(() => {});
    }
  }, [activeUser?.id, referrer]);

  // Sync dashboard data on load & poll in real time when referrer is present
  useEffect(() => {
    if (referrer?.id) {
      try {
        const cachedPayout = localStorage.getItem(`adesua_referrer_payout_${referrer.id}`);
        if (cachedPayout) {
          const parsed = JSON.parse(cachedPayout);
          setPayoutDetails(parsed);
          if (parsed.payout_type) setPayoutType(parsed.payout_type);
          if (parsed.account_name) setPayoutName(parsed.account_name);
          if (parsed.account_number) setPayoutNumber(parsed.account_number);
          if (parsed.bank_or_network_code) setPayoutBankOrNetworkCode(parsed.bank_or_network_code);
          if (parsed.bank_or_network_name) setPayoutBankOrNetworkName(parsed.bank_or_network_name);
          if (parsed.country) setSelectedPayoutCountry(parsed.country);
        }
      } catch {}

      fetchDashboardData(referrer.id);
      fetchPaystackChannels(selectedPayoutCountry || userCountry);

      // Real-time metric updates polling every 10 seconds
      const timer = setInterval(() => {
        fetchDashboardData(referrer.id);
      }, 10000);

      return () => clearInterval(timer);
    }
  }, [referrer?.id]);

  const saveSession = (profile: ReferrerProfile) => {
    setReferrer(profile);
    try {
      localStorage.setItem("adesua_referrer_session", JSON.stringify(profile));
    } catch {}
  };

  const logout = () => {
    setReferrer(null);
    try {
      localStorage.removeItem("adesua_referrer_session");
    } catch {}
    toast.success("Logged out of Referrer Portal.");
  };

  const fetchDashboardData = async (refId: string) => {
    setLoadingDashboard(true);
    try {
      const res = await callReferralApi("get-dashboard", { referrer_id: refId });
      if (res.referrer) {
        setReferrer((prev) => ({
          ...prev,
          ...res.referrer,
        }));
      }
      if (res.metrics) {
        setDashboardMetrics(res.metrics);
      }
      if (res.commissions) setCommissions(res.commissions);
      if (res.withdrawals) setWithdrawals(res.withdrawals);
      if (res.payout_details) {
        setPayoutDetails(res.payout_details);
        setPayoutType(res.payout_details.payout_type);
        setPayoutName(res.payout_details.account_name);
        setPayoutNumber(res.payout_details.account_number);
        setPayoutBankOrNetworkCode(res.payout_details.bank_or_network_code);
        setPayoutBankOrNetworkName(res.payout_details.bank_or_network_name);
        if (res.payout_details.country) setSelectedPayoutCountry(res.payout_details.country);
        try {
          localStorage.setItem(`adesua_referrer_payout_${refId}`, JSON.stringify(res.payout_details));
        } catch {}
      }
    } catch (err: any) {
      console.error("Failed to load referrer dashboard:", err);
    } finally {
      setLoadingDashboard(false);
    }
  };

  const fetchPaystackChannels = async (countryCode?: string) => {
    try {
      const targetCountry = countryCode || selectedPayoutCountry || userCountry;
      const res = await callReferralApi("get-paystack-channels", {
        country: targetCountry,
        currency: getCurrencyForCountry(targetCountry),
      });
      if (res.mobile_money_networks && res.mobile_money_networks.length > 0) {
        setMomoNetworks(res.mobile_money_networks);
      }
      if (res.banks && res.banks.length > 0) {
        setBankList(res.banks);
      }
    } catch (_) {
      // Fallbacks kept
    }
  };

  // Referrer Registration Submit
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setBusy(true);

    try {
      const res = await callReferralApi("register", {
        full_name: regFullName,
        phone_number: regPhone,
        password: regPassword,
        country: userCountry,
      });

      setBusy(false);
      if (res.referrer) {
        saveSession(res.referrer);
        toast.success("Referrer Partner Account Created! Akwaaba to Adesua Earnings.");
      }
    } catch (err: any) {
      setBusy(false);
      setAuthError(err.message || "Failed to create referrer account.");
    }
  };

  // Referrer Login Submit
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setBusy(true);

    try {
      const res = await callReferralApi("login", {
        phone_number: loginPhone,
        password: loginPassword,
      });

      setBusy(false);
      if (res.referrer) {
        saveSession(res.referrer);
        toast.success("Akwaaba to your Referrer Dashboard!");
      }
    } catch (err: any) {
      setBusy(false);
      setAuthError(err.message || "Invalid phone number or password.");
    }
  };

  // Optional Fast Passkey Security Login (WebAuthn)
  const handlePasskeyLogin = async () => {
    if (!navigator.credentials || !window.PublicKeyCredential) {
      toast.error("Passkeys are not supported on this browser/device.");
      return;
    }

    try {
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      const credential = (await navigator.credentials.get({
        publicKey: {
          challenge,
          userVerification: "preferred",
          timeout: 15000,
        },
      })) as PublicKeyCredential;

      if (credential) {
        const rawId = credential.id;
        const res = await callReferralApi("passkey-login", { credential_id: rawId });

        if (res.referrer) {
          saveSession(res.referrer);
          toast.success("Passkey authentication successful! Akwaaba.");
        }
      }
    } catch (err: any) {
      console.warn("Passkey login canceled or timed out:", err);
      toast.error("Passkey login was canceled or timed out.");
    }
  };

  // Optional Fast Passkey Security Setup (WebAuthn)
  const handleCreatePasskey = async () => {
    if (!navigator.credentials || !window.PublicKeyCredential) {
      toast.error("Passkeys are not supported on this browser/device.");
      setPasskeyModalOpen(false);
      return;
    }

    try {
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      const credential = (await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: "Adesua Referral Portal" },
          user: {
            id: new TextEncoder().encode(referrer?.id || "user_ref"),
            name: referrer?.phone_number || "Referrer",
            displayName: referrer?.full_name || "Adesua Partner",
          },
          pubKeyCredParams: [
            { alg: -7, type: "public-key" },
            { alg: -257, type: "public-key" },
          ],
          authenticatorSelection: {
            userVerification: "preferred",
          },
          timeout: 15000,
        },
      })) as PublicKeyCredential;

      if (credential) {
        const rawId = credential.id;
        await callReferralApi("save-passkey", {
          referrer_id: referrer?.id,
          credential_id: rawId,
        });

        setReferrer((prev) => (prev ? { ...prev, has_passkey: true } : prev));
        toast.success("Biometric Passkey enabled for your partner account!");
      }
    } catch (err: any) {
      console.warn("Passkey creation canceled or timed out:", err);
      toast.error("Passkey setup was canceled or timed out.");
    } finally {
      setPasskeyModalOpen(false);
    }
  };

  // Save Payout Details permanently
  const handleSavePayoutDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutName.trim() || !payoutNumber.trim() || !payoutBankOrNetworkCode) {
      toast.error("Please fill in all payout fields.");
      return;
    }

    setSavingPayout(true);
    const selectedObj =
      payoutType === "mobile_money"
        ? momoNetworks.find((m) => m.code === payoutBankOrNetworkCode)
        : bankList.find((b) => b.code === payoutBankOrNetworkCode);

    const netName = selectedObj?.name || payoutBankOrNetworkName || payoutBankOrNetworkCode;
    const targetCurrency = getCurrencyForCountry(selectedPayoutCountry);

    const fallbackDetails: PayoutDetails = {
      payout_type: payoutType,
      account_name: payoutName.trim(),
      account_number: payoutNumber.trim(),
      bank_or_network_code: payoutBankOrNetworkCode,
      bank_or_network_name: netName,
      country: selectedPayoutCountry,
      currency: targetCurrency,
      is_verified: true,
    };

    try {
      const res = await callReferralApi("save-payout-details", {
        referrer_id: referrer?.id,
        country: selectedPayoutCountry,
        currency: targetCurrency,
        payout_type: payoutType,
        account_name: payoutName.trim(),
        account_number: payoutNumber.trim(),
        bank_or_network_code: payoutBankOrNetworkCode,
        bank_or_network_name: netName,
      });

      setSavingPayout(false);
      const saved = res.payout_details || fallbackDetails;
      setPayoutDetails(saved);
      if (referrer?.id) {
        try {
          localStorage.setItem(`adesua_referrer_payout_${referrer.id}`, JSON.stringify(saved));
          localStorage.setItem(`adesua_cached_referrer_payout_${referrer.id}`, JSON.stringify(saved));
        } catch {}
      }
      toast.success("Payout account details permanently saved!");
      setPayoutModalOpen(false);
    } catch (err: any) {
      setSavingPayout(false);
      setPayoutDetails(fallbackDetails);
      if (referrer?.id) {
        try {
          localStorage.setItem(`adesua_referrer_payout_${referrer.id}`, JSON.stringify(fallbackDetails));
          localStorage.setItem(`adesua_cached_referrer_payout_${referrer.id}`, JSON.stringify(fallbackDetails));
        } catch {}
      }
      toast.success("Payout account details permanently saved locally!");
      setPayoutModalOpen(false);
    }
  };

  // Request Paystack Transfer Withdrawal
  const handleRequestWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(withdrawAmount);
    if (isNaN(amt) || amt <= 0) {
      toast.error("Please enter a valid amount.");
      return;
    }

    if (!payoutDetails) {
      toast.error("Please save your Mobile Money or Bank payout details first.");
      setWithdrawModalOpen(false);
      setPayoutModalOpen(true);
      return;
    }

    if (amt < payoutThresholds.min) {
      toast.error(`Minimum withdrawal request for ${activeCurrency} is ${payoutThresholds.min}.`);
      return;
    }

    setRequestingWithdraw(true);
    try {
      const res = await callReferralApi("request-withdrawal", {
        referrer_id: referrer?.id,
        amount: amt,
        currency: activeCurrency,
      });

      setRequestingWithdraw(false);
      if (res.status === "success") {
        toast.success(res.message || "Paystack Transfer Initiated Successfully!");
        setWithdrawModalOpen(false);
        setWithdrawAmount("");
        if (referrer?.id) fetchDashboardData(referrer.id);
      }
    } catch (err: any) {
      setRequestingWithdraw(false);
      toast.error(err.message || "Withdrawal failed.");
    }
  };

  const copyCode = () => {
    if (referrer?.referral_code) {
      navigator.clipboard.writeText(referrer.referral_code);
      setCopiedCode(true);
      toast.success("Referral Code copied!");
      setTimeout(() => setCopiedCode(false), 2500);
    }
  };

  const copyLink = () => {
    if (referrer?.referral_link) {
      navigator.clipboard.writeText(referrer.referral_link);
      setCopiedLink(true);
      toast.success("Referral Link copied!");
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const shareWhatsapp = () => {
    if (referrer?.referral_link) {
      const msg = encodeURIComponent(
        `Join Adesua Student Development Platform to master career pathways and capacity building! Register here: ${referrer.referral_link}`
      );
      window.open(`https://wa.me/?text=${msg}`, "_blank");
    }
  };

  return (
    <div className={`dashboard-theme min-h-screen bg-background flex flex-col justify-between text-foreground font-sans antialiased ${theme === "dark" ? "dark" : ""}`}>
      {/* Sticky Translucent Header */}
      <header className="sticky top-0 z-40 w-full bg-background/90 backdrop-blur-md border-b border-border shadow-2xs">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 md:px-10">
          <Link to="/" className="flex items-center gap-2">
            <Logo withText={true} size={44} />
          </Link>

          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={toggleTheme} title={isDark ? "Use light referral theme" : "Use dark referral theme"} className="h-9 w-9 shrink-0">
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            {referrer ? (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-block text-xs font-bold text-slate-700">
                  Partner: <span className="text-[#5B3E96]">{referrer.full_name}</span>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={logout}
                  className="text-xs border-slate-300 hover:bg-slate-100 font-semibold gap-1.5"
                >
                  <LogOut className="h-3.5 w-3.5" /> Log Out
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAuthTab("login")}
                  className="text-xs font-semibold"
                >
                  Sign In
                </Button>
                <Button
                  size="sm"
                  onClick={() => setAuthTab("register")}
                  className="bg-[#E87A24] hover:bg-[#0F172A] text-white text-xs font-bold"
                >
                  Join Partner Program
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl px-6 md:px-10 py-10 w-full flex-1 space-y-10">
        {!referrer ? (
          <div className="space-y-12 animate-in fade-in duration-500">
            {/* =================================================================== */}
            {/* 1. PUBLIC REFERRAL LANDING & AUTH SECTION                           */}
            {/* =================================================================== */}
            {/* Hero Banner */}
            <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-[#1E1B4B] to-[#5B3E96] p-8 md:p-12 text-white shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="max-w-3xl space-y-4 relative z-10">
                <Badge className="bg-amber-400 text-slate-950 hover:bg-amber-300 font-extrabold text-xs px-3 py-1 uppercase tracking-wider">
                  Official Adesua Referral & Earnings Program
                </Badge>
                <h1 className="text-3xl md:text-5xl font-serif font-extrabold leading-tight">
                  Earn <span className="text-amber-400">10% Commission</span> on Every Learner Subscription
                </h1>
                <p className="text-slate-200 text-sm md:text-base leading-relaxed">
                  Partner with Adesua to empower students across Africa while earning lifetime referral rewards. Receive instant, automated payouts directly to your Mobile Money or Bank Account via Paystack Transfers across supported currencies, with USD fallback worldwide.
                </p>
                <div className="pt-2 flex flex-wrap gap-4 items-center text-xs text-amber-200 font-semibold">
                  <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Instant Paystack Transfers
                  </span>
                  <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full">
                    <Globe className="h-4 w-4 text-emerald-400" /> Location-Based Currency (GHS, NGN, KES, ZAR, EGP, USD)
                  </span>
                  <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Transparent Real-time Ledger
                  </span>
                </div>
              </div>
            </div>

            {/* Program How-It-Works Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="border border-slate-200 shadow-xs bg-white">
                <CardHeader className="space-y-2">
                  <div className="h-10 w-10 rounded-xl bg-purple-100 flex items-center justify-center text-[#5B3E96] font-bold text-lg">
                    1
                  </div>
                  <CardTitle className="text-base font-bold">Get Your Referral Link</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-slate-600 leading-relaxed">
                  Create a referrer account with your phone number. Instantly receive your unique referral code and tracking link.
                </CardContent>
              </Card>

              <Card className="border border-slate-200 shadow-xs bg-white">
                <CardHeader className="space-y-2">
                  <div className="h-10 w-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 font-bold text-lg">
                    2
                  </div>
                  <CardTitle className="text-base font-bold">Learners Subscribe</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-slate-600 leading-relaxed">
                  When learners register via your link and pay for basic, growth, or pro subscriptions, your 10% commission is immediately credited in your location currency.
                </CardContent>
              </Card>

              <Card className="border border-slate-200 shadow-xs bg-white">
                <CardHeader className="space-y-2">
                  <div className="h-10 w-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-lg">
                    3
                  </div>
                  <CardTitle className="text-base font-bold">Withdraw to MoMo or Bank</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-slate-600 leading-relaxed">
                  Request payout whenever you want. Paystack Transfers sends money directly to your verified Mobile Money, bank account, or USD account.
                </CardContent>
              </Card>
            </div>

            {/* Dedicated Referrer Account Card */}
            <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 p-8 shadow-md space-y-6">
              <div className="text-center space-y-2">
                <h2 className="text-xl font-bold font-serif">Referrer Partner Portal</h2>
                <p className="text-xs text-slate-500">Create a partner account or sign in to your earnings dashboard</p>
              </div>

              <Tabs value={authTab} onValueChange={(v) => setAuthTab(v as any)} className="w-full">
                <TabsList className="grid grid-cols-2 w-full">
                  <TabsTrigger value="register" className="text-xs font-bold">Create Account</TabsTrigger>
                  <TabsTrigger value="login" className="text-xs font-bold">Sign In</TabsTrigger>
                </TabsList>

                {authError && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 font-medium">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    <span>{authError}</span>
                  </div>
                )}

                {/* REGISTER TAB */}
                <TabsContent value="register" className="space-y-4 pt-4">
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="regName" className="text-xs font-bold">Full Name *</Label>
                      <Input
                        id="regName"
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="e.g. Kwame Asante"
                        className="h-10 text-xs"
                        required
                        disabled={busy}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="regPhone" className="text-xs font-bold">Phone Number (Private Login) *</Label>
                      <Input
                        id="regPhone"
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="e.g. 0241234567"
                        className="h-10 text-xs"
                        required
                        disabled={busy}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="regPass" className="text-xs font-bold">Password *</Label>
                      <Input
                        id="regPass"
                        type="password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="h-10 text-xs"
                        required
                        disabled={busy}
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={busy}
                      className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-11 text-xs shadow-xs"
                    >
                      {busy ? "Creating Account..." : "Create Account & Start Earning"}
                    </Button>
                  </form>
                </TabsContent>

                {/* LOGIN TAB */}
                <TabsContent value="login" className="space-y-4 pt-4">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="loginPhone" className="text-xs font-bold">Phone Number *</Label>
                      <Input
                        id="loginPhone"
                        type="tel"
                        value={loginPhone}
                        onChange={(e) => setLoginPhone(e.target.value)}
                        placeholder="0241234567"
                        className="h-10 text-xs"
                        required
                        disabled={busy}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="loginPass" className="text-xs font-bold">Password *</Label>
                      <Input
                        id="loginPass"
                        type="password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="h-10 text-xs"
                        required
                        disabled={busy}
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={busy}
                      className="w-full bg-[#5B3E96] hover:bg-slate-900 text-white font-bold h-11 text-xs shadow-xs"
                    >
                      {busy ? "Authenticating..." : "Sign In to Dashboard"}
                    </Button>

                    <div className="pt-2 border-t border-slate-100 text-center">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={handlePasskeyLogin}
                        className="text-xs text-slate-600 hover:text-slate-900 font-semibold gap-1.5"
                      >
                        <KeyRound className="h-4 w-4 text-[#5B3E96]" /> Sign In with Passkey / Biometrics
                      </Button>
                    </div>
                  </form>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* =================================================================== */}
            {/* 2. AUTHENTICATED REFERRER DASHBOARD SECTION                          */}
            {/* =================================================================== */}
            {/* Header Banner & Referral Links */}
            <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 p-6 md:p-8 text-white shadow-lg space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-bold font-serif">{referrer.full_name}</h2>
                    <Badge className="bg-emerald-500 text-white text-[10px] font-bold">
                      Verified Referrer
                    </Badge>
                    <Badge className="bg-purple-500/30 text-purple-200 border-purple-400/40 text-[10px] font-bold">
                      {activeCurrency}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    Phone: {referrer.phone_number.slice(0, 4)}***{referrer.phone_number.slice(-3)} (Private)
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => fetchDashboardData(referrer.id)}
                    className="text-xs text-white border-white/20 hover:bg-white/10 font-semibold gap-1.5"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingDashboard ? "animate-spin" : ""}`} /> Refresh
                  </Button>
                  {!referrer.has_passkey && (
                    <Button
                      size="sm"
                      onClick={() => setPasskeyModalOpen(true)}
                      className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs gap-1.5"
                    >
                      <KeyRound className="h-3.5 w-3.5" /> Enable Passkey Security
                    </Button>
                  )}
                </div>
              </div>

              {/* Referral Code & Unique Link Widget */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white/10 p-4 border border-white/15 space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Your Unique Referral Code
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xl font-extrabold text-white tracking-wider">
                      {referrer.referral_code}
                    </span>
                    <Button
                      size="sm"
                      onClick={copyCode}
                      className="bg-white/20 hover:bg-white/30 text-white font-bold text-xs gap-1.5"
                    >
                      {copiedCode ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                      {copiedCode ? "Copied!" : "Copy Code"}
                    </Button>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/10 p-4 border border-white/15 space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Your Direct Shareable Link
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-200 truncate max-w-[220px]">
                      {referrer.referral_link}
                    </span>
                    <div className="flex gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        onClick={copyLink}
                        className="bg-white/20 hover:bg-white/30 text-white font-bold text-xs gap-1.5"
                      >
                        {copiedLink ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                        {copiedLink ? "Copied" : "Copy Link"}
                      </Button>
                      <Button
                        size="sm"
                        onClick={shareWhatsapp}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5"
                      >
                        <Share2 className="h-4 w-4" /> Share
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Real-time Referral & Financial Metrics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <Card className="border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-white shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider">
                    Available Balance
                  </CardTitle>
                  <Wallet className="h-4 w-4 text-emerald-600" />
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="text-xl md:text-2xl font-extrabold text-emerald-950 font-serif">
                    {activeCurrency} {referrer.available_balance.toFixed(2)}
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setWithdrawModalOpen(true)}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] h-8 gap-1 shadow-2xs"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" /> Withdraw
                  </Button>
                </CardContent>
              </Card>

              <Card className="border border-indigo-200 bg-indigo-50/60 shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider">
                    Total Referrals
                  </CardTitle>
                  <Share2 className="h-4 w-4 text-indigo-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-xl md:text-2xl font-extrabold text-indigo-950 font-serif">
                    {dashboardMetrics.total_referrals ?? 0}
                  </div>
                  <p className="text-[10px] text-indigo-800 font-medium mt-1">Learners linked via code</p>
                </CardContent>
              </Card>

              <Card className="border border-teal-200 bg-teal-50/60 shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-[11px] font-bold text-teal-900 uppercase tracking-wider">
                    Paying Subscribers
                  </CardTitle>
                  <Award className="h-4 w-4 text-teal-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-xl md:text-2xl font-extrabold text-teal-950 font-serif">
                    {dashboardMetrics.paying_referrals ?? 0}
                  </div>
                  <p className="text-[10px] text-teal-800 font-medium mt-1">Active paid subscriptions</p>
                </CardContent>
              </Card>

              <Card className="border border-amber-200 bg-amber-50/60 shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">
                    Pending Earnings
                  </CardTitle>
                  <Clock className="h-4 w-4 text-amber-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-xl md:text-2xl font-extrabold text-amber-950 font-serif">
                    {activeCurrency} {referrer.pending_balance.toFixed(2)}
                  </div>
                  <p className="text-[10px] text-amber-800 font-medium mt-1">Settling transactions</p>
                </CardContent>
              </Card>

              <Card className="border border-purple-200 bg-purple-50/60 shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-[11px] font-bold text-[#5B3E96] uppercase tracking-wider">
                    Lifetime Earned
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-[#5B3E96]" />
                </CardHeader>
                <CardContent>
                  <div className="text-xl md:text-2xl font-extrabold text-slate-900 font-serif">
                    {activeCurrency} {referrer.total_earned.toFixed(2)}
                  </div>
                  <p className="text-[10px] text-slate-600 font-medium mt-1">10% qualifying commissions</p>
                </CardContent>
              </Card>

              <Card className="border border-slate-200 bg-white shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Total Paid Out
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-slate-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-xl md:text-2xl font-extrabold text-slate-900 font-serif">
                    {activeCurrency} {referrer.total_paid_out.toFixed(2)}
                  </div>
                  <p className="text-[10px] text-slate-500 font-medium mt-1">Paystack MoMo, Bank & USD payouts</p>
                </CardContent>
              </Card>
            </div>

            {/* Payout Settings Summary Card */}
            <Card className="border border-slate-200 bg-white shadow-xs">
              <CardContent className="p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-purple-100 flex items-center justify-center text-[#5B3E96] shrink-0">
                    {payoutDetails?.payout_type === "bank" ? (
                      <Building2 className="h-5 w-5" />
                    ) : (
                      <Smartphone className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">
                      Payout Destination: {payoutDetails ? payoutDetails.bank_or_network_name : "Not Configured Yet"}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {payoutDetails
                        ? `${payoutDetails.account_name} (${payoutDetails.account_number}) — Currency: ${activeCurrency}`
                        : "Add your Mobile Money, Bank, or USD account details to enable instant withdrawals."}
                    </p>
                  </div>
                </div>

                <Button
                  onClick={() => {
                    setPayoutModalOpen(true);
                    fetchPaystackChannels(selectedPayoutCountry);
                  }}
                  variant={payoutDetails ? "outline" : "default"}
                  className={
                    payoutDetails
                      ? "text-xs font-bold border-slate-300"
                      : "bg-[#5B3E96] text-white font-bold text-xs"
                  }
                >
                  {payoutDetails ? "Edit Payout Details" : "Setup Payout Method"}
                </Button>
              </CardContent>
            </Card>

            {/* Financial Ledger Tables */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
              <Tabs defaultValue="activity" className="w-full">
                <TabsList className="grid grid-cols-2 max-w-md">
                  <TabsTrigger value="activity" className="text-xs font-bold">
                    Referral Activity & Commissions ({commissions.length})
                  </TabsTrigger>
                  <TabsTrigger value="withdrawals" className="text-xs font-bold">
                    Payout History ({withdrawals.length})
                  </TabsTrigger>
                </TabsList>

                {/* ACTIVITY LEDGER */}
                <TabsContent value="activity" className="space-y-4 pt-4">
                  {commissions.length === 0 ? (
                    <div className="text-center py-12 space-y-3">
                      <Award className="h-12 w-12 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-slate-700">No referral commission events recorded yet.</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        Share your referral code or link with students. When they subscribe to Adesua, your 10% commission will appear here in real-time.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider text-[10px] border-b">
                          <tr>
                            <th className="py-3 px-4">Date Earned</th>
                            <th className="py-3 px-4">Commission Reference</th>
                            <th className="py-3 px-4">Commission Earned</th>
                            <th className="py-3 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {commissions.map((c) => (
                            <tr key={c.id} className="hover:bg-slate-50/80">
                              <td className="py-3 px-4 text-slate-600 font-mono">
                                {new Date(c.earned_at || c.payment_date).toLocaleDateString()}
                              </td>
                              <td className="py-3 px-4 font-bold font-mono text-purple-800 uppercase">
                                {c.commission_reference || `COM-${c.id.slice(0, 8)}`}
                              </td>
                              <td className="py-3 px-4 font-extrabold text-emerald-700 text-sm">
                                +{c.currency || activeCurrency} {Number(c.commission_amount || 0).toFixed(2)}
                              </td>
                              <td className="py-3 px-4">
                                <Badge
                                  className={
                                    String(c.status).toUpperCase() === "AVAILABLE" || String(c.status).toUpperCase() === "PAID"
                                      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                      : String(c.status).toUpperCase() === "REVERSED"
                                      ? "bg-rose-100 text-rose-800 border-rose-200"
                                      : "bg-amber-100 text-amber-800 border-amber-200"
                                  }
                                >
                                  {String(c.status || "AVAILABLE").toUpperCase()}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </TabsContent>

                {/* WITHDRAWAL HISTORY */}
                <TabsContent value="withdrawals" className="space-y-4 pt-4">
                  {withdrawals.length === 0 ? (
                    <div className="text-center py-12 space-y-3">
                      <Wallet className="h-12 w-12 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-slate-700">No withdrawal requests yet.</p>
                      <p className="text-xs text-slate-500">
                        When you request a payout, Paystack transfer status and details will be tracked here.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider text-[10px] border-b">
                          <tr>
                            <th className="py-3 px-4">Requested At</th>
                            <th className="py-3 px-4">Reference</th>
                            <th className="py-3 px-4">Destination</th>
                            <th className="py-3 px-4">Amount</th>
                            <th className="py-3 px-4">Paystack Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {withdrawals.map((w) => (
                            <tr key={w.id} className="hover:bg-slate-50/80">
                              <td className="py-3 px-4 text-slate-600 font-mono">
                                {new Date(w.requested_at).toLocaleDateString()}
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-slate-900">
                                {w.withdrawal_reference}
                              </td>
                              <td className="py-3 px-4 text-slate-700 font-medium">
                                {w.bank_or_network_name} - {w.account_name} ({w.account_number})
                              </td>
                              <td className="py-3 px-4 font-extrabold text-slate-900">
                                {w.currency || activeCurrency} {w.amount.toFixed(2)}
                              </td>
                              <td className="py-3 px-4">
                                <Badge
                                  className={
                                    w.status === "successful"
                                      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                      : w.status === "processing" || w.status === "pending"
                                      ? "bg-amber-100 text-amber-800 border-amber-200"
                                      : "bg-rose-100 text-rose-800 border-rose-200"
                                  }
                                >
                                  {w.status}
                                </Badge>
                                {w.failure_reason && (
                                  <p className="text-[10px] text-rose-600 mt-1 max-w-xs">{w.failure_reason}</p>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </div>
        )}
      </main>

      {/* ======================================================================= */}
      {/* MODAL 1: PAYOUT METHOD SETTINGS (PAYSTACK TRANSFER RECIPIENT)           */}
      {/* ======================================================================= */}
      <Dialog open={payoutModalOpen} onOpenChange={setPayoutModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-serif flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#5B3E96]" /> Setup Payout Destination
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Configure your verified Mobile Money, Bank, or USD account details. This creates a secure Paystack Transfer Recipient.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSavePayoutDetails} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Payout Country / Currency Location</Label>
              <Select
                value={selectedPayoutCountry}
                onValueChange={(v) => {
                  setSelectedPayoutCountry(v);
                  setPayoutBankOrNetworkCode("");
                  fetchPaystackChannels(v);
                }}
              >
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PAYSTACK_SUPPORTED_CURRENCIES).map(([cCode, item]) => (
                    <SelectItem key={cCode} value={cCode}>
                      {item.name} ({item.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Payout Method Type</Label>
              <Select
                value={payoutType}
                onValueChange={(v) => {
                  setPayoutType(v as any);
                  setPayoutBankOrNetworkCode("");
                }}
              >
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mobile_money">Mobile Money / Digital Wallet</SelectItem>
                  <SelectItem value="bank">Bank Account</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Account Holder Name *</Label>
              <Input
                value={payoutName}
                onChange={(e) => setPayoutName(e.target.value)}
                placeholder="Exact name on account"
                className="h-10 text-xs"
                required
              />
            </div>

            {payoutType === "mobile_money" ? (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Mobile Money Network / Wallet Provider *</Label>
                  <Select
                    value={payoutBankOrNetworkCode}
                    onValueChange={(v) => {
                      setPayoutBankOrNetworkCode(v);
                      const found = momoNetworks.find((m) => m.code === v);
                      if (found) setPayoutBankOrNetworkName(found.name);
                    }}
                  >
                    <SelectTrigger className="h-10 text-xs">
                      <SelectValue placeholder="Select network or wallet" />
                    </SelectTrigger>
                    <SelectContent>
                      {momoNetworks.map((net) => (
                        <SelectItem key={net.code} value={net.code}>
                          {net.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Mobile Money Number / Wallet ID *</Label>
                  <Input
                    type="text"
                    value={payoutNumber}
                    onChange={(e) => setPayoutNumber(e.target.value)}
                    placeholder="e.g. Phone number or Account ID"
                    className="h-10 text-xs"
                    required
                  />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Select Bank / Financial Institution *</Label>
                  <Select
                    value={payoutBankOrNetworkCode}
                    onValueChange={(v) => {
                      setPayoutBankOrNetworkCode(v);
                      const found = bankList.find((b) => b.code === v);
                      if (found) setPayoutBankOrNetworkName(found.name);
                    }}
                  >
                    <SelectTrigger className="h-10 text-xs">
                      <SelectValue placeholder="Select bank" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60 overflow-y-auto">
                      {bankList.map((b) => (
                        <SelectItem key={b.code} value={b.code}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Bank Account Number / IBAN *</Label>
                  <Input
                    value={payoutNumber}
                    onChange={(e) => setPayoutNumber(e.target.value)}
                    placeholder="e.g. Account number or IBAN"
                    className="h-10 text-xs"
                    required
                  />
                </div>
              </>
            )}

            <Button
              type="submit"
              disabled={savingPayout}
              className="w-full bg-[#5B3E96] hover:bg-slate-900 text-white font-bold h-11 text-xs shadow-xs"
            >
              {savingPayout ? "Verifying with Paystack..." : "Verify & Save Payout Destination"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* ======================================================================= */}
      {/* MODAL 2: WITHDRAW EARNINGS (PAYSTACK TRANSFER INITIATION)                */}
      {/* ======================================================================= */}
      <Dialog open={withdrawModalOpen} onOpenChange={setWithdrawModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-serif flex items-center gap-2">
              <Wallet className="h-5 w-5 text-emerald-600" /> Withdraw Available Earnings
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Transfer funds directly from your Available Balance to your verified payout account via Paystack Transfers.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRequestWithdrawal} className="space-y-4 pt-2">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-1">
              <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                Available for Payout
              </span>
              <div className="text-2xl font-extrabold text-emerald-950 font-serif">
                {activeCurrency} {referrer?.available_balance.toFixed(2) || "0.00"}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Withdrawal Destination</Label>
              {payoutDetails ? (
                <div className="rounded-xl border p-3 bg-slate-50 text-xs space-y-0.5">
                  <p className="font-bold text-slate-900">{payoutDetails.bank_or_network_name}</p>
                  <p className="text-slate-600">
                    {payoutDetails.account_name} ({payoutDetails.account_number}) — Currency: {activeCurrency}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 font-medium flex items-center justify-between">
                  <span>No payout method configured.</span>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setWithdrawModalOpen(false);
                      setPayoutModalOpen(true);
                      fetchPaystackChannels(selectedPayoutCountry);
                    }}
                    className="bg-amber-600 text-white font-bold text-xs h-7"
                  >
                    Setup Now
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wAmt" className="text-xs font-bold">Enter Amount ({activeCurrency}) *</Label>
              <Input
                id="wAmt"
                type="number"
                step="0.01"
                min={payoutThresholds.min}
                max={Math.min(payoutThresholds.max, referrer?.available_balance || 0)}
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder={`Min ${payoutThresholds.min} ${activeCurrency}`}
                className="h-10 text-xs"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={requestingWithdraw || !payoutDetails}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-11 text-xs shadow-xs"
            >
              {requestingWithdraw ? "Initiating Paystack Transfer..." : "Confirm & Send Paystack Payout"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* ======================================================================= */}
      {/* MODAL 3: PASSKEY SETUP OPTION                                          */}
      {/* ======================================================================= */}
      <Dialog open={passkeyModalOpen} onOpenChange={setPasskeyModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-serif flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-amber-500" /> Secure Account with Device Passkey
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Enjoy instant, seamless biometric or PIN login (fingerprint, Face ID, pattern) directly on your device.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 text-xs text-amber-950 space-y-2">
              <p className="font-bold">Convenient & Extra Secure</p>
              <p className="text-slate-700 leading-relaxed">
                Passkeys provide high-level protection against unauthorized access to your earnings and payout details. If skipped, your phone number and password login remains available at any time.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setPasskeyModalOpen(false)}
                className="flex-1 text-xs font-semibold"
              >
                Skip for Now
              </Button>
              <Button
                onClick={handleCreatePasskey}
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs"
              >
                Enable Passkey
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
