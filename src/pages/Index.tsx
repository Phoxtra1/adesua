import { useState } from "react";
import { Logo } from "@/components/site/Logo";
import { AuthDialog } from "@/components/site/AuthDialog";
import { ShieldCheck } from "lucide-react";

export default function Index() {
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <main className="adesua-home relative flex min-h-[100svh] flex-col overflow-hidden bg-[#FAF6F0] text-[#0F172A] antialiased">
      <style>{`
        .adesua-home {
          isolation: isolate;
          background:
            radial-gradient(ellipse at 78% 48%, rgba(91,62,150,.13), transparent 39%),
            radial-gradient(ellipse at 18% 82%, rgba(232,122,36,.10), transparent 34%),
            #FAF6F0;
        }
        .adesua-hero-art { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
        .adesua-path {
          fill:none; stroke-linecap:round; stroke-linejoin:round;
          stroke-dasharray: 1450; stroke-dashoffset:1450;
          animation: adesua-path-reveal 5.8s cubic-bezier(.55,.05,.25,1) infinite alternate;
        }
        .adesua-path-glow {
          fill:none; stroke-linecap:round; stroke-linejoin:round;
          stroke-dasharray: 1450; stroke-dashoffset:1450;
          filter: blur(9px); opacity:.55;
          animation: adesua-path-reveal 5.8s cubic-bezier(.55,.05,.25,1) infinite alternate;
        }
        .adesua-flow {
          stroke-dasharray: 12 26;
          animation: adesua-flow 12s linear infinite;
        }
        .adesua-node { transform-box:fill-box; transform-origin:center; animation: adesua-node 3.8s ease-in-out infinite; }
        .adesua-node:nth-of-type(2n) { animation-delay:-1.7s; }
        .adesua-halo { animation: adesua-halo 5s ease-in-out infinite; transform-origin:center; }
        .adesua-ambient { animation: adesua-ambient 13s ease-in-out infinite alternate; }
        .adesua-ambient-two { animation: adesua-ambient 17s ease-in-out infinite alternate-reverse; }
        .adesua-heading { text-wrap:balance; }
        @keyframes adesua-path-reveal { 0% { stroke-dashoffset:1450; opacity:.25; } 65%,100% { stroke-dashoffset:0; opacity:1; } }
        @keyframes adesua-flow { to { stroke-dashoffset:-380; } }
        @keyframes adesua-node { 0%,100% { opacity:.55; transform:scale(.82); } 50% { opacity:1; transform:scale(1.18); } }
        @keyframes adesua-halo { 0%,100% { opacity:.25; transform:scale(.92); } 50% { opacity:.65; transform:scale(1.08); } }
        @keyframes adesua-ambient { from { transform:translate3d(-2%,1%,0) scale(.96); } to { transform:translate3d(3%,-2%,0) scale(1.08); } }
        @media (max-width: 700px) {
          .adesua-hero-art { opacity:.72; }
          .adesua-path,.adesua-path-glow { transform:translateX(13%) scale(1.2); transform-origin:center; }
        }
        @media (prefers-reduced-motion: reduce) {
          .adesua-path,.adesua-path-glow,.adesua-flow,.adesua-node,.adesua-halo,.adesua-ambient,.adesua-ambient-two {
            animation:none !important; stroke-dashoffset:0;
          }
        }
      `}</style>

      <div className="adesua-ambient absolute -right-40 top-16 h-[34rem] w-[34rem] rounded-full bg-[#5B3E96]/10 blur-[100px]" />
      <div className="adesua-ambient-two absolute -bottom-56 -left-32 h-[34rem] w-[34rem] rounded-full bg-[#E87A24]/10 blur-[110px]" />

      <header className="relative z-20 flex h-20 w-full items-center justify-between px-6 sm:px-10 lg:px-16">
        <div className="flex items-center">
          <Logo withText={false} size={46} />
        </div>
        <button
          type="button"
          onClick={() => setAuthOpen(true)}
          className="rounded-full bg-[#E87A24] px-6 py-3 text-sm font-bold text-white shadow-[0_8px_24px_rgba(232,122,36,.22)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#0F172A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E87A24]/30"
        >
          Start here
        </button>
      </header>

      <section className="relative z-10 flex flex-1 items-center justify-center px-5 pb-14 pt-8 sm:px-10 lg:pb-20">
        <svg className="adesua-hero-art" viewBox="0 0 1440 820" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="adesuaJourney" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E87A24" />
              <stop offset="48%" stopColor="#A66BD0" />
              <stop offset="100%" stopColor="#5B3E96" />
            </linearGradient>
            <linearGradient id="adesuaJourneySoft" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E87A24" stopOpacity=".04" />
              <stop offset="100%" stopColor="#5B3E96" stopOpacity=".22" />
            </linearGradient>
            <radialGradient id="adesuaDestination">
              <stop offset="0%" stopColor="#F5B66C" stopOpacity=".95" />
              <stop offset="35%" stopColor="#A66BD0" stopOpacity=".38" />
              <stop offset="100%" stopColor="#5B3E96" stopOpacity="0" />
            </radialGradient>
            <filter id="adesuaBlur"><feGaussianBlur stdDeviation="13" /></filter>
          </defs>
          <path d="M0 690 C210 690 250 560 420 590 S650 720 800 520 S1010 360 1120 390 S1270 250 1440 110 L1440 820 L0 820Z" fill="url(#adesuaJourneySoft)" opacity=".55"/>
          <path className="adesua-path-glow" d="M-80 650 C170 700 240 535 405 570 S620 690 780 505 S995 330 1110 365 S1290 210 1510 95" stroke="url(#adesuaJourney)" strokeWidth="30"/>
          <path className="adesua-path" d="M-80 650 C170 700 240 535 405 570 S620 690 780 505 S995 330 1110 365 S1290 210 1510 95" stroke="url(#adesuaJourney)" strokeWidth="3.5"/>
          <path className="adesua-flow" d="M-80 650 C170 700 240 535 405 570 S620 690 780 505 S995 330 1110 365 S1290 210 1510 95" stroke="#FFF9F1" strokeWidth="2.4" fill="none" opacity=".85"/>
          <path d="M-30 760 C190 760 300 650 450 675 S700 790 860 610 S1040 475 1160 490 S1330 340 1490 250" stroke="#5B3E96" strokeOpacity=".10" strokeWidth="1.5" fill="none"/>
          <path d="M-30 540 C180 570 270 430 430 455 S660 570 810 390 S1030 235 1150 270 S1320 120 1490 20" stroke="#E87A24" strokeOpacity=".12" strokeWidth="1.5" fill="none"/>
          <ellipse className="adesua-halo" cx="1110" cy="365" rx="150" ry="125" fill="url(#adesuaDestination)"/>
          <ellipse className="adesua-halo" cx="1110" cy="365" rx="78" ry="66" fill="none" stroke="#A66BD0" strokeOpacity=".28" strokeWidth="1.2"/>
          <ellipse cx="1110" cy="365" rx="48" ry="40" fill="none" stroke="#E87A24" strokeOpacity=".32" strokeWidth="1"/>
          <g fill="#FFF9F1" stroke="#5B3E96" strokeWidth="2">
            <circle className="adesua-node" cx="405" cy="570" r="6"/>
            <circle className="adesua-node" cx="780" cy="505" r="7"/>
            <circle className="adesua-node" cx="1110" cy="365" r="8"/>
            <circle className="adesua-node" cx="1290" cy="210" r="5"/>
          </g>
          <circle cx="1110" cy="365" r="3.5" fill="#E87A24"/>
        </svg>

        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#5B3E96]/15 bg-white/55 px-4 py-2 text-[11px] font-bold uppercase tracking-[.24em] text-[#5B3E96] shadow-sm backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E87A24]" />
            Your future, discovered
          </div>
          <h1 className="adesua-heading max-w-4xl font-serif text-5xl font-extrabold leading-[1.04] tracking-[-.045em] text-[#0F172A] sm:text-6xl md:text-7xl lg:text-[5.6rem]">
            Reflect. Discover.
            <span className="mt-2 block bg-gradient-to-r from-[#5B3E96] via-[#8155A9] to-[#E87A24] bg-clip-text text-transparent">Rise. Grow.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base font-medium leading-relaxed text-slate-600 sm:text-lg">
            Discover what drives you. Find the career path that feels like yours.
          </p>
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="mt-10 rounded-full bg-[#E87A24] px-10 py-4 text-base font-bold text-white shadow-[0_14px_36px_rgba(232,122,36,.28)] transition duration-300 hover:-translate-y-1 hover:bg-[#0F172A] hover:shadow-[0_18px_42px_rgba(15,23,42,.22)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E87A24]/30"
          >
            Start here
          </button>
        </div>
      </section>

      <footer className="relative z-20 flex w-full flex-col items-center justify-between gap-4 border-t border-[#0F172A]/10 bg-[#FAF6F0]/75 px-6 py-5 text-xs text-slate-500 backdrop-blur-md sm:flex-row sm:px-10 lg:px-16">
        <p>© {new Date().getFullYear()} Adesua. Powered by Amineva Global</p>
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 font-medium text-slate-700 shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>Security • Systems Operational</span>
        </div>
      </footer>

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} defaultTab="signup" />
    </main>
  );
}
