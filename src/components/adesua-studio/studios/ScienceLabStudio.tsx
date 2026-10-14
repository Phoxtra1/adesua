import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import {
  FlaskConical,
  Flame,
  Thermometer,
  ShieldAlert,
  RotateCcw,
  Sparkles,
  Droplets,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Info,
} from "lucide-react";
import type { PracticalScenario } from "@/lib/adesua-studio/adesuaStudioData";

interface ScienceLabStudioProps {
  scenario: PracticalScenario;
}

export function ScienceLabStudio({ scenario }: ScienceLabStudioProps) {
  // Safety equipment
  const [gogglesOn, setGogglesOn] = useState(false);
  const [glovesOn, setGlovesOn] = useState(false);

  // Apparatus states
  const [liquidVolume, setLiquidVolume] = useState(100); // in mL
  const [phValue, setPhValue] = useState(7.0);
  const [temperature, setTemperature] = useState(25); // Celsius
  const [heaterOn, setHeaterOn] = useState(false);
  const [heaterPower, setHeaterPower] = useState(50); // %
  const [probeInserted, setProbeInserted] = useState(true);
  const [beakerOnPlate, setBeakerOnPlate] = useState(false);

  // Live reaction telemetry logs for graph
  const [tempHistory, setTempHistory] = useState<number[]>([25, 25, 25, 25, 25, 25, 25, 25]);
  const [stirrerActive, setStirrerActive] = useState(false);

  // Thermal reaction loop
  useEffect(() => {
    const interval = setInterval(() => {
      setTemperature((prev) => {
        let target = 25;
        if (beakerOnPlate && heaterOn) {
          target = 25 + (heaterPower * 0.75); // up to ~100°C
        }
        let next = prev;
        if (prev < target) next = Math.min(target, prev + (heaterPower / 30));
        else if (prev > target) next = Math.max(target, prev - 0.8);

        // Update telemetry graph
        setTempHistory((history) => [...history.slice(1), parseFloat(next.toFixed(1))]);
        return parseFloat(next.toFixed(1));
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [heaterOn, beakerOnPlate, heaterPower]);

  // Compute liquid color based on pH
  const getLiquidColor = (ph: number) => {
    if (ph < 3) return "rgba(239, 68, 68, 0.75)"; // strong acid red
    if (ph < 6) return "rgba(249, 115, 22, 0.65)"; // weak acid orange
    if (ph <= 7.5) return "rgba(56, 189, 248, 0.55)"; // neutral light blue
    if (ph < 11) return "rgba(59, 130, 246, 0.7)"; // alkaline blue
    return "rgba(147, 51, 234, 0.75)"; // strong base purple
  };

  const handleAction = (action: string) => {
    if (!gogglesOn || !glovesOn) {
      toast.warning("Safety Warning: Please equip Safety Goggles and Gloves before conducting experiments!", {
        icon: <ShieldAlert className="h-5 w-5 text-amber-500" />
      });
    }

    switch (action) {
      case "add-water":
        setLiquidVolume((v) => Math.min(250, v + 25));
        // Water moves pH closer to 7.0
        setPhValue((p) => parseFloat((p + (7.0 - p) * 0.25).toFixed(2)));
        toast.success("Added 25 mL Distilled H₂O to beaker.");
        break;
      case "add-acid":
        setPhValue((p) => Math.max(1.0, parseFloat((p - 1.2).toFixed(2))));
        setTemperature((t) => parseFloat((t + 1.5).toFixed(1))); // slight exothermic
        toast.info("Dosed 5 mL 0.1M Hydrochloric Acid (HCl). Solution pH decreased.");
        break;
      case "add-base":
        setPhValue((p) => Math.min(14.0, parseFloat((p + 1.2).toFixed(2))));
        setTemperature((t) => parseFloat((t + 1.2).toFixed(1)));
        toast.info("Dosed 5 mL 0.1M Sodium Hydroxide (NaOH). Solution pH increased.");
        break;
      case "add-ice":
        setTemperature((t) => Math.max(2, parseFloat((t - 12).toFixed(1))));
        setLiquidVolume((v) => Math.min(250, v + 15));
        toast.info("Added ice cubes. Temperature dropped rapidly.");
        break;
      case "reset":
        setLiquidVolume(100);
        setPhValue(7.0);
        setTemperature(25);
        setHeaterOn(false);
        setBeakerOnPlate(false);
        setStirrerActive(false);
        setTempHistory([25, 25, 25, 25, 25, 25, 25, 25]);
        toast.success("Workbench cleaned and reset.");
        break;
      default:
        break;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5 w-full">
      {/* Left / Center: Interactive 3D/2D Laboratory Bench */}
      <div className="flex-1 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col justify-between relative overflow-hidden">
        {/* Lab HUD Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_10px_#06b6d4]" />
            <h3 className="font-mono text-sm tracking-wide text-cyan-300 uppercase">
              Virtual Laboratory Workbench • Station Alpha
            </h3>
          </div>

          {/* Safety PPE Badges */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setGogglesOn(!gogglesOn);
                toast(gogglesOn ? "Removed safety goggles" : "Equipped UV-rated Safety Goggles");
              }}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                gogglesOn
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                  : "bg-slate-800 text-slate-400 border border-slate-700 hover:text-white"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              {gogglesOn ? "Goggles Equipped ✓" : "Wear Goggles"}
            </button>

            <button
              onClick={() => {
                setGlovesOn(!glovesOn);
                toast(glovesOn ? "Removed nitrile gloves" : "Equipped Protective Nitrile Gloves");
              }}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                glovesOn
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                  : "bg-slate-800 text-slate-400 border border-slate-700 hover:text-white"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {glovesOn ? "Gloves Equipped ✓" : "Wear Gloves"}
            </button>
          </div>
        </div>

        {/* Realistic Interactive Bench Visualization */}
        <div className="relative min-h-[360px] bg-gradient-to-b from-slate-900/90 to-slate-950/90 rounded-xl border border-slate-800 flex items-center justify-around p-6 overflow-hidden">
          {/* Bench grid pattern */}
          <div
            className="absolute inset-0 opacity-10 pointer-events-none"
            style={{
              backgroundImage: `linear-gradient(#38bdf8 1px, transparent 1px), linear-gradient(90deg, #38bdf8 1px, transparent 1px)`,
              backgroundSize: "40px 40px"
            }}
          />

          {/* 1. Digital pH Sensor Unit (inspired by Labster reference) */}
          <div className="z-10 flex flex-col items-center">
            <div className="w-36 bg-slate-900 border-2 border-slate-700 rounded-xl p-3 shadow-xl flex flex-col items-center">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                Digital pH Meter
              </span>
              <div className="w-full bg-cyan-950/80 border border-cyan-500/50 rounded-lg p-2 text-center shadow-inner">
                <span className="text-2xl font-mono font-bold text-cyan-300">
                  pH {phValue.toFixed(2)}
                </span>
                <div className="flex justify-between text-[10px] font-mono text-cyan-400/80 mt-1">
                  <span>Vol: {liquidVolume}ml</span>
                  <span>{phValue < 6.8 ? "ACIDIC" : phValue > 7.4 ? "BASIC" : "NEUTRAL"}</span>
                </div>
              </div>
              <div className="flex gap-1.5 mt-2.5">
                <span className={`h-2 w-2 rounded-full ${phValue < 6.8 ? "bg-red-500 shadow-[0_0_6px_#ef4444]" : "bg-slate-700"}`} />
                <span className={`h-2 w-2 rounded-full ${phValue >= 6.8 && phValue <= 7.4 ? "bg-emerald-500 shadow-[0_0_6px_#10b981]" : "bg-slate-700"}`} />
                <span className={`h-2 w-2 rounded-full ${phValue > 7.4 ? "bg-blue-500 shadow-[0_0_6px_#3b82f6]" : "bg-slate-700"}`} />
              </div>
            </div>
            {/* Cable running to beaker */}
            <div className="w-1 h-14 bg-slate-600 rounded-full my-0.5" />
          </div>

          {/* 2. Reaction Beaker with Liquid & Stirrer */}
          <div
            onClick={() => setBeakerOnPlate(!beakerOnPlate)}
            className="z-10 flex flex-col items-center cursor-pointer transition-transform hover:scale-105"
            title="Click to toggle Beaker position (Bench / Hot Plate)"
          >
            {/* Beaker Container */}
            <div className="relative w-32 h-44 border-4 border-t-0 border-cyan-300/60 rounded-b-3xl bg-slate-800/30 backdrop-blur-sm shadow-[0_10px_25px_rgba(0,0,0,0.5)] flex flex-col justify-end p-2 overflow-hidden">
              {/* Measurement marks */}
              <div className="absolute left-2 top-4 bottom-4 flex flex-col justify-between text-[9px] font-mono text-cyan-200/50 pointer-events-none select-none">
                <span>250ml -</span>
                <span>200ml -</span>
                <span>150ml -</span>
                <span>100ml -</span>
                <span>50ml -</span>
              </div>

              {/* Temperature Probe stem inside liquid */}
              {probeInserted && (
                <div className="absolute right-6 top-0 bottom-4 w-1.5 bg-gradient-to-b from-slate-400 to-amber-400 rounded-full shadow-md z-20">
                  <span className="absolute -top-3 -right-2 text-[8px] font-mono bg-slate-900 border border-slate-700 px-1 rounded text-amber-300">
                    Probe
                  </span>
                </div>
              )}

              {/* Liquid Level with interactive color */}
              <div
                className="w-full rounded-b-2xl transition-all duration-700 relative overflow-hidden flex items-center justify-center"
                style={{
                  height: `${(liquidVolume / 250) * 100}%`,
                  backgroundColor: getLiquidColor(phValue),
                }}
              >
                {/* Surface bubble animation if heating */}
                {heaterOn && beakerOnPlate && (
                  <div className="absolute inset-0 flex justify-around items-end pb-2 opacity-60">
                    <span className="h-2 w-2 rounded-full bg-white/70 animate-ping" />
                    <span className="h-1.5 w-1.5 rounded-full bg-white/70 animate-bounce delay-150" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/70 animate-pulse delay-300" />
                  </div>
                )}
                {/* Stirring vortex */}
                {stirrerActive && (
                  <div className="w-6 h-6 border-2 border-white/50 border-t-transparent rounded-full animate-spin" />
                )}
              </div>
            </div>
            <span className="text-[11px] font-mono text-slate-300 mt-2 bg-slate-900/90 border border-slate-700 px-2 py-0.5 rounded-full">
              {beakerOnPlate ? "Beaker on Hot Plate" : "Beaker on Workbench"}
            </span>
          </div>

          {/* 3. Dual Hot Plate & Magnetic Stirrer Unit (inspired by reference image 3) */}
          <div className="z-10 flex flex-col items-center">
            <div
              className={`w-44 bg-slate-900 border-2 rounded-xl p-3 shadow-2xl transition-colors ${
                heaterOn && beakerOnPlate
                  ? "border-amber-500/70 shadow-[0_0_20px_rgba(245,158,11,0.2)]"
                  : "border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono uppercase text-slate-400">Hot Plate Stirrer</span>
                <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${heaterOn ? "bg-amber-500/20 text-amber-300" : "bg-slate-800 text-slate-500"}`}>
                  {heaterOn ? "HEATING" : "IDLE"}
                </span>
              </div>

              {/* Ceramic heating circles */}
              <div className="flex justify-center gap-3 my-2">
                <div
                  className={`w-14 h-14 rounded-full border-2 flex items-center justify-center transition-all duration-700 ${
                    heaterOn
                      ? "bg-amber-950/80 border-amber-500 shadow-[0_0_15px_#f59e0b]"
                      : "bg-slate-950 border-slate-700"
                  }`}
                >
                  <Flame className={`h-6 w-6 transition-colors ${heaterOn ? "text-amber-400 animate-pulse" : "text-slate-600"}`} />
                </div>
                <div
                  onClick={() => setStirrerActive(!stirrerActive)}
                  className={`w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center cursor-pointer transition-all ${
                    stirrerActive
                      ? "bg-cyan-950/80 border-cyan-500 shadow-[0_0_12px_#06b6d4]"
                      : "bg-slate-950 border-slate-700 hover:border-slate-500"
                  }`}
                  title="Click to toggle magnetic stirrer"
                >
                  <Activity className={`h-5 w-5 ${stirrerActive ? "text-cyan-400 animate-spin" : "text-slate-600"}`} />
                  <span className="text-[8px] font-mono text-slate-400 mt-0.5">STIR</span>
                </div>
              </div>

              {/* Power Dial slider */}
              <div className="space-y-1 mt-3">
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>Heat Duty</span>
                  <span>{heaterPower}%</span>
                </div>
                <Slider
                  value={[heaterPower]}
                  min={10}
                  max={100}
                  step={5}
                  onValueChange={(val) => setHeaterPower(val[0])}
                  disabled={!heaterOn}
                  className="w-full"
                />
              </div>

              {/* Power button */}
              <Button
                size="sm"
                variant={heaterOn ? "destructive" : "default"}
                onClick={() => setHeaterOn(!heaterOn)}
                className="w-full mt-3 h-8 text-xs font-mono font-semibold"
              >
                {heaterOn ? "Power Off Element" : "Power On Element"}
              </Button>
            </div>
          </div>
        </div>

        {/* Realtime Thermocouple Oscilloscope HUD Graph (inspired by reference image 3 & 5) */}
        <div className="mt-4 bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-cyan-950/60 border border-cyan-800/50 text-cyan-400">
              <Thermometer className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-mono font-bold text-white">
                  {temperature.toFixed(1)}°C
                </span>
                <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-300">
                  Probe Live
                </Badge>
              </div>
              <p className="text-xs text-slate-400">Thermocouple Sensor • Equilibrium 25.0°C</p>
            </div>
          </div>

          {/* Mini Realtime Waveform / Temp Curve */}
          <div className="flex-1 max-w-sm w-full bg-slate-900 border border-slate-800 rounded-lg p-2">
            <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
              <span>Reaction Temp History</span>
              <span className="text-cyan-400">{temperature > 85 ? "Boiling Plateau" : "Active Flow"}</span>
            </div>
            <div className="h-10 flex items-end gap-1.5 px-1">
              {tempHistory.map((val, idx) => {
                const heightPct = Math.max(10, Math.min(100, (val / 100) * 100));
                return (
                  <div
                    key={idx}
                    className="flex-1 bg-gradient-to-t from-cyan-600 to-amber-400 rounded-t-sm transition-all duration-300"
                    style={{ height: `${heightPct}%` }}
                    title={`${val}°C`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar: Lab Protocol & Interactive Action Palette (inspired by image 3 & 4) */}
      <div className="w-full lg:w-80 flex flex-col gap-4">
        {/* Scenario Objective Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center gap-2 text-cyan-400 mb-2">
            <Info className="h-4 w-4" />
            <h4 className="text-sm font-semibold">Active Lab Protocol</h4>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-3">
            {scenario.objective}
          </p>
          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Protocol Steps:</span>
            {scenario.instructions.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                <span className="h-4 w-4 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 flex items-center justify-center text-[10px] shrink-0 font-mono mt-0.5">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Controls List (inspired by image 3 right buttons) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-2">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
            Workbench Reagents & Actions
          </h4>

          <Button
            variant="outline"
            onClick={() => handleAction("add-water")}
            className="w-full justify-start text-xs border-cyan-800/60 bg-cyan-950/30 text-cyan-300 hover:bg-cyan-900/50"
          >
            <Droplets className="h-4 w-4 mr-2 text-cyan-400" />
            Add Distilled Water (+25 mL)
          </Button>

          <Button
            variant="outline"
            onClick={() => handleAction("add-acid")}
            className="w-full justify-start text-xs border-red-800/60 bg-red-950/30 text-red-300 hover:bg-red-900/50"
          >
            <FlaskConical className="h-4 w-4 mr-2 text-red-400" />
            Add Hydrochloric Acid (HCl 0.1M)
          </Button>

          <Button
            variant="outline"
            onClick={() => handleAction("add-base")}
            className="w-full justify-start text-xs border-blue-800/60 bg-blue-950/30 text-blue-300 hover:bg-blue-900/50"
          >
            <FlaskConical className="h-4 w-4 mr-2 text-blue-400" />
            Add Sodium Hydroxide (NaOH 0.1M)
          </Button>

          <Button
            variant="outline"
            onClick={() => handleAction("add-ice")}
            className="w-full justify-start text-xs border-sky-800/60 bg-sky-950/30 text-sky-300 hover:bg-sky-900/50"
          >
            <Sparkles className="h-4 w-4 mr-2 text-sky-400" />
            Add Ice Cubes (Thermal Quench)
          </Button>

          <Button
            variant="outline"
            onClick={() => {
              setBeakerOnPlate(!beakerOnPlate);
              toast(beakerOnPlate ? "Moved beaker to workbench" : "Placed beaker onto hot plate element");
            }}
            className="w-full justify-start text-xs border-amber-800/60 bg-amber-950/30 text-amber-300 hover:bg-amber-900/50"
          >
            <Flame className="h-4 w-4 mr-2 text-amber-400" />
            {beakerOnPlate ? "Remove from Hot Plate" : "Place on Hot Plate"}
          </Button>

          <Button
            variant="destructive"
            onClick={() => handleAction("reset")}
            className="w-full justify-start text-xs mt-3 bg-red-950/50 border border-red-800/80 text-red-300 hover:bg-red-900/80"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset Workbench Apparatus
          </Button>
        </div>

        {/* Competencies Acquired */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Mastery Output:</span>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {scenario.skillsGained.map((skill, i) => (
              <Badge key={i} variant="secondary" className="text-[10px] bg-slate-800 text-cyan-300 border border-cyan-800/40">
                <CheckCircle2 className="h-3 w-3 mr-1 text-cyan-400" />
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
