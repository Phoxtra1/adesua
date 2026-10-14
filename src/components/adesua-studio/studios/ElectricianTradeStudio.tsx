import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Zap,
  Power,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Lightbulb,
  Radio,
  Gauge,
} from "lucide-react";
import type { PracticalScenario } from "@/lib/adesua-studio/adesuaStudioData";

interface ElectricianTradeStudioProps {
  scenario: PracticalScenario;
}

export function ElectricianTradeStudio({ scenario }: ElectricianTradeStudioProps) {
  // Breaker states
  const [mainBreakerOn, setMainBreakerOn] = useState(false);
  const [mcb16On, setMcb16On] = useState(false);
  const [rcdTripped, setRcdTripped] = useState(false);

  // Switch states
  const [switch1On, setSwitch1On] = useState(false);
  const [switch2On, setSwitch2On] = useState(false);

  // Multimeter probe state
  const [probeMode, setProbeMode] = useState<"voltage" | "continuity">("voltage");

  // Determine if circuit is energized and lamp is lit
  // In single-pole or 2-way circuit:
  const isEnergized = mainBreakerOn && mcb16On && !rcdTripped;
  // Two-way logic: light is ON if switch1 !== switch2 (or switch1 when simple)
  const isLampLit = isEnergized && switch1On;

  const measuredVoltage = isEnergized ? 230.4 : 0.0;

  const handleTestRcd = () => {
    if (!mainBreakerOn) {
      toast.warning("RCD cannot trip when main supply is isolated.");
      return;
    }
    setRcdTripped(true);
    toast.error("RCD Residual Current Device TRIPPED (30mA Leakage Simulation Test Passed)!");
  };

  const handleResetRcd = () => {
    setRcdTripped(false);
    toast.success("RCD Reset. Safety circuit closed.");
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5 w-full">
      {/* Center Studio: Interactive Consumer Unit & Wiring Workbench */}
      <div className="flex-1 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col justify-between">
        {/* Header HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-amber-400 animate-pulse shadow-[0_0_10px_#f59e0b]" />
            <h3 className="font-mono text-sm tracking-wide text-amber-300 uppercase">
              Domestic Electrical & Trades Apprenticeship Studio
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setMainBreakerOn(false);
                setMcb16On(false);
                setRcdTripped(false);
                setSwitch1On(false);
                setSwitch2On(false);
                toast.success("Circuit isolated and reset to safety baseline.");
              }}
              className="h-8 text-xs border-slate-700 bg-slate-900 text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset Workbench
            </Button>
          </div>
        </div>

        {/* Electrical Schematic & Live Hardware Board */}
        <div className="relative min-h-[380px] bg-[#0c131a] border-2 border-slate-800 rounded-xl p-6 shadow-inner overflow-hidden">
          {/* Grid pattern */}
          <div
            className="absolute inset-0 opacity-10 pointer-events-none"
            style={{
              backgroundImage: `linear-gradient(#f59e0b 1px, transparent 1px), linear-gradient(90deg, #f59e0b 1px, transparent 1px)`,
              backgroundSize: "32px 32px",
            }}
          />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* 1. Consumer Unit Distribution Board */}
            <div className="bg-slate-900/90 border-2 border-slate-700 rounded-xl p-4 shadow-xl flex flex-col items-center">
              <span className="text-[10px] font-mono uppercase text-slate-400 mb-2">
                Consumer Unit (100A 230V)
              </span>

              {/* Breakers Array */}
              <div className="w-full flex justify-around gap-2 bg-slate-950 p-3 rounded-lg border border-slate-800">
                {/* Main 100A Isolator */}
                <div className="flex flex-col items-center">
                  <span className="text-[8px] font-mono text-red-400">100A MAIN</span>
                  <button
                    onClick={() => setMainBreakerOn(!mainBreakerOn)}
                    className={`w-7 h-14 rounded-md border-2 transition-all flex flex-col justify-between p-1 my-1.5 ${
                      mainBreakerOn
                        ? "bg-red-600 border-red-400 shadow-[0_0_10px_#ef4444]"
                        : "bg-slate-800 border-slate-600"
                    }`}
                  >
                    <span className={`h-4 w-full rounded-sm ${mainBreakerOn ? "bg-white" : "bg-slate-600"}`} />
                    <span className="text-[7px] font-mono text-white text-center font-bold">
                      {mainBreakerOn ? "ON" : "OFF"}
                    </span>
                  </button>
                  <span className="text-[8px] font-mono text-slate-400">ISOLATOR</span>
                </div>

                {/* 30mA RCD Residual Current Device */}
                <div className="flex flex-col items-center">
                  <span className="text-[8px] font-mono text-amber-400">30mA RCD</span>
                  <div
                    className={`w-7 h-14 rounded-md border-2 transition-all flex flex-col justify-between p-1 my-1.5 ${
                      !rcdTripped && mainBreakerOn
                        ? "bg-emerald-600 border-emerald-400 shadow-[0_0_10px_#10b981]"
                        : "bg-amber-950 border-amber-600"
                    }`}
                  >
                    <span className={`h-4 w-full rounded-sm ${!rcdTripped ? "bg-white" : "bg-amber-500"}`} />
                    <span className="text-[7px] font-mono text-white text-center font-bold">
                      {!rcdTripped ? "SAFE" : "TRIP"}
                    </span>
                  </div>
                  <button
                    onClick={rcdTripped ? handleResetRcd : handleTestRcd}
                    className="text-[7px] font-mono underline text-amber-300 hover:text-white mt-0.5"
                  >
                    {rcdTripped ? "Reset" : "Test Trip"}
                  </button>
                </div>

                {/* 16A Lighting MCB */}
                <div className="flex flex-col items-center">
                  <span className="text-[8px] font-mono text-blue-400">16A B-CURVE</span>
                  <button
                    onClick={() => setMcb16On(!mcb16On)}
                    className={`w-7 h-14 rounded-md border-2 transition-all flex flex-col justify-between p-1 my-1.5 ${
                      mcb16On
                        ? "bg-blue-600 border-blue-400 shadow-[0_0_10px_#3b82f6]"
                        : "bg-slate-800 border-slate-600"
                    }`}
                  >
                    <span className={`h-4 w-full rounded-sm ${mcb16On ? "bg-white" : "bg-slate-600"}`} />
                    <span className="text-[7px] font-mono text-white text-center font-bold">
                      {mcb16On ? "ON" : "OFF"}
                    </span>
                  </button>
                  <span className="text-[8px] font-mono text-slate-400">LIGHTING</span>
                </div>
              </div>

              {/* Terminal Bars */}
              <div className="w-full mt-3 flex justify-between text-[9px] font-mono px-2 py-1 bg-slate-950/70 rounded border border-slate-800">
                <span className="text-amber-400 font-bold">L: Brown (Live)</span>
                <span className="text-blue-400 font-bold">N: Blue</span>
                <span className="text-emerald-400 font-bold">E: Green/Yel</span>
              </div>
            </div>

            {/* 2. Light Switch Station */}
            <div className="bg-slate-900/90 border-2 border-slate-700 rounded-xl p-4 shadow-xl flex flex-col items-center">
              <span className="text-[10px] font-mono uppercase text-slate-400 mb-2">
                1-Way / 2-Way Light Switch
              </span>

              {/* Rocker Switch Plate */}
              <div className="w-28 h-36 bg-slate-100 rounded-xl border-4 border-slate-300 shadow-xl flex flex-col items-center justify-center p-3">
                <button
                  onClick={() => setSwitch1On(!switch1On)}
                  className={`w-14 h-20 rounded-lg shadow-inner border-2 transition-all flex flex-col justify-between p-2 cursor-pointer ${
                    switch1On
                      ? "bg-slate-300 border-slate-400 translate-y-1"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <span className="text-[9px] font-mono font-bold text-slate-700 text-center block w-full">
                    {switch1On ? "ON" : "OFF"}
                  </span>
                  <div className={`w-full h-2 rounded-full ${switch1On ? "bg-amber-500" : "bg-slate-400"}`} />
                </button>
              </div>

              <span className="text-[11px] font-mono text-slate-300 mt-2 font-bold">
                {switch1On ? "Switch Closed (Live Passing)" : "Switch Open (Circuit Broken)"}
              </span>
            </div>

            {/* 3. Ceiling Lamp Load Socket */}
            <div className="bg-slate-900/90 border-2 border-slate-700 rounded-xl p-4 shadow-xl flex flex-col items-center">
              <span className="text-[10px] font-mono uppercase text-slate-400 mb-2">
                Load: 60W Ceiling Luminaire
              </span>

              <div
                className={`w-28 h-28 rounded-full border-4 transition-all duration-500 flex items-center justify-center my-2 ${
                  isLampLit
                    ? "bg-amber-300 border-amber-400 shadow-[0_0_40px_#f59e0b]"
                    : "bg-slate-950 border-slate-700"
                }`}
              >
                <Lightbulb
                  className={`h-16 w-16 transition-colors ${
                    isLampLit ? "text-amber-900 animate-pulse" : "text-slate-700"
                  }`}
                />
              </div>

              <span
                className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full mt-1 ${
                  isLampLit
                    ? "bg-amber-400/20 text-amber-300 border border-amber-400/50"
                    : "bg-slate-800 text-slate-500"
                }`}
              >
                {isLampLit ? "ILLUMINATED (230V Active)" : "EXTINGUISHED (0V)"}
              </span>
            </div>
          </div>
        </div>

        {/* Digital Multimeter Diagnostic HUD Bar */}
        <div className="mt-4 bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-amber-950/60 border border-amber-800/50 text-amber-400">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-mono font-bold text-white">
                  {measuredVoltage.toFixed(1)} V AC (50Hz)
                </span>
                <Badge
                  variant="outline"
                  className={`text-[10px] ${
                    isEnergized ? "border-amber-500 text-amber-400" : "border-slate-700 text-slate-400"
                  }`}
                >
                  {isEnergized ? "CIRCUIT ENERGIZED" : "CIRCUIT ISOLATED"}
                </Badge>
              </div>
              <p className="text-xs text-slate-400">Fluke True-RMS Probing • Terminal L-N Potential</p>
            </div>
          </div>

          <div className="flex gap-4 text-xs font-mono text-slate-300">
            <span className="bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
              Current Draw: <span className="text-amber-400 font-bold">{isLampLit ? "0.26 A" : "0.00 A"}</span>
            </span>
            <span className="bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
              Power: <span className="text-amber-400 font-bold">{isLampLit ? "60.0 W" : "0.0 W"}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Right Sidebar: Apprenticeship Directives & Step Guidance */}
      <div className="w-full lg:w-80 flex flex-col gap-4">
        {/* Scenario Objective Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center gap-2 text-amber-400 mb-2">
            <Zap className="h-4 w-4" />
            <h4 className="text-sm font-semibold">Wiring Standard</h4>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-3">
            {scenario.objective}
          </p>
          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Apprentice Steps:</span>
            {scenario.instructions.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                <span className="h-4 w-4 rounded-full bg-amber-950 text-amber-300 border border-amber-800 flex items-center justify-center text-[10px] shrink-0 font-mono mt-0.5">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Safety Guidelines */}
        <div className="bg-amber-950/30 border border-amber-800/50 rounded-2xl p-3.5 shadow-xl">
          <div className="flex items-center gap-2 text-amber-400 mb-1">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-xs font-bold uppercase font-mono">BS 7671 IET Wiring Regulations</span>
          </div>
          <p className="text-[11px] text-amber-200/80 leading-relaxed">
            Ensure the main switch is isolated before testing conductor insulation resistance. Always verify zero voltage before touching terminals.
          </p>
        </div>

        {/* Competencies */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Trade Skills Certified:</span>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {scenario.skillsGained.map((skill, i) => (
              <Badge key={i} variant="secondary" className="text-[10px] bg-slate-800 text-amber-300 border border-amber-800/40">
                <CheckCircle2 className="h-3 w-3 mr-1 text-amber-400" />
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
