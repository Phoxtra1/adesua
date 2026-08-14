import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "@/components/site/Logo";
import { AuthDialog } from "@/components/site/AuthDialog";
import { PlatformLoader } from "@/components/ui/platform-loader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sparkles,
  ShieldCheck,
  BookOpen,
  Compass,
  Landmark,
  GraduationCap,
  LineChart,
  Building2,
  ExternalLink,
} from "lucide-react";
import hero1 from "@/assets/hero-1.jpg";
import hero2 from "@/assets/hero-2.jpg";
import hero3 from "@/assets/hero-3.jpg";

const heroes = [hero1, hero2, hero3];

const landingFeatures = [
  {
    icon: BookOpen,
    title: "Interactive Learning",
    description: "Structured lessons and digital resources designed for modern learners.",
  },
  {
    icon: Compass,
    title: "Career Guidance",
    description: "Discover career pathways based on your interests and assessment results.",
  },
  {
    icon: Sparkles,
    title: "Learn with Dipa",
    description: "Receive intelligent explanations, study support and personalized learning assistance.",
  },
  {
    icon: Landmark,
    title: "Explore Institutions",
    description: "Find schools, universities, vocational centres and apprenticeship opportunities.",
  },
  {
    icon: GraduationCap,
    title: "Scholarship Opportunities",
    description: "Access curated scholarship opportunities and application guidance.",
  },
  {
    icon: LineChart,
    title: "Track Your Progress",
    description: "Monitor your learning journey, achievements and personal growth in one place.",
  },
];

