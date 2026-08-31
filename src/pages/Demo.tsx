import { useApp } from "@/lib/store";
import { UniversalVideoPlayer } from "@/components/UniversalVideoPlayer";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Sparkles, PlayCircle, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export default function DemoPage() {
  const navigate = useNavigate();
  const settings = useApp((s) => s.settings);
  const storeReady = useApp((s) => s.ready);

  const videoUrl = settings.demoVideoUrl || "";
  const isEnabled = settings.demoVideoEnabled !== false;
  const videoTitle = settings.demoVideoTitle || "Adesua Interactive Demo";

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-between text-slate-900 font-sans antialiased">
      {/* Header Bar */}
      <header className="sticky top-0 z-40 w-full bg-[#FAF6F0]/90 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 md:px-10">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(-1)}
              className="rounded-full border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1.5 flex items-center gap-1.5 shadow-sm"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>

            <Logo size={36} />
          </div>

          <div className="flex items-center gap-3">
            <Link to="/register">
              <Button className="rounded-full bg-[#E87A24] hover:bg-[#0F172A] text-white px-5 py-2 text-xs sm:text-sm font-bold shadow-sm transition-all duration-300">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Demo Video Content */}
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 md:px-8 py-6 sm:py-10 flex flex-col justify-center">
        {/* Page Title & Intro */}
        <div className="mb-6 sm:mb-8 text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-3.5 py-1 text-xs font-bold text-[#5B3E96] shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
            <span>Interactive Experience</span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-serif text-slate-900 tracking-tight leading-tight">
            {videoTitle}
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
            Watch how Adesua empowers student growth, career exploration, and personalized learning with guidance from Dipa AI.
          </p>
        </div>

        {/* Universal Player Container - Moderate, Crisp, HD Proportion */}
        <div className="w-full max-w-2xl mx-auto rounded-3xl overflow-hidden shadow-xl border border-slate-300/80">
          <UniversalVideoPlayer
            url={videoUrl}
            enabled={isEnabled}
            title={videoTitle}
            autoPlay={true}
            ready={storeReady}
          />
        </div>

        {/* Supporting Banner */}
        <div className="mt-8 max-w-2xl mx-auto w-full rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-left">
            <div className="h-10 w-10 rounded-xl bg-purple-100 flex items-center justify-center text-[#5B3E96] shrink-0">
              <PlayCircle className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900">Ready to start your learning journey?</h4>
              <p className="text-[11px] sm:text-xs text-slate-500">Create your free account today and discover personalized pathways.</p>
            </div>
          </div>

          <Link to="/register" className="shrink-0 w-full sm:w-auto">
            <Button className="w-full sm:w-auto rounded-full bg-[#5B3E96] hover:bg-[#473077] text-white px-5 py-2 text-xs font-bold shadow-sm">
              Create Account
            </Button>
          </Link>
        </div>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200/70 bg-[#FAF6F0] py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 text-xs text-slate-500">
          <p>© 2026 Adesua. All rights reserved.</p>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Official Adesua Universal Player</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
