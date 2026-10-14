import React, { useState, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Ruler,
  Compass,
  Square,
  Triangle,
  RotateCcw,
  Box,
  CheckCircle2,
  Maximize2,
  Layers,
  Calculator,
  Grid,
} from "lucide-react";
import type { PracticalScenario } from "@/lib/adesua-studio/adesuaStudioData";

interface MathGeometryStudioProps {
  scenario: PracticalScenario;
}

interface Point {
  x: number;
  y: number;
  label: string;
}

export function MathGeometryStudio({ scenario }: MathGeometryStudioProps) {
  const [activeTab, setActiveTab] = useState<"2d-geometry" | "3d-solids">("2d-geometry");
  const [shapeMode, setShapeMode] = useState<"quad" | "triangle">("quad");

  // Grid coordinates for vertices
  // Quad vertices A(3,1), B(5,1), C(5,3), D(3,3) -> 2x2 square
  const [quadPoints, setQuadPoints] = useState<Point[]>([
    { x: 3, y: 1, label: "A" },
    { x: 5, y: 1, label: "B" },
    { x: 5, y: 3, label: "C" },
    { x: 3, y: 3, label: "D" },
  ]);

  // Triangle vertices A(2,1), B(6,1), C(6,4) -> 3-4-5 right triangle
  const [triPoints, setTriPoints] = useState<Point[]>([
    { x: 2, y: 1, label: "A" },
    { x: 6, y: 1, label: "B" },
    { x: 6, y: 4, label: "C" },
  ]);

  const [selectedTool, setSelectedTool] = useState<"select" | "angle" | "distance" | "area">("angle");
  const [activeVertex, setActiveVertex] = useState<number | null>(null);

  // 3D Solid parameters
  const [solidType, setSolidType] = useState<"cube" | "cylinder" | "cone">("cube");
  const [solidRadius, setSolidRadius] = useState(3);
  const [solidHeight, setSolidHeight] = useState(4);

  // Coordinate grid mapping constants
  // Grid range: X: 0 to 8, Y: 0 to 6
  const gridWidth = 440;
  const gridHeight = 360;
  const padding = 40;
  const xMin = -1;
  const xMax = 8;
  const yMin = -1;
  const yMax = 6;

  const toSvgX = (x: number) => padding + ((x - xMin) / (xMax - xMin)) * (gridWidth - 2 * padding);
  const toSvgY = (y: number) => gridHeight - padding - ((y - yMin) / (yMax - yMin)) * (gridHeight - 2 * padding);

  const toMathX = (svgX: number) => {
    const raw = xMin + ((svgX - padding) / (gridWidth - 2 * padding)) * (xMax - xMin);
    return Math.round(Math.max(xMin, Math.min(xMax, raw)));
  };

  const toMathY = (svgY: number) => {
    const raw = yMin + ((gridHeight - padding - svgY) / (gridHeight - 2 * padding)) * (yMax - yMin);
    return Math.round(Math.max(yMin, Math.min(yMax, raw)));
  };

  const svgRef = useRef<SVGSVGElement>(null);

  const handlePointerDown = (index: number) => {
    setActiveVertex(index);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activeVertex === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = e.clientX - rect.left;
    const svgY = e.clientY - rect.top;

    const mathX = toMathX(svgX);
    const mathY = toMathY(svgY);

    if (shapeMode === "quad") {
      setQuadPoints((pts) =>
        pts.map((p, idx) => (idx === activeVertex ? { ...p, x: mathX, y: mathY } : p))
      );
    } else {
      setTriPoints((pts) =>
        pts.map((p, idx) => (idx === activeVertex ? { ...p, x: mathX, y: mathY } : p))
      );
    }
  };

  const handlePointerUp = () => {
    setActiveVertex(null);
  };

  // Calculations for Quad
  const currentPoints = shapeMode === "quad" ? quadPoints : triPoints;

  // Segment lengths
  const segmentLengths = useMemo(() => {
    const lengths: { from: string; to: string; length: number }[] = [];
    for (let i = 0; i < currentPoints.length; i++) {
      const p1 = currentPoints[i];
      const p2 = currentPoints[(i + 1) % currentPoints.length];
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      lengths.push({ from: p1.label, to: p2.label, length: parseFloat(dist.toFixed(2)) });
    }
    return lengths;
  }, [currentPoints]);

  // Polygon Area calculation using Shoelace Formula
  const polygonArea = useMemo(() => {
    let sum1 = 0;
    let sum2 = 0;
    for (let i = 0; i < currentPoints.length; i++) {
      const next = (i + 1) % currentPoints.length;
      sum1 += currentPoints[i].x * currentPoints[next].y;
      sum2 += currentPoints[i].y * currentPoints[next].x;
    }
    return Math.abs((sum1 - sum2) / 2);
  }, [currentPoints]);

  // Check if quadrilateral is orthogonal rectangle/square
  const isRightAngled = useMemo(() => {
    if (shapeMode === "triangle") {
      // Check Pythagorean theorem for 3-4-5
      const a = segmentLengths[0]?.length || 0;
      const b = segmentLengths[1]?.length || 0;
      const c = segmentLengths[2]?.length || 0;
      const sides = [a, b, c].sort((x, y) => x - y);
      return Math.abs(sides[0] ** 2 + sides[1] ** 2 - sides[2] ** 2) < 0.1;
    }
    // Quad orthogonal check
    const [pA, pB, pC, pD] = quadPoints;
    const vAB = { x: pB.x - pA.x, y: pB.y - pA.y };
    const vBC = { x: pC.x - pB.x, y: pC.y - pB.y };
    const dot = vAB.x * vBC.x + vAB.y * vBC.y;
    return Math.abs(dot) === 0;
  }, [shapeMode, quadPoints, segmentLengths]);

  return (
    <div className="flex flex-col lg:flex-row gap-5 w-full">
      {/* Center Studio Workbench: Interactive Cartesian Coordinate Grid (Inspired by GeoGebra reference) */}
      <div className="flex-1 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col justify-between">
        {/* Header HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-blue-500 animate-pulse shadow-[0_0_10px_#3b82f6]" />
            <h3 className="font-mono text-sm tracking-wide text-blue-300 uppercase">
              Cartesian Coordinate Engine • Dynamic Math Studio
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-auto">
              <TabsList className="bg-slate-800/90 border border-slate-700 h-8">
                <TabsTrigger value="2d-geometry" className="text-xs h-7 data-[state=active]:bg-blue-600">
                  <Grid className="h-3.5 w-3.5 mr-1" />
                  2D Plane
                </TabsTrigger>
                <TabsTrigger value="3d-solids" className="text-xs h-7 data-[state=active]:bg-blue-600">
                  <Box className="h-3.5 w-3.5 mr-1" />
                  3D Projection
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setQuadPoints([
                  { x: 3, y: 1, label: "A" },
                  { x: 5, y: 1, label: "B" },
                  { x: 5, y: 3, label: "C" },
                  { x: 3, y: 3, label: "D" },
                ]);
                setTriPoints([
                  { x: 2, y: 1, label: "A" },
                  { x: 6, y: 1, label: "B" },
                  { x: 6, y: 4, label: "C" },
                ]);
                toast.success("Grid reset to default coordinates.");
              }}
              className="h-8 text-xs border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          </div>
        </div>

        {activeTab === "2d-geometry" ? (
          <div className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col items-center p-3 select-none">
            {/* SVG Interactive Canvas */}
            <svg
              ref={svgRef}
              viewBox={`0 0 ${gridWidth} ${gridHeight}`}
              className="w-full max-w-[540px] h-[360px] cursor-crosshair touch-none"
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
            >
              {/* Grid Lines */}
              {Array.from({ length: xMax - xMin + 1 }, (_, i) => xMin + i).map((x) => (
                <line
                  key={`gx-${x}`}
                  x1={toSvgX(x)}
                  y1={toSvgY(yMin)}
                  x2={toSvgX(x)}
                  y2={toSvgY(yMax)}
                  stroke={x === 0 ? "#64748b" : "#1e293b"}
                  strokeWidth={x === 0 ? 1.5 : 0.8}
                  strokeDasharray={x === 0 ? "none" : "2,2"}
                />
              ))}

              {Array.from({ length: yMax - yMin + 1 }, (_, i) => yMin + i).map((y) => (
                <line
                  key={`gy-${y}`}
                  x1={toSvgX(xMin)}
                  y1={toSvgY(y)}
                  x2={toSvgX(xMax)}
                  y2={toSvgY(y)}
                  stroke={y === 0 ? "#64748b" : "#1e293b"}
                  strokeWidth={y === 0 ? 1.5 : 0.8}
                  strokeDasharray={y === 0 ? "none" : "2,2"}
                />
              ))}

              {/* Axes tick numbers */}
              {Array.from({ length: xMax - xMin + 1 }, (_, i) => xMin + i).map((x) => (
                <text
                  key={`tx-${x}`}
                  x={toSvgX(x)}
                  y={toSvgY(0) + 14}
                  fill="#94a3b8"
                  fontSize="10"
                  textAnchor="middle"
                  fontFamily="monospace"
                >
                  {x}
                </text>
              ))}

              {Array.from({ length: yMax - yMin + 1 }, (_, i) => yMin + i).map((y) => (
                y !== 0 && (
                  <text
                    key={`ty-${y}`}
                    x={toSvgX(0) - 8}
                    y={toSvgY(y) + 3}
                    fill="#94a3b8"
                    fontSize="10"
                    textAnchor="end"
                    fontFamily="monospace"
                  >
                    {y}
                  </text>
                )
              ))}

              {/* Polygon Shape Fill */}
              <polygon
                points={currentPoints.map((p) => `${toSvgX(p.x)},${toSvgY(p.y)}`).join(" ")}
                fill="rgba(59, 130, 246, 0.15)"
                stroke="#3b82f6"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />

              {/* Right angle marker tags if orthogonal (as in Image 2) */}
              {isRightAngled && (
                currentPoints.map((p, idx) => {
                  const x = toSvgX(p.x);
                  const y = toSvgY(p.y);
                  return (
                    <g key={`ra-${idx}`}>
                      <rect
                        x={p.x >= 4 ? x - 14 : x}
                        y={p.y >= 2 ? y : y - 14}
                        width="14"
                        height="14"
                        fill="rgba(148, 163, 184, 0.2)"
                        stroke="#94a3b8"
                        strokeWidth="1"
                      />
                      <text
                        x={p.x >= 4 ? x - 7 : x + 7}
                        y={p.y >= 2 ? y + 10 : y - 4}
                        fill="#38bdf8"
                        fontSize="8"
                        textAnchor="middle"
                        fontFamily="monospace"
                      >
                        90°
                      </text>
                    </g>
                  );
                })
              )}

              {/* Draggable Vertex Points A, B, C, D */}
              {currentPoints.map((pt, idx) => {
                const cx = toSvgX(pt.x);
                const cy = toSvgY(pt.y);
                const isSelected = activeVertex === idx;

                return (
                  <g
                    key={pt.label}
                    onPointerDown={() => handlePointerDown(idx)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 9 : 7}
                      fill="#2563eb"
                      stroke="#93c5fd"
                      strokeWidth="2"
                      className="transition-all hover:scale-125"
                    />
                    <text
                      x={cx + 10}
                      y={cy - 10}
                      fill="#60a5fa"
                      fontSize="12"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      {pt.label}({pt.x}, {pt.y})
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Hint message under canvas */}
            <span className="text-[11px] font-mono text-slate-400 mt-2">
              💡 Click and drag any blue vertex handle to reposition coordinates in real-time.
            </span>
          </div>
        ) : (
          /* 3D Geometric Solid Isometric Projection View (Inspired by reference Image 5 top-right) */
          <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-6 flex flex-col items-center justify-center min-h-[360px]">
            <div className="flex gap-2 mb-6">
              <Button
                size="sm"
                variant={solidType === "cube" ? "default" : "outline"}
                onClick={() => setSolidType("cube")}
                className="text-xs"
              >
                Prism / Cube
              </Button>
              <Button
                size="sm"
                variant={solidType === "cylinder" ? "default" : "outline"}
                onClick={() => setSolidType("cylinder")}
                className="text-xs"
              >
                Cylinder
              </Button>
              <Button
                size="sm"
                variant={solidType === "cone" ? "default" : "outline"}
                onClick={() => setSolidType("cone")}
                className="text-xs"
              >
                Cone
              </Button>
            </div>

            {/* SVG 3D Isometric Projection */}
            <svg viewBox="0 0 300 200" className="w-64 h-48">
              {solidType === "cube" && (
                <g transform="translate(150, 100)">
                  {/* Isometric Cube Faces */}
                  <polygon points="0,-40 50,-15 0,10 -50,-15" fill="#3b82f6" opacity="0.4" stroke="#60a5fa" strokeWidth="2" />
                  <polygon points="-50,-15 0,10 0,60 -50,35" fill="#1d4ed8" opacity="0.6" stroke="#60a5fa" strokeWidth="2" />
                  <polygon points="0,10 50,-15 50,35 0,60" fill="#2563eb" opacity="0.8" stroke="#60a5fa" strokeWidth="2" />
                </g>
              )}

              {solidType === "cylinder" && (
                <g transform="translate(150, 100)">
                  <ellipse cx="0" cy="40" rx="45" ry="18" fill="#1d4ed8" opacity="0.6" stroke="#60a5fa" strokeWidth="2" />
                  <rect x="-45" y="-30" width="90" height="70" fill="#2563eb" opacity="0.5" />
                  <line x1="-45" y1="-30" x2="-45" y2="40" stroke="#60a5fa" strokeWidth="2" />
                  <line x1="45" y1="-30" x2="45" y2="40" stroke="#60a5fa" strokeWidth="2" />
                  <ellipse cx="0" cy="-30" rx="45" ry="18" fill="#60a5fa" opacity="0.7" stroke="#93c5fd" strokeWidth="2" />
                </g>
              )}

              {solidType === "cone" && (
                <g transform="translate(150, 110)">
                  <ellipse cx="0" cy="35" rx="50" ry="20" fill="#1d4ed8" opacity="0.6" stroke="#60a5fa" strokeWidth="2" />
                  <polygon points="0,-60 -50,35 50,35" fill="#2563eb" opacity="0.5" stroke="#60a5fa" strokeWidth="2" />
                </g>
              )}
            </svg>

            {/* 3D Formula Computation */}
            <div className="w-full max-w-sm mt-3 bg-slate-900 border border-slate-800 rounded-lg p-3 text-center">
              <span className="text-xs font-mono text-slate-400">Calculated Volume:</span>
              <div className="text-xl font-mono font-bold text-blue-400 mt-1">
                {solidType === "cube" && `V = s³ = ${(solidHeight ** 3).toFixed(1)} units³`}
                {solidType === "cylinder" && `V = π·r²·h = ${(Math.PI * solidRadius ** 2 * solidHeight).toFixed(1)} units³`}
                {solidType === "cone" && `V = ⅓·π·r²·h = ${((1 / 3) * Math.PI * solidRadius ** 2 * solidHeight).toFixed(1)} units³`}
              </div>
            </div>
          </div>
        )}

        {/* Live Metrics Telemetry Panel */}
        <div className="mt-4 bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-950/60 border border-blue-800/50 text-blue-400">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-mono font-bold text-white">
                  Area: {polygonArea.toFixed(1)} units²
                </span>
                <Badge variant="outline" className={`text-[10px] ${isRightAngled ? "border-emerald-500 text-emerald-400" : "border-slate-700 text-slate-400"}`}>
                  {isRightAngled ? "Right-Angled (90°) ✓" : "Oblique Angles"}
                </Badge>
              </div>
              <p className="text-xs text-slate-400">Shoelace Determinant • Analytical Computation</p>
            </div>
          </div>

          <div className="flex gap-4 text-xs font-mono text-slate-300">
            {segmentLengths.map((s, idx) => (
              <span key={idx} className="bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
                |{s.from}{s.to}| = <span className="text-blue-400 font-bold">{s.length}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right Sidebar: Geometric Toolbox (Inspired by GeoGebra sidebar in Image 2) */}
      <div className="w-full lg:w-80 flex flex-col gap-4">
        {/* Scenario Objective Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center gap-2 text-blue-400 mb-2">
            <Square className="h-4 w-4" />
            <h4 className="text-sm font-semibold">Geometric Mission</h4>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-3">
            {scenario.objective}
          </p>
          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Steps:</span>
            {scenario.instructions.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                <span className="h-4 w-4 rounded-full bg-blue-950 text-blue-300 border border-blue-800 flex items-center justify-center text-[10px] shrink-0 font-mono mt-0.5">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tools Palette (Inspired by Image 2 left tool panel) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-2">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
            Construct & Measure Tools
          </h4>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={shapeMode === "quad" ? "default" : "outline"}
              onClick={() => setShapeMode("quad")}
              className="text-xs justify-start"
            >
              <Square className="h-4 w-4 mr-1.5" />
              Quadrilateral
            </Button>
            <Button
              variant={shapeMode === "triangle" ? "default" : "outline"}
              onClick={() => setShapeMode("triangle")}
              className="text-xs justify-start"
            >
              <Triangle className="h-4 w-4 mr-1.5" />
              Triangle
            </Button>
          </div>

          <Button
            variant="outline"
            onClick={() => {
              setSelectedTool("angle");
              toast.info("Angle inspection active: 90° right angles identified on orthogonal corners.");
            }}
            className={`w-full justify-start text-xs border-blue-800/60 ${selectedTool === "angle" ? "bg-blue-950/60 text-blue-300" : "text-slate-300"}`}
          >
            <Compass className="h-4 w-4 mr-2 text-blue-400" />
            Angle Inspector (Protractor)
          </Button>

          <Button
            variant="outline"
            onClick={() => {
              setSelectedTool("distance");
              toast.info("Distance rule active: verifying segment magnitudes.");
            }}
            className={`w-full justify-start text-xs border-blue-800/60 ${selectedTool === "distance" ? "bg-blue-950/60 text-blue-300" : "text-slate-300"}`}
          >
            <Ruler className="h-4 w-4 mr-2 text-blue-400" />
            Distance / Length Verifier
          </Button>

          <div className="pt-2 border-t border-slate-800">
            <span className="text-[10px] font-mono uppercase text-slate-400">Preset Quick-Align:</span>
            <div className="flex gap-2 mt-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setQuadPoints([
                    { x: 2, y: 1, label: "A" },
                    { x: 6, y: 1, label: "B" },
                    { x: 6, y: 3, label: "C" },
                    { x: 2, y: 3, label: "D" },
                  ]);
                  toast.success("Aligned to 4×2 Rectangle (Area: 8 units²)");
                }}
                className="text-[11px] h-7 flex-1 border-slate-700"
              >
                Rectangle 4×2
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setTriPoints([
                    { x: 1, y: 1, label: "A" },
                    { x: 5, y: 1, label: "B" },
                    { x: 5, y: 4, label: "C" },
                  ]);
                  toast.success("Aligned to Pythagorean 3-4-5 Triangle");
                }}
                className="text-[11px] h-7 flex-1 border-slate-700"
              >
                Triangle 3-4-5
              </Button>
            </div>
          </div>
        </div>

        {/* Competencies */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Mastery Acquired:</span>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {scenario.skillsGained.map((skill, i) => (
              <Badge key={i} variant="secondary" className="text-[10px] bg-slate-800 text-blue-300 border border-blue-800/40">
                <CheckCircle2 className="h-3 w-3 mr-1 text-blue-400" />
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
