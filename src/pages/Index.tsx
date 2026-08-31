import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "@/lib/store";
import { UniversalVideoPlayer } from "@/components/UniversalVideoPlayer";
import { Logo } from "@/components/site/Logo";
import { AuthDialog } from "@/components/site/AuthDialog";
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
  ArrowRight,
  PlayCircle,
} from "lucide-react";

// SLIDE 1 - LEARNING: Young Black African students studying collaboratively in a modern library environment.
const slide1Img = "https://images.unsplash.com/photo-1571260899304-425eee4c7efc?auto=format&fit=crop&w=1200&q=80";
// SLIDE 2 - CAREER DISCOVERY: Young Black African learners exploring technology and professional career pathways.
const slide2Img = "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80";
// SLIDE 3 - APPRENTICESHIP: Young Black African apprentice mastering practical technical and engineering skills in a workshop.
const slide3Img = "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80";
// SLIDE 4 - DIPA ASSISTANCE: Young Black African student learning with digital tools and AI guidance.
const slide4Img = "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1200&q=80";
// SLIDE 5 - FUTURE OPPORTUNITIES: Young Black African students celebrating academic milestones and educational opportunities.
const slide5Img = "https://images.unsplash.com/photo-1531545514256-b1400bc00f31?auto=format&fit=crop&w=1200&q=80";

const carouselSlides = [
  {
    image: slide1Img,
    headline: "Understand your strengths & learn collaboratively.",
    alt: "Young Black African students studying together with books and laptops",
  },
  {
    image: slide2Img,
    headline: "Explore diverse careers & future opportunities.",
    alt: "Young Black African learners exploring software technology and career tools",
  },
  {
    image: slide3Img,
    headline: "Develop relevant skills & hands-on apprenticeships.",
    alt: "Young Black African apprentice working with tools in an engineering workshop",
  },
  {
    image: slide4Img,
    headline: "Learn with intelligent guidance from Dipa.",
    alt: "Young Black African student using digital tablet and intelligent study tools",
  },
  {
    image: slide5Img,
    headline: "Discover scholarships & educational pathways.",
    alt: "Young Black African students celebrating educational milestones",
  },
];

const landingFeatures = [
  {
    icon: Compass,
    title: "Self-Discovery & Assessment",
    description: "Understand your unique strengths, learning style, and core interests through guided self-assessments.",
  },
  {
    icon: LineChart,
    title: "Career Exploration",
    description: "Explore diverse career pathways, required qualifications, and industry opportunities tailored for your future.",
  },
  {
    icon: BookOpen,
    title: "Relevant Skill Building",
    description: "Develop essential technical, academic, and practical skills with structured learning materials.",
  },
  {
    icon: Sparkles,
    title: "Learn with Dipa AI",
    description: "Receive intelligent explanations, interactive coaching, and study guidance every step of the way.",
  },
  {
    icon: Landmark,
    title: "Institutions & Apprenticeships",
    description: "Discover secondary schools, TVET vocational centers, universities, and practical apprenticeship programs.",
  },
  {
    icon: GraduationCap,
    title: "Educational Opportunities",
    description: "Access curated scholarship opportunities, application advice, and career progression guidance.",
  },
];

