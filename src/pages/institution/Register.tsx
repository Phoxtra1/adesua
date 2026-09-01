import { Link } from "react-router-dom";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Lock, ArrowLeft } from "lucide-react";

export default function InstitutionRegister() {
  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-slate-900">
      <div className="mb-6">
        <Link to="/" className="flex items-center gap-2">
          <Logo withText={true} size={48} />
        </Link>
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/80 p-8 shadow-[0_10px_30px_rgba(0,0,0,0.04)] text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 flex items-center justify-center font-bold shadow-xs">
          <Lock className="h-7 w-7" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold font-serif text-slate-900">
            Institutional Application Locked
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Institutional onboarding and registration forms are currently locked pending scheduled platform updates.
          </p>
        </div>

        <div className="pt-2 space-y-2">
          <Button asChild className="w-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold h-11 shadow-sm">
            <Link to="/">
              <ArrowLeft className="mr-2 h-4 w-4" /> Return to Homepage
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full border-slate-200 text-slate-700 h-10 text-xs">
            <Link to="/dashboard">
              Go to Learner Dashboard
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
