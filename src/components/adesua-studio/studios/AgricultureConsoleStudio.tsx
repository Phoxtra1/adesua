import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Sprout,
  Droplets,
  Sun,
  Wind,
  Calendar as CalendarIcon,
  Play,
  RotateCcw,
  CheckCircle2,
  TrendingUp,
  Activity,
  Layers,
  Thermometer,
  CloudSun,
} from "lucide-react";
import type { PracticalScenario } from "@/lib/adesua-studio/adesuaStudioData";

interface AgricultureConsoleStudioProps {
  scenario: PracticalScenario;
}

export function AgricultureConsoleStudio({ scenario }: AgricultureConsoleStudioProps) {
  // Field Plot selection
  const [selectedPlot, setSelectedPlot] = useState<"utara" | "jonggol" | "sawit" | "kebun2">("utara");

  // Control options
  const [controlMode, setControlMode] = useState<"manual" | "jadwal" | "sensor">("manual");
  const [selectedBlock, setSelectedBlock] = useState<string>("Kebun 2A");
  const [selectedOutput, setSelectedOutput] = useState<"penyiraman" | "pemupukan">("penyiraman");

  // Telemetry state
  const [nitrogen, setNitrogen] = useState(7);
  const [phosphorus, setPhosphorus] = useState(3);
  const [potassium, setPotassium] = useState(5);
  const [soilMoisture, setSoilMoisture] = useState(64.2);
  const [soilPh, setSoilPh] = useState(5.8);
  const [soilTemp, setSoilTemp] = useState(30.3);
  const [waterVolume, setWaterVolume] = useState(60);

  // Pump state
  const [pumpRunning, setPumpRunning] = useState(false);
  const [flowRate, setFlowRate] = useState(0); // L/min

  // Flow animation loop
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (pumpRunning) {
      setFlowRate(14.5);
      timer = setInterval(() => {
        setSoilMoisture((prev) => Math.min(85, parseFloat((prev + 0.4).toFixed(1))));
        if (selectedOutput === "pemupukan") {
          setNitrogen((n) => Math.min(15, parseFloat((n + 0.1).toFixed(1))));
          setPotassium((k) => Math.min(12, parseFloat((k + 0.1).toFixed(1))));
        }
      }, 1000);
    } else {
      setFlowRate(0);
    }
    return () => clearInterval(timer);
  }, [pumpRunning, selectedOutput]);

  const togglePump = () => {
    if (!pumpRunning) {
      setPumpRunning(true);
      toast.success(`Drip Fertigation Pump ACTIVE on ${selectedBlock} (${selectedOutput === "penyiraman" ? "Irrigation" : "Fertilization"})!`);
    } else {
      setPumpRunning(false);
      toast.info("Fertigation Pump stopped.");
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5 w-full">
      {/* Center Studio: Precision Agriculture GIS Console (Inspired by CassavaMax reference Image 1 & 5) */}
      <div className="flex-1 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col justify-between">
        {/* Header Console HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_#10b981]" />
            <h3 className="font-mono text-sm tracking-wide text-emerald-300 uppercase">
              CassavaMax Agro-Telemetry Console • Plot Sector Alpha
            </h3>
          </div>

          <div className="flex items-center gap-3">
            {/* Live Weather Widget from CassavaMax */}
            <div className="flex items-center gap-2 bg-emerald-950/40 border border-emerald-800/50 rounded-lg px-2.5 py-1">
              <CloudSun className="h-4 w-4 text-amber-400" />
              <span className="text-xs font-mono font-bold text-white">26°C Clear</span>
              <span className="text-[10px] font-mono text-slate-400">Wind: 20 km/h</span>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSoilMoisture(64.2);
                setNitrogen(7);
                setPhosphorus(3);
                setPotassium(5);
                setPumpRunning(false);
                toast.success("Telemetry recalibrated to baseline field reading.");
              }}
              className="h-8 text-xs border-slate-700 bg-slate-900 text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          </div>
        </div>

        {/* Satellite GIS Map View & Crop Root Cross-section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Panel 1: Interactive Aerial GIS Map (Faithful to CassavaMax Image 1) */}
          <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col items-center overflow-hidden">
            <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1 px-1">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Layers className="h-3.5 w-3.5" />
                Aerial Farm GIS Map (Satellite Overlay)
              </span>
              <span className="text-emerald-300">Plots: 4 Blocks</span>
            </div>

            {/* Satellite SVG with polygon boundary lots */}
            <svg viewBox="0 0 380 230" className="w-full h-56 rounded-lg border border-emerald-900/50 bg-[#12261a]">
              {/* Satellite texture pattern */}
              <defs>
                <pattern id="farmSoil" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 0 0 L 40 40 M 20 0 L 40 20" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="380" height="230" fill="url(#farmSoil)" />

              {/* Farm Buildings / Processing Mill */}
              <rect x="110" y="30" width="70" height="50" fill="#475569" rx="4" />
              <rect x="130" y="40" width="30" height="30" fill="#334155" rx="2" />
              <text x="145" y="60" fill="#cbd5e1" fontSize="7" textAnchor="middle" fontFamily="monospace">
                Mill HQ
              </text>

              {/* Plot 1: Kebun Utara (Green Polygon) */}
              <polygon
                points="180,70 230,110 180,180 140,150 160,110"
                fill={selectedPlot === "utara" ? "rgba(16, 185, 129, 0.45)" : "rgba(16, 185, 129, 0.25)"}
                stroke="#10b981"
                strokeWidth={selectedPlot === "utara" ? 2.5 : 1.5}
                strokeDasharray="4,2"
                className="cursor-pointer transition-all"
                onClick={() => setSelectedPlot("utara")}
              />
              <text x="180" y="125" fill="#a7f3d0" fontSize="8" fontWeight="bold" fontFamily="monospace">
                Kebun Utara (1,412 m²)
              </text>

              {/* Plot 2: Lahan Singkong Jonggol (Yellow Polygon) */}
              <polygon
                points="235,20 300,55 255,115 195,80"
                fill={selectedPlot === "jonggol" ? "rgba(234, 179, 8, 0.45)" : "rgba(234, 179, 8, 0.25)"}
                stroke="#eab308"
                strokeWidth={selectedPlot === "jonggol" ? 2.5 : 1.5}
                className="cursor-pointer transition-all"
                onClick={() => setSelectedPlot("jonggol")}
              />
              <text x="245" y="65" fill="#fef08a" fontSize="8" fontWeight="bold" fontFamily="monospace">
                Singkong Jonggol
              </text>

              {/* Plot 3: Lahan Sawit (Red/Brown Polygon) */}
              <polygon
                points="302,60 365,100 290,195 240,140"
                fill={selectedPlot === "sawit" ? "rgba(239, 68, 68, 0.45)" : "rgba(239, 68, 68, 0.25)"}
                stroke="#ef4444"
                strokeWidth={selectedPlot === "sawit" ? 2.5 : 1.5}
                className="cursor-pointer transition-all"
                onClick={() => setSelectedPlot("sawit")}
              />
              <text x="300" y="130" fill="#fca5a5" fontSize="8" fontWeight="bold" fontFamily="monospace">
                Lahan Sawit
              </text>

              {/* Plot 4: Kebun 2A & 2B (Blue Polygon) */}
              <polygon
                points="225,120 280,170 230,225 180,185"
                fill={selectedPlot === "kebun2" ? "rgba(59, 130, 246, 0.45)" : "rgba(59, 130, 246, 0.25)"}
                stroke="#3b82f6"
                strokeWidth={selectedPlot === "kebun2" ? 2.5 : 1.5}
                className="cursor-pointer transition-all"
                onClick={() => setSelectedPlot("kebun2")}
              />
              <text x="225" y="180" fill="#bfdbfe" fontSize="8" fontWeight="bold" fontFamily="monospace">
                Kebun 2A / 2B
              </text>
            </svg>

            {/* Farm Overview details from CassavaMax */}
            <div className="w-full flex items-center justify-between text-[10px] font-mono text-slate-300 mt-2 bg-slate-900 border border-slate-800 rounded p-1.5 px-2.5">
              <span>Luas: 1,412 m²</span>
              <span>Mandor: Jhon Doe</span>
              <span>Panen: 28 Jan 2025</span>
              <span>Populasi: 400 Tanaman</span>
            </div>
          </div>

          {/* Panel 2: Soil Cross-Section & Root Hydration Profile (Inspired by image 5 middle-left) */}
          <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col items-center justify-between overflow-hidden">
            <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1 px-1">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Sprout className="h-3.5 w-3.5" />
                Subsurface Soil Root Profile & Drip Lines
              </span>
              <span className={`text-[10px] font-mono font-bold ${pumpRunning ? "text-cyan-400 animate-pulse" : "text-slate-500"}`}>
                {pumpRunning ? `DRIP FLOW: ${flowRate} L/min` : "VALVES CLOSED"}
              </span>
            </div>

            {/* Cross-section SVG */}
            <svg viewBox="0 0 340 180" className="w-full h-44 rounded-lg bg-gradient-to-b from-sky-950 via-amber-950/70 to-stone-900 border border-slate-800">
              {/* Crop Foliage above ground */}
              <path d="M 80 50 Q 90 20, 110 35 Q 120 15, 140 40 Q 150 10, 170 35 Q 180 15, 200 40 Q 220 20, 240 50 Z" fill="#15803d" />
              {/* Ground boundary line */}
              <line x1="0" y1="50" x2="340" y2="50" stroke="#78350f" strokeWidth="3" />
              <text x="10" y="44" fill="#a7f3d0" fontSize="8" fontFamily="monospace">
                Topsoil Horizon (0cm)
              </text>

              {/* Drip Irrigation Pipe running horizontally */}
              <line x1="20" y1="46" x2="320" y2="46" stroke="#0284c7" strokeWidth="4" />
              {/* Animated Drip Emitter droplets */}
              {pumpRunning && (
                <g className="animate-pulse">
                  <circle cx="100" cy="54" r="2.5" fill="#38bdf8" />
                  <circle cx="170" cy="54" r="2.5" fill="#38bdf8" />
                  <circle cx="240" cy="54" r="2.5" fill="#38bdf8" />
                </g>
              )}

              {/* Cassava Root Tuber & Root Network underground */}
              <g transform="translate(170, 75)">
                {/* Cassava Tuber */}
                <ellipse cx="0" cy="20" rx="14" ry="30" fill="#92400e" stroke="#78350f" strokeWidth="2" />
                <ellipse cx="-20" cy="25" rx="10" ry="24" fill="#78350f" transform="rotate(-25)" />
                <ellipse cx="20" cy="25" rx="10" ry="24" fill="#78350f" transform="rotate(25)" />

                {/* Subsurface moisture percolation wave */}
                {pumpRunning && (
                  <ellipse cx="0" cy="25" rx="55" ry="40" fill="rgba(6, 182, 212, 0.15)" stroke="#06b6d4" strokeWidth="1" strokeDasharray="3,3" />
                )}
              </g>

              {/* Soil layer markers */}
              <text x="10" y="110" fill="#a8a29e" fontSize="7" fontFamily="monospace">
                Root Zone (-30cm)
              </text>
              <text x="10" y="165" fill="#78716c" fontSize="7" fontFamily="monospace">
                Subsoil (-60cm)
              </text>
            </svg>

            {/* Soil Telemetry Readouts (from CassavaMax Unsur Hara) */}
            <div className="w-full grid grid-cols-4 gap-2 mt-2 text-center">
              <div className="bg-slate-900 border border-slate-800 p-1.5 rounded">
                <span className="text-[9px] font-mono text-slate-400 block">Nitrogen (N)</span>
                <span className="text-xs font-mono font-bold text-emerald-400">{nitrogen} mg/kg</span>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-1.5 rounded">
                <span className="text-[9px] font-mono text-slate-400 block">Fosfor (P)</span>
                <span className="text-xs font-mono font-bold text-emerald-400">{phosphorus} mg/kg</span>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-1.5 rounded">
                <span className="text-[9px] font-mono text-slate-400 block">Kalium (K)</span>
                <span className="text-xs font-mono font-bold text-emerald-400">{potassium} mg/kg</span>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-1.5 rounded">
                <span className="text-[9px] font-mono text-slate-400 block">Soil pH / EC</span>
                <span className="text-xs font-mono font-bold text-cyan-400">{soilPh} / 151ppm</span>
              </div>
            </div>
          </div>
        </div>

        {/* Master Control Unit from CassavaMax (Opsi Kendali & Big Start Button) */}
        <div className="mt-4 bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button
              size="lg"
              variant={pumpRunning ? "destructive" : "default"}
              onClick={togglePump}
              className={`h-12 px-7 font-mono font-bold text-sm tracking-wide uppercase transition-all shadow-xl ${
                !pumpRunning ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)]" : ""
              }`}
            >
              <Play className="h-4 w-4 mr-2" />
              {pumpRunning ? "STOP PUMP" : "START FERTIGASI"}
            </Button>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono font-bold text-white">
                  Soil Moisture: {soilMoisture}%
                </span>
                <Badge
                  variant="outline"
                  className={`text-xs font-mono ${
                    soilMoisture >= 60 && soilMoisture <= 75
                      ? "border-emerald-500 text-emerald-400 bg-emerald-950/40"
                      : "border-amber-500 text-amber-400 bg-amber-950/40"
                  }`}
                >
                  {soilMoisture >= 60 && soilMoisture <= 75 ? "Optimal Range" : "Needs Water"}
                </Badge>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Active Plot: {selectedBlock} • Output: {selectedOutput === "penyiraman" ? "Irrigation (Penyiraman)" : "Fertilizer Dosing (Pemupukan)"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-300">Mode:</span>
            <div className="flex bg-slate-900 border border-slate-700 rounded-lg p-0.5">
              <button
                onClick={() => setControlMode("manual")}
                className={`px-2.5 py-1 text-xs rounded font-mono ${controlMode === "manual" ? "bg-emerald-600 text-white" : "text-slate-400"}`}
              >
                Manual
              </button>
              <button
                onClick={() => setControlMode("jadwal")}
                className={`px-2.5 py-1 text-xs rounded font-mono ${controlMode === "jadwal" ? "bg-emerald-600 text-white" : "text-slate-400"}`}
              >
                Jadwal
              </button>
              <button
                onClick={() => setControlMode("sensor")}
                className={`px-2.5 py-1 text-xs rounded font-mono ${controlMode === "sensor" ? "bg-emerald-600 text-white" : "text-slate-400"}`}
              >
                Auto Sensor
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar: Fertigation Schedule & Agronomic Guidelines */}
      <div className="w-full lg:w-80 flex flex-col gap-4">
        {/* Scenario Objective Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center gap-2 text-emerald-400 mb-2">
            <Sprout className="h-4 w-4" />
            <h4 className="text-sm font-semibold">Agronomic Directive</h4>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-3">
            {scenario.objective}
          </p>
          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Operation Steps:</span>
            {scenario.instructions.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                <span className="h-4 w-4 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 font-mono mt-0.5">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        {/* NPK Fertilizer Recommendation Box (from CassavaMax Image 1) */}
        <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-2xl p-4 shadow-xl">
          <span className="text-[10px] font-mono uppercase text-emerald-400 tracking-wider">Agronomist Recommendation:</span>
          <h4 className="text-sm font-bold text-white mt-1">NPK 10-30-20 Boost</h4>
          <p className="text-xs text-emerald-200/80 mt-1">
            Apply supplementary fertilization at week 3 for root tuber expansion.
          </p>
        </div>

        {/* Device & Valve Selection */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Valves & Distribution Blocks
          </h4>

          <div className="space-y-1.5">
            <span className="text-[10px] font-mono text-slate-400">Select Field Block:</span>
            <div className="grid grid-cols-3 gap-2">
              {["Kebun 2A", "Kebun 2B", "Kebun 3"].map((blk) => (
                <Button
                  key={blk}
                  size="sm"
                  variant={selectedBlock === blk ? "default" : "outline"}
                  onClick={() => setSelectedBlock(blk)}
                  className="text-xs h-8"
                >
                  {blk}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <span className="text-[10px] font-mono text-slate-400">Valve Line Output:</span>
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant={selectedOutput === "penyiraman" ? "default" : "outline"}
                onClick={() => setSelectedOutput("penyiraman")}
                className="text-xs h-8"
              >
                <Droplets className="h-3.5 w-3.5 mr-1" />
                Penyiraman
              </Button>
              <Button
                size="sm"
                variant={selectedOutput === "pemupukan" ? "default" : "outline"}
                onClick={() => setSelectedOutput("pemupukan")}
                className="text-xs h-8"
              >
                <Sprout className="h-3.5 w-3.5 mr-1" />
                Pemupukan
              </Button>
            </div>
          </div>
        </div>

        {/* Competencies */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Precision Farming Skills:</span>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {scenario.skillsGained.map((skill, i) => (
              <Badge key={i} variant="secondary" className="text-[10px] bg-slate-800 text-emerald-300 border border-emerald-800/40">
                <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-400" />
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
