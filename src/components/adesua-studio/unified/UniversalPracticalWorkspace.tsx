import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  Sparkles,
  RotateCcw,
  Play,
  Pause,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Download,
  Printer,
  FileText,
  Sliders,
  Layers,
  Wrench,
  Check,
  Compass,
  Activity,
  Box,
  Cpu,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  ChevronDown,
  FileImage,
} from "lucide-react";
import {
  DipaPracticalSolution,
  InteractivePartItem,
  InteractiveSlotItem,
} from "@/lib/adesua-studio/dipaPracticalEngine";
import {
  exportPracticalResultAsImage,
  exportPracticalResultAsPdf,
} from "@/lib/adesua-studio/practicalExport";
import { HardwareAssemblyWorkbench } from "./HardwareAssemblyWorkbench";
import { CodingTerminalStudio } from "./CodingTerminalStudio";

interface UniversalPracticalWorkspaceProps {
  solution: DipaPracticalSolution;
  onPartsChange?: (parts: InteractivePartItem[]) => void;
  onSelectPart?: (part: InteractivePartItem | null) => void;
  selectedPartId?: string | null;
  onVerify?: () => void;
  isLightMode?: boolean;
}

export const UniversalPracticalWorkspace: React.FC<UniversalPracticalWorkspaceProps> = ({
  solution,
  onPartsChange,
  onSelectPart,
  selectedPartId,
  isLightMode = false,
}) => {
  // Disassembly & Reconstruction state
  const [isDisassembled, setIsDisassembled] = useState(false);
  const [currentParts, setCurrentParts] = useState<InteractivePartItem[]>(solution.parts || []);
  const [showLabels, setShowLabels] = useState(true);
  const [validationResult, setValidationResult] = useState<{ success: boolean; message: string } | null>(null);

  // Chemistry specific state
  const [titrationDrops, setTitrationDrops] = useState(25);
  const [valveOpen, setValveOpen] = useState(false);

  // Site plan building position
  const [buildingPos, setBuildingPos] = useState({ x: 250, y: 100 });

  // Sync parts when solution changes
  useEffect(() => {
    setCurrentParts(solution.parts || []);
    setIsDisassembled(false);
    setValidationResult(null);
    setTitrationDrops(25);
    setValveOpen(false);
    setBuildingPos({ x: 250, y: 100 });
  }, [solution.query, solution.taskType]);

  // Handle disassembly toggle
  const handleToggleDisassemble = () => {
    if (!isDisassembled) {
      // Disassemble: detach all parts into inventory tray
      const disassembled = currentParts.map((p) => ({ ...p, currentSlotId: null }));
      setCurrentParts(disassembled);
      setIsDisassembled(true);
      setValidationResult(null);
      onPartsChange?.(disassembled);
      toast.info("Practical disassembled! Manually drag or click parts into their target positions.");
    } else {
      // Reassemble automatically
      const assembled = currentParts.map((p) => ({ ...p, currentSlotId: p.correctSlotId }));
      setCurrentParts(assembled);
      setIsDisassembled(false);
      setValidationResult({ success: true, message: "System reassembled to standard reference specification." });
      onPartsChange?.(assembled);
      toast.success("Practical reassembled to nominal baseline.");
    }
  };

  // Reset to original solution
  const handleReset = () => {
    setCurrentParts(solution.parts || []);
    setIsDisassembled(false);
    setValidationResult(null);
    setTitrationDrops(25);
    setValveOpen(false);
    setBuildingPos({ x: 250, y: 100 });
    onPartsChange?.(solution.parts || []);
    toast.info("Practical reset to initial state.");
  };

  // Manual slotting action: slot a part into a designated slot
  const handleSlotPart = (partId: string, slotId: string) => {
    const updated = currentParts.map((p) => {
      if (p.id === partId) return { ...p, currentSlotId: slotId };
      // If another part was in this slot, remove it
      if (p.currentSlotId === slotId && p.id !== partId) return { ...p, currentSlotId: null };
      return p;
    });
    setCurrentParts(updated);
    onPartsChange?.(updated);

    // Check if correct
    const targetPart = updated.find((p) => p.id === partId);
    if (targetPart && targetPart.correctSlotId === slotId) {
      toast.success(`${targetPart.name} correctly placed!`);
    } else {
      toast.warning(`${targetPart?.name || "Part"} placed in non-standard position.`);
    }
  };

  // Check / Verify result
  const handleVerify = () => {
    if (solution.taskType === "pie_chart") {
      const correctCount = currentParts.filter((p) => p.currentSlotId === p.correctSlotId).length;
      if (correctCount === currentParts.length) {
        setValidationResult({ success: true, message: "All 4 economic sectors placed accurately! Complete 360° distribution confirmed." });
        toast.success("Pie Chart verification successful!");
      } else {
        setValidationResult({ success: false, message: `${correctCount}/${currentParts.length} sectors placed correctly. Check angular sequence.` });
        toast.error("Reconstruction incomplete. Review sector slots.");
      }
    } else if (solution.taskType === "bearing") {
      const correctCount = currentParts.filter((p) => p.currentSlotId === p.correctSlotId).length;
      if (correctCount === currentParts.length) {
        setValidationResult({ success: true, message: `Azimuth ray and Station B calibrated accurately at ${solution.labeledVisual.keyParameters[0]?.value}.` });
        toast.success("Bearing vector alignment verified!");
      } else {
        setValidationResult({ success: false, message: "Displacement vector or waypoint misplaced from azimuth baseline." });
        toast.error("Azimuth misalignment detected.");
      }
    } else if (solution.taskType === "chemistry_titration") {
      if (titrationDrops >= 24 && titrationDrops <= 26) {
        setValidationResult({ success: true, message: `Equivalence point achieved at exactly V = ${titrationDrops}.0 mL (pH 7.0 Neutral).` });
        toast.success("Titration equivalence verified!");
      } else {
        setValidationResult({ success: false, message: `Titrant dispensed: ${titrationDrops}.0 mL. Target equivalence is 25.0 mL (pH 7.0).` });
        toast.warning("Neutralization incomplete or overshot.");
      }
    } else if (solution.taskType === "building_site_plan") {
      const isCompliant = buildingPos.x >= 180 && buildingPos.x <= 320 && buildingPos.y >= 70 && buildingPos.y <= 130;
      if (isCompliant) {
        setValidationResult({ success: true, message: "Site Plan verified: 3.0m statutory setbacks fully observed on all plot boundaries." });
        toast.success("Statutory setbacks verified!");
      } else {
        setValidationResult({ success: false, message: "Setback violation: Building footprint breaches mandatory 3.0m statutory boundary perimeter!" });
        toast.error("Zoning setback violation!");
      }
    } else {
      const correctCount = currentParts.filter((p) => p.currentSlotId === p.correctSlotId).length;
      if (correctCount === currentParts.length) {
        setValidationResult({ success: true, message: "All components and stages validated successfully against educational standard." });
        toast.success("Practical task verified successfully!");
      } else {
        setValidationResult({ success: false, message: `${correctCount}/${currentParts.length} components positioned correctly.` });
        toast.warning("Practical verification requires adjustments.");
      }
    }
  };

  // Export handlers
  const handleExportPng = async () => {
    toast.info("Generating crisp practical result PNG (cropped to result bounds)...");
    const ok = await exportPracticalResultAsImage({
      elementId: "practical-result-viewport",
      title: solution.labeledVisual.title,
      discipline: solution.matchedDiscipline,
      level: solution.educationalStageNote.split(":")[0],
    });
    if (ok) toast.success("Result image exported successfully!");
    else toast.error("Failed to export result image.");
  };

  const handleExportPdf = () => {
    toast.info("Preparing result-only examination PDF worksheet...");
    const ok = exportPracticalResultAsPdf({
      elementId: "practical-result-viewport",
      title: solution.labeledVisual.title,
      discipline: solution.matchedDiscipline,
      level: solution.educationalStageNote.split(":")[0],
    });
    if (ok) toast.success("Print dialog opened for PDF export.");
    else toast.error("Failed to prepare PDF export.");
  };

  // Render specific practical visual based on taskType
  const renderPracticalCanvas = () => {
    // If hardware assembly is requested
    if (solution.taskType === "hardware_assembly") {
      return (
        <div className="w-full h-full min-h-[520px]">
          <HardwareAssemblyWorkbench />
        </div>
      );
    }

    // If coding REPL is requested
    if (solution.taskType === "coding") {
      return (
        <div className="w-full h-full min-h-[520px]">
          <CodingTerminalStudio />
        </div>
      );
    }

    // Visual SVG & Interactive Canvas
    return (
      <div
        id="practical-result-viewport"
        className="w-full h-full min-h-[460px] flex items-center justify-center p-4 relative select-none"
      >
        <svg
          className="w-full max-w-4xl h-auto max-h-[520px] filter drop-shadow-md"
          viewBox="0 0 500 240"
        >
          {/* Subtle grid pattern background */}
          <defs>
            <pattern id="gridPat" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1E2330" strokeWidth="0.7" />
            </pattern>
            {/* Gradients */}
            <radialGradient id="pieGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#0B0E14" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="100%" height="100%" fill="url(#gridPat)" />

          {/* 1. PIE CHART PRACTICAL */}
          {solution.taskType === "pie_chart" && (
            <g transform="translate(190, 120)">
              {/* Outer circular guideline */}
              <circle r="85" fill="none" stroke="#334155" strokeWidth="1.5" strokeDasharray="3 3" />

              {/* Disassembled target slot rings */}
              {isDisassembled && (
                <g>
                  {solution.slots.map((s, idx) => {
                    const angles = [
                      { start: 0, end: 126 },
                      { start: 126, end: 216 },
                      { start: 216, end: 288 },
                      { start: 288, end: 360 },
                    ][idx];
                    return (
                      <path
                        key={s.id}
                        d={`M 0 0 L ${85 * Math.cos((angles.start * Math.PI) / 180)} ${85 * Math.sin((angles.start * Math.PI) / 180)} A 85 85 0 0 1 ${85 * Math.cos((angles.end * Math.PI) / 180)} ${85 * Math.sin((angles.end * Math.PI) / 180)} Z`}
                        fill="#1E293B"
                        fillOpacity="0.4"
                        stroke="#64748B"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                        className="cursor-pointer hover:fill-indigo-900/40 transition-all"
                        onClick={() => {
                          if (selectedPartId) handleSlotPart(selectedPartId, s.id);
                        }}
                      />
                    );
                  })}
                </g>
              )}

              {/* Individual Pie Sectors */}
              {currentParts.map((part) => {
                const isPlaced = part.currentSlotId !== null;
                const slotIndex = solution.slots.findIndex((s) => s.id === part.currentSlotId);

                // If disassembled and not placed, don't show inside circle
                if (isDisassembled && !isPlaced) return null;

                // Slice angles based on assigned slot or default
                const sliceConfigs = [
                  { d: "M 0 0 L 85 0 A 85 85 0 0 1 -42.5 73.6 Z", labelX: 42, labelY: 40, offset: isDisassembled ? { x: 12, y: 10 } : { x: 0, y: 0 } },
                  { d: "M 0 0 L -42.5 73.6 A 85 85 0 0 1 -85 0 Z", labelX: -55, labelY: 35, offset: isDisassembled ? { x: -10, y: 12 } : { x: 0, y: 0 } },
                  { d: "M 0 0 L -85 0 A 85 85 0 0 1 -26.2 -80.8 Z", labelX: -50, labelY: -35, offset: isDisassembled ? { x: -12, y: -10 } : { x: 0, y: 0 } },
                  { d: "M 0 0 L -26.2 -80.8 A 85 85 0 0 1 85 0 Z", labelX: 30, labelY: -45, offset: isDisassembled ? { x: 10, y: -12 } : { x: 0, y: 0 } },
                ];

                const cfg = sliceConfigs[slotIndex >= 0 ? slotIndex : 0];

                return (
                  <g
                    key={part.id}
                    transform={`translate(${cfg.offset.x}, ${cfg.offset.y})`}
                    className="cursor-pointer transition-transform duration-300"
                    onClick={() => onSelectPart?.(part)}
                  >
                    <path
                      d={cfg.d}
                      fill={part.color}
                      fillOpacity={selectedPartId === part.id ? 0.95 : 0.8}
                      stroke={selectedPartId === part.id ? "#FFFFFF" : "#0F172A"}
                      strokeWidth={selectedPartId === part.id ? "2.5" : "1.5"}
                    />
                    {showLabels && (
                      <text
                        x={cfg.labelX}
                        y={cfg.labelY}
                        fill="#FFFFFF"
                        fontSize="10"
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        {part.value}
                      </text>
                    )}
                  </g>
                );
              })}

              <circle cx="0" cy="0" r="4" fill="#FFFFFF" />

              {/* Right side Key / Legend */}
              <g transform="translate(140, -60)">
                <text x="0" y="0" fill="#94A3B8" fontSize="10" fontWeight="bold" letterSpacing="1">
                  SECTOR BREAKDOWN:
                </text>
                {currentParts.map((p, idx) => (
                  <g key={p.id} transform={`translate(0, ${18 + idx * 24})`}>
                    <rect width="12" height="12" rx="3" fill={p.color} />
                    <text x="18" y="10" fill="#F1F5F9" fontSize="10" fontWeight="600">
                      {p.name}
                    </text>
                    <text x="18" y="21" fill="#94A3B8" fontSize="8">
                      {p.value} ({p.angle}°) {p.currentSlotId ? "✓ Positioned" : "⚠ In Tray"}
                    </text>
                  </g>
                ))}
              </g>
            </g>
          )}

          {/* 2. BEARING & VECTOR PRACTICAL */}
          {solution.taskType === "bearing" && (() => {
            const bearingAngle = solution.interactiveState?.bearing || 54;
            const backBearing = (bearingAngle + 180) % 360;
            const rad = (bearingAngle * Math.PI) / 180;
            const targetX = 220 + 95 * Math.sin(rad);
            const targetY = 160 - 95 * Math.cos(rad);
            const isTargetPlaced = currentParts.find((p) => p.id === "part-target-waypoint")?.currentSlotId !== null;

            return (
              <g>
                {/* 360° Compass Dial Ring */}
                <circle cx="220" cy="160" r="100" fill="none" stroke="#1E293B" strokeWidth="2" />
                <circle cx="220" cy="160" r="100" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="2 4" />

                {/* Cardinal Points */}
                <text x="220" y="52" fill="#38BDF8" fontSize="11" fontWeight="bold" textAnchor="middle">N 000°</text>
                <text x="328" y="164" fill="#94A3B8" fontSize="9" fontWeight="bold">E 090°</text>
                <text x="220" y="272" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="middle">S 180°</text>
                <text x="110" y="164" fill="#94A3B8" fontSize="9" fontWeight="bold">W 270°</text>

                {/* True North Reference Axis */}
                <line x1="220" y1="160" x2="220" y2="60" stroke="#38BDF8" strokeWidth="2" strokeDasharray="4 2" />
                <polygon points="220,55 216,65 224,65" fill="#38BDF8" />

                {/* Station A (Origin) */}
                <circle cx="220" cy="160" r="5" fill="#F59E0B" />
                <text x="205" y="178" fill="#F59E0B" fontSize="10" fontWeight="bold">Station A (0,0)</text>

                {/* Departure & Latitude Orthogonal Legs */}
                <line x1="220" y1="160" x2={targetX} y2="160" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="3 3" />
                <line x1={targetX} y1="160" x2={targetX} y2={targetY} stroke="#A855F7" strokeWidth="1.5" strokeDasharray="3 3" />
                {showLabels && (
                  <>
                    <text x={(220 + targetX) / 2} y="172" fill="#38BDF8" fontSize="8" textAnchor="middle">ΔX Departure</text>
                    <text x={targetX + 6} y={(160 + targetY) / 2} fill="#A855F7" fontSize="8">ΔY Latitude</text>
                  </>
                )}

                {/* Azimuth Clockwise Arc */}
                <path
                  d={`M 220 110 A 50 50 0 0 1 ${220 + 50 * Math.sin(rad)} ${160 - 50 * Math.cos(rad)}`}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="2"
                />
                <text x="235" y="105" fill="#F59E0B" fontSize="9" fontWeight="bold">θ = {bearingAngle}°</text>

                {/* Main Vector Ray & Target Station B */}
                {isTargetPlaced ? (
                  <g>
                    <line x1="220" y1="160" x2={targetX} y2={targetY} stroke="#10B981" strokeWidth="3" />
                    <circle cx={targetX} cy={targetY} r="6" fill="#10B981" />
                    <polygon
                      points={`${targetX},${targetY} ${targetX - 7 * Math.sin(rad - 0.4)},${targetY + 7 * Math.cos(rad - 0.4)} ${targetX - 7 * Math.sin(rad + 0.4)},${targetY + 7 * Math.cos(rad + 0.4)}`}
                      fill="#10B981"
                    />
                    <text x={targetX + 10} y={targetY - 5} fill="#10B981" fontSize="10" fontWeight="bold">
                      Station B (Target)
                    </text>
                    <text x={targetX + 10} y={targetY + 8} fill="#94A3B8" fontSize="8">
                      Back Bearing: {backBearing}°
                    </text>
                  </g>
                ) : (
                  <g
                    className="cursor-pointer"
                    onClick={() => handleSlotPart("part-target-waypoint", "slot-waypoint")}
                  >
                    <circle cx={targetX} cy={targetY} r="10" fill="#EF4444" fillOpacity="0.3" stroke="#EF4444" strokeWidth="2" strokeDasharray="3 3" />
                    <text x={targetX + 12} y={targetY} fill="#EF4444" fontSize="9" fontWeight="bold">
                      Click to Place Station B at {bearingAngle}°
                    </text>
                  </g>
                )}

                {/* Right side Formula Card */}
                <g transform="translate(370, 70)">
                  <rect width="115" height="120" rx="8" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
                  <text x="10" y="18" fill="#38BDF8" fontSize="9" fontWeight="bold">COORDINATE SPECS</text>
                  <text x="10" y="38" fill="#94A3B8" fontSize="8">Forward: <tspan fill="#F1F5F9" fontWeight="bold">{bearingAngle}°</tspan></text>
                  <text x="10" y="55" fill="#94A3B8" fontSize="8">Back: <tspan fill="#F59E0B" fontWeight="bold">{backBearing}°</tspan></text>
                  <text x="10" y="72" fill="#94A3B8" fontSize="8">ΔX: <tspan fill="#38BDF8">{solution.labeledVisual.keyParameters[2]?.value}</tspan></text>
                  <text x="10" y="89" fill="#94A3B8" fontSize="8">ΔY: <tspan fill="#A855F7">{solution.labeledVisual.keyParameters[3]?.value}</tspan></text>
                  <text x="10" y="106" fill="#10B981" fontSize="8">Quadrant: North-East</text>
                </g>
              </g>
            );
          })()}

          {/* 3. LINEAR EQUATION & ALGEBRA */}
          {solution.taskType === "linear_equation" && (
            <g transform="translate(40, 25)">
              {/* Algebraic Steps Box */}
              <rect width="240" height="190" rx="10" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
              <text x="15" y="24" fill="#38BDF8" fontSize="10" fontWeight="bold" letterSpacing="0.5">
                ALGEBRAIC DERIVATION:
              </text>
              <g transform="translate(15, 45)" className="space-y-3 font-mono text-[11px]">
                <text y="0" fill="#E2E8F0" fontSize="11" fontWeight="bold">Original: 3x + 12 = 27</text>
                <text y="24" fill="#94A3B8" fontSize="10">Subtract 12: 3x = 27 - 12</text>
                <text y="48" fill="#94A3B8" fontSize="10">Simplify: 3x = 15</text>
                <text y="72" fill="#94A3B8" fontSize="10">Divide by 3: x = 15 / 3</text>
                <text y="98" fill="#10B981" fontSize="12" fontWeight="bold">Root Solution: x = 5</text>
                <text y="122" fill="#F59E0B" fontSize="9">Proof: 3(5) + 12 = 27 ✓</text>
              </g>

              {/* Right Coordinate Graph f(x) = 3x - 15 */}
              <g transform="translate(260, 0)">
                <rect width="180" height="190" rx="10" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
                <text x="15" y="22" fill="#A855F7" fontSize="9" fontWeight="bold">CARTESIAN PLOT: f(x) = 3x - 15</text>

                {/* Axes */}
                <line x1="25" y1="140" x2="165" y2="140" stroke="#475569" strokeWidth="1.5" />
                <line x1="60" y1="35" x2="60" y2="175" stroke="#475569" strokeWidth="1.5" />
                <text x="165" y="137" fill="#64748B" fontSize="8">x</text>
                <text x="65" y="42" fill="#64748B" fontSize="8">y</text>

                {/* Linear Function Line */}
                <line x1="30" y1="175" x2="155" y2="45" stroke="#38BDF8" strokeWidth="2.5" />

                {/* Root Intercept at (5, 0) */}
                <circle cx="120" cy="140" r="5" fill="#10B981" />
                <text x="120" y="155" fill="#10B981" fontSize="9" fontWeight="bold" textAnchor="middle">x = 5</text>
                <text x="120" y="167" fill="#64748B" fontSize="7" textAnchor="middle">Root Intercept (5, 0)</text>
              </g>
            </g>
          )}

          {/* 4. CHEMISTRY TITRATION APPARATUS */}
          {solution.taskType === "chemistry_titration" && (
            <g transform="translate(130, 20)">
              {/* Retort Stand */}
              <rect x="50" y="195" width="140" height="12" rx="3" fill="#475569" />
              <rect x="70" y="25" width="8" height="175" fill="#64748B" />
              {/* Stand Clamp */}
              <rect x="75" y="70" width="45" height="6" fill="#94A3B8" />

              {/* Burette Tube (50mL graduated) */}
              <rect x="115" y="20" width="16" height="120" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
              {/* Fluid level inside burette */}
              <rect
                x="117"
                y={22 + (50 - titrationDrops) * 1.5}
                width="12"
                height={Math.max(4, titrationDrops * 1.5)}
                fill="#38BDF8"
                fillOpacity="0.75"
              />
              {/* Graduation markings */}
              {[30, 50, 70, 90, 110].map((y, idx) => (
                <line key={idx} x1="125" y1={y} x2="131" y2={y} stroke="#FFFFFF" strokeWidth="1" />
              ))}

              {/* Stopcock Valve */}
              <g
                className="cursor-pointer"
                onClick={() => {
                  setValveOpen(!valveOpen);
                  if (!valveOpen) {
                    setTitrationDrops((prev) => Math.min(prev + 1, 50));
                    toast.info("Dispensed 1.0 mL titrant dropwise.");
                  }
                }}
              >
                <polygon points="120,140 126,145 120,150" fill={valveOpen ? "#10B981" : "#EF4444"} />
                <circle cx="123" cy="145" r="4" fill="#FFFFFF" />
              </g>

              {/* Dripping drops if valve open */}
              {valveOpen && (
                <circle cx="123" cy="160" r="2.5" fill="#38BDF8" className="animate-ping" />
              )}

              {/* Conical Flask */}
              <path
                d="M 116 165 L 130 165 L 155 200 L 91 200 Z"
                fill={titrationDrops >= 25 ? "#F472B6" : "#E2E8F0"}
                fillOpacity={titrationDrops >= 25 ? 0.85 : 0.4}
                stroke="#94A3B8"
                strokeWidth="2"
              />
              <text x="123" y="195" fill="#FFFFFF" fontSize="8" fontWeight="bold" textAnchor="middle">
                {titrationDrops >= 25 ? "Endpoint Pink (pH 7.0)" : "Clear Acidic"}
              </text>

              {/* Right Side Digital Telemetry Readout */}
              <g transform="translate(190, 30)">
                <rect width="160" height="150" rx="8" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
                <text x="12" y="20" fill="#38BDF8" fontSize="9" fontWeight="bold">TITRATION TELEMETRY</text>
                <text x="12" y="42" fill="#94A3B8" fontSize="8">Burette Volume: <tspan fill="#F1F5F9" fontWeight="bold">{titrationDrops}.0 mL</tspan></text>
                <text x="12" y="60" fill="#94A3B8" fontSize="8">Current pH: <tspan fill={titrationDrops >= 25 ? "#10B981" : "#F59E0B"} fontWeight="bold">{(2.0 + (titrationDrops / 25) * 5.0).toFixed(1)}</tspan></text>
                <text x="12" y="78" fill="#94A3B8" fontSize="8">Indicator: Phenolphthalein</text>
                <text x="12" y="96" fill="#94A3B8" fontSize="8">Valve: <tspan fill={valveOpen ? "#10B981" : "#EF4444"}>{valveOpen ? "OPEN (Flowing)" : "CLOSED"}</tspan></text>

                {/* Valve Click Button in SVG */}
                <g
                  className="cursor-pointer"
                  onClick={() => {
                    const next = !valveOpen;
                    setValveOpen(next);
                    if (next) setTitrationDrops((prev) => Math.min(prev + 1, 50));
                  }}
                >
                  <rect x="12" y="110" width="136" height="26" rx="6" fill="#1E293B" stroke="#38BDF8" strokeWidth="1" />
                  <text x="80" y="126" fill="#38BDF8" fontSize="9" fontWeight="bold" textAnchor="middle">
                    {valveOpen ? "STOP VALVE" : "DISPENSE DROP (+1mL)"}
                  </text>
                </g>
              </g>
            </g>
          )}

          {/* 5. GEOGRAPHY DIAGRAM & CONTOUR ELEVATION */}
          {solution.taskType === "geography_diagram" && (
            <g transform="translate(50, 20)">
              {/* Concentric Contour Rings */}
              <g transform="translate(140, 100)">
                <ellipse rx="110" ry="75" fill="#0F172A" stroke="#10B981" strokeWidth="2" />
                <text x="0" y="72" fill="#10B981" fontSize="8" textAnchor="middle">100m Contour Base</text>

                <ellipse rx="80" ry="52" fill="#0B132B" stroke="#F59E0B" strokeWidth="2" />
                <text x="0" y="50" fill="#F59E0B" fontSize="8" textAnchor="middle">200m Slope</text>

                <ellipse rx="50" ry="32" fill="#1C1917" stroke="#EF4444" strokeWidth="2" />
                <text x="0" y="30" fill="#EF4444" fontSize="8" textAnchor="middle">300m Ridge</text>

                <circle cx="0" cy="0" r="14" fill="#8B5CF6" fillOpacity="0.4" stroke="#8B5CF6" strokeWidth="2" />
                <text x="0" y="4" fill="#FFFFFF" fontSize="9" fontWeight="bold" textAnchor="middle">▲ 412m</text>
              </g>

              {/* Right Side Elevation Profile */}
              <g transform="translate(270, 10)">
                <rect width="160" height="180" rx="8" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
                <text x="12" y="20" fill="#38BDF8" fontSize="9" fontWeight="bold">TRANSECT PROFILE X - Y</text>
                {/* Elevation profile curve */}
                <path
                  d="M 20 140 Q 50 140, 70 95 Q 90 50, 110 50 Q 130 95, 150 140"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2.5"
                />
                <circle cx="110" cy="50" r="4" fill="#8B5CF6" />
                <text x="110" y="42" fill="#8B5CF6" fontSize="8" fontWeight="bold" textAnchor="middle">Summit 412m</text>
                <text x="20" y="155" fill="#64748B" fontSize="7">X (West 100m)</text>
                <text x="140" y="155" fill="#64748B" fontSize="7">Y (East 100m)</text>
              </g>
            </g>
          )}

          {/* 6. ARCHITECTURAL BUILDING SITE PLAN */}
          {solution.taskType === "building_site_plan" && (
            <g transform="translate(60, 20)">
              {/* Cadastral Plot Boundary (30m x 20m) */}
              <rect x="40" y="20" width="280" height="160" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
              <text x="180" y="15" fill="#38BDF8" fontSize="9" fontWeight="bold" textAnchor="middle">
                30.0m FRONTAGE BOUNDARY
              </text>
              <text x="35" y="100" fill="#38BDF8" fontSize="8" textAnchor="end">20.0m</text>

              {/* Mandatory 3.0m Statutory Setback Line */}
              <rect x="65" y="45" width="230" height="110" fill="none" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="4 3" />
              <text x="70" y="58" fill="#F59E0B" fontSize="7">3.0m Setback Line</text>

              {/* Main Residential Building Footprint (15m x 10m) */}
              <g
                transform={`translate(${buildingPos.x - 70}, ${buildingPos.y - 35})`}
                className="cursor-move"
                onClick={() => {
                  // Toggle position to demonstrate interactive setback compliance
                  setBuildingPos((prev) => ({
                    x: prev.x === 250 ? 210 : 250,
                    y: prev.y === 100 ? 95 : 100,
                  }));
                  toast.info("Building positioned inside permissible envelope.");
                }}
              >
                <rect width="140" height="70" rx="4" fill="#10B981" fillOpacity="0.8" stroke="#FFFFFF" strokeWidth="2" />
                <text x="70" y="32" fill="#FFFFFF" fontSize="9" fontWeight="bold" textAnchor="middle">
                  RESIDENTIAL DWELLING
                </text>
                <text x="70" y="46" fill="#F1F5F9" fontSize="8" textAnchor="middle">
                  15.0m × 10.0m (150 m²)
                </text>
              </g>

              {/* True North Arrow */}
              <g transform="translate(345, 45)">
                <line x1="0" y1="30" x2="0" y2="0" stroke="#EF4444" strokeWidth="2" />
                <polygon points="0,0 -4,10 4,10" fill="#EF4444" />
                <text x="0" y="-4" fill="#EF4444" fontSize="9" fontWeight="bold" textAnchor="middle">N</text>
              </g>

              {/* Driveway Access Road */}
              <rect x="40" y="185" width="280" height="15" fill="#334155" />
              <text x="180" y="196" fill="#CBD5E1" fontSize="8" textAnchor="middle">PUBLIC ACCESS ROAD</text>
            </g>
          )}

          {/* 7. ARCHAEOLOGICAL STRATIGRAPHY COMPARISON */}
          {solution.taskType === "archaeology_comparison" && (
            <g transform="translate(40, 20)">
              {/* 4 Stratum Layers */}
              <g transform="translate(0, 0)">
                {/* Stratum A */}
                <rect x="20" y="15" width="340" height="38" rx="4" fill="#3E2C1E" stroke="#854D0E" strokeWidth="1.5" />
                <text x="35" y="32" fill="#FDE68A" fontSize="9" fontWeight="bold">STRATUM A (Topsoil c. 1300+ CE): Desert Sand & Post-Abandonment Rubble</text>
                <text x="35" y="45" fill="#D97706" fontSize="8">Artifacts: Windblown glass trade beads</text>

                {/* Stratum B */}
                <rect x="20" y="58" width="340" height="42" rx="4" fill="#452C1E" stroke="#B45309" strokeWidth="1.5" />
                <text x="35" y="76" fill="#FCD34D" fontSize="9" fontWeight="bold">STRATUM B (Imperial Peak c. 950 - 1200 CE): Stone Architecture & Andalusian Ceramics</text>
                <text x="35" y="89" fill="#F59E0B" fontSize="8">Artifacts: Glazed trade pottery, Arabic epigraphy, brass gold weights</text>

                {/* Stratum C */}
                <rect x="20" y="105" width="340" height="42" rx="4" fill="#2E1C14" stroke="#DC2626" strokeWidth="1.5" />
                <text x="35" y="123" fill="#FCA5A5" fontSize="9" fontWeight="bold">STRATUM C (Indigenous Iron Age c. 700 - 950 CE): Bloomery Slag & Forged Weapons</text>
                <text x="35" y="136" fill="#EF4444" fontSize="8">Artifacts: High-density iron tuyères, forged iron spearheads</text>

                {/* Stratum D */}
                <rect x="20" y="152" width="340" height="38" rx="4" fill="#1C1917" stroke="#57534E" strokeWidth="1.5" />
                <text x="35" y="170" fill="#D6D3D1" fontSize="9" fontWeight="bold">STRATUM D (Bedrock c. 400 CE): Geological Granite Base & Pre-Urban Settlement</text>
              </g>

              {/* Depth Scale Marker */}
              <g transform="translate(375, 15)">
                <line x1="0" y1="0" x2="0" y2="175" stroke="#94A3B8" strokeWidth="2" />
                <text x="8" y="15" fill="#94A3B8" fontSize="7">0.0m</text>
                <text x="8" y="60" fill="#94A3B8" fontSize="7">1.0m</text>
                <text x="8" y="110" fill="#94A3B8" fontSize="7">2.0m</text>
                <text x="8" y="160" fill="#94A3B8" fontSize="7">3.5m Depth</text>
              </g>
            </g>
          )}

          {/* 8. CATCH-ALL UNIVERSAL PRACTICAL */}
          {solution.taskType === "universal_simulation" && (
            <g transform="translate(50, 40)">
              <rect x="30" y="30" width="100" height="80" rx="8" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
              <text x="80" y="75" fill="#FFFFFF" fontSize="10" fontWeight="bold" textAnchor="middle">REGULATED INPUT</text>

              <line x1="130" y1="70" x2="190" y2="70" stroke="#818CF8" strokeWidth="2.5" />
              <polygon points="190,70 182,66 182,74" fill="#818CF8" />

              <rect x="190" y="20" width="130" height="100" rx="10" fill="#0F172A" stroke="#10B981" strokeWidth="2.5" />
              <text x="255" y="65" fill="#FFFFFF" fontSize="10" fontWeight="bold" textAnchor="middle">CENTRAL SPECIMEN</text>
              <text x="255" y="82" fill="#10B981" fontSize="8" textAnchor="middle">Active Calibration Trial</text>

              <line x1="320" y1="70" x2="370" y2="70" stroke="#818CF8" strokeWidth="2.5" />
              <polygon points="370,70 362,66 362,74" fill="#818CF8" />

              <rect x="370" y="35" width="80" height="70" rx="8" fill="#1E293B" stroke="#F59E0B" strokeWidth="2" />
              <text x="410" y="75" fill="#F59E0B" fontSize="9" fontWeight="bold" textAnchor="middle">TELEMETRY</text>
            </g>
          )}
        </svg>

        {/* Floating Validation Feedback Pill inside Canvas */}
        {validationResult && (
          <div
            className={`absolute top-4 left-4 right-4 sm:right-auto sm:max-w-md p-3 rounded-xl border backdrop-blur-md shadow-2xl flex items-start gap-2.5 z-20 transition-all ${
              validationResult.success
                ? "bg-emerald-950/85 border-emerald-500/60 text-emerald-200"
                : "bg-amber-950/85 border-amber-500/60 text-amber-200"
            }`}
          >
            {validationResult.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <span className="font-bold block">
                {validationResult.success ? "Practical Step Verified" : "Verification Notice"}
              </span>
              <p className="mt-0.5 leading-relaxed text-[11px] opacity-95">{validationResult.message}</p>
            </div>
            <button
              onClick={() => setValidationResult(null)}
              className="ml-auto text-stone-400 hover:text-white text-xs px-1"
            >
              ×
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`flex flex-col h-full rounded-2xl border transition-colors ${
        isLightMode
          ? "bg-white border-slate-200 shadow-sm text-slate-900"
          : "bg-[#090B10] border-white/5 text-stone-100 shadow-2xl"
      }`}
    >
      {/* Central Practical Workspace Body */}
      <div className="flex-1 relative overflow-auto custom-scrollbar flex flex-col justify-center">
        {renderPracticalCanvas()}
      </div>

      {/* Aerial Control Bottom Toolbar Strip */}
      <div
        className={`h-12 border-t px-4 flex items-center justify-between text-xs transition-colors shrink-0 ${
          isLightMode
            ? "bg-slate-100/90 border-slate-200 text-slate-700"
            : "bg-[#0B0E14] border-stone-800/80 text-stone-300"
        }`}
      >
        {/* Left Action Controls (Disassemble, Reassemble, Reset, Verify, Toggle Labels) */}
        <div className="flex items-center gap-2 flex-wrap">
          {solution.canDisassemble && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleToggleDisassemble}
              title={isDisassembled ? "Reassemble components into standard structure" : "Dismantle components into individual reconstructible parts"}
              className={`h-7 px-2.5 text-[11px] font-semibold rounded-lg flex items-center gap-1.5 border transition-all ${
                isDisassembled
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/50 hover:bg-amber-500/30"
                  : isLightMode
                  ? "bg-white border-slate-300 text-slate-800 hover:bg-slate-200"
                  : "bg-stone-900 border-stone-700 text-stone-200 hover:bg-stone-800"
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span>{isDisassembled ? "Reassemble" : "Disassemble"}</span>
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={handleVerify}
            title="Check and verify the completed practical result"
            className="h-7 px-2.5 text-[11px] font-semibold rounded-lg flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Verify Result</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleReset}
            title="Reset practical state"
            className={`h-7 px-2 text-[11px] rounded-lg border ${
              isLightMode ? "bg-white border-slate-300 text-slate-700" : "bg-stone-900 border-stone-700 text-stone-400"
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowLabels(!showLabels)}
            title={showLabels ? "Hide component labels" : "Show component labels"}
            className={`h-7 px-2 text-[11px] rounded-lg border hidden sm:flex items-center gap-1 ${
              isLightMode ? "bg-white border-slate-300 text-slate-700" : "bg-stone-900 border-slate-700 text-stone-400"
            }`}
          >
            {showLabels ? <Eye className="w-3.5 h-3.5 text-cyan-400" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="text-[10px]">{showLabels ? "Labels ON" : "Labels OFF"}</span>
          </Button>
        </div>

        {/* Center Aerial Status Readout */}
        <div className="hidden md:flex items-center gap-3 font-mono text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 font-bold uppercase tracking-wider text-[10px]">
              SIMULATION ACTIVE
            </span>
          </div>
          <span className="text-stone-500">|</span>
          <span className="text-stone-400 text-[10px] uppercase">
            VECTOR SVG · CALIBRATED
          </span>
          <span className="text-stone-500">|</span>
          <span className="text-indigo-400 font-bold text-[10px] uppercase">
            {solution.taskType.replace(/_/g, " ")}
          </span>
        </div>

        {/* Right Consolidated Export Menu */}
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                className={`h-7 px-3 text-[11px] font-semibold rounded-lg flex items-center gap-1.5 border transition-all ${
                  isLightMode
                    ? "bg-white border-slate-300 text-slate-800 hover:bg-slate-200"
                    : "bg-stone-900 border-stone-700 text-stone-200 hover:bg-stone-800"
                }`}
              >
                <Download className="w-3.5 h-3.5 text-teal-400" />
                <span>Export</span>
                <ChevronDown className="w-3 h-3 text-stone-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-48 bg-stone-950 border-stone-800 text-stone-200">
              <DropdownMenuLabel className="text-[10px] font-mono text-stone-400 uppercase">
                Export Options
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-stone-800" />
              <DropdownMenuItem
                onClick={handleExportPdf}
                className="text-xs cursor-pointer flex items-center gap-2 py-2"
              >
                <Printer className="w-3.5 h-3.5 text-purple-400" />
                <div className="flex flex-col">
                  <span className="font-semibold">Export as PDF</span>
                  <span className="text-[9px] text-stone-400">Printable worksheet document</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleExportPng}
                className="text-xs cursor-pointer flex items-center gap-2 py-2"
              >
                <FileImage className="w-3.5 h-3.5 text-teal-400" />
                <div className="flex flex-col">
                  <span className="font-semibold">Export as Image</span>
                  <span className="text-[9px] text-stone-400">High resolution PNG image</span>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
};

export default UniversalPracticalWorkspace;
