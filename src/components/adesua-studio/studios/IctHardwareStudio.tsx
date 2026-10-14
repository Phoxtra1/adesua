import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Cpu,
  Fan,
  HardDrive,
  Zap,
  Activity,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Play,
  Monitor,
  Radio,
  Sliders,
  Cable,
} from "lucide-react";
import type { PracticalScenario } from "@/lib/adesua-studio/adesuaStudioData";

interface IctHardwareStudioProps {
  scenario: PracticalScenario;
}

interface ComponentItem {
  id: string;
  name: string;
  category: "cpu" | "cooler" | "ram" | "gpu" | "storage" | "psu" | "cables";
  slotName: string;
  specs: string;
  icon: any;
  color: string;
}

const HARDWARE_CATALOG: ComponentItem[] = [
  { id: "cpu", name: "High-Perf Octa-Core CPU", category: "cpu", slotName: "LGA-1700 Socket", specs: "8 Cores / 16 Threads @ 4.2GHz", icon: Cpu, color: "#8b5cf6" },
  { id: "cooler", name: "Copper Heatsink PWM Fan", category: "cooler", slotName: "CPU Cooler Bracket", specs: "120mm PWM Fluid Dynamic Bearing", icon: Fan, color: "#06b6d4" },
  { id: "ram", name: "16GB DDR5 High-Speed RAM", category: "ram", slotName: "DIMM Slot A2/B2", specs: "6000MHz CL30 Dual Channel", icon: Sliders, color: "#3b82f6" },
  { id: "gpu", name: "PCIe 4.0 x16 Graphics Card", category: "gpu", slotName: "PCIe x16 Slot 1", specs: "8GB VRAM Triple Fan", icon: Monitor, color: "#10b981" },
  { id: "storage", name: "1TB NVMe M.2 SSD", category: "storage", slotName: "M.2 PCIe Gen4 Slot", specs: "7000 MB/s Read Rate", icon: HardDrive, color: "#f59e0b" },
  { id: "psu", name: "750W 80+ Gold Modular PSU", category: "psu", slotName: "Chassis PSU Bay", specs: "100-240V Active PFC", icon: Zap, color: "#ec4899" },
  { id: "cables", name: "24-Pin ATX Main Power Loom", category: "cables", slotName: "ATX 24P Header", specs: "Braided 18AWG Copper Cable", icon: Cable, color: "#a855f7" },
];

