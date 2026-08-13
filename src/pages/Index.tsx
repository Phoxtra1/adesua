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
import { Sparkles, ShieldCheck, ArrowRight, Building2 } from "lucide-react";
import hero1 from "@/assets/hero-1.jpg";
import hero2 from "@/assets/hero-2.jpg";
import hero3 from "@/assets/hero-3.jpg";

const heroes = [hero1, hero2, hero3];

export default function Index() {
  const [authOpen, setAuthOpen] = useState(false);
  const [tab, setTab] = useState<"signin" | "signup">("signup");
  const [slide, setSlide] = useState(0);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [previewLoader, setPreviewLoader] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % heroes.length), 5000);
    return () => clearInterval(t);
  }, []);

  const open = (t: "signin" | "signup") => {
    setTab(t);
    setAuthOpen(true);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      {/* Floating Unique Navigation Menu Bar */}
      <div className="sticky top-0 z-40 px-4 pt-3 pb-2">
        <header className="mx-auto flex h-14 max-w-5xl items-center justify-between rounded-full border border-border/80 bg-card/90 px-5 shadow-sm backdrop-blur-md">
          {/* Top Left: Logo Icon ONLY (No Adesua text beside icon) */}
          <div className="flex items-center gap-3">
            <Logo withText={false} size={36} />
            {/* Apply link leading to institutional onboarding (inactive for now) */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setApplyModalOpen(true)}
              className="text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-full px-3"
            >
              <Building2 className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
              Apply
            </Button>
          </div>

          {/* Top Right: Sign in & Get Started */}
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => open("signin")}
              className="text-xs font-medium text-muted-foreground hover:text-foreground rounded-full px-3.5"
            >
              Sign in
            </Button>
            <Button
              size="sm"
              className="action-bg rounded-full px-4 text-xs font-semibold shadow-sm"
              onClick={() => open("signup")}
            >
              Get Started
            </Button>
          </div>
        </header>
      </div>

      {/* Main Product Hero Section */}
      <main className="flex-1 flex items-center">
        <section className="w-full py-10 md:py-16">
          <div className="mx-auto grid max-w-5xl items-center gap-10 px-6 md:grid-cols-2">
            <div className="rise-in space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Sparkles className="h-3.5 w-3.5" /> Adesua Academic Platform
              </span>
              
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl leading-[1.1]">
                Unified Learning & <br />
                <span className="text-action">Academic Portal</span>
              </h1>
              
              <p className="max-w-md text-sm sm:text-base text-muted-foreground leading-relaxed">
                Access structured study materials, track your learning progress, and connect with academic opportunities.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  size="lg"
                  className="action-bg rounded-xl px-6 text-sm font-semibold shadow-md"
                  onClick={() => open("signup")}
                >
                  Get Started <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-xl px-5 text-sm"
                  onClick={() => open("signin")}
                >
                  Sign in with ID
                </Button>
              </div>

              {/* Loader Demo Switch */}
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => setPreviewLoader(true)}
                  className="text-xs text-muted-foreground hover:text-action underline underline-offset-4"
                >
                  Preview Platform Loader
                </button>
              </div>
            </div>

            {/* Platform Preview Carousel */}
            <div className="relative aspect-[4/3] sm:aspect-[16/10] md:aspect-[4/3] w-full overflow-hidden rounded-2xl border bg-card shadow-lg">
              {heroes.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt="Adesua academic platform interface preview"
                  loading={i === 0 ? "eager" : "lazy"}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                    i === slide ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))}
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                {heroes.map((_, i) => (
                  <button
                    key={i}
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setSlide(i)}
                    className={`h-1.5 rounded-full transition-all ${
                      i === slide ? "w-5 bg-gold" : "w-1.5 bg-card/80"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer matching exact requested design spec */}
      <footer className="border-t border-border/60 bg-card/40 py-4">
        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row items-center justify-between gap-3 px-6 text-xs text-muted-foreground">
          <p>© 2026 Adesua. Powered by Amineva Global. All rights reserved.</p>
          
          <div className="flex items-center gap-4">
            <Link to="/admin" className="text-xs text-muted-foreground hover:text-foreground">
              Admin
            </Link>
            
            {/* Blinking green security indicator tag */}
            <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background px-3.5 py-1 text-xs font-medium text-foreground shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Security • Systems Operational</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Auth Dialog */}
      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} defaultTab={tab} />

      {/* Inactive Institutional Onboarding Modal */}
      <Dialog open={applyModalOpen} onOpenChange={setApplyModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="display flex items-center gap-2 text-lg">
              <Building2 className="h-5 w-5 text-action" /> Institutional Onboarding
            </DialogTitle>
            <DialogDescription className="pt-2 text-sm text-muted-foreground">
              Institutional application and partner onboarding for SHS, TVET, and Tertiary institutions is currently inactive.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
            Please check back soon or contact support for institutional inquiries.
          </div>
          <Button
            className="w-full action-bg mt-2"
            onClick={() => setApplyModalOpen(false)}
          >
            Understood
          </Button>
        </DialogContent>
      </Dialog>

      {/* Platform Loader Preview Modal */}
      <Dialog open={previewLoader} onOpenChange={setPreviewLoader}>
        <DialogContent className="sm:max-w-xs text-center">
          <PlatformLoader size={72} label="Adesua System Initializing..." />
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => setPreviewLoader(false)}
          >
            Close Loader
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
