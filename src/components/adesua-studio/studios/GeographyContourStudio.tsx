import { useState, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import {
  Mountain,
  Compass,
  Layers,
  RotateCcw,
  Eye,
  CheckCircle2,
  MapPin,
  TrendingUp,
  Activity,
  Ruler,
  Navigation,
} from "lucide-react";
import type { PracticalScenario } from "@/lib/adesua-studio/adesuaStudioData";

interface GeographyContourStudioProps {
  scenario: PracticalScenario;
}

interface ContourRing {
  id: string;
  elevation: number; // in meters
  rx: number;
  ry: number;
  cx: number;
  cy: number;
  label: string;
  isIndexContour?: boolean;
}

export function GeographyContourStudio({ scenario }: GeographyContourStudioProps) {
  // Contour rings on the topographic map
  const [contourRings, setContourRings] = useState<ContourRing[]>([
    { id: "c1", elevation: 100, rx: 140, ry: 90, cx: 200, cy: 150, label: "100m", isIndexContour: true },
    { id: "c2", elevation: 120, rx: 110, ry: 72, cx: 205, cy: 148, label: "120m" },
    { id: "c3", elevation: 140, rx: 80, ry: 54, cx: 210, cy: 145, label: "140m" },
    { id: "c4", elevation: 160, rx: 55, ry: 38, cx: 218, cy: 142, label: "160m" },
    { id: "c5", elevation: 180, rx: 35, ry: 24, cx: 222, cy: 140, label: "180m" },
    { id: "c6", elevation: 200, rx: 18, ry: 12, cx: 226, cy: 138, label: "200m (Summit)", isIndexContour: true },
  ]);

  const [activeRingId, setActiveRingId] = useState<string>("c3");
  const [viewMode, setViewMode] = useState<"split" | "2d-map" | "3d-terrain">("split");
  const [azimuthBearing, setAzimuthBearing] = useState<number>(45); // Degrees NNE
  const [theodoliteStation, setTheodoliteStation] = useState({ x: 80, y: 220, label: "Station Alpha (BM-01)" });
  const [targetCheckpoint, setTargetCheckpoint] = useState({ x: 226, y: 138, label: "Peak Trig Station" });

  const activeRing = contourRings.find((r) => r.id === activeRingId) || contourRings[0];

  // Calculate slope gradient between baseline and summit
  // Gradient = Vertical Interval (m) / Horizontal Distance (m)
  const verticalInterval = 200 - 100; // 100m
  const horizontalDist = useMemo(() => {
    const dx = targetCheckpoint.x - theodoliteStation.x;
    const dy = targetCheckpoint.y - theodoliteStation.y;
    return Math.round(Math.hypot(dx, dy) * 2.5); // scale to meters
  }, [theodoliteStation, targetCheckpoint]);

  const slopeGradient = (verticalInterval / horizontalDist).toFixed(3);

  const handleUpdateRadius = (val: number) => {
    setContourRings((rings) =>
      rings.map((r) => (r.id === activeRingId ? { ...r, rx: val, ry: Math.round(val * 0.65) } : r))
    );
  };

  const handleUpdateCenter = (axis: "x" | "y", val: number) => {
    setContourRings((rings) =>
      rings.map((r) =>
        r.id === activeRingId
          ? { ...r, cx: axis === "x" ? val : r.cx, cy: axis === "y" ? val : r.cy }
          : r
      )
    );
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5 w-full">
      {/* Center Studio: Topographic 2D Contour Map + 3D Isometric Elevation Relief (Inspired by Image 5 middle-right) */}
      <div className="flex-1 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col justify-between">
        {/* Header HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_#10b981]" />
            <h3 className="font-mono text-sm tracking-wide text-emerald-300 uppercase">
              Topographic Cartography & 3D Land Survey Studio
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-slate-900 border border-slate-700 rounded-lg p-0.5">
              <Button
                size="sm"
                variant={viewMode === "split" ? "default" : "ghost"}
                onClick={() => setViewMode("split")}
                className="text-xs h-7 px-2.5 bg-emerald-600 hover:bg-emerald-700"
              >
                Split View
              </Button>
              <Button
                size="sm"
                variant={viewMode === "2d-map" ? "default" : "ghost"}
                onClick={() => setViewMode("2d-map")}
                className="text-xs h-7 px-2.5"
              >
                2D Topo
              </Button>
              <Button
                size="sm"
                variant={viewMode === "3d-terrain" ? "default" : "ghost"}
                onClick={() => setViewMode("3d-terrain")}
                className="text-xs h-7 px-2.5"
              >
                3D Relief
              </Button>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setContourRings([
                  { id: "c1", elevation: 100, rx: 140, ry: 90, cx: 200, cy: 150, label: "100m", isIndexContour: true },
                  { id: "c2", elevation: 120, rx: 110, ry: 72, cx: 205, cy: 148, label: "120m" },
                  { id: "c3", elevation: 140, rx: 80, ry: 54, cx: 210, cy: 145, label: "140m" },
                  { id: "c4", elevation: 160, rx: 55, ry: 38, cx: 218, cy: 142, label: "160m" },
                  { id: "c5", elevation: 180, rx: 35, ry: 24, cx: 222, cy: 140, label: "180m" },
                  { id: "c6", elevation: 200, rx: 18, ry: 12, cx: 226, cy: 138, label: "200m (Summit)", isIndexContour: true },
                ]);
                toast.success("Contour map restored to standard benchmark.");
              }}
              className="h-8 text-xs border-slate-700 bg-slate-900 text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          </div>
        </div>

        {/* Studio Viewport (Split or Full) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Panel A: 2D Contour Map Canvas */}
          {(viewMode === "split" || viewMode === "2d-map") && (
            <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col items-center overflow-hidden">
              <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1 px-1">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <Layers className="h-3.5 w-3.5" />
                  Topographical Map (1:25,000)
                </span>
                <span>Contour Interval: 20m</span>
              </div>

              {/* Map SVG */}
              <svg viewBox="0 0 380 270" className="w-full h-64 border border-emerald-950/80 rounded-lg bg-[#0a1813]">
                {/* Cartographic grid */}
                <defs>
                  <pattern id="gridTopo" width="30" height="30" patternUnits="userSpaceOnUse">
                    <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(16, 185, 129, 0.12)" strokeWidth="0.8" />
                  </pattern>
                </defs>
                <rect width="380" height="270" fill="url(#gridTopo)" />

                {/* Lake / Drainage river valley */}
                <path
                  d="M 10 30 Q 80 50, 70 120 T 40 250"
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="5"
                  opacity="0.75"
                />
                <text x="35" y="100" fill="#38bdf8" fontSize="8" fontFamily="monospace">
                  River Volta Basin
                </text>

                {/* Concentric Topo Contour Rings */}
                {contourRings.map((ring) => {
                  const isSelected = ring.id === activeRingId;
                  return (
                    <g
                      key={ring.id}
                      onClick={() => {
                        setActiveRingId(ring.id);
                        toast.info(`Selected ${ring.label} contour elevation ring.`);
                      }}
                      className="cursor-pointer"
                    >
                      <ellipse
                        cx={ring.cx}
                        cy={ring.cy}
                        rx={ring.rx}
                        ry={ring.ry}
                        fill={ring.isIndexContour ? "rgba(16, 185, 129, 0.12)" : "none"}
                        stroke={isSelected ? "#34d399" : ring.isIndexContour ? "#10b981" : "#059669"}
                        strokeWidth={isSelected ? 3 : ring.isIndexContour ? 2 : 1.2}
                        className="transition-all hover:stroke-emerald-300"
                      />
                      {/* Elevation tag label on the contour line */}
                      <rect
                        x={ring.cx + ring.rx - 16}
                        y={ring.cy - 7}
                        width="30"
                        height="13"
                        rx="3"
                        fill="#064e3b"
                        stroke="#059669"
                        strokeWidth="0.8"
                      />
                      <text
                        x={ring.cx + ring.rx - 1}
                        y={ring.cy + 3}
                        fill="#a7f3d0"
                        fontSize="8"
                        fontWeight="bold"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {ring.elevation}m
                      </text>
                    </g>
                  );
                })}

                {/* Survey Sight Line (Theodolite Station to Peak Trig Point) */}
                <line
                  x1={theodoliteStation.x}
                  y1={theodoliteStation.y}
                  x2={targetCheckpoint.x}
                  y2={targetCheckpoint.y}
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                  strokeDasharray="4,4"
                />

                {/* Theodolite Benchmark Station Marker */}
                <g transform={`translate(${theodoliteStation.x}, ${theodoliteStation.y})`}>
                  <circle r="7" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />
                  <circle r="2" fill="#fff" />
                  <text x="10" y="4" fill="#fbbf24" fontSize="8" fontFamily="monospace" fontWeight="bold">
                    BM-01
                  </text>
                </g>

                {/* Trig Beacon Summit Marker */}
                <g transform={`translate(${targetCheckpoint.x}, ${targetCheckpoint.y})`}>
                  <polygon points="0,-8 7,5 -7,5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.5" />
                  <text x="9" y="-2" fill="#f87171" fontSize="8" fontFamily="monospace" fontWeight="bold">
                    ▲ 200m Trig
                  </text>
                </g>

                {/* Map Compass Rose */}
                <g transform="translate(340, 40)">
                  <circle r="18" fill="rgba(15, 23, 42, 0.85)" stroke="#10b981" strokeWidth="1" />
                  <path d="M 0 -14 L 4 0 L 0 4 L -4 0 Z" fill="#ef4444" />
                  <path d="M 0 14 L 4 0 L 0 4 L -4 0 Z" fill="#94a3b8" />
                  <text x="0" y="-17" fill="#ef4444" fontSize="8" fontWeight="bold" textAnchor="middle">
                    N
                  </text>
                </g>
              </svg>

              <span className="text-[10px] font-mono text-slate-400 mt-1">
                Notice: Steep eastern cliff (lines close together); gentle western slope (lines spaced).
              </span>
            </div>
          )}

          {/* Panel B: 3D Isometric Elevation Relief Model (Inspired by image 5 middle-right) */}
          {(viewMode === "split" || viewMode === "3d-terrain") && (
            <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col items-center justify-between overflow-hidden">
              <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1 px-1">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <Mountain className="h-3.5 w-3.5" />
                  3D Isometric Terrain Relief
                </span>
                <span className="text-amber-400">Elevation: 100m → 200m</span>
              </div>

              {/* 3D Isometric SVG Mountain Wireframe Mesh */}
              <svg viewBox="0 0 340 230" className="w-full h-56">
                <defs>
                  <linearGradient id="terrainGrad" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="#064e3b" />
                    <stop offset="45%" stopColor="#047857" />
                    <stop offset="75%" stopColor="#b45309" />
                    <stop offset="100%" stopColor="#f8fafc" />
                  </linearGradient>
                </defs>

                {/* Isometric base grid plane */}
                <g transform="translate(170, 185) scale(1, 0.48) rotate(-45)">
                  <rect x="-110" y="-110" width="220" height="220" fill="none" stroke="#1e293b" strokeWidth="1.5" />
                  <line x1="-110" y1="0" x2="110" y2="0" stroke="#1e293b" strokeWidth="1" />
                  <line x1="0" y1="-110" x2="0" y2="110" stroke="#1e293b" strokeWidth="1" />
                </g>

                {/* Stacked 3D Elevation Terraces based on contour rings */}
                {contourRings.map((ring, idx) => {
                  const yOffset = 180 - idx * 22; // higher elevation rises upwards in 3D
                  const isSummit = idx === contourRings.length - 1;
                  return (
                    <g key={`3d-${ring.id}`} className="transition-all duration-500">
                      <ellipse
                        cx={ring.cx - 20}
                        cy={yOffset}
                        rx={ring.rx * 0.82}
                        ry={ring.ry * 0.52}
                        fill={isSummit ? "#f1f5f9" : "url(#terrainGrad)"}
                        fillOpacity={0.65 + idx * 0.06}
                        stroke="#34d399"
                        strokeWidth={ring.isIndexContour ? 1.8 : 0.9}
                      />
                      {ring.isIndexContour && (
                        <text
                          x={ring.cx - 20 + ring.rx * 0.82 + 5}
                          y={yOffset + 3}
                          fill="#6ee7b7"
                          fontSize="8"
                          fontFamily="monospace"
                        >
                          {ring.elevation}m
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Summit Flagpole */}
                <line x1="206" y1="70" x2="206" y2="40" stroke="#f59e0b" strokeWidth="2" />
                <polygon points="206,40 220,46 206,52" fill="#ef4444" />
              </svg>

              {/* Cross-section Elevation Profile bar */}
              <div className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 mt-2">
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                  <span>Profile Line: BM-01 → Trig Summit</span>
                  <span className="text-emerald-400">Gradient: 1:{Math.round(1 / Number(slopeGradient))}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-6 flex-1 bg-slate-950 border border-slate-800 rounded flex items-end px-2 py-0.5">
                    <div className="w-full h-full flex items-end">
                      <div className="w-1/3 h-[30%] bg-emerald-600 rounded-sm" title="Gentle plain" />
                      <div className="w-1/3 h-[65%] bg-emerald-500 rounded-sm" title="Intermediate ridge" />
                      <div className="w-1/3 h-full bg-amber-500 rounded-sm" title="Steep summit slope" />
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-white shrink-0">
                    ΔH: 100m
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Surveying Telemetry Bar (Theodolite & GPS Rover) */}
        <div className="mt-4 bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-800/50 text-emerald-400">
              <Navigation className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-mono font-bold text-white">
                  Azimuth {azimuthBearing}° NNE
                </span>
                <Badge variant="outline" className="text-[10px] border-emerald-600 text-emerald-400">
                  RTK Fixed (±2cm)
                </Badge>
              </div>
              <p className="text-xs text-slate-400">Optical Theodolite Transit • Geodetic Bearing</p>
            </div>
          </div>

          <div className="flex gap-4 text-xs font-mono text-slate-300">
            <span className="bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
              Traverse Distance: <span className="text-emerald-400 font-bold">{horizontalDist} m</span>
            </span>
            <span className="bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
              Vertical Climb: <span className="text-emerald-400 font-bold">{verticalInterval} m</span>
            </span>
          </div>
        </div>
      </div>

      {/* Right Sidebar: Cartographic Drafting & Theodolite Controls */}
      <div className="w-full lg:w-80 flex flex-col gap-4">
        {/* Scenario Objective */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center gap-2 text-emerald-400 mb-2">
            <Mountain className="h-4 w-4" />
            <h4 className="text-sm font-semibold">Surveying Directive</h4>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-3">
            {scenario.objective}
          </p>
          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Field Steps:</span>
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

        {/* Selected Contour Ring Fine-Tuning */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Contour Line Modifier
            </h4>
            <Badge className="bg-emerald-950 text-emerald-300 border-emerald-700">
              Ring {activeRing.elevation}m
            </Badge>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs font-mono text-slate-300">
              <span>Radius (Width)</span>
              <span>{activeRing.rx}px</span>
            </div>
            <Slider
              value={[activeRing.rx]}
              min={15}
              max={150}
              step={2}
              onValueChange={(val) => handleUpdateRadius(val[0])}
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs font-mono text-slate-300">
              <span>X Position Center</span>
              <span>{activeRing.cx}px</span>
            </div>
            <Slider
              value={[activeRing.cx]}
              min={150}
              max={260}
              step={2}
              onValueChange={(val) => handleUpdateCenter("x", val[0])}
            />
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-2">
            <span className="text-[10px] font-mono uppercase text-slate-400">Theodolite Azimuth Alignment:</span>
            <Slider
              value={[azimuthBearing]}
              min={0}
              max={360}
              step={5}
              onValueChange={(v) => setAzimuthBearing(v[0])}
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>0° (North)</span>
              <span className="text-emerald-400 font-bold">{azimuthBearing}°</span>
              <span>360°</span>
            </div>
          </div>
        </div>

        {/* Competencies */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Practical Skills Certified:</span>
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