export function IctHardwareStudio({ scenario }: IctHardwareStudioProps) {
  // Slots populated on motherboard: component ID -> boolean
  const [installed, setInstalled] = useState<Record<string, boolean>>({
    cpu: false,
    cooler: false,
    ram: false,
    gpu: false,
    storage: false,
    psu: false,
    cables: false,
  });

  const [powerOn, setPowerOn] = useState(false);
  const [postStatus, setPostStatus] = useState<"STANDBY" | "BOOTING" | "PASSED" | "FAILED">("STANDBY");
  const [diagnosticError, setDiagnosticError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"workbench" | "oscilloscope">("workbench");

  // Drag and drop helper
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const installedCount = Object.values(installed).filter(Boolean).length;
  const isFullyAssembled = installedCount === HARDWARE_CATALOG.length;

  const handleInstall = (id: string) => {
    // Check logical dependencies
    if (id === "cooler" && !installed.cpu) {
      toast.error("Prerequisite Missing: Install the CPU into the socket first before mounting the cooler!");
      return;
    }
    if (id === "cables" && !installed.psu) {
      toast.error("Prerequisite Missing: Mount the Power Supply (PSU) before routing power cables!");
      return;
    }

    setInstalled((prev) => ({ ...prev, [id]: true }));
    toast.success(`Installed ${HARDWARE_CATALOG.find((c) => c.id === id)?.name} into motherboard.`);
  };

  const handleRemove = (id: string) => {
    if (powerOn) {
      toast.error("Safety Violation: Cannot disassemble hardware while system is energized! Power down first.");
      return;
    }
    setInstalled((prev) => ({ ...prev, [id]: false }));
    toast.info(`Removed ${HARDWARE_CATALOG.find((c) => c.id === id)?.name}.`);
  };

  const handleDisassembleAll = () => {
    if (powerOn) {
      setPowerOn(false);
      setPostStatus("STANDBY");
    }
    setInstalled({
      cpu: false,
      cooler: false,
      ram: false,
      gpu: false,
      storage: false,
      psu: false,
      cables: false,
    });
    setDiagnosticError(null);
    toast.success("Complete disassembly successful! All parts returned to inventory tray.");
  };

  const handleAutoAssemble = () => {
    setInstalled({
      cpu: true,
      cooler: true,
      ram: true,
      gpu: true,
      storage: true,
      psu: true,
      cables: true,
    });
    toast.success("All components slotted and seated according to engineering blueprint.");
  };

  const handlePowerTest = () => {
    if (powerOn) {
      setPowerOn(false);
      setPostStatus("STANDBY");
      setDiagnosticError(null);
      toast.info("System powered down.");
      return;
    }

    setPowerOn(true);
    setPostStatus("BOOTING");

    setTimeout(() => {
      if (!installed.cpu) {
        setPostStatus("FAILED");
        setDiagnosticError("POST Code 00: No CPU detected in LGA socket.");
        toast.error("POST FAILED: CPU Missing!");
      } else if (!installed.ram) {
        setPostStatus("FAILED");
        setDiagnosticError("POST Code 55: Memory initialization failed. RAM DIMM unpopulated.");
        toast.error("POST FAILED: RAM Missing!");
      } else if (!installed.gpu) {
        setPostStatus("FAILED");
        setDiagnosticError("POST Code d6: No console display output device found.");
        toast.error("POST FAILED: Graphics Card Missing!");
      } else if (!installed.psu || !installed.cables) {
        setPostStatus("FAILED");
        setDiagnosticError("POST Code 04: ATX 24P 12V voltage drop. Inadequate power supply.");
        toast.error("POST FAILED: Power delivery incomplete!");
      } else {
        setPostStatus("PASSED");
        setDiagnosticError(null);
        toast.success("POST DIAGNOSTIC PASSED! BEEP! All hardware initialized successfully!");
      }
    }, 1200);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5 w-full">
      {/* Center Studio: Interactive Motherboard PCB Assembly Mat */}
      <div className="flex-1 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col justify-between">
        {/* Header HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-purple-500 animate-pulse shadow-[0_0_10px_#a855f7]" />
            <h3 className="font-mono text-sm tracking-wide text-purple-300 uppercase">
              Hardware Assembly & Disassembly Workbench • Station Gamma
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={activeTab === "workbench" ? "default" : "outline"}
              onClick={() => setActiveTab("workbench")}
              className="text-xs h-8 bg-purple-600 hover:bg-purple-700"
            >
              <Cpu className="h-3.5 w-3.5 mr-1" />
              Chassis Mat
            </Button>
            <Button
              size="sm"
              variant={activeTab === "oscilloscope" ? "default" : "outline"}
              onClick={() => setActiveTab("oscilloscope")}
              className="text-xs h-8 border-slate-700 text-slate-300"
            >
              <Activity className="h-3.5 w-3.5 mr-1" />
              Oscilloscope HUD
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleDisassembleAll}
              className="text-xs h-8 border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Disassemble All
            </Button>
          </div>
        </div>

        {activeTab === "workbench" ? (
          /* Motherboard PCB Interactive Grid Layout */
          <div className="relative min-h-[380px] bg-[#0c141f] border-2 border-slate-800 rounded-xl p-6 shadow-inner overflow-hidden">
            {/* PCB Circuit Traces Background SVG */}
            <svg className="absolute inset-0 w-full h-full opacity-15 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
              <pattern id="pcbLines" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 0 30 H 60 M 30 0 V 60 M 15 15 L 45 45" stroke="#38bdf8" strokeWidth="1" fill="none" />
                <circle cx="30" cy="30" r="2.5" fill="#38bdf8" />
              </pattern>
              <rect width="100%" height="100%" fill="url(#pcbLines)" />
            </svg>

            {/* Motherboard Layout Chassis */}
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Top-Left: CPU Socket & Cooler Mount Area */}
              <div className="bg-slate-900/80 border-2 border-purple-500/30 rounded-xl p-3 flex flex-col items-center justify-center min-h-[160px] relative">
                <span className="absolute top-2 left-2 text-[10px] font-mono text-purple-400">
                  LGA-1700 Socket
                </span>

                {installed.cpu ? (
                  <div className="flex flex-col items-center">
                    {installed.cooler ? (
                      /* CPU Cooler mounted */
                      <div className="flex flex-col items-center">
                        <div className={`w-20 h-20 rounded-full border-4 border-cyan-400 bg-slate-950 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.3)] ${powerOn && postStatus === "PASSED" ? "animate-spin" : ""}`}>
                          <Fan className="h-10 w-10 text-cyan-400" />
                        </div>
                        <span className="text-[11px] font-mono text-cyan-300 font-bold mt-1">
                          Cooler Fan Active
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRemove("cooler")}
                          className="h-6 text-[10px] text-red-400 hover:text-red-300 p-0 mt-0.5"
                        >
                          Unclip Cooler
                        </Button>
                      </div>
                    ) : (
                      /* CPU Seated without cooler */
                      <div className="flex flex-col items-center">
                        <div className="w-16 h-16 rounded-lg border-2 border-amber-400 bg-amber-950/40 flex items-center justify-center shadow-lg">
                          <Cpu className="h-8 w-8 text-amber-400" />
                        </div>
                        <span className="text-[11px] font-mono text-amber-300 font-bold mt-1">
                          CPU Seated (Add Cooler!)
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRemove("cpu")}
                          className="h-6 text-[10px] text-red-400 hover:text-red-300 p-0 mt-0.5"
                        >
                          Unseat CPU
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Empty Socket Drop Zone */
                  <div
                    onClick={() => handleInstall("cpu")}
                    className="w-24 h-24 border-2 border-dashed border-purple-500/50 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-purple-950/30 transition-all text-center p-2"
                  >
                    <Cpu className="h-8 w-8 text-purple-400/60 mb-1" />
                    <span className="text-[10px] font-mono text-purple-300">
                      Click / Drop CPU Here
                    </span>
                  </div>
                )}
              </div>

              {/* Top-Center: RAM Memory DIMM Slots */}
              <div className="bg-slate-900/80 border-2 border-blue-500/30 rounded-xl p-3 flex flex-col items-center justify-center min-h-[160px] relative">
                <span className="absolute top-2 left-2 text-[10px] font-mono text-blue-400">
                  DDR5 DIMM Slots (A2/B2)
                </span>

                {installed.ram ? (
                  <div className="flex flex-col items-center">
                    <div className="flex gap-2">
                      <div className="w-5 h-20 bg-blue-600 rounded-sm border border-blue-300 flex items-center justify-center shadow-md">
                        <span className="text-[8px] font-mono text-white -rotate-90">DDR5</span>
                      </div>
                      <div className="w-5 h-20 bg-blue-600 rounded-sm border border-blue-300 flex items-center justify-center shadow-md">
                        <span className="text-[8px] font-mono text-white -rotate-90">16GB</span>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-blue-300 font-bold mt-1">
                      Dual-Channel Locked ✓
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemove("ram")}
                      className="h-6 text-[10px] text-red-400 hover:text-red-300 p-0 mt-0.5"
                    >
                      Eject RAM
                    </Button>
                  </div>
                ) : (
                  <div
                    onClick={() => handleInstall("ram")}
                    className="w-24 h-24 border-2 border-dashed border-blue-500/50 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-blue-950/30 transition-all text-center p-2"
                  >
                    <Sliders className="h-8 w-8 text-blue-400/60 mb-1" />
                    <span className="text-[10px] font-mono text-blue-300">
                      Click / Drop RAM Here
                    </span>
                  </div>
                )}
              </div>

              {/* Top-Right: M.2 NVMe Storage */}
              <div className="bg-slate-900/80 border-2 border-amber-500/30 rounded-xl p-3 flex flex-col items-center justify-center min-h-[160px] relative">
                <span className="absolute top-2 left-2 text-[10px] font-mono text-amber-400">
                  M.2 NVMe Gen4 Slot
                </span>

                {installed.storage ? (
                  <div className="flex flex-col items-center">
                    <div className="w-24 h-8 bg-amber-900/60 border border-amber-400 rounded flex items-center justify-center shadow">
                      <span className="text-[9px] font-mono text-amber-200 font-bold">1TB NVMe SSD</span>
                    </div>
                    <span className="text-[11px] font-mono text-amber-300 font-bold mt-2">
                      PCIe 4.0 Fast NVMe ✓
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemove("storage")}
                      className="h-6 text-[10px] text-red-400 hover:text-red-300 p-0 mt-0.5"
                    >
                      Unscrew SSD
                    </Button>
                  </div>
                ) : (
                  <div
                    onClick={() => handleInstall("storage")}
                    className="w-24 h-24 border-2 border-dashed border-amber-500/50 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-amber-950/30 transition-all text-center p-2"
                  >
                    <HardDrive className="h-8 w-8 text-amber-400/60 mb-1" />
                    <span className="text-[10px] font-mono text-amber-300">
                      Click / Drop SSD
                    </span>
                  </div>
                )}
              </div>

              {/* Bottom-Left & Center: PCIe x16 GPU Graphics Card Slot */}
              <div className="md:col-span-2 bg-slate-900/80 border-2 border-emerald-500/30 rounded-xl p-3 flex flex-col items-center justify-center min-h-[140px] relative">
                <span className="absolute top-2 left-2 text-[10px] font-mono text-emerald-400">
                  PCIe x16 GPU Slot
                </span>

                {installed.gpu ? (
                  <div className="w-full flex items-center justify-between px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-48 h-16 bg-gradient-to-r from-emerald-950 to-slate-900 border-2 border-emerald-500 rounded-lg flex items-center justify-around px-3 shadow-lg">
                        <div className={`w-10 h-10 rounded-full border border-emerald-400 flex items-center justify-center ${powerOn && postStatus === "PASSED" ? "animate-spin" : ""}`}>
                          <Fan className="h-6 w-6 text-emerald-400" />
                        </div>
                        <div className={`w-10 h-10 rounded-full border border-emerald-400 flex items-center justify-center ${powerOn && postStatus === "PASSED" ? "animate-spin" : ""}`}>
                          <Fan className="h-6 w-6 text-emerald-400" />
                        </div>
                      </div>
                      <div>
                        <span className="text-xs font-mono font-bold text-emerald-300 block">
                          RTX GPU Seated & Latched
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">DisplayPort 1.4 Active</span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemove("gpu")}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Unseat GPU
                    </Button>
                  </div>
                ) : (
                  <div
                    onClick={() => handleInstall("gpu")}
                    className="w-full max-w-md h-16 border-2 border-dashed border-emerald-500/50 rounded-xl flex items-center justify-center cursor-pointer hover:bg-emerald-950/30 transition-all gap-2"
                  >
                    <Monitor className="h-6 w-6 text-emerald-400/60" />
                    <span className="text-xs font-mono text-emerald-300">
                      Click / Drop Dedicated Graphics Card (GPU)
                    </span>
                  </div>
                )}
              </div>

              {/* Bottom-Right: Power Supply Unit & 24-Pin Cables */}
              <div className="bg-slate-900/80 border-2 border-pink-500/30 rounded-xl p-3 flex flex-col items-center justify-center min-h-[140px] relative">
                <span className="absolute top-2 left-2 text-[10px] font-mono text-pink-400">
                  Power Delivery (PSU & Cables)
                </span>

                {installed.psu && installed.cables ? (
                  <div className="flex flex-col items-center">
                    <div className="w-20 h-12 bg-pink-950/60 border border-pink-500 rounded flex items-center justify-center">
                      <Zap className="h-6 w-6 text-pink-400" />
                    </div>
                    <span className="text-[11px] font-mono text-pink-300 font-bold mt-1">
                      750W 24P Energized ✓
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        handleRemove("cables");
                        handleRemove("psu");
                      }}
                      className="h-6 text-[10px] text-red-400 hover:text-red-300 p-0 mt-0.5"
                    >
                      Disconnect PSU
                    </Button>
                  </div>
                ) : (
                  <div
                    onClick={() => {
                      if (!installed.psu) handleInstall("psu");
                      else handleInstall("cables");
                    }}
                    className="w-24 h-20 border-2 border-dashed border-pink-500/50 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-pink-950/30 transition-all text-center p-2"
                  >
                    <Zap className="h-6 w-6 text-pink-400/60 mb-1" />
                    <span className="text-[10px] font-mono text-pink-300">
                      {!installed.psu ? "Install PSU" : "Plug 24P Cable"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Oscilloscope & Voltage Rail Diagnostic View (Inspired by image 5 bottom) */
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 min-h-[380px] flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-2">
              <span className="flex items-center gap-2 text-cyan-400">
                <Activity className="h-4 w-4" />
                Digital Storage Oscilloscope (DSO-4000) • 200MHz Realtime
              </span>
              <span className="text-amber-400">Channel 1: 5.00V / DIV • Timebase: 2.5ns</span>
            </div>

            {/* Oscilloscope Waveform Display */}
            <div className="relative w-full h-56 bg-slate-950 border-2 border-cyan-800 rounded-lg p-2 overflow-hidden flex items-center justify-center">
              {/* Scope Grid */}
              <div
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                  backgroundImage: `linear-gradient(#06b6d4 1px, transparent 1px), linear-gradient(90deg, #06b6d4 1px, transparent 1px)`,
                  backgroundSize: "28px 28px",
                }}
              />

              {/* Live Signal Waveform SVG */}
              <svg viewBox="0 0 600 160" className="w-full h-full">
                {powerOn && postStatus === "PASSED" ? (
                  /* Clean clock square pulse wave */
                  <path
                    d="M 0 120 H 50 V 40 H 100 V 120 H 150 V 40 H 200 V 120 H 250 V 40 H 300 V 120 H 350 V 40 H 400 V 120 H 450 V 40 H 500 V 120 H 550 V 40 H 600"
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="3"
                    className="shadow-[0_0_12px_#06b6d4]"
                  />
                ) : (
                  /* Flat ground zero line */
                  <line x1="0" y1="120" x2="600" y2="120" stroke="#64748b" strokeWidth="2" strokeDasharray="4,4" />
                )}
              </svg>
            </div>

            {/* Diagnostic Rail Readouts */}
            <div className="grid grid-cols-4 gap-3 mt-3 text-center">
              <div className="bg-slate-900 border border-slate-800 p-2 rounded">
                <span className="text-[10px] font-mono text-slate-400 block">+12V Rail</span>
                <span className="text-base font-mono font-bold text-white">
                  {powerOn ? "12.08 V" : "0.00 V"}
                </span>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-2 rounded">
                <span className="text-[10px] font-mono text-slate-400 block">+5V Rail</span>
                <span className="text-base font-mono font-bold text-white">
                  {powerOn ? "5.02 V" : "0.00 V"}
                </span>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-2 rounded">
                <span className="text-[10px] font-mono text-slate-400 block">+3.3V Logic</span>
                <span className="text-base font-mono font-bold text-white">
                  {powerOn ? "3.31 V" : "0.00 V"}
                </span>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-2 rounded">
                <span className="text-[10px] font-mono text-slate-400 block">Clock Freq</span>
                <span className="text-base font-mono font-bold text-cyan-400">
                  {powerOn ? "100.0 MHz" : "OFF"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Diagnostic Power Test Bar */}
        <div className="mt-4 bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button
              size="lg"
              variant={powerOn ? "destructive" : "default"}
              onClick={handlePowerTest}
              className={`h-11 px-5 font-mono font-bold text-xs uppercase tracking-wider ${
                !powerOn ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""
              }`}
            >
              <Play className="h-4 w-4 mr-2" />
              {powerOn ? "Power Off System" : "Power On Boot Test"}
            </Button>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono font-bold text-white">
                  POST Status:
                </span>
                <Badge
                  variant="outline"
                  className={`text-xs font-mono ${
                    postStatus === "PASSED"
                      ? "border-emerald-500 text-emerald-400 bg-emerald-950/40"
                      : postStatus === "FAILED"
                      ? "border-red-500 text-red-400 bg-red-950/40"
                      : "border-slate-700 text-slate-400"
                  }`}
                >
                  {postStatus}
                </Badge>
              </div>
              {diagnosticError ? (
                <p className="text-xs text-red-400 mt-0.5">{diagnosticError}</p>
              ) : postStatus === "PASSED" ? (
                <p className="text-xs text-emerald-400 mt-0.5">
                  ADESUA BIOS v4.2 • Boot Device Ready • OS Loaded
                </p>
              ) : (
                <p className="text-xs text-slate-400 mt-0.5">
                  Assemble components and press Boot Test to verify hardware integrity.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-300">
              Assembly Progress: <span className="text-purple-400 font-bold">{installedCount}/{HARDWARE_CATALOG.length}</span>
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={handleAutoAssemble}
              className="text-xs border-slate-700 bg-slate-900 text-slate-300"
            >
              Auto-Assemble Blueprint
            </Button>
          </div>
        </div>
      </div>

      {/* Right Sidebar: Component Inventory Tray */}
      <div className="w-full lg:w-80 flex flex-col gap-4">
        {/* Scenario Objective Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center gap-2 text-purple-400 mb-2">
            <Cpu className="h-4 w-4" />
            <h4 className="text-sm font-semibold">Assembly Specification</h4>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-3">
            {scenario.objective}
          </p>
          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Assembly Steps:</span>
            {scenario.instructions.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                <span className="h-4 w-4 rounded-full bg-purple-950 text-purple-300 border border-purple-800 flex items-center justify-center text-[10px] shrink-0 font-mono mt-0.5">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Hardware Component Inventory Palette */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-2">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
            Component Inventory Tray
          </h4>

          <div className="space-y-2">
            {HARDWARE_CATALOG.map((item) => {
              const isSeated = installed[item.id];
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (isSeated) handleRemove(item.id);
                    else handleInstall(item.id);
                  }}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSeated
                      ? "bg-slate-950/70 border-slate-800 opacity-60 hover:opacity-100"
                      : "bg-slate-800/80 border-slate-700 hover:border-purple-500 shadow-md"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="p-2 rounded-lg"
                      style={{ backgroundColor: `${item.color}20`, color: item.color }}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="text-xs font-medium text-white block">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {item.slotName}
                      </span>
                    </div>
                  </div>

                  <Badge
                    variant="outline"
                    className={`text-[10px] ${
                      isSeated
                        ? "border-emerald-500 text-emerald-400"
                        : "border-purple-500 text-purple-300"
                    }`}
                  >
                    {isSeated ? "Slotted ✓" : "Click to Seat"}
                  </Badge>
                </div>
              );
            })}
          </div>
        </div>

        {/* Competencies */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Engineering Competencies:</span>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {scenario.skillsGained.map((skill, i) => (
              <Badge key={i} variant="secondary" className="text-[10px] bg-slate-800 text-purple-300 border border-purple-800/40">
                <CheckCircle2 className="h-3 w-3 mr-1 text-purple-400" />
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
