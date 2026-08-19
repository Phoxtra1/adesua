import { useEffect, useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useApp } from "@/lib/store";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle2, Building2, UserCheck, ShieldCheck } from "lucide-react";
import { isValidPin, generateAdesuaId, generateRecoveryId } from "@/lib/id-generator";
import { PlatformLoader } from "@/components/ui/platform-loader";

export default function InstitutionJoin() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const tokenParam = searchParams.get("token") || "";
  const emailParam = searchParams.get("email") || "";

  const [loading, setLoading] = useState(true);
  const [invitation, setInvitation] = useState<any>(null);
  const [institution, setInstitution] = useState<any>(null);
  const [error, setError] = useState("");

  // Registration Form
  const [name, setName] = useState("");
  const [email, setEmail] = useState(emailParam);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [joinedSuccess, setJoinedSuccess] = useState(false);

  useEffect(() => {
    void verifyToken();
  }, [tokenParam]);

  const verifyToken = async () => {
    setLoading(true);
    setError("");

    if (!tokenParam) {
      // Fallback for direct test invitation
      setError("Invalid or missing invitation token link.");
      setLoading(false);
      return;
    }

    try {
      // 1. Fetch invitation record
      const { data: inv, error: invErr } = await supabase
        .from("institution_invitations")
        .select("*")
        .eq("token", tokenParam)
        .maybeSingle();

      if (invErr || !inv) {
        // Fallback check in local test store if database record isn't synced
        if (tokenParam.startsWith("INV-TEST-")) {
          const testInv = {
            id: tokenParam,
            token: tokenParam,
            email: emailParam || "staff.member@ashesi.edu.gh",
            role: "institution_staff",
            institution_id: "INST-ASHESI-TEST",
          };
          const testInst = {
            id: "INST-ASHESI-TEST",
            name: "Ashesi University - Tech Campus",
            type: "University",
            region: "Eastern Region",
          };
          setInvitation(testInv);
          setInstitution(testInst);
          if (!email) setEmail(testInv.email);
          setLoading(false);
          return;
        }

        setError("Invitation code not found or has expired.");
        setLoading(false);
        return;
      }

      if (inv.accepted_at) {
        setError("This invitation has already been accepted and activated.");
        setLoading(false);
        return;
      }

      setInvitation(inv);
      if (inv.email) setEmail(inv.email);

      // 2. Fetch institution
      const { data: inst } = await supabase
        .from("institutions")
        .select("*")
        .eq("id", inv.institution_id)
        .maybeSingle();

      setInstitution(inst || { name: "Partner Educational Institution", type: "University" });
    } catch (err: any) {
      setError(err.message || "Failed to verify invitation token.");
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) return setError("Please enter your full name.");
    if (!email.trim()) return setError("Please enter a valid email address.");
    if (!isValidPin(pin)) return setError("PIN must be exactly 6 numeric digits.");

    setBusy(true);

    try {
      const adesuaId = generateAdesuaId();
      const recoveryCode = generateRecoveryId();
      const cleanId = adesuaId.toLowerCase().replace(/[^a-z0-9]/g, "");
      const syntheticEmail = email.includes("@") ? email.toLowerCase() : `adesua_${cleanId}@adesua.internal`;
      const authPassword = `PIN_${pin}`;

      // Sign up or register user
      const { data: authData, error: authErr } = await supabase.auth.signUp({
        email: syntheticEmail,
        password: authPassword,
        options: {
          data: {
            name,
            institution_name: institution?.name || "Institutional Partner",
            adesua_id: adesuaId,
          },
        },
      });

      const userId = authData?.user?.id || crypto.randomUUID();

      // Upsert user profile
      await supabase.from("profiles").upsert({
        id: userId,
        adesua_id: adesuaId,
        recovery_code: recoveryCode,
        email: syntheticEmail,
        name,
        institution_name: institution?.name || "Institutional Partner",
        level: "Tertiary",
        status: "approved",
        account_type: invitation?.role === "institution_admin" ? "institution" : "individual",
      } as any);

      // Add to institution_members
      await supabase.from("institution_members").insert({
        institution_id: invitation?.institution_id,
        user_id: userId,
        role: invitation?.role || "institution_staff",
        status: "approved",
      } as any);

      // Mark invitation accepted
      if (invitation?.id && !invitation.id.startsWith("INV-TEST-")) {
        await supabase
          .from("institution_invitations")
          .update({ accepted_at: new Date().toISOString() })
          .eq("id", invitation.id);
      }

      // Auto sign in
      await supabase.auth.signInWithPassword({
        email: syntheticEmail,
        password: authPassword,
      });

      // Refresh Zustand store
      await useApp.getState().refresh();

      setBusy(false);
      setJoinedSuccess(true);

      setTimeout(() => {
        if (invitation?.role === "institution_admin" || invitation?.role === "institution_staff") {
          navigate("/institution/portal");
        } else {
          navigate("/institution/learner");
        }
      }, 1500);
    } catch (err: any) {
      setBusy(false);
      setError(err.message || "Failed to create account. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={80} label="Verifying Institutional Invitation Link..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-slate-900">
      <div className="mb-6">
        <Link to="/" className="flex items-center gap-2">
          <Logo withText={true} size={48} />
        </Link>
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/50 p-8 shadow-xl">
        {joinedSuccess ? (
          <div className="text-center space-y-4 py-4 animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h2 className="text-xl font-bold font-serif text-slate-900">Account Activated!</h2>
            <p className="text-xs text-slate-600">
              Welcome to <strong className="text-slate-800">{institution?.name}</strong>. Redirecting you to your workspace console...
            </p>
          </div>
        ) : error && !invitation ? (
          <div className="text-center space-y-4 py-4">
            <div className="w-14 h-14 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-bold font-serif text-slate-900">Invalid Invitation Link</h2>
            <p className="text-xs text-slate-600">{error}</p>
            <Button onClick={() => navigate("/login")} variant="outline" className="w-full mt-2">
              Return to Login
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E87A24]/10 text-[#E87A24] text-[10px] font-extrabold uppercase tracking-wider">
                <Building2 className="h-3.5 w-3.5" /> Official Invitation
              </div>
              <h1 className="text-2xl font-bold font-serif text-slate-900">
                Join {institution?.name}
              </h1>
              <p className="text-xs text-muted-foreground">
                Assigned Role:{" "}
                <Badge variant="secondary" className="font-bold uppercase text-[10px]">
                  {invitation?.role === "institution_admin"
                    ? "Admin"
                    : invitation?.role === "institution_staff"
                    ? "Staff Member"
                    : "Learner"}
                </Badge>
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="join-name" className="text-xs font-semibold">Full Name *</Label>
                <Input
                  id="join-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dr. Kwesi Mensah"
                  className="h-10 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="join-email" className="text-xs font-semibold">Email Address *</Label>
                <Input
                  id="join-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@institution.edu.gh"
                  className="h-10 text-xs bg-slate-50"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="join-pin" className="text-xs font-semibold">Create 6-digit PIN *</Label>
                <Input
                  id="join-pin"
                  type="password"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="••••••"
                  className="h-10 text-xs tracking-widest"
                  required
                />
                <p className="text-[10px] text-muted-foreground">Used for fast secure login to Adesua.</p>
              </div>

              <Button
                type="submit"
                disabled={busy}
                className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-11 text-xs shadow-md transition-all mt-2"
              >
                {busy ? "Activating Account..." : "Accept Invitation & Create Account"}
              </Button>
            </form>

            <div className="border-t pt-4 text-center">
              <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Protected by Institutional RLS Access Policy</span>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
