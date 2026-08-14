import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/site/Logo";
import { AuthDialog } from "@/components/site/AuthDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { generateAdesuaId, generateRecoveryId, isValidPin } from "@/lib/id-generator";
import { toast } from "sonner";

const INSTITUTION_TYPES = [
  { value: "school", label: "High School (SHS)" },
  { value: "college", label: "Technical College" },
  { value: "university", label: "University" },
  { value: "tvet", label: "TVET Center" },
  { value: "apprenticeship", label: "Apprenticeship Center" },
  { value: "corporate", label: "Corporate Academy" },
];

export default function InstitutionRegister() {
  const navigate = useNavigate();
  const [adminName, setAdminName] = useState("");
  const [institutionName, setInstitutionName] = useState("");
  const [institutionType, setInstitutionType] = useState("school");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [region, setRegion] = useState("");
  const [website, setWebsite] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [externalCredentials, setExternalCredentials] = useState<{
    adesuaId: string;
    recoveryId: string;
  } | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!adminName.trim() || !institutionName.trim() || !contactEmail.trim() || !contactPhone.trim()) {
      return setError("Please fill in all required fields.");
    }
    if (!isValidPin(pin)) {
      return setError("PIN must be exactly 6 numeric digits.");
    }
    if (pin !== confirmPin) {
      return setError("PINs do not match.");
    }

    setBusy(true);

    try {
      const adesuaId = generateAdesuaId();
      const recoveryId = generateRecoveryId();
      const cleanId = adesuaId.toLowerCase().replace(/[^a-z0-9]/g, "");
      const syntheticEmail = `inst_${cleanId}@adesua.internal`;
      const authPassword = `PIN_${pin}`;

      // 1. Sign up the user inside Supabase Auth
      const { data: authData, error: authErr } = await supabase.auth.signUp({
        email: syntheticEmail,
        password: authPassword,
        options: {
          data: {
            name: adminName,
            institution_name: institutionName,
            level: "Professional",
            adesua_id: adesuaId,
            recovery_code: recoveryId,
            pin,
            account_type: "institution"
          }
        }
      });

      if (authErr) {
        setBusy(false);
        return setError(authErr.message);
      }

      if (!authData?.user) {
        setBusy(false);
        return setError("Could not create administrator account.");
      }

      // 2. Explicitly insert/upsert profile record with account_type = 'institution'
      const { error: profileErr } = await supabase.from("profiles").upsert({
        id: authData.user.id,
        adesua_id: adesuaId,
        recovery_code: recoveryId,
        email: syntheticEmail,
        name: adminName,
        institution_name: institutionName,
        level: "Professional",
        status: "pending",
        account_type: "institution"
      } as any);

      if (profileErr) {
        setBusy(false);
        return setError(profileErr.message);
      }

      // 3. Create the actual institutions table record
      const { error: instErr } = await supabase.from("institutions").insert({
        name: institutionName,
        type: institutionType as any,
        country: "Ghana",
        region: region || null,
        contact_email: contactEmail,
        contact_phone: contactPhone,
        website: website || null,
        status: "pending",
        created_by: authData.user.id
      });

      if (instErr) {
        setBusy(false);
        return setError(`Failed to create institution record: ${instErr.message}`);
      }

      // Refresh local store session
      await useApp.getState().refresh();

      // Show success modal containing generated IDs
      setExternalCredentials({
        adesuaId,
        recoveryId,
      });

      toast.success("Institution registration application submitted!");
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-slate-900">
      <div className="my-6">
        <Link to="/" className="flex items-center gap-2">
          <Logo withText={true} size={48} />
        </Link>
      </div>

      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200/50 p-8 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
        <div className="mb-6 space-y-1.5 text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#E87A24] bg-amber-500/10 px-3 py-1 rounded-full">
            Partnership Portal
          </span>
          <h1 className="text-2xl font-bold font-serif flex items-center justify-center gap-2 pt-1">
            <ShieldCheck className="h-6 w-6 text-[#E87A24]" /> Institution Onboarding
          </h1>
          <p className="text-xs text-muted-foreground">
            Apply to list your institution, manage resources, and track learners.
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="inst-name" className="text-xs font-semibold">Institution Name *</Label>
              <Input
                id="inst-name"
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                placeholder="e.g. Ashesi University"
                className="h-10 text-sm"
                disabled={busy}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inst-type" className="text-xs font-semibold">Institution Type *</Label>
              <select
                id="inst-type"
                value={institutionType}
                onChange={(e) => setInstitutionType(e.target.value)}
                className="w-full h-10 px-3 border border-slate-200 rounded-md bg-white text-sm"
                disabled={busy}
              >
                {INSTITUTION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-name" className="text-xs font-semibold">Administrator Full Name *</Label>
              <Input
                id="admin-name"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="e.g. Dr. Kwabena Mensah"
                className="h-10 text-sm"
                disabled={busy}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact-email" className="text-xs font-semibold">Contact Email *</Label>
              <Input
                id="contact-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="e.g. admin@ashesi.edu.gh"
                className="h-10 text-sm"
                disabled={busy}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="contact-phone" className="text-xs font-semibold">Contact Phone *</Label>
              <Input
                id="contact-phone"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="e.g. +233 24 000 0000"
                className="h-10 text-sm"
                disabled={busy}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="region" className="text-xs font-semibold">Region / Location</Label>
              <Input
                id="region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="e.g. Greater Accra, Ghana"
                className="h-10 text-sm"
                disabled={busy}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="website" className="text-xs font-semibold">Official Website</Label>
            <Input
              id="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="e.g. https://www.ashesi.edu.gh"
              className="h-10 text-sm"
              disabled={busy}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="pin" className="text-xs font-semibold">Set 6-digit PIN *</Label>
              <Input
                id="pin"
                type="password"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="h-10 text-sm tracking-widest"
                disabled={busy}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPin" className="text-xs font-semibold">Confirm PIN *</Label>
              <Input
                id="confirmPin"
                type="password"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="h-10 text-sm tracking-widest"
                disabled={busy}
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-[#FFF5F5] p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-11 mt-2 shadow-sm transition-all" disabled={busy}>
            {busy ? "Registering Institution..." : "Submit Registration Application"}
          </Button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center">
          <p className="text-xs text-muted-foreground">
            Already have an institutional account?{" "}
            <Link to="/institution/login" className="font-bold text-[#E87A24] hover:underline">
              Login here
            </Link>
          </p>
        </div>
      </div>

      <AuthDialog
        open={externalCredentials !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setExternalCredentials(null);
            navigate("/institution/portal");
          }
        }}
        externalCredentials={externalCredentials}
        onExternalCredentialsChange={setExternalCredentials}
      />
    </div>
  );
}
