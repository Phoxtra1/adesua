import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "@/components/site/Logo";
import { AuthDialog } from "@/components/site/AuthDialog";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  Brain,
  Compass,
  GraduationCap,
  Landmark,
  Languages,
  LineChart,
  Sparkles,
  Trophy,
  Wallet,
  Menu,
} from "lucide-react";
import hero1 from "@/assets/hero-1.jpg";
import hero2 from "@/assets/hero-2.jpg";
import hero3 from "@/assets/hero-3.jpg";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";

const heroes = [hero1, hero2, hero3];

const features = [
  {
    icon: BookOpen,
    title: "Interactive Learning",
    body: "Structured lessons, curated books and study material built around your level and pace.",
  },
  {
    icon: Compass,
    title: "Career Guidance",
    body: "Explore real pathways with income ranges, training routes, benefits and risks laid bare.",
  },
  {
    icon: Brain,
    title: "Dipa AI",
    body: "Your study companion — explains, summarises and guides you through every lesson.",
  },
  {
    icon: Landmark,
    title: "Explore Institutions",
    body: "Compare SHS, TVET, technical universities and apprenticeship programmes in one place.",
  },
  {
    icon: GraduationCap,
    title: "Scholarships",
    body: "Partial and fully funded opportunities with eligibility, duration and how to apply.",
  },
  {
    icon: LineChart,
    title: "Progress Tracking",
    body: "Streaks, achievements and assessment insight that show exactly how far you have come.",
  },
  {
    icon: Trophy,
    title: "Skill Portfolio",
    body: "Turn what you learn into a shareable portfolio of skills, goals and interests.",
  },
  {
    icon: Languages,
    title: "Multilingual",
    body: "Learn in English, Twi, Swahili, Hausa or Igbo — the platform adapts to you.",
  },
  {
    icon: Wallet,
    title: "Flexible Access",
    body: "Free foundations, with Basic, Growth and Pro plans when you are ready for more.",
  },
];

export default function Index() {
  const [authOpen, setAuthOpen] = useState(false);
  const [tab, setTab] = useState<"signin" | "signup">("signup");
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % heroes.length), 5000);
    return () => clearInterval(t);
  }, []);

  const open = (t: "signin" | "signup") => {
    setTab(t);
    setAuthOpen(true);
  };

  const nav = (
    <>
      <a href="#features" className="text-sm font-medium hover:text-action">
        Features
      </a>
      <a href="#how" className="text-sm font-medium hover:text-action">
        How it works
      </a>
      <a href="#plans" className="text-sm font-medium hover:text-action">
        Plans
      </a>
      <Button variant="ghost" onClick={() => open("signin")}>
        Sign in
      </Button>
      <Button className="action-bg" onClick={() => open("signup")}>
        Get Started
      </Button>
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden items-center gap-6 md:flex">{nav}</nav>
          <Sheet>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <div className="mt-10 flex flex-col items-start gap-4">{nav}</div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Hero */}
      <section className="soft-bg">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
          <div className="rise-in">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-accent" /> AI-Powered
              Learning Platform
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] md:text-6xl">
              Learn Smarter.
              <br />
              Grow Confidently.
              <br />
              <span className="text-action">Rise Higher.</span>
            </h1>
            <p className="mt-5 max-w-md text-base text-muted-foreground">
              Adesua brings structured lessons, honest career guidance,
              institutions and scholarships together — guided by Dipa, your AI
              learning companion.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button
                size="lg"
                className="action-bg"
                onClick={() => open("signup")}
              >
                Start learning free
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#features">Explore the platform</a>
              </Button>
            </div>
            <dl className="mt-10 grid max-w-sm grid-cols-3 gap-4">
              {[
                ["9", "Learning modules"],
                ["5", "Languages"],
                ["100%", "Offline ready"],
              ].map(([v, l]) => (
                <div key={l}>
                  <dt className="display text-2xl font-semibold">{v}</dt>
                  <dd className="text-xs text-muted-foreground">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] border shadow-[var(--shadow-lift)]">
            {heroes.map((src, i) => (
              <img
                key={src}
                src={src}
                alt="Students learning with Adesua"
                loading={i === 0 ? "eager" : "lazy"}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                  i === slide ? "opacity-100" : "opacity-0"
                }`}
              />
            ))}
            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
              {heroes.map((_, i) => (
                <button
                  key={i}
                  aria-label={`Slide ${i + 1}`}
                  onClick={() => setSlide(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === slide ? "w-6 bg-gold" : "w-1.5 bg-card/70"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="display max-w-lg text-3xl font-semibold md:text-4xl">
          Everything a learner needs, in one calm workspace
        </h2>
        <p className="mt-3 max-w-xl text-muted-foreground">
          From first lesson to first opportunity — Adesua carries you through.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <article key={f.title} className="surface lift p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10">
                <f.icon className="h-5 w-5 text-accent" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-y bg-secondary/50">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="display text-3xl font-semibold md:text-4xl">
            How Adesua works
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-4">
            {[
              ["Create your ID", "No email required — just a name, institution, level and private PIN."],
              ["Get approved", "An administrator verifies you, then your dashboard unlocks."],
              ["Learn with Dipa", "Read, practise, and ask Dipa AI anything as you go."],
              ["Rise higher", "Track progress, build a portfolio, apply to institutions and scholarships."],
            ].map(([t, b], i) => (
              <li key={t} className="surface p-6">
                <span className="display text-3xl font-semibold text-gold">
                  0{i + 1}
                </span>
                <h3 className="mt-3 text-base font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Plans */}
      <section id="plans" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="display text-3xl font-semibold md:text-4xl">
          Simple plans that grow with you
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-4">
          {[
            ["Free", "GHS 0", ["Foundation lessons", "Career explorer", "Community announcements"]],
            ["Basic", "GHS 25", ["Full library access", "Assessments", "Progress tracking"]],
            ["Growth", "GHS 60", ["Everything in Basic", "Dipa AI tutoring", "Scholarship alerts"]],
            ["Pro", "GHS 120", ["Everything in Growth", "Portfolio & mentorship", "Priority approval"]],
          ].map(([name, price, items], i) => (
            <article
              key={name as string}
              className={`surface p-6 ${i === 2 ? "ring-2 ring-action" : ""}`}
            >
              {i === 2 && (
                <span className="mb-3 inline-block rounded-full bg-action/15 px-2.5 py-1 text-xs font-semibold text-action">
                  Most chosen
                </span>
              )}
              <h3 className="text-lg font-semibold">{name as string}</h3>
              <p className="display mt-1 text-3xl font-semibold">
                {price as string}
                <span className="text-sm text-muted-foreground">/mo</span>
              </p>
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                {(items as string[]).map((it) => (
                  <li key={it}>· {it}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="action-bg rounded-[2rem] px-8 py-14 text-center">
          <h2 className="display text-3xl font-semibold md:text-4xl">
            Ready to elevate your academic journey?
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm opacity-90">
            Join learners across Africa using Adesua to study smarter and step
            confidently into the next opportunity.
          </p>
          <Button
            size="lg"
            className="mt-7 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => open("signup")}
          >
            Create your free account
          </Button>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
          <Logo />
          <p>
            © {new Date().getFullYear()} Adesua — a product of Amineva Global.
          </p>
          <Link to="/admin" className="hover:text-action">
            Administrator access
          </Link>
        </div>
      </footer>

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} defaultTab={tab} />
    </div>
  );
}
