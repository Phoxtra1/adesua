import { useState } from "react";
import { Logo } from "@/components/site/Logo";
import { AuthDialog } from "@/components/site/AuthDialog";
import { ShieldCheck } from "lucide-react";

export default function Index() {
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <main className="adesua-home relative flex min-h-[100svh] flex-col overflow-hidden bg-[#FAF6F0] text-[#30243d] antialiased">
      <style>{`
        .adesua-home {
          isolation:isolate;
          background:linear-gradient(180deg,#dce5f4 0%,#c8d5ec 34%,#e5b9ad 70%,#9a83a9 100%);
        }
        .adesua-dawn-art { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
        .adesua-sun { transform-box:fill-box; transform-origin:center; animation:adesua-sunrise 18s ease-in-out infinite alternate; }
        .adesua-sun-glow { animation:adesua-sun-glow 8s ease-in-out infinite alternate; }
        .adesua-rays { transform-origin:720px 440px; animation:adesua-rays 100s linear infinite; }
        .adesua-cloud { animation:adesua-cloud-drift 42s ease-in-out infinite alternate; }
        .adesua-cloud-slow { animation:adesua-cloud-drift 58s ease-in-out infinite alternate-reverse; }
        .adesua-water { animation:adesua-water 9s ease-in-out infinite alternate; }
        .adesua-reflection { animation:adesua-reflection 7s ease-in-out infinite alternate; }
        .adesua-horizon { animation:adesua-horizon 12s ease-in-out infinite alternate; }
        .adesua-home .dawn-copy { text-shadow:0 1px 24px rgba(235,239,255,.22); }
        @keyframes adesua-sunrise { from { transform:translateY(24px) scale(.96); } to { transform:translateY(-18px) scale(1.04); } }
        @keyframes adesua-sun-glow { from { opacity:.52; transform:scale(.94); } to { opacity:.9; transform:scale(1.08); } }
        @keyframes adesua-rays { to { transform:rotate(360deg); } }
        @keyframes adesua-cloud-drift { from { transform:translateX(-2.5%); } to { transform:translateX(3%); } }
        @keyframes adesua-water { from { opacity:.62; transform:scaleX(.96); } to { opacity:.95; transform:scaleX(1.04); } }
        @keyframes adesua-reflection { from { opacity:.35; transform:translateY(-4px) scaleX(.92); } to { opacity:.8; transform:translateY(5px) scaleX(1.08); } }
        @keyframes adesua-horizon { from { transform:translateY(2px); } to { transform:translateY(-5px); } }
        @media(max-width:700px) {
          .adesua-dawn-art { opacity:.86; }
          .adesua-home .dawn-copy { text-shadow:0 2px 22px rgba(235,239,255,.5); }
        }
        @media(prefers-reduced-motion:reduce) {
          .adesua-sun,.adesua-sun-glow,.adesua-rays,.adesua-cloud,.adesua-cloud-slow,.adesua-water,.adesua-reflection,.adesua-horizon { animation:none!important; }
        }
      `}</style>

      <div className="absolute inset-0 bg-gradient-to-b from-[#fff9ed]/25 via-transparent to-[#5b3e96]/15" />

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
        <svg className="adesua-dawn-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="dawnSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dce7f5"/><stop offset="48%" stopColor="#c8cce2"/><stop offset="100%" stopColor="#d79d9c"/>
            </linearGradient>
            <radialGradient id="dawnAura">
              <stop offset="0%" stopColor="#fff0df" stopOpacity=".95"/><stop offset="35%" stopColor="#f2c8ba" stopOpacity=".62"/><stop offset="100%" stopColor="#a9a8d2" stopOpacity="0"/>
            </radialGradient>
            <linearGradient id="dawnWater" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8f91b2" stopOpacity=".72"/><stop offset="100%" stopColor="#414d83" stopOpacity=".7"/>
            </linearGradient>
            <linearGradient id="dawnReflection" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#c6c9e7" stopOpacity="0"/><stop offset="50%" stopColor="#f8e3dc" stopOpacity=".78"/><stop offset="100%" stopColor="#a9b9df" stopOpacity="0"/>
            </linearGradient>
            <filter id="dawnBlur"><feGaussianBlur stdDeviation="28"/></filter>
          </defs>
          <rect width="1440" height="900" fill="url(#dawnSky)"/>
          <ellipse className="adesua-sun-glow" cx="720" cy="438" rx="390" ry="300" fill="url(#dawnAura)" filter="url(#dawnBlur)"/>
          <g className="adesua-rays" opacity=".18" stroke="#fff8df" strokeWidth="2">
            {Array.from({length:18},(_,i)=><line key={i} x1="720" y1="438" x2={720+620*Math.cos(i*Math.PI/9)} y2={438+620*Math.sin(i*Math.PI/9)}/>)}
          </g>
          <g className="adesua-sun">
            <circle cx="720" cy="440" r="136" fill="#f7d9cf" opacity=".2"/>
            <circle cx="720" cy="440" r="105" fill="#f6d8c8"/>
            <circle cx="720" cy="440" r="90" fill="#f0c4b3"/>
          </g>
          <g className="adesua-cloud" fill="#7898c7" opacity=".68">
            <path d="M-40 330 C70 260 140 300 215 286 C270 274 320 292 360 326 C270 320 210 350 140 342 C70 334 20 362 -40 350Z"/>
            <path d="M1010 285 C1090 235 1160 260 1215 250 C1290 235 1360 270 1480 310 C1360 300 1300 330 1220 315 C1140 300 1080 330 1010 285Z"/>
          </g>
          <g className="adesua-cloud-slow" fill="#a2b8dc" opacity=".62">
            <path d="M180 410 C260 370 330 390 390 380 C460 370 510 400 555 420 C470 415 420 440 340 430 C270 420 220 445 180 410Z"/>
            <path d="M890 380 C970 340 1030 360 1100 350 C1170 340 1240 375 1300 395 C1210 390 1150 420 1080 408 C1010 396 950 420 890 380Z"/>
          </g>
          <path d="M0 570 C160 530 250 560 390 548 C520 536 610 570 720 550 C860 525 980 550 1110 535 C1240 520 1350 545 1440 520 L1440 900 L0 900Z" fill="#7782a8" opacity=".25"/>
          <g className="adesua-horizon">
            <path d="M0 595 C170 550 280 570 410 580 C550 592 620 550 760 570 C900 590 1010 548 1150 560 C1270 570 1360 545 1440 555 L1440 900 L0 900Z" fill="#58658d" opacity=".62"/>
            <path d="M0 630 C180 600 310 618 440 610 C590 600 670 630 810 615 C970 600 1090 622 1230 608 C1320 600 1380 610 1440 600 L1440 900 L0 900Z" fill="#3f4b78" opacity=".76"/>
          </g>
          <rect y="630" width="1440" height="270" fill="url(#dawnWater)" opacity=".72"/>
          <g className="adesua-water" fill="none" stroke="#c8d8f0" strokeLinecap="round">
            <path d="M90 684 Q300 670 510 686 T930 684 T1350 682" strokeWidth="2" opacity=".35"/>
            <path d="M0 730 Q180 716 360 730 T720 730 T1080 730 T1440 728" strokeWidth="3" opacity=".24"/>
            <path d="M140 790 Q360 776 580 790 T1020 790 T1380 786" strokeWidth="2" opacity=".28"/>
            <path d="M0 850 Q240 838 480 850 T960 850 T1440 846" strokeWidth="2" opacity=".2"/>
          </g>
          <g className="adesua-reflection">
            <path d="M645 630 L795 630 L1010 900 L430 900Z" fill="url(#dawnReflection)" opacity=".52"/>
            <path d="M580 690 Q720 676 860 690" stroke="#fff1cc" strokeWidth="4" strokeLinecap="round" opacity=".75"/>
            <path d="M530 748 Q720 735 910 748" stroke="#ffe4b5" strokeWidth="3" strokeLinecap="round" opacity=".5"/>
            <path d="M475 812 Q720 800 965 812" stroke="#fff0cc" strokeWidth="2" strokeLinecap="round" opacity=".4"/>
          </g>
          <path d="M0 610 C210 590 350 625 510 610 S850 600 1010 615 S1270 590 1440 610" fill="none" stroke="#ffe8c7" strokeOpacity=".5" strokeWidth="2"/>
        </svg>

        <div className="dawn-copy relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/45 bg-[#fff9ed]/55 px-4 py-2 text-[11px] font-bold uppercase tracking-[.24em] text-[#60477a] shadow-sm backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E87A24]" />
            Your future, discovered
          </div>
          <h1 className="adesua-heading max-w-4xl font-serif text-5xl font-extrabold leading-[1.04] tracking-[-.045em] text-[#34243e] sm:text-6xl md:text-7xl lg:text-[5.6rem]">
            Reflect. Discover.
            <span className="mt-2 block bg-gradient-to-r from-[#5B3E96] via-[#9a5e80] to-[#c76e3c] bg-clip-text text-transparent">Rise. Grow.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base font-medium leading-relaxed text-[#59475a] sm:text-lg">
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

      <footer className="relative z-20 flex w-full flex-col items-center justify-between gap-4 border-t border-white/30 bg-[#51436b]/55 px-6 py-5 text-xs text-white/85 backdrop-blur-md sm:flex-row sm:px-10 lg:px-16">
        <p>© {new Date().getFullYear()} Adesua. Powered by Amineva Global</p>
        <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#fff9ed]/80 px-4 py-2 font-medium text-slate-700 shadow-sm">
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
