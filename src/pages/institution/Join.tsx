import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useApp } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PlatformLoader } from "@/components/ui/platform-loader";
import { Building2, CheckCircle2, LogIn, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

/** Invitation acceptance: /institution/join/:token */
export default function InstitutionJoin() {
  const { token: pathToken } = useParams();
  const [params] = useSearchParams();
  const token = pathToken || params.get("token") || "";
  const navigate = useNavigate();

  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const [invite, setInvite] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!token) {
        setError("This invitation link is missing its token.");
        setLoading(false);
        return;
      }
      const { data, error: err } = await supabase
        .from("institution_invitations")
        .select("id, email, role, expires_at, accepted_at, institutions:institutions(name, type, status)")
        .eq("token", token)
        .maybeSingle();

      if (cancelled) return;
      if (err) setError(err.message);
      else if (!data) setError("Invitation not found. Ask your institution to send a new link.");
      else if (data.accepted_at) setError("This invitation has already been used.");
      else if (new Date(data.expires_at) < new Date()) setError("This invitation has expired.");
      else setInvite(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const accept = async () => {
    setBusy(true);
    const { data, error: err } = await supabase.rpc("accept_institution_invitation", { _token: token });
    setBusy(false);
    if (err) return toast.error(err.message);
    const result = data as any;
    toast.success(`You have joined ${result?.institution_name ?? "the institution"}.`);
    await useApp.getState().refresh();
    navigate(result?.role === "institution_learner" ? "/dashboard" : "/institution/portal");
  };

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={72} label="Validating invitation..." />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF6F0] p-6 text-slate-900">
      <Link to="/" className="mb-6">
        <Logo withText size={48} />
      </Link>

      <div className="w-full max-w-md space-y-6 rounded-2xl border bg-card p-8 text-center shadow-xl">
        {error ? (
          <>
            <div className="mx-auto w-fit rounded-full bg-rose-100 p-4 text-rose-600">
              <ShieldAlert className="h-9 w-9" />
            </div>
            <h1 className="font-serif text-xl font-bold">Invitation unavailable</h1>
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button asChild variant="outline" className="w-full">
              <Link to="/">Return home</Link>
            </Button>
          </>
        ) : (
          <>
            <div className="mx-auto w-fit rounded-full bg-emerald-100 p-4 text-emerald-600">
              <Building2 className="h-9 w-9" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold">
                Join {invite?.institutions?.name ?? "your institution"}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Invitation for <strong>{invite?.email}</strong>
              </p>
              <Badge variant="secondary" className="mt-3 text-[10px] font-bold uppercase tracking-wider">
                {invite?.role === "institution_admin"
                  ? "Institution administrator"
                  : invite?.role === "institution_staff"
                    ? "Institution staff"
                    : "Institution learner"}
              </Badge>
            </div>

            {user ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Signed in as <strong className="text-slate-800">{user.name}</strong>. Accepting links this
                  Adesua account to the institution.
                </p>
                <Button onClick={accept} disabled={busy} className="w-full gap-2 bg-[#E87A24] font-bold hover:bg-[#0F172A]">
                  <CheckCircle2 className="h-4 w-4" /> {busy ? "Joining..." : "Accept invitation"}
                </Button>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  Sign in or create your Adesua account first, then reopen this link to join.
                </p>
                <div className="grid gap-2">
                  <Button asChild className="w-full gap-2 bg-[#E87A24] font-bold hover:bg-[#0F172A]">
                    <Link to="/login">
                      <LogIn className="h-4 w-4" /> Sign in
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link to="/register">Create an account</Link>
                  </Button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
