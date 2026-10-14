import React, { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import {
  Sparkles,
  RotateCcw,
  Play,
  Pause,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Activity,
  Layers,
  Wrench,
  ShieldCheck,
  Award,
  Zap,
  Gauge,
  HelpCircle,
  Eye,
  Check,
  ChevronRight,
  RefreshCw,
  Box,
} from "lucide-react";
import type {
  DisciplineDefinition,
  PracticalScenario,
  EducationLevel,
} from "@/lib/adesua-studio/adesuaStudioData";

interface UniversalDynamicStudioProps {
  discipline: DisciplineDefinition;
  scenario: PracticalScenario;
  level: EducationLevel;
}

export const UniversalDynamicStudio: React.FC<UniversalDynamicStudioProps> = ({
  discipline,
  scenario,
  level,
}) => {
  // Simulation execution state
  const [isRunning, setIsRunning] = useState(false);
  const [viewMode, setViewMode] = useState<"2d-schematic" | "3d-isometric" | "telemetry">("2d-schematic");
  const [safetyProtocolEngaged, setSafetyProtocolEngaged] = useState(false);
  const [calibrationOffset, setCalibrationOffset] = useState(0); // in %
  const [mountedTools, setMountedTools] = useState<string[]>([]);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [activeAlert, setActiveAlert] = useState<string | null>(null);

  // Dynamic parameter values
  const defaultParams = useMemo(() => {
    const map: Record<string, number> = {};
    if (discipline.parameters) {
      discipline.parameters.forEach((p) => {
        map[p.id] = p.defaultValue;
      });
    } else {
      map["param-intensity"] = 45;
      map["param-thermal"] = 28;
      map["param-load"] = 80;
    }
    return map;
  }, [discipline]);

  const [parameters, setParameters] = useState<Record<string, number>>(defaultParams);

  // Synchronize when discipline changes
  useEffect(() => {
    setParameters(defaultParams);
    setIsRunning(false);
    setMountedTools([]);
    setCompletedSteps([]);
    setSafetyProtocolEngaged(false);
    setActiveAlert(null);
  }, [defaultParams]);

  // Live telemetry waveform history (last 16 data points)
  const [telemetryHistory, setTelemetryHistory] = useState<number[]>([
    45, 46, 45, 44, 47, 45, 46, 48, 46, 45, 46, 45, 47, 45, 46, 45,
  ]);

  // Telemetry loop when running
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setTelemetryHistory((prev) => {
        const intensity = parameters["param-intensity"] ?? 50;
        const thermal = parameters["param-thermal"] ?? 30;
        const noise = (Math.random() - 0.5) * 4;
        const val = Math.max(10, Math.min(100, intensity * 0.6 + thermal * 0.4 + noise));
        return [...prev.slice(1), Math.round(val)];
      });
    }, 400);

    return () => clearInterval(interval);
  }, [isRunning, parameters]);

  // Evaluate step completion based on user actions
  useEffect(() => {
    const steps: number[] = [];
    if (safetyProtocolEngaged) steps.push(0);
    if (mountedTools.length >= 1) steps.push(1);
    if (isRunning && (parameters["param-intensity"] ?? 0) > 30) steps.push(2);
    if (mountedTools.length >= 2 && isRunning) steps.push(3);
    setCompletedSteps(steps);
  }, [safetyProtocolEngaged, mountedTools, isRunning, parameters]);

  // Practical Intelligence Mastery Score (0 - 100)
  const masteryScore = useMemo(() => {
    let score = 20;
    if (safetyProtocolEngaged) score += 20;
    if (mountedTools.length > 0) score += mountedTools.length * 15;
    if (isRunning) score += 15;
    if (completedSteps.length >= 3) score += 15;
    return Math.min(100, score);
  }, [safetyProtocolEngaged, mountedTools, isRunning, completedSteps]);

  const handleToggleTool = (toolId: string) => {
    setMountedTools((prev) => {
      const exists = prev.includes(toolId);
      if (exists) {
        toast.info("Tool unmounted from active workbench.");
        return prev.filter((id) => id !== toolId);
      } else {
        toast.success("Tool seated onto active workbench.");
        return [...prev, toolId];
      }
    });
  };

  const handleResetSimulation = () => {
    setIsRunning(false);
    setParameters(defaultParams);
    setMountedTools([]);
    setSafetyProtocolEngaged(false);
    setActiveAlert(null);
    toast.info("Workbench returned to baseline zero-state.");
  };

  const handleStartSimulation = () => {
    if (!safetyProtocolEngaged && level !== "JHS") {
      toast.warning("Warning: Safety verification checklist recommended before powering on apparatus.");
    }
    setIsRunning(!isRunning);
    if (!isRunning) {
      toast.success(`Active ${discipline.name} practical simulation started.`);
    } else {
      toast.info("Simulation paused.");
    }
  };

  const toolsList = discipline.workbenchTools || [
    {
      id: "tool-sensor",
      name: "Primary Digital Telemetry Probe",
      type: "Sensor / Transducer",
      description: "Monitors real-time variable flow, pressure, or signal variance.",
      iconName: "Activity",
    },
    {
      id: "tool-calibrator",
      name: "Precision Standard Calibrator",
      type: "Reference Standard",
      description: "Establishes zero-point calibration and baseline references.",
      iconName: "Sliders",
    },
    {
      id: "tool-actuator",
      name: "Dynamic Workbench Actuator",
      type: "Mechanical / Electrical Actuator",
      description: "Applies physical load and active input parameters to test specimen.",
      iconName: "Zap",
    },
    {
      id: "tool-analyzer",
      name: "Harmonic Signal Spectrum Analyzer",
      type: "Signal Analyzer",
      description: "Measures harmonic response, stability dampening, and duty cycle.",
      iconName: "Gauge",
    },
  ];

  const paramsList = discipline.parameters || [
    { id: "param-intensity", label: "Operating Intensity / Flow", unit: "%", min: 0, max: 100, defaultValue: 45, step: 1 },
    { id: "param-thermal", label: "System Core Temperature", unit: "°C", min: 15, max: 120, defaultValue: 28, step: 0.5 },
    { id: "param-load", label: "Applied Dynamic Load", unit: "kN / Bar / V", min: 0, max: 250, defaultValue: 80, step: 5 },
  ];

  return (
    <div className="space-y-6">
      {/* Studio Header & Practical Intelligence HUD */}
      <div className="bg-stone-900/90 border border-stone-800 rounded-2xl p-5 shadow-xl backdrop-blur-md">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/40 text-xs font-mono">
                Universal Studio Engine
              </Badge>
              <Badge variant="outline" className="text-stone-300 border-stone-700 text-xs">
                {discipline.category}
              </Badge>
              <Badge
                className={`text-xs font-semibold ${
                  isRunning
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-pulse"
                    : "bg-stone-800 text-stone-400"
                }`}
              >
                {isRunning ? "● SIMULATION RUNNING" : "○ APPARATUS STANDBY"}
              </Badge>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-indigo-400" />
              {discipline.name}
            </h2>
            <p className="text-stone-400 text-xs max-w-2xl leading-relaxed">
              {discipline.description}
            </p>
          </div>

          {/* Quick Metrics & Mastery Gauge */}
          <div className="flex items-center gap-4 bg-stone-950/70 p-3 rounded-xl border border-stone-800 shrink-0">
            <div className="text-right">
              <div className="text-xs text-stone-400 font-medium">Practical Intelligence Score</div>
              <div className="text-2xl font-black text-indigo-400">{masteryScore}%</div>
            </div>
            <div className="w-16 h-16 relative flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  className="stroke-stone-800"
                  strokeWidth="3.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  className="stroke-indigo-500 transition-all duration-700"
                  strokeWidth="3.5"
                  strokeDasharray={`${(masteryScore / 100) * 88} 88`}
                  strokeLinecap="round"
                />
              </svg>
              <Award className="w-5 h-5 text-indigo-300 absolute" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Simulation & Apparatus Canvas (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Active Canvas Header Bar */}
          <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-stone-300 uppercase tracking-wider">
                  Interactive Workbench Canvas
                </span>
                <span className="text-[11px] text-stone-500">
                  (Mounted Tools: {mountedTools.length}/{toolsList.length})
                </span>
              </div>

              {/* View Mode Switcher */}
              <div className="flex items-center bg-stone-950 p-1 rounded-lg border border-stone-800 text-xs">
                <button
                  onClick={() => setViewMode("2d-schematic")}
                  className={`px-3 py-1 rounded transition ${
                    viewMode === "2d-schematic"
                      ? "bg-indigo-600 text-white font-semibold shadow"
                      : "text-stone-400 hover:text-white"
                  }`}
                >
                  2D Schematic
                </button>
                <button
                  onClick={() => setViewMode("3d-isometric")}
                  className={`px-3 py-1 rounded transition ${
                    viewMode === "3d-isometric"
                      ? "bg-indigo-600 text-white font-semibold shadow"
                      : "text-stone-400 hover:text-white"
                  }`}
                >
                  3D Isometric
                </button>
                <button
                  onClick={() => setViewMode("telemetry")}
                  className={`px-3 py-1 rounded transition ${
                    viewMode === "telemetry"
                      ? "bg-indigo-600 text-white font-semibold shadow"
                      : "text-stone-400 hover:text-white"
                  }`}
                >
                  Waveform Telemetry
                </button>
              </div>
            </div>

            {/* Dynamic Interactive Visual Area */}
            <div className="relative min-h-[380px] bg-stone-950 rounded-xl border border-stone-800 flex items-center justify-center overflow-hidden p-4">
              {/* Grid Background */}
              <div
                className="absolute inset-0 opacity-15 pointer-events-none"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, #6366f1 1px, transparent 1px), linear-gradient(to bottom, #6366f1 1px, transparent 1px)",
                  backgroundSize: "28px 28px",
                }}
              />

              {viewMode === "2d-schematic" && (
                <div className="relative w-full max-w-xl flex flex-col items-center justify-center space-y-6 z-10">
                  <svg className="w-full h-48" viewBox="0 0 500 180">
                    {/* Bus Line / Conductor */}
                    <line
                      x1="40"
                      y1="90"
                      x2="460"
                      y2="90"
                      stroke={isRunning ? "#6366F1" : "#4B5563"}
                      strokeWidth="4"
                      strokeDasharray={isRunning ? "8 4" : "none"}
                      className={isRunning ? "animate-pulse" : ""}
                    />

                    {/* Left Node: Input Source */}
                    <circle cx="60" cy="90" r="26" fill="#1F2937" stroke="#6366F1" strokeWidth="2.5" />
                    <text x="60" y="94" fill="#E5E7EB" fontSize="10" fontWeight="bold" textAnchor="middle">
                      INPUT
                    </text>

                    {/* Center Core: Reaction / Processing Unit */}
                    <rect
                      x="200"
                      y="45"
                      width="100"
                      height="90"
                      rx="12"
                      fill="#18181B"
                      stroke={isRunning ? "#10B981" : "#52525B"}
                      strokeWidth="2.5"
                    />
                    <text x="250" y="85" fill="#FAFAFA" fontSize="11" fontWeight="bold" textAnchor="middle">
                      CORE SPECIMEN
                    </text>
                    <text x="250" y="105" fill="#A1A1AA" fontSize="9" textAnchor="middle">
                      {parameters["param-intensity"] ?? 50}% Load
                    </text>

                    {/* Right Node: Telemetry Output */}
                    <circle cx="440" cy="90" r="26" fill="#1F2937" stroke="#10B981" strokeWidth="2.5" />
                    <text x="440" y="94" fill="#E5E7EB" fontSize="10" fontWeight="bold" textAnchor="middle">
                      LOAD
                    </text>

                    {/* Tool Attachments Visual Indicators */}
                    {mountedTools.map((toolId, idx) => {
                      const xPos = 130 + idx * 80;
                      return (
                        <g key={toolId}>
                          <line x1={xPos} y1="30" x2={xPos} y2="90" stroke="#38BDF8" strokeWidth="2" strokeDasharray="3 3" />
                          <circle cx={xPos} cy="26" r="10" fill="#0284C7" />
                          <text x={xPos} y="29" fill="white" fontSize="8" fontWeight="bold" textAnchor="middle">
                            T{idx + 1}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  {/* Real-time Telemetry Readout Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
                    {paramsList.map((param) => (
                      <div key={param.id} className="bg-stone-900/80 p-2.5 rounded-lg border border-stone-800 text-center">
                        <div className="text-[10px] text-stone-400 font-semibold">{param.label}</div>
                        <div className="text-sm font-mono font-bold text-white mt-0.5">
                          {parameters[param.id] ?? param.defaultValue} {param.unit}
                        </div>
                      </div>
                    ))}
                    <div className="bg-stone-900/80 p-2.5 rounded-lg border border-stone-800 text-center">
                      <div className="text-[10px] text-stone-400 font-semibold">Active Frequency</div>
                      <div className="text-sm font-mono font-bold text-emerald-400 mt-0.5">
                        {isRunning ? "60.00 Hz" : "0.00 Hz"}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {viewMode === "3d-isometric" && (
                <div className="relative w-full max-w-md flex flex-col items-center justify-center space-y-4 z-10">
                  <svg className="w-72 h-64" viewBox="0 0 300 240">
                    <g transform="translate(150, 110)">
                      {/* Top Rhombus Facet */}
                      <polygon
                        points="0,-60 80,-20 0,20 -80,-20"
                        fill={isRunning ? "#4338CA" : "#27272A"}
                        stroke="#818CF8"
                        strokeWidth="2"
                        className="transition-colors duration-500"
                      />
                      {/* Left Rhombus Facet */}
                      <polygon
                        points="-80,-20 0,20 0,90 -80,50"
                        fill={isRunning ? "#312E81" : "#18181B"}
                        stroke="#6366F1"
                        strokeWidth="2"
                        className="transition-colors duration-500"
                      />
                      {/* Right Rhombus Facet */}
                      <polygon
                        points="0,20 80,-20 80,50 0,90"
                        fill={isRunning ? "#1E1B4B" : "#09090B"}
                        stroke="#4F46E5"
                        strokeWidth="2"
                        className="transition-colors duration-500"
                      />

                      {/* 3D Isometric Axes */}
                      <line x1="0" y1="20" x2="0" y2="-90" stroke="#E0E7FF" strokeWidth="1.5" strokeDasharray="4 2" />
                      <line x1="0" y1="20" x2="110" y2="70" stroke="#E0E7FF" strokeWidth="1.5" strokeDasharray="4 2" />
                      <line x1="0" y1="20" x2="-110" y2="70" stroke="#E0E7FF" strokeWidth="1.5" strokeDasharray="4 2" />

                      <text x="0" y="-10" fill="#FFFFFF" fontSize="10" fontWeight="bold" textAnchor="middle">
                        3D SPECIMEN MESH
                      </text>
                    </g>
                  </svg>
                  <p className="text-xs text-stone-400 font-mono">
                    Isometric Spatial Rotation: [Pitch: 35.26°, Yaw: 45.00°]
                  </p>
                </div>
              )}

              {viewMode === "telemetry" && (
                <div className="w-full space-y-3 z-10">
                  <div className="flex items-center justify-between text-xs text-stone-400">
                    <span className="flex items-center gap-1.5 font-mono">
                      <Activity className="w-3.5 h-3.5 text-emerald-400" />
                      Live Oscilloscope Channel A (Response Trace)
                    </span>
                    <span className="font-mono text-emerald-400">
                      {isRunning ? "Trigger: Lock (60fps)" : "Trigger: Freeze"}
                    </span>
                  </div>

                  {/* SVG Waveform Curve */}
                  <div className="h-44 w-full bg-black/80 rounded-lg border border-emerald-900/50 p-2 flex items-center">
                    <svg className="w-full h-full" viewBox="0 0 400 120" preserveAspectRatio="none">
                      {/* Grid lines */}
                      <line x1="0" y1="60" x2="400" y2="60" stroke="#064E3B" strokeWidth="1" strokeDasharray="4 4" />
                      <line x1="200" y1="0" x2="200" y2="120" stroke="#064E3B" strokeWidth="1" strokeDasharray="4 4" />

                      {/* Polyline trace */}
                      <polyline
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        points={telemetryHistory
                          .map((val, idx) => {
                            const x = (idx / (telemetryHistory.length - 1)) * 400;
                            const y = 120 - (val / 100) * 110;
                            return `${x},${y}`;
                          })
                          .join(" ")}
                      />
                    </svg>
                  </div>
                </div>
              )}
            </div>

            {/* Workbench Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <Button
                  onClick={handleStartSimulation}
                  className={`text-xs font-semibold h-9 px-4 ${
                    isRunning
                      ? "bg-amber-600 hover:bg-amber-500 text-white"
                      : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/40"
                  }`}
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5 mr-1.5" /> Pause Simulation
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 mr-1.5" /> Execute Simulation
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetSimulation}
                  className="text-xs h-9 border-stone-700 text-stone-300 hover:bg-stone-800"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Reset Workbench
                </Button>
              </div>

              {/* Safety Protocol Toggle */}
              <button
                onClick={() => {
                  setSafetyProtocolEngaged(!safetyProtocolEngaged);
                  toast.success(
                    !safetyProtocolEngaged
                      ? "Safety isolation protocol verified and engaged."
                      : "Safety isolation protocol disengaged."
                  );
                }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                  safetyProtocolEngaged
                    ? "bg-emerald-950/60 border-emerald-500/60 text-emerald-300"
                    : "bg-stone-900 border-stone-800 text-stone-400 hover:text-white"
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                {safetyProtocolEngaged ? "Safety Verified (Active)" : "Engage Safety Protocols"}
              </button>
            </div>
          </div>

          {/* Interactive Multi-Tool Bay (Seat/Unseat Tools) */}
          <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-indigo-400" />
                  Apparatus & Instrument Bay
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  Click to mount or unseat specialized instruments onto the active practical workbench.
                </p>
              </div>
              <span className="text-xs text-stone-400">
                Active: <strong className="text-indigo-400">{mountedTools.length}</strong> mounted
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {toolsList.map((tool) => {
                const isMounted = mountedTools.includes(tool.id);
                return (
                  <div
                    key={tool.id}
                    onClick={() => handleToggleTool(tool.id)}
                    className={`cursor-pointer p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                      isMounted
                        ? "bg-indigo-950/40 border-indigo-500/60 shadow-md ring-1 ring-indigo-500/30"
                        : "bg-stone-950/60 border-stone-800 hover:border-stone-700 hover:bg-stone-850"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{tool.name}</span>
                        <Badge variant="outline" className="text-[10px] py-0 border-stone-700 text-stone-400">
                          {tool.type}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-stone-400 leading-snug">{tool.description}</p>
                    </div>

                    <div className="shrink-0 pt-0.5">
                      <div
                        className={`w-6 h-6 rounded-md flex items-center justify-center transition ${
                          isMounted
                            ? "bg-indigo-600 text-white"
                            : "bg-stone-800 text-stone-500 border border-stone-700"
                        }`}
                      >
                        {isMounted ? <Check className="w-3.5 h-3.5" /> : "+"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Parameters & Step Validation (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Real-Time Parameter Sliders */}
          <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" />
              Dynamic Variable Controllers
            </h3>

            <div className="space-y-4 pt-1">
              {paramsList.map((param) => {
                const currentVal = parameters[param.id] ?? param.defaultValue;
                return (
                  <div key={param.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-stone-300 font-medium">{param.label}</span>
                      <span className="font-mono font-bold text-indigo-400">
                        {currentVal} {param.unit}
                      </span>
                    </div>
                    <Slider
                      value={[currentVal]}
                      min={param.min}
                      max={param.max}
                      step={param.step ?? 1}
                      onValueChange={(vals) => {
                        setParameters((prev) => ({ ...prev, [param.id]: vals[0] }));
                      }}
                      className="cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-stone-500 font-mono">
                      <span>{param.min} {param.unit}</span>
                      <span>{param.max} {param.unit}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scenario Step Validation & Rubric Tracker */}
          <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="border-l-4 border-indigo-500 pl-3 py-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                Educational Tier: {scenario.level}
              </span>
              <h4 className="text-sm font-bold text-white mt-0.5">{scenario.title}</h4>
            </div>

            <p className="text-xs text-stone-300 leading-relaxed bg-stone-950/60 p-3 rounded-lg border border-stone-800/80">
              <strong className="text-white">Practical Objective: </strong>
              {scenario.objective}
            </p>

            <div className="space-y-2">
              <span className="text-xs font-bold text-stone-300 uppercase tracking-wider">
                Step-by-step Checklist
              </span>
              <div className="space-y-2">
                {scenario.instructions.map((step, idx) => {
                  const isDone = completedSteps.includes(idx);
                  return (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-lg border text-xs flex items-start gap-2.5 transition ${
                        isDone
                          ? "bg-emerald-950/30 border-emerald-500/40 text-stone-200"
                          : "bg-stone-950/40 border-stone-800 text-stone-400"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isDone ? "bg-emerald-500 text-black font-bold text-[10px]" : "border border-stone-700 text-stone-500 text-[10px]"
                        }`}
                      >
                        {isDone ? "✓" : idx + 1}
                      </div>
                      <span className={isDone ? "text-stone-200" : "text-stone-400"}>{step}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Hints Box */}
            {scenario.hints.length > 0 && (
              <div className="bg-indigo-950/30 border border-indigo-800/40 rounded-xl p-3 space-y-1">
                <span className="text-[11px] font-bold text-indigo-300 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5" /> Intelligence Pro-Tip
                </span>
                <p className="text-[11px] text-stone-300 italic">{scenario.hints[0]}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UniversalDynamicStudio;
