import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShieldCheck, ArrowLeft, Clock } from "lucide-react";

export default function ExaminerComingSoon() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-between text-slate-900 font-sans antialiased">
      {/* Adesua Header Bar */}
      <header className="sticky top-0 z-40 w-full bg-[#FAF6F0]/90 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 md:px-10">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5B3E96] text-white font-bold shadow-md">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="font-serif text-lg font-extrabold tracking-tight text-slate-900">
                Adesua <span className="text-[#5B3E96]">Examiner</span>
              </span>
            </div>
          </Link>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/")}
            className="text-xs font-bold text-slate-700 hover:text-slate-900 flex items-center gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Adesua
          </Button>
        </div>
      </header>

      {/* Simple Clean Coming Soon Message */}
      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full text-center space-y-6 bg-white p-8 sm:p-10 rounded-3xl border border-slate-200 shadow-xl">
          <div className="h-16 w-16 rounded-2xl bg-purple-50 text-[#5B3E96] border border-purple-100 flex items-center justify-center mx-auto shadow-xs">
            <Clock className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-serif text-slate-900 tracking-tight">
              Adesua Examiner System
            </h1>
            <p className="text-xs font-bold uppercase tracking-widest text-[#5B3E96]">
              Coming Soon
            </p>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            The examination processing system is currently under scheduled deployment and will be enabled shortly.
          </p>

          <div className="pt-2">
            <Button
              onClick={() => navigate("/")}
              className="bg-[#5B3E96] hover:bg-[#422D70] text-white text-xs font-bold py-2.5 px-6 rounded-xl shadow-sm w-full"
            >
              Return to Home
            </Button>
          </div>
        </div>
      </main>

      {/* Native Adesua Security Operational Footer */}
      <footer className="border-t border-slate-200/70 bg-[#FAF6F0] py-5">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-6 md:px-10 text-xs text-slate-500">
          <p>© 2026 Adesua. Powered by Amineva Global. All rights reserved.</p>

          <div className="flex items-center gap-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-800 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Security • Systems Operational</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