export default function Index() {
  const settings = useApp((s) => s.settings);
  const storeReady = useApp((s) => s.ready);
  const [authOpen, setAuthOpen] = useState(false);
  const [tab, setTab] = useState<"signin" | "signup">("signup");
  const [slide, setSlide] = useState(0);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);

  // Hero image carousel automatic progression (5-6 seconds)
  useEffect(() => {
    const t = setInterval(() => {
      setSlide((s) => (s + 1) % carouselSlides.length);
    }, 5500);
    return () => clearInterval(t);
  }, []);

  const open = (t: "signin" | "signup") => {
    setTab(t);
    setAuthOpen(true);
  };

  // Mobile swipe support for carousel
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const currentTouch = e.targetTouches[0].clientX;
    const diff = touchStart - currentTouch;

    // Trigger on meaningful swipe distance (50px)
    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        // Swiped left, show next slide
        setSlide((s) => (s + 1) % carouselSlides.length);
      } else {
        // Swiped right, show previous slide
        setSlide((s) => (s - 1 + carouselSlides.length) % carouselSlides.length);
      }
      setTouchStart(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-between text-slate-900 font-sans antialiased overflow-x-hidden">
      {/*
        1. HEADER / NAVIGATION REFINEMENT
        Subtle warm/off-white translucent sticky/backdrop-blur navigation bar.
        Added border-b border-slate-200/40, modern visual balance, and premium shadows.
      */}
      <header className="sticky top-0 z-40 w-full bg-[#FAF6F0]/85 backdrop-blur-md border-b-2 border-[#0F172A] shadow-[0_2px_15px_-3px_rgba(0,0,0,0.02)] transition-all duration-300">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 md:px-10">
          {/* Logo with perfect vertical centering */}
          <div className="flex items-center">
            <Logo withText={false} size={44} />
          </div>

          {/* Right-side actions */}
          <nav className="flex items-center gap-6">
            <button
              onClick={() => setApplyModalOpen(true)}
              className="relative text-sm font-semibold text-[#0F172A] hover:text-[#1E293B] transition-colors duration-200 py-1.5 group font-sans"
            >
              Apply
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#0F172A] transition-all duration-300 group-hover:w-full" />
            </button>
            <Link
              to="/referral"
              className="relative text-sm font-bold text-[#E87A24] hover:text-[#0F172A] transition-colors duration-200 py-1.5 group font-sans flex items-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#E87A24]" />
              Referral
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#E87A24] transition-all duration-300 group-hover:w-full" />
            </Link>
            <Button
              className="rounded-full bg-[#E87A24] hover:bg-[#0F172A] text-white px-6 py-2.5 text-sm font-bold shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-95"
              onClick={() => open("signup")}
            >
              Get Started
            </Button>
          </nav>
        </div>
      </header>

      {/*
        Main Hero Section
        Foundation: Warm cream/off-white background.
        Visual depth: Soft purple atmospheric glow, subtle warmth around CTA, and extremely subtle decorative gradients.
      */}
      <section className="relative w-full bg-[#FAF6F0] overflow-hidden py-10 md:py-20">
        {/* Soft, beautiful abstract glowing elements */}
        <div className="absolute top-1/4 right-1/4 w-[450px] h-[450px] bg-purple-200/20 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 left-1/4 w-[350px] h-[350px] bg-amber-100/30 rounded-full blur-[80px] pointer-events-none" />

        <div className="mx-auto max-w-7xl px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center relative z-10">
          
          {/* Left Hero Content with Staggered Entrance Animations */}
          <div className="lg:col-span-6 space-y-6 flex flex-col justify-center animate-in fade-in slide-in-from-bottom-6 duration-1000 ease-out fill-mode-both">
            {/* 1. Badge (Fades & slides in first) */}
            <div className="self-start inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-[#F7EEDD]/90 px-4 py-1.5 text-xs font-bold text-amber-900 shadow-sm animate-in fade-in slide-in-from-bottom-3 delay-150 duration-700 fill-mode-both">
              <Sparkles className="h-3.5 w-3.5 text-amber-600 animate-pulse" />
              <span>Student Development Platform</span>
            </div>

            {/* 2. Headline (EXISTING TAGLINE PRESERVED) */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08] font-serif animate-in fade-in slide-in-from-bottom-4 delay-300 duration-700 fill-mode-both">
              Learn Smarter. <br />
              Grow Confidently. <br />
              <span className="text-[#5B3E96] relative">
                Rise Higher.
              </span>
            </h1>

            {/* 3. Description (REFINED TO MATCH STUDENT DEVELOPMENT PLATFORM TEMPLATE) */}
            <p className="max-w-xl text-base md:text-lg text-slate-600 leading-relaxed font-sans animate-in fade-in slide-in-from-bottom-4 delay-500 duration-700 fill-mode-both">
              Adesua is a student development platform designed to help young people understand themselves, explore inspiring careers, develop relevant skills, and discover transformative educational and future opportunities with intelligent guidance from Dipa.
            </p>

            {/* 4. Main CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-3 animate-in fade-in slide-in-from-bottom-4 delay-700 duration-700 fill-mode-both">
              <Button
                size="lg"
                className="rounded-full bg-[#E87A24] hover:bg-[#0F172A] text-white px-8 py-6 text-base font-bold shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-95"
                onClick={() => open("signup")}
              >
                Get Started
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => setDemoModalOpen(true)}
                className="rounded-full border-purple-200/80 bg-purple-50/80 hover:bg-purple-100/90 text-[#5B3E96] px-7 py-6 text-base font-bold shadow-sm hover:shadow-md transition-all duration-200 active:scale-95 flex items-center gap-2"
              >
                <PlayCircle className="h-5 w-5 text-[#5B3E96]" /> Demo
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="rounded-full border-slate-200 bg-white/95 hover:bg-white text-slate-800 px-7 py-6 text-base font-semibold shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200 active:scale-95 flex items-center gap-2"
              >
                <a href="https://www.amineva.com/apps/adesua" target="_blank" rel="noopener noreferrer">
                  Explore Adesua <ExternalLink className="h-4 w-4 text-slate-500" />
                </a>
              </Button>
            </div>
          </div>

          {/* Right Hero Carousel with Interactive Floating Cards & Smooth Scale Animation */}
          <div className="lg:col-span-6 relative flex items-center justify-center animate-in fade-in zoom-in-95 delay-300 duration-1000 ease-out fill-mode-both">
            {/*
              Floating Card 1: Dipa
              Positioned upper-left to stand out elegantly without covering faces.
            */}
            <div className="absolute -left-4 sm:left-4 top-4 z-20 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-[0_10px_30px_rgba(0,0,0,0.06)] border border-slate-100 max-w-[190px] animate-in fade-in slide-in-from-left-6 delay-1000 duration-1000 fill-mode-both motion-safe:animate-[float_6s_ease-in-out_infinite]">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-sm">✨</span>
                <span className="font-bold text-xs text-[#5B3E96] tracking-wide uppercase">Dipa</span>
              </div>
              <p className="text-[11px] text-slate-500 font-sans leading-relaxed mb-2">
                Your intelligent learning companion
              </p>
              <button
                onClick={() => open("signup")}
                className="text-[11px] font-bold text-[#5B3E96] hover:text-[#422D70] inline-flex items-center gap-1 transition-colors"
              >
                Ask Dipa <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {/*
              Floating Card 2: Career Pathway
              Positioned lower-right as requested.
            */}
            <div className="absolute -right-4 sm:right-4 bottom-14 sm:bottom-16 z-20 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-[0_10px_30px_rgba(0,0,0,0.06)] border border-slate-100 max-w-[200px] animate-in fade-in slide-in-from-right-6 delay-1000 duration-1000 fill-mode-both motion-safe:animate-[float-delayed_6s_ease-in-out_infinite]">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-sm">🎓</span>
                <span className="font-bold text-xs text-[#E87A24] tracking-wide uppercase">Career Pathway</span>
              </div>
              <p className="text-[11px] text-slate-500 font-sans leading-relaxed mb-2">
                Discover where your skills can take you
              </p>
              <button
                onClick={() => open("signup")}
                className="text-[11px] font-bold text-[#E87A24] hover:text-[#C56417] inline-flex items-center gap-1 transition-colors"
              >
                Explore <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {/* Carousel Container */}
            <div
              className="relative w-full aspect-[4/3] sm:aspect-[4/3.2] overflow-hidden rounded-[2.2rem] border border-slate-200/50 shadow-2xl bg-slate-900 group"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
            >
              {/* Carousel Images Crossfade */}
              {carouselSlides.map((slideObj, i) => (
                <div
                  key={slideObj.image}
                  className={`absolute inset-0 h-full w-full transition-all duration-1000 ease-in-out ${
                    i === slide ? "opacity-100 scale-100 pointer-events-auto" : "opacity-0 scale-105 pointer-events-none"
                  }`}
                >
                  <img
                    src={slideObj.image}
                    alt={slideObj.alt}
                    loading={i === 0 ? "eager" : "lazy"}
                    className="absolute inset-0 h-full w-full object-cover select-none"
                  />

                  {/* Subtle Dark Gradient Overlay at the bottom where text overlay sits */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                </div>
              ))}

              {/* Editorial typography overlay displaying concise bottom-aligned titles */}
              <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 flex flex-col justify-end z-10">
                <div className="min-h-[50px] flex items-end">
                  <h2 className="text-lg sm:text-2xl font-serif text-white font-medium drop-shadow-sm mb-4 leading-snug tracking-tight transition-all duration-500">
                    {carouselSlides[slide].headline}
                  </h2>
                </div>

                {/* Dot Navigation Indicators */}
                <div className="flex items-center gap-2.5">
                  {carouselSlides.map((_, i) => (
                    <button
                      key={i}
                      aria-label={`Slide ${i + 1}`}
                      onClick={() => setSlide(i)}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        i === slide
                          ? "w-8 bg-[#E87A24]"
                          : "w-2 bg-white/40 hover:bg-white/70"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* CSS Floating Animation Keyframes (Injected dynamically into page for smooth visual support) */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        @keyframes float-delayed {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(8px); }
        }
        .motion-safe\\:animate-\\[float_6s_ease-in-out_infinite\\] {
          animation: float 6s ease-in-out infinite;
        }
        .motion-safe\\:animate-\\[float-delayed_6s_ease-in-out_infinite\\] {
          animation: float-delayed 6s ease-in-out infinite;
        }
      `}</style>

      {/* 6 Feature Cards Section (UNTOUCHED / KEPT AS IS) */}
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

      {/*
        NEW FINAL CTA SECTION — IMMEDIATELY BEFORE FOOTER
        Large rounded container using a premium deep navy/purple gradient.
        Features soft glowing backgrounds, light supporting text, a primary orange CTA,
        and an outlined secondary CTA which matches the hover actions premium layout.
      */}
      <section className="w-full bg-[#FAF7F2] pb-20 px-6 md:px-10">
        <div className="mx-auto max-w-6xl relative overflow-hidden rounded-[2.5rem] bg-gradient-to-tr from-[#0F172A] via-[#1E1B4B] to-[#5B3E96] p-8 sm:p-12 md:p-16 text-center shadow-2xl border border-white/5">
          {/* Subtle atmospheric orange/purple glowing orbs inside final CTA */}
          <div className="absolute -top-12 -left-12 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-12 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#E87A24] bg-amber-500/10 px-4 py-1.5 rounded-full inline-block">
              Start Your Journey
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-serif text-white tracking-tight leading-tight">
              Your Future Starts With One Step.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 font-sans leading-relaxed">
              Learn something new. Discover your path. Find your opportunity. Get intelligent guidance from Dipa.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <Button
                size="lg"
                className="rounded-full bg-[#E87A24] hover:bg-white hover:text-[#0F172A] text-white px-8 py-6 text-base font-bold shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-95"
                onClick={() => open("signup")}
              >
                Get Started
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="rounded-full border-white/20 bg-white/5 hover:bg-white/15 text-white px-7 py-6 text-base font-semibold shadow-sm transition-all duration-200 active:scale-95 hover:border-white/40"
                asChild
              >
                <a href="https://www.amineva.com/apps/adesua" target="_blank" rel="noopener noreferrer">
                  Explore Adesua
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Security Operational Footer (UNTOUCHED / KEPT AS IS) */}
      <footer className="border-t border-slate-200/70 bg-[#FAF6F0] py-5">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-6 md:px-10 text-xs text-slate-500">
          <p>© 2026 Adesua. Powered by Amineva Global. All rights reserved.</p>

          <div className="flex items-center gap-5">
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

      {/* Activated Institutional Onboarding & Management Modal */}
      <Dialog open={applyModalOpen} onOpenChange={setApplyModalOpen}>
        <DialogContent className="sm:max-w-lg bg-white border border-slate-200/80 shadow-2xl p-6 rounded-2xl">
          <DialogHeader className="space-y-1.5 text-left border-b pb-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[#E87A24] flex items-center justify-center font-bold">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="font-serif text-xl font-bold text-slate-900 flex items-center gap-2">
                  Institutional Onboarding & Hub
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  Partner with Adesua to list your school, enroll learners, and manage academic cohorts.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Primary Action Card 1: Register Institution */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 hover:border-amber-400 hover:bg-amber-50/30 transition-all group">
              <div className="flex items-start justify-between">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-bold font-serif text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-[#E87A24]" /> Apply for Institutional Partnership
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Submit an application to list your High School (SHS), TVET Center, College, or University.
                  </p>
                </div>
              </div>
              <Button
                asChild
                className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold text-xs h-9 mt-1 gap-1.5 shadow-xs"
                onClick={() => setApplyModalOpen(false)}
              >
                <Link to="/institution/register">
                  Register Institution <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            {/* Primary Action Card 2: Institutional Console / Portal */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 hover:border-purple-300 hover:bg-purple-50/30 transition-all group">
              <div className="flex items-start justify-between">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-bold font-serif text-slate-900 flex items-center gap-1.5">
                    <GraduationCap className="h-4 w-4 text-[#5B3E96]" /> Institutional Admin Console & Demo
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Access the institutional dashboard, per-campus tracker, cohort assignments, and admin tools.
                  </p>
                </div>
              </div>
              <Button
                asChild
                variant="outline"
                className="w-full border-purple-200 text-[#5B3E96] hover:bg-purple-100/60 font-bold text-xs h-9 mt-1 gap-1.5"
                onClick={() => setApplyModalOpen(false)}
              >
                <Link to="/institution/portal">
                  Open Institutional Console <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            {/* Secondary Action Links: Login / Join */}
            <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-100 text-xs">
              <Link
                to="/institution/login"
                onClick={() => setApplyModalOpen(false)}
                className="rounded-lg border border-slate-200 p-2.5 text-center font-semibold text-slate-700 hover:bg-slate-100 transition-colors flex items-center justify-center gap-1"
              >
                Admin Login
              </Link>

              <Link
                to="/institution/join"
                onClick={() => setApplyModalOpen(false)}
                className="rounded-lg border border-slate-200 p-2.5 text-center font-semibold text-slate-700 hover:bg-slate-100 transition-colors flex items-center justify-center gap-1"
              >
                Join via Token
              </Link>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Homepage Demo Video Modal Dialog */}
      <Dialog open={demoModalOpen} onOpenChange={setDemoModalOpen}>
        <DialogContent className="sm:max-w-2xl bg-[#FAF6F0] p-5 sm:p-6 border-2 border-purple-200/80 shadow-2xl rounded-3xl text-slate-900 overflow-hidden">
          <DialogHeader className="mb-1 space-y-1 text-left">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#5B3E96] text-white shadow-xs">
                <PlayCircle className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-base sm:text-lg font-bold font-serif text-slate-900 tracking-tight leading-snug">
                  {settings.demoVideoTitle || "Adesua Interactive Platform Demo"}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-600 font-medium">
                  Watch how Adesua empowers student growth, career exploration, and personalized learning.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Moderate, Crisp Video Player Container */}
          <div className="w-full my-1.5 max-w-xl sm:max-w-2xl mx-auto overflow-hidden rounded-2xl border border-slate-300/80 shadow-md bg-slate-950">
            <UniversalVideoPlayer
              url={settings.demoVideoUrl || ""}
              enabled={settings.demoVideoEnabled !== false}
              title={settings.demoVideoTitle || "Adesua Interactive Demo"}
              autoPlay={true}
              ready={storeReady}
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2.5 border-t border-slate-200/80 mt-1">
            <Link
              to="/demo"
              onClick={() => setDemoModalOpen(false)}
              className="text-xs font-bold text-[#5B3E96] hover:text-[#422D70] hover:underline inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Open full interactive demo page</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            <Button
              className="w-full sm:w-auto rounded-full bg-[#E87A24] hover:bg-[#0F172A] text-white px-6 py-2.5 text-xs font-bold shadow-md transition-all duration-200"
              onClick={() => {
                setDemoModalOpen(false);
                open("signup");
              }}
            >
              Get Started Now
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