export default function Index() {
  const [authOpen, setAuthOpen] = useState(false);
  const [tab, setTab] = useState<"signin" | "signup">("signup");
  const [slide, setSlide] = useState(0);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  // Smooth initial page load animation
  useEffect(() => {
    const loaderTimer = setTimeout(() => {
      setInitialLoading(false);
    }, 1400);
    return () => clearTimeout(loaderTimer);
  }, []);

  // Hero image carousel
  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % heroes.length), 5000);
    return () => clearInterval(t);
  }, []);

  const open = (t: "signin" | "signup") => {
    setTab(t);
    setAuthOpen(true);
  };

  if (initialLoading) {
    return (
      <div className="fixed inset-x-0 inset-y-0 z-50 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={80} label="Initializing Adesua Platform..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-between text-slate-900 font-sans">
      {/* Top Header Menu Bar - Matches Left Screenshot Spec */}
      <header className="w-full bg-[#FAF6F0] border-b border-amber-900/5">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 md:px-10">
          {/* Top Left: Logo Icon ONLY (No Adesua text beside icon) */}
          <div className="flex items-center">
            <Logo withText={false} size={46} />
          </div>

          {/* Top Right: Apply text link, Explore link & Get Started Pill Button */}
          <div className="flex items-center gap-6">
            <a
              href="https://www.amineva.com/apps/adesua"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors flex items-center gap-1"
            >
              Explore Adesua <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
            </a>
            <button
              onClick={() => setApplyModalOpen(true)}
              className="text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors"
            >
              Apply
            </button>
            <Button
              className="rounded-full bg-[#E87A24] hover:bg-[#D66C1B] text-white px-6 py-2.5 text-sm font-semibold shadow-sm transition-transform active:scale-95"
              onClick={() => open("signup")}
            >
              Get Started
            </Button>
          </div>
        </div>
      </header>

      {/* Main Hero Section - Matches Left Screenshot Spec */}
      <section className="relative w-full bg-gradient-to-br from-[#FAF5EE] via-[#F8F1E9] to-[#F2EBFA] py-10 md:py-20">
        <div className="mx-auto max-w-7xl px-6 md:px-10 grid grid-cols-1 md:grid-cols-12 gap-12 items-center">
          
          {/* Left Hero Content */}
          <div className="md:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-[#F7EEDD] px-4 py-1.5 text-xs font-semibold text-amber-900 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span>AI-Powered Learning Platform</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08] font-serif">
              Learn Smarter. <br />
              Grow Confidently. <br />
              <span className="text-[#5B3E96]">Rise Higher.</span>
            </h1>

            <p className="max-w-xl text-base md:text-lg text-slate-600 leading-relaxed font-sans">
              Discover a modern learning experience designed to help students explore career pathways, prepare for their future, access trusted educational resources, and learn with intelligent guidance from Dipa. Whether you're building skills, planning your career, or pursuing scholarships, Adesua empowers you every step of the way.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-3">
              <Button
                size="lg"
                className="rounded-full bg-[#E87A24] hover:bg-[#D66C1B] text-white px-8 py-6 text-base font-semibold shadow-md transition-all active:scale-95"
                onClick={() => open("signup")}
              >
                Get Started
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="rounded-full border-slate-300 bg-white/90 hover:bg-white text-slate-800 px-7 py-6 text-base font-medium shadow-sm transition-all flex items-center gap-2"
              >
                <a href="https://www.amineva.com/apps/adesua" target="_blank" rel="noopener noreferrer">
                  Explore Adesua <ExternalLink className="h-4 w-4 text-slate-500" />
                </a>
              </Button>
            </div>
          </div>

          {/* Right Hero Image Card */}
          <div className="md:col-span-5 relative w-full aspect-[4/3] md:aspect-[4/3.4] overflow-hidden rounded-[2.2rem] border border-slate-200/70 shadow-2xl">
            {heroes.map((src, i) => (
              <img
                key={src}
                src={src}
                alt="Skills that lead to real opportunity"
                loading={i === 0 ? "eager" : "lazy"}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                  i === slide ? "opacity-100" : "opacity-0"
                }`}
              />
            ))}
            
            {/* Card Overlay Text & Indicator Dots */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent p-7 flex flex-col justify-end">
              <h2 className="text-xl md:text-2xl font-serif text-white font-medium drop-shadow-sm mb-4">
                Skills that lead to real opportunity
              </h2>
              <div className="flex items-center gap-2">
                {heroes.map((_, i) => (
                  <button
                    key={i}
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setSlide(i)}
                    className={`h-1.5 rounded-full transition-all ${
                      i === slide ? "w-7 bg-[#E87A24]" : "w-2 bg-white/60"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 6 Feature Cards Section - Matches Right Screenshot Spec */}
      <section className="w-full bg-[#FAF7F2] py-16 md:py-24 border-t border-slate-200/50">
        <div className="mx-auto max-w-7xl px-6 md:px-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {landingFeatures.map((item) => (
              <div
                key={item.title}
                className="bg-white rounded-[1.8rem] p-8 border border-slate-100/90 shadow-[0_4px_25px_-5px_rgba(0,0,0,0.03)] hover:shadow-md transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-full bg-slate-100/90 flex items-center justify-center mb-6 text-slate-800">
                    <item.icon className="h-5.5 w-5.5 stroke-[1.75]" />
                  </div>
                  <h3 className="text-xl font-bold font-serif text-slate-900 mb-3">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed font-sans">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Operational Footer */}
      <footer className="border-t border-slate-200/70 bg-[#FAF6F0] py-5">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-6 md:px-10 text-xs text-slate-500">
          <p>© 2026 Adesua. Powered by Amineva Global. All rights reserved.</p>

          <div className="flex items-center gap-5">
            <Link to="/admin" className="text-xs text-slate-500 hover:text-slate-800 transition-colors">
              Admin
            </Link>

            {/* Blinking green security status indicator tag */}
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

      {/* Auth Dialog (Create Account / Sign In with Adesua ID & PIN) */}
      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} defaultTab={tab} />

      {/* Institutional Onboarding Modal */}
      <Dialog open={applyModalOpen} onOpenChange={setApplyModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="display flex items-center gap-2 text-lg">
              <Building2 className="h-5 w-5 text-[#E87A24]" /> Institutional Onboarding
            </DialogTitle>
            <DialogDescription className="pt-2 text-sm text-slate-600">
              Institutional application and partner onboarding for SHS, TVET, and Tertiary institutions is currently inactive for now.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border bg-slate-50 p-3 text-xs text-slate-500">
            Please check back soon or contact support for institutional inquiries.
          </div>
          <Button
            className="w-full bg-[#E87A24] hover:bg-[#D66C1B] text-white mt-2 font-semibold"
            onClick={() => setApplyModalOpen(false)}
          >
            Understood
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
