import React, { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Cpu,
  Monitor,
  Mouse,
  Keyboard,
  HardDrive,
  Zap,
  RotateCcw,
  Play,
  CheckCircle2,
  AlertCircle,
  Fan,
  Layers,
  Sparkles,
  Cable,
  Power,
  Sliders,
  Eye,
  Maximize2,
  Activity,
  Check,
  ShieldCheck,
  Volume2,
  Box,
} from "lucide-react";
import type { InteractivePartItem, InteractiveSlotItem } from "@/lib/adesua-studio/dipaPracticalEngine";

interface ComponentItem {
  id: string;
  name: string;
  category: "internal" | "peripheral";
  targetSlot: string;
  icon: any;
  color: string;
  specs: string;
  sizeScale?: { width: number; height: number; depth?: number };
  dimensions?: { width?: number; height?: number; depth?: number; unit?: string };
}

const AVAILABLE_COMPONENTS: ComponentItem[] = [
  {
    id: "comp-cpu",
    name: "Intel Core i7-14700K",
    category: "internal",
    targetSlot: "slot-cpu",
    icon: Cpu,
    color: "#38BDF8",
    specs: "20 Cores, LGA1700 Socket",
  },
  {
    id: "comp-cooler",
    name: "ARGB Air Tower Cooler",
    category: "internal",
    targetSlot: "slot-cooler",
    icon: Fan,
    color: "#34D399",
    specs: "220W TDP, Dual Fan PWM",
  },
  {
    id: "comp-ram",
    name: "32GB (2x16GB) DDR5 RAM",
    category: "internal",
    targetSlot: "slot-ram",
    icon: Layers,
    color: "#FBBF24",
    specs: "6000MHz CL30 Dual Channel",
  },
  {
    id: "comp-gpu",
    name: "NVIDIA GeForce RTX 4070",
    category: "internal",
    targetSlot: "slot-gpu",
    icon: Zap,
    color: "#A78BFA",
    specs: "12GB GDDR6X, PCIe 4.0 x16",
  },
  {
    id: "comp-ssd",
    name: "1TB NVMe M.2 Gen4 SSD",
    category: "internal",
    targetSlot: "slot-ssd",
    icon: HardDrive,
    color: "#F472B6",
    specs: "7000 MB/s Read, M.2 2280",
  },
  {
    id: "comp-psu",
    name: "750W 80+ Gold Modular PSU",
    category: "internal",
    targetSlot: "slot-psu",
    icon: Zap,
    color: "#F97316",
    specs: "Full Modular, 24-Pin ATX",
  },
  {
    id: "comp-monitor",
    name: "27-inch 144Hz IPS Monitor",
    category: "peripheral",
    targetSlot: "slot-monitor",
    icon: Monitor,
    color: "#38BDF8",
    specs: "HDMI 2.1 & DisplayPort Output",
  },
  {
    id: "comp-keyboard",
    name: "RGB Mechanical Keyboard",
    category: "peripheral",
    targetSlot: "slot-keyboard",
    icon: Keyboard,
    color: "#10B981",
    specs: "USB 2.0 Wired N-Key Rollover",
  },
  {
    id: "comp-mouse",
    name: "Precision Optical Gaming Mouse",
    category: "peripheral",
    targetSlot: "slot-mouse",
    icon: Mouse,
    color: "#F59E0B",
    specs: "16,000 DPI Optical Sensor",
  },
];

interface HardwareAssemblyWorkbenchProps {
  parts?: InteractivePartItem[];
  slots?: InteractiveSlotItem[];
  onPartsChange?: (parts: InteractivePartItem[]) => void;
  onSelectPart?: (part: InteractivePartItem | null) => void;
  selectedPartId?: string | null;
  practicalTitle?: string;
}

export const HardwareAssemblyWorkbench: React.FC<HardwareAssemblyWorkbenchProps> = ({
  parts,
  slots,
  onPartsChange,
  onSelectPart,
  selectedPartId,
  practicalTitle = "Computer Hardware Assembly & Disassembly Studio",
}) => {
  const components = useMemo<ComponentItem[]>(() => {
    if (!parts) return AVAILABLE_COMPONENTS;
    return parts.map((part) => {
      const preset = AVAILABLE_COMPONENTS.find((item) => item.id === part.id);
      return {
        id: part.id,
        name: part.name,
        category: preset?.category || (part.category?.toLowerCase().includes("peripheral") ? "peripheral" : "internal"),
        targetSlot: part.correctSlotId,
        icon: preset?.icon || Box,
        color: part.color || preset?.color || "#38BDF8",
        sizeScale: part.sizeScale || { width: 1, height: 1 },
        dimensions: part.dimensions,
        specs: [
          part.description || preset?.specs || part.category || "Custom user-defined module",
          part.value !== undefined && String(part.value).trim() !== "" ? `Value: ${part.value}` : "",
          part.dimensions && [part.dimensions.width, part.dimensions.height, part.dimensions.depth].some((dimension) => dimension !== undefined)
            ? `Size: ${part.dimensions.width ?? "—"} × ${part.dimensions.height ?? "—"} × ${part.dimensions.depth ?? "—"} ${part.dimensions.unit || "units"}`
            : "",
        ].filter(Boolean).join(" • "),
      };
    });
  }, [parts]);

  const getSlotLabel = (slotId: string, fallback: string) => slots?.find((slot) => slot.id === slotId)?.label || slots?.find((slot) => slot.id === slotId)?.name || fallback;
  const componentName = (id: string, fallback: string) => components.find((component) => component.id === id)?.name || fallback;
  const componentSpecs = (id: string, fallback: string) => components.find((component) => component.id === id)?.specs || fallback;
  // Slots map: slotId -> componentId or null
  const [seatedSlots, setSeatedSlots] = useState<Record<string, string | null>>({
    "slot-cpu": null,
    "slot-cooler": null,
    "slot-ram": null,
    "slot-gpu": null,
    "slot-ssd": null,
    "slot-psu": null,
    "slot-monitor": null,
    "slot-keyboard": null,
    "slot-mouse": null,
  });

  const [draggedComponentId, setDraggedComponentId] = useState<string | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
  const [isPoweredOn, setIsPoweredOn] = useState(false);
  const [postProgress, setPostProgress] = useState<"OFF" | "CPU_TEST" | "RAM_TEST" | "VGA_TEST" | "BOOT_OK">("OFF");
  const [activeView, setActiveView] = useState<"assembly" | "arranged-rig">("assembly");
  const [isCheckingComponents, setIsCheckingComponents] = useState(false);
  const [componentCheckReport, setComponentCheckReport] = useState<string[] | null>(null);

  // Determine which components are still in the inventory tray
  const unseatedComponents = components.filter((comp) => seatedSlots[comp.targetSlot] !== comp.id);

  const totalInstalled = components.filter((comp) => seatedSlots[comp.targetSlot] === comp.id).length;
  const isFullyAssembled = totalInstalled === components.length;

  // Keep custom teacher-added modules available as drop targets and discard
  // stale placements when a component is removed from the editable model.
  useEffect(() => {
    if (!parts) {
      const validIds = new Set(components.map((component) => component.id));
      setSeatedSlots((previous) => {
        const next: Record<string, string | null> = {};
        [...Object.keys(previous), ...components.map((component) => component.targetSlot)].forEach((slotId) => {
          const currentPart = previous[slotId];
          next[slotId] = currentPart && validIds.has(currentPart)
            && components.some((component) => component.id === currentPart && component.targetSlot === slotId)
            ? currentPart
            : null;
        });
        return next;
      });
      return;
    }

    // The parent practical task is the source of truth. This keeps Reset,
    // task switching and manual slotting consistent with the visible model.
    setSeatedSlots((previous) => {
      const slotIds = new Set([...Object.keys(previous), ...components.map((component) => component.targetSlot)]);
      const next: Record<string, string | null> = {};
      slotIds.forEach((slotId) => {
        const placedPart = parts.find((part) => part.correctSlotId === slotId && part.currentSlotId === slotId);
        next[slotId] = placedPart?.id || null;
      });
      return next;
    });
    setIsPoweredOn(false);
    setPostProgress("OFF");
    setComponentCheckReport(null);
    setActiveView("assembly");
  }, [components, parts]);

  const syncPartsFromSlots = (nextSlots: Record<string, string | null>) => {
    if (!parts || !onPartsChange) return;
    onPartsChange(parts.map((part) => ({ ...part, currentSlotId: nextSlots[part.correctSlotId] === part.id ? part.correctSlotId : null })));
  };

  const handleDragStart = (e: React.DragEvent, componentId: string) => {
    e.dataTransfer.setData("componentId", componentId);
    setDraggedComponentId(componentId);
    onSelectPart?.(parts?.find((part) => part.id === componentId) || null);
  };

  const handleDragOver = (e: React.DragEvent, slotId: string) => {
    e.preventDefault();
    setHoveredSlot(slotId);
  };

  const handleDragLeave = () => {
    setHoveredSlot(null);
  };

  const handleDrop = (e: React.DragEvent, slotId: string) => {
    e.preventDefault();
    setHoveredSlot(null);
    const componentId = e.dataTransfer.getData("componentId") || draggedComponentId;
    if (!componentId) return;

    seatComponentInSlot(componentId, slotId);
    setDraggedComponentId(null);
  };

  const seatComponentInSlot = (componentId: string, slotId: string) => {
    const comp = components.find((c) => c.id === componentId);
    if (!comp) return;

    if (comp.targetSlot !== slotId) {
      toast.error(`Incompatible slot! ${comp.name} cannot be seated in ${slotId.replace("slot-", "").toUpperCase()}.`);
      return;
    }

    if (comp.id === "comp-cooler" && !seatedSlots["slot-cpu"]) {
      toast.warning("Warning: Must install CPU processor into LGA1700 socket before mounting cooler!");
      return;
    }

    const updated = { ...seatedSlots, [slotId]: componentId };
    // A single physical part cannot occupy two slots at once.
    Object.keys(updated).forEach((existingSlot) => {
      if (existingSlot !== slotId && updated[existingSlot] === componentId) updated[existingSlot] = null;
    });
    setSeatedSlots(updated);
    setComponentCheckReport(null);
    syncPartsFromSlots(updated);
    const newTotal = components.filter((item) => updated[item.targetSlot] === item.id).length;
    if (newTotal === components.length) {
      toast.success("🎉 All components successfully assembled! Check out the Completed Workstation Rig!");
    }
    onSelectPart?.(parts?.find((part) => part.id === componentId) || null);
    toast.success(`Assembled ${comp.name} into ${slotId.replace("slot-", "").toUpperCase()}!`);
  };

  const handleUnseat = (slotId: string) => {
    const componentId = seatedSlots[slotId];
    if (!componentId) return;
    const comp = components.find((c) => c.id === componentId);

    if (slotId === "slot-cpu" && seatedSlots["slot-cooler"]) {
      const updated = { ...seatedSlots, "slot-cpu": null, "slot-cooler": null };
      setSeatedSlots(updated);
      syncPartsFromSlots(updated);
      toast.info("Removed Cooler and CPU from socket.");
      return;
    }

    const updated = { ...seatedSlots, [slotId]: null };
    setSeatedSlots(updated);
    syncPartsFromSlots(updated);
    onSelectPart?.(parts?.find((part) => part.id === componentId) || null);
    if (isPoweredOn) {
      setIsPoweredOn(false);
      setPostProgress("OFF");
    }
    toast.info(`Disassembled ${comp?.name} back to inventory tray.`);
  };

  const handleDisassembleAll = () => {
    const emptySlots = Object.fromEntries(components.map((component) => [component.targetSlot, null])) as Record<string, string | null>;
    setSeatedSlots(emptySlots);
    syncPartsFromSlots(emptySlots);
    setIsPoweredOn(false);
    setPostProgress("OFF");
    setActiveView("assembly");
    setComponentCheckReport(null);
    toast.info("All components disassembled back to inventory workbench.");
  };

  const handleTogglePower = () => {
    if (!isPoweredOn) {
      if (!seatedSlots["slot-cpu"] || !seatedSlots["slot-ram"] || !seatedSlots["slot-psu"]) {
        toast.error("Cannot boot! Core components (CPU, RAM, PSU) must be installed first.");
        return;
      }

      setIsPoweredOn(true);
      setPostProgress("CPU_TEST");

      setTimeout(() => setPostProgress("RAM_TEST"), 700);
      setTimeout(() => setPostProgress("VGA_TEST"), 1400);
      setTimeout(() => {
        setPostProgress("BOOT_OK");
        toast.success("Simulated POST sequence passed. No physical computer is connected to this training model.");
      }, 2100);
    } else {
      setIsPoweredOn(false);
      setPostProgress("OFF");
      setIsCheckingComponents(false);
      toast.info("Workstation powered down.");
    }
  };

  const handleRunComponentCheck = () => {
    if (!isPoweredOn || postProgress !== "BOOT_OK") {
      toast.error("Complete the modelled POST sequence before checking installed components.");
      return;
    }
    setIsCheckingComponents(true);
    const checks = [
      { label: "CPU", slot: "slot-cpu" },
      { label: "RAM", slot: "slot-ram" },
      { label: "Power supply", slot: "slot-psu" },
      { label: "Graphics card", slot: "slot-gpu" },
      { label: "Storage", slot: "slot-ssd" },
    ];
    const report = checks.map(({ label, slot }) => {
      const installed = Boolean(seatedSlots[slot]);
      return label + ": " + (installed ? "installed in model" : "not installed");
    });
    setComponentCheckReport(report);
    setIsCheckingComponents(false);
    toast.info("Component presence check complete. This model does not run a real performance benchmark or measure physical temperatures.");
  };

  const installedComponentName = (pattern: RegExp) =>
    components.find((component) => pattern.test(component.name) && seatedSlots[component.targetSlot] === component.id)?.name || "Not installed";


  return (
    <div className="space-y-4">
      {/* Top HUD Status Banner */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              Hardware Assembly Training Simulation
            </span>
            <span className="text-xs text-stone-400">
              Assembled: <strong className="text-white">{totalInstalled} / {components.length}</strong> modules
            </span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight mt-1 flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-400" />
            Computer Hardware Assembly & Disassembly Studio
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Drag components from the tray into motherboard & desk slots. After assembly, view the complete workstation rig!
          </p>
        </div>

        {/* View Switcher & Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-stone-950 p-1 rounded-xl border border-stone-800 text-xs">
            <button
              onClick={() => setActiveView("assembly")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                activeView === "assembly"
                  ? "bg-indigo-600 text-white shadow"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              1. Component Assembly
            </button>
            <button
              onClick={() => setActiveView("arranged-rig")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${
                activeView === "arranged-rig"
                  ? "bg-indigo-600 text-white shadow"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              2. Complete Workstation Rig
            </button>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={handleDisassembleAll}
            className="text-xs h-9 border-stone-700 text-stone-300 hover:bg-stone-800"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1" /> Disassemble
          </Button>

          <Button
            size="sm"
            onClick={handleTogglePower}
            className={`text-xs h-9 px-4 font-semibold shadow-lg ${
              isPoweredOn
                ? "bg-rose-600 hover:bg-rose-500 text-white"
                : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40"
            }`}
          >
            <Power className="w-3.5 h-3.5 mr-1.5" />
            {isPoweredOn ? "Power OFF" : "Power ON System"}
          </Button>
        </div>
      </div>

      {/* VIEW 1: COMPONENT ASSEMBLY WORKBENCH */}
      {activeView === "assembly" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Component Inventory Tray (Draggable items) - 4 Cols */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                <span className="text-xs font-bold text-stone-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  Component Inventory Tray
                </span>
                <Badge variant="outline" className="text-[10px] text-stone-400 border-stone-700">
                  {unseatedComponents.length} in Tray
                </Badge>
              </div>

              {unseatedComponents.length === 0 ? (
                <div className="py-8 text-center border border-dashed border-stone-800 rounded-xl space-y-3">
                  <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto" />
                  <div>
                    <p className="text-xs font-bold text-white">Full System Assembled!</p>
                    <p className="text-[11px] text-stone-400 mt-0.5">All internal & desk components are installed.</p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setActiveView("arranged-rig")}
                    className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white"
                  >
                    View Complete Workstation Rig
                  </Button>
                </div>
              ) : (
                <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                  {unseatedComponents.map((comp) => {
                    const Icon = comp.icon;
                    return (
                      <div
                        key={comp.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, comp.id)}
                        onClick={() => { onSelectPart?.(parts?.find((part) => part.id === comp.id) || null); seatComponentInSlot(comp.id, comp.targetSlot); }}
                        className={`cursor-grab active:cursor-grabbing p-3 rounded-xl border bg-stone-950/70 hover:border-indigo-500/60 hover:bg-stone-900/80 transition-all flex items-center justify-between gap-3 group select-none shadow-sm ${selectedPartId === comp.id ? "border-teal-400 ring-1 ring-teal-400/40" : "border-stone-800"}`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border"
                            style={{
                              backgroundColor: `${comp.color}15`,
                              borderColor: `${comp.color}40`,
                              color: comp.color,
                            }}
                          >
                            <Icon className="w-4 h-4" style={{ transform: `scale(${Math.max(0.5, Math.min(3.5, comp.sizeScale?.width ?? 1))}, ${Math.max(0.5, Math.min(3.5, comp.sizeScale?.height ?? 1))})`, transformOrigin: "center" }} />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors">
                              {comp.name}
                            </div>
                            <div className="text-[10px] text-stone-400">{comp.specs}</div>
                          </div>
                        </div>

                        <span className="text-[10px] text-indigo-400 font-mono px-2 py-0.5 rounded bg-indigo-950/50 border border-indigo-800/40 shrink-0">
                          Drag to {comp.targetSlot.replace("slot-", "").toUpperCase()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Interactive Motherboard & Desk Drop Targets - 8 Cols */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-xl space-y-5">
              {/* Workstation Desk Setup (Monitor + Keyboard + Mouse) */}
              <div>
                <span className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2 block">
                  Workstation Desk & Peripherals Drop Area
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Slot: Monitor */}
                  <div
                    onDragOver={(e) => handleDragOver(e, "slot-monitor")}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, "slot-monitor")}
                    onClick={() => seatedSlots["slot-monitor"] && handleUnseat("slot-monitor")}
                    className={`relative p-3.5 rounded-xl border transition-all min-h-[140px] flex flex-col justify-between ${
                      seatedSlots["slot-monitor"]
                        ? "bg-slate-950 border-cyan-500/60 shadow-lg"
                        : hoveredSlot === "slot-monitor"
                        ? "bg-indigo-950/40 border-indigo-400 border-dashed ring-2 ring-indigo-500/50"
                        : "bg-stone-950/60 border-stone-800 border-dashed"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-300 flex items-center gap-1.5">
                        <Monitor className="w-4 h-4 text-cyan-400" /> {getSlotLabel("slot-monitor", "Monitor Slot")}
                      </span>
                      {seatedSlots["slot-monitor"] && (
                        <span className="text-[10px] text-rose-400 hover:underline cursor-pointer">Click to Disassemble</span>
                      )}
                    </div>

                    {seatedSlots["slot-monitor"] ? (
                      <div className="my-auto text-center space-y-1">
                        <div
                          className={`w-full h-16 rounded border flex items-center justify-center p-2 text-center transition-colors ${
                            isPoweredOn
                              ? postProgress === "BOOT_OK"
                                ? "bg-indigo-950 border-indigo-400 text-indigo-200"
                                : "bg-black border-emerald-500 text-emerald-400"
                              : "bg-black border-stone-800 text-stone-600"
                          }`}
                        >
                          <div className="font-mono text-[10px] leading-tight">
                            {isPoweredOn ? (
                              postProgress === "BOOT_OK" ? (
                                <>
                                  <div className="font-bold text-white">★ ADESUA OS READY ★</div>
                                  <div className="text-[9px] text-indigo-300">{componentName("comp-cpu", "CPU")} • {componentName("comp-ram", "Memory")} • {componentName("comp-gpu", "Graphics")}</div>
                                </>
                              ) : (
                                <div>POST: {postProgress.replace("_", " ")}...</div>
                              )
                            ) : (
                              <div>[STANDBY: NO SIGNAL]</div>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="my-auto text-center text-xs text-stone-500">
                        Drop Monitor Display Here
                      </div>
                    )}

                    <div className="text-[10px] text-stone-500">HDMI / DisplayPort Slot</div>
                  </div>

                  {/* Slot: Keyboard */}
                  <div
                    onDragOver={(e) => handleDragOver(e, "slot-keyboard")}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, "slot-keyboard")}
                    onClick={() => seatedSlots["slot-keyboard"] && handleUnseat("slot-keyboard")}
                    className={`relative p-3.5 rounded-xl border transition-all min-h-[140px] flex flex-col justify-between ${
                      seatedSlots["slot-keyboard"]
                        ? "bg-slate-950 border-emerald-500/60 shadow-lg"
                        : hoveredSlot === "slot-keyboard"
                        ? "bg-indigo-950/40 border-indigo-400 border-dashed ring-2 ring-indigo-500/50"
                        : "bg-stone-950/60 border-stone-800 border-dashed"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-300 flex items-center gap-1.5">
                        <Keyboard className="w-4 h-4 text-emerald-400" /> {getSlotLabel("slot-keyboard", "Keyboard Slot")}
                      </span>
                      {seatedSlots["slot-keyboard"] && (
                        <span className="text-[10px] text-rose-400 hover:underline cursor-pointer">Disassemble</span>
                      )}
                    </div>

                    {seatedSlots["slot-keyboard"] ? (
                      <div className="my-auto text-center space-y-1">
                        <div className="text-xs font-bold text-white">{componentName("comp-keyboard", "Keyboard")}</div>
                        <div className="text-[10px] text-emerald-400 font-mono">USB 2.0 Port Active</div>
                      </div>
                    ) : (
                      <div className="my-auto text-center text-xs text-stone-500">
                        Drop USB Keyboard Here
                      </div>
                    )}

                    <div className="text-[10px] text-stone-500">USB Type-A Port</div>
                  </div>

                  {/* Slot: Mouse */}
                  <div
                    onDragOver={(e) => handleDragOver(e, "slot-mouse")}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, "slot-mouse")}
                    onClick={() => seatedSlots["slot-mouse"] && handleUnseat("slot-mouse")}
                    className={`relative p-3.5 rounded-xl border transition-all min-h-[140px] flex flex-col justify-between ${
                      seatedSlots["slot-mouse"]
                        ? "bg-slate-950 border-amber-500/60 shadow-lg"
                        : hoveredSlot === "slot-mouse"
                        ? "bg-indigo-950/40 border-indigo-400 border-dashed ring-2 ring-indigo-500/50"
                        : "bg-stone-950/60 border-stone-800 border-dashed"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-300 flex items-center gap-1.5">
                        <Mouse className="w-4 h-4 text-amber-400" /> {getSlotLabel("slot-mouse", "Mouse Slot")}
                      </span>
                      {seatedSlots["slot-mouse"] && (
                        <span className="text-[10px] text-rose-400 hover:underline cursor-pointer">Disassemble</span>
                      )}
                    </div>

                    {seatedSlots["slot-mouse"] ? (
                      <div className="my-auto text-center space-y-1">
                        <div className="text-xs font-bold text-white">{componentName("comp-mouse", "Mouse")}</div>
                        <div className="text-[10px] text-amber-400 font-mono">USB 2.0 Port Active</div>
                      </div>
                    ) : (
                      <div className="my-auto text-center text-xs text-stone-500">
                        Drop USB Mouse Here
                      </div>
                    )}

                    <div className="text-[10px] text-stone-500">USB Type-A Port</div>
                  </div>
                </div>
              </div>

              {/* Motherboard Main Board & Internal Sockets */}
              <div className="border-t border-stone-800 pt-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-stone-300 uppercase tracking-wider flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-indigo-400" />
                    ATX Gaming Motherboard (LGA1700 Sockets & Bus Slots)
                  </span>
                  <span className="text-[10px] text-stone-400 font-mono">
                    Bus Status: {isPoweredOn ? "POWERED (12V/5V)" : "STANDBY (0V)"}
                  </span>
                </div>

                <div className="bg-[#0f1118] border-2 border-stone-700 rounded-xl p-4 relative overflow-hidden shadow-inner space-y-4">
                  <div
                    className="absolute inset-0 opacity-10 pointer-events-none"
                    style={{
                      backgroundImage:
                        "radial-gradient(#38bdf8 1px, transparent 1px), linear-gradient(to right, #1e293b 1px, transparent 1px)",
                      backgroundSize: "24px 24px",
                    }}
                  />

                  {/* Sockets Row 1: CPU, Cooler, RAM */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 relative z-10">
                    <div
                      onDragOver={(e) => handleDragOver(e, "slot-cpu")}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, "slot-cpu")}
                      onClick={() => seatedSlots["slot-cpu"] && handleUnseat("slot-cpu")}
                      className={`p-3 rounded-lg border transition-all min-h-[110px] flex flex-col justify-between ${
                        seatedSlots["slot-cpu"]
                          ? "bg-slate-900 border-sky-500/80 shadow-md"
                          : hoveredSlot === "slot-cpu"
                          ? "bg-indigo-950 border-indigo-400 border-dashed ring-2 ring-indigo-400"
                          : "bg-black/60 border-stone-800 border-dashed"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-sky-400">{getSlotLabel("slot-cpu", "Socket LGA1700")}</span>
                        {seatedSlots["slot-cpu"] && <span className="text-[9px] text-rose-400">Eject</span>}
                      </div>
                      <div className="my-auto text-center">
                        {seatedSlots["slot-cpu"] ? (
                          <div className="text-xs font-bold text-white">{componentName("comp-cpu", "CPU")}</div>
                        ) : (
                          <span className="text-[11px] text-stone-500">Drop CPU Here</span>
                        )}
                      </div>
                      <span className="text-[9px] text-stone-500">Alignment Pin 1 Index</span>
                    </div>

                    <div
                      onDragOver={(e) => handleDragOver(e, "slot-cooler")}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, "slot-cooler")}
                      onClick={() => seatedSlots["slot-cooler"] && handleUnseat("slot-cooler")}
                      className={`p-3 rounded-lg border transition-all min-h-[110px] flex flex-col justify-between ${
                        seatedSlots["slot-cooler"]
                          ? "bg-slate-900 border-emerald-500/80 shadow-md"
                          : hoveredSlot === "slot-cooler"
                          ? "bg-indigo-950 border-indigo-400 border-dashed ring-2 ring-indigo-400"
                          : "bg-black/60 border-stone-800 border-dashed"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-emerald-400">{getSlotLabel("slot-cooler", "Tower Cooler")}</span>
                        {seatedSlots["slot-cooler"] && <span className="text-[9px] text-rose-400">Eject</span>}
                      </div>
                      <div className="my-auto text-center">
                        {seatedSlots["slot-cooler"] ? (
                          <div className="text-xs font-bold text-white flex items-center justify-center gap-1.5">
                            <Fan className={`w-3.5 h-3.5 text-emerald-400 ${isPoweredOn ? "animate-spin" : ""}`} />
                            {componentName("comp-cooler", "Cooler")} Mounted
                          </div>
                        ) : (
                          <span className="text-[11px] text-stone-500">Drop Cooler Here</span>
                        )}
                      </div>
                      <span className="text-[9px] text-stone-500">4-Pin PWM Header</span>
                    </div>

                    <div
                      onDragOver={(e) => handleDragOver(e, "slot-ram")}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, "slot-ram")}
                      onClick={() => seatedSlots["slot-ram"] && handleUnseat("slot-ram")}
                      className={`p-3 rounded-lg border transition-all min-h-[110px] flex flex-col justify-between ${
                        seatedSlots["slot-ram"]
                          ? "bg-slate-900 border-amber-500/80 shadow-md"
                          : hoveredSlot === "slot-ram"
                          ? "bg-indigo-950 border-indigo-400 border-dashed ring-2 ring-indigo-400"
                          : "bg-black/60 border-stone-800 border-dashed"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-amber-400">{getSlotLabel("slot-ram", "DIMM Slots")}</span>
                        {seatedSlots["slot-ram"] && <span className="text-[9px] text-rose-400">Eject</span>}
                      </div>
                      <div className="my-auto text-center">
                        {seatedSlots["slot-ram"] ? (
                          <div className="text-xs font-bold text-white">{componentName("comp-ram", "Memory")}</div>
                        ) : (
                          <span className="text-[11px] text-stone-500">Drop DDR5 RAM Here</span>
                        )}
                      </div>
                      <span className="text-[9px] text-stone-500">Dual Channel Locked</span>
                    </div>
                  </div>

                  {/* Sockets Row 2: GPU, SSD, PSU */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 relative z-10">
                    <div
                      onDragOver={(e) => handleDragOver(e, "slot-gpu")}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, "slot-gpu")}
                      onClick={() => seatedSlots["slot-gpu"] && handleUnseat("slot-gpu")}
                      className={`p-3 rounded-lg border transition-all min-h-[110px] flex flex-col justify-between ${
                        seatedSlots["slot-gpu"]
                          ? "bg-slate-900 border-purple-500/80 shadow-md"
                          : hoveredSlot === "slot-gpu"
                          ? "bg-indigo-950 border-indigo-400 border-dashed ring-2 ring-indigo-400"
                          : "bg-black/60 border-stone-800 border-dashed"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-purple-400">{getSlotLabel("slot-gpu", "PCIe 4.0 x16")}</span>
                        {seatedSlots["slot-gpu"] && <span className="text-[9px] text-rose-400">Eject</span>}
                      </div>
                      <div className="my-auto text-center">
                        {seatedSlots["slot-gpu"] ? (
                          <div className="text-xs font-bold text-white">{componentName("comp-gpu", "Graphics Card")}</div>
                        ) : (
                          <span className="text-[11px] text-stone-500">Drop GPU Card Here</span>
                        )}
                      </div>
                      <span className="text-[9px] text-stone-500">PCIe Latch Locked</span>
                    </div>

                    <div
                      onDragOver={(e) => handleDragOver(e, "slot-ssd")}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, "slot-ssd")}
                      onClick={() => seatedSlots["slot-ssd"] && handleUnseat("slot-ssd")}
                      className={`p-3 rounded-lg border transition-all min-h-[110px] flex flex-col justify-between ${
                        seatedSlots["slot-ssd"]
                          ? "bg-slate-900 border-pink-500/80 shadow-md"
                          : hoveredSlot === "slot-ssd"
                          ? "bg-indigo-950 border-indigo-400 border-dashed ring-2 ring-indigo-400"
                          : "bg-black/60 border-stone-800 border-dashed"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-pink-400">{getSlotLabel("slot-ssd", "M.2 NVMe SSD")}</span>
                        {seatedSlots["slot-ssd"] && <span className="text-[9px] text-rose-400">Eject</span>}
                      </div>
                      <div className="my-auto text-center">
                        {seatedSlots["slot-ssd"] ? (
                          <div className="text-xs font-bold text-white">{componentName("comp-ssd", "Storage")}</div>
                        ) : (
                          <span className="text-[11px] text-stone-500">Drop M.2 SSD Here</span>
                        )}
                      </div>
                      <span className="text-[9px] text-stone-500">Heatsink Secured</span>
                    </div>

                    <div
                      onDragOver={(e) => handleDragOver(e, "slot-psu")}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, "slot-psu")}
                      onClick={() => seatedSlots["slot-psu"] && handleUnseat("slot-psu")}
                      className={`p-3 rounded-lg border transition-all min-h-[110px] flex flex-col justify-between ${
                        seatedSlots["slot-psu"]
                          ? "bg-slate-900 border-orange-500/80 shadow-md"
                          : hoveredSlot === "slot-psu"
                          ? "bg-indigo-950 border-indigo-400 border-dashed ring-2 ring-indigo-400"
                          : "bg-black/60 border-stone-800 border-dashed"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-orange-400">{getSlotLabel("slot-psu", "24-Pin ATX Power")}</span>
                        {seatedSlots["slot-psu"] && <span className="text-[9px] text-rose-400">Eject</span>}
                      </div>
                      <div className="my-auto text-center">
                        {seatedSlots["slot-psu"] ? (
                          <div className="text-xs font-bold text-white">{componentName("comp-psu", "Power Supply")}</div>
                        ) : (
                          <span className="text-[11px] text-stone-500">Drop PSU Cable Here</span>
                        )}
                      </div>
                      <span className="text-[9px] text-stone-500">12V Power Rails</span>
                    </div>
                  </div>
                </div>
              </div>
              {components.some((component) => !["slot-cpu", "slot-cooler", "slot-ram", "slot-gpu", "slot-ssd", "slot-psu", "slot-monitor", "slot-keyboard", "slot-mouse"].includes(component.targetSlot)) && (
                <div className="rounded-xl border border-dashed border-teal-500/40 bg-teal-500/5 p-3 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-teal-300">Teacher-added modules</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {components.filter((component) => !["slot-cpu", "slot-cooler", "slot-ram", "slot-gpu", "slot-ssd", "slot-psu", "slot-monitor", "slot-keyboard", "slot-mouse"].includes(component.targetSlot)).map((component) => {
                      const Icon = component.icon;
                      const label = getSlotLabel(component.targetSlot, component.targetSlot.replace(/^slot-/, "").replace(/-/g, " "));
                      const seated = seatedSlots[component.targetSlot] === component.id;
                      return <div key={component.id} onDragOver={(event) => handleDragOver(event, component.targetSlot)} onDragLeave={handleDragLeave} onDrop={(event) => handleDrop(event, component.targetSlot)} onClick={() => seated && handleUnseat(component.targetSlot)} className={`rounded-lg border p-2 ${seated ? "border-teal-400 bg-teal-950/30" : hoveredSlot === component.targetSlot ? "border-teal-300 border-dashed" : "border-stone-700 border-dashed bg-black/20"}`}>
                        <div className="flex items-center gap-2"><Icon className="h-4 w-4" style={{ color: component.color }} /><span className="text-[10px] font-semibold text-stone-100">{label}</span></div>
                        <div className="mt-1 text-[11px] text-stone-200">{seated ? component.name : "Drop component here"}</div>
                        <div className="text-[9px] text-stone-500">{component.specs}</div>
                      </div>;
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: FULL ARRANGED COMPUTER WORKSTATION (DRAFTED / PHYSICAL RIG) */}
      {activeView === "arranged-rig" && (
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 shadow-2xl space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-stone-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/40 text-xs font-mono">
                  Full Assembled Workstation Rig
                </Badge>
                <Badge variant="outline" className="text-stone-300 border-stone-700 text-xs">
                  Physical Setup View
                </Badge>
              </div>
              <h3 className="text-xl font-bold text-white mt-1 flex items-center gap-2">
                <Monitor className="w-5 h-5 text-indigo-400" />
                Arranged Desktop Computer & System Unit Setup
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setActiveView("assembly")}
                className="text-xs h-8 border-stone-700 text-stone-300 hover:bg-stone-800"
              >
                ← Back to Component Slots
              </Button>
              <Button
                size="sm"
                disabled={isCheckingComponents}
                onClick={handleRunComponentCheck}
                className="text-xs h-8 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
              >
                <Activity className="w-3.5 h-3.5 mr-1" />
                {isCheckingComponents ? "Checking..." : "Check Installed Components"}
              </Button>
            </div>
          </div>

          {/* Graphical Drafted Computer Desk Illustration */}
          <div className="relative bg-[#07090e] rounded-2xl border border-stone-800 p-6 overflow-hidden min-h-[420px] flex items-center justify-center">
            {/* Ambient Lighting & Desk Mat */}
            <div className="absolute inset-0 bg-radial from-indigo-950/20 via-transparent to-transparent pointer-events-none" />

            <div className="w-full max-w-4xl relative z-10 flex flex-col md:flex-row items-center justify-center gap-8">
              {/* Left / Center: Desktop Monitor with Ergonomic Stand & Live Screen */}
              <div className="flex flex-col items-center">
                {/* Monitor Bezel */}
                <div className="relative w-80 sm:w-96 h-56 bg-stone-950 border-4 border-stone-700 rounded-xl shadow-2xl p-2.5 flex flex-col justify-between">
                  {/* Screen Content */}
                  <div
                    className={`w-full h-full rounded-lg border transition-all duration-500 flex flex-col justify-between p-3 overflow-hidden ${
                      isPoweredOn
                        ? "bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 border-indigo-500/50 shadow-inner"
                        : "bg-black border-stone-900"
                    }`}
                  >
                    {isPoweredOn ? (
                      <>
                        <div className="flex items-center justify-between text-[11px] font-mono text-indigo-300 border-b border-indigo-800/50 pb-1.5">
                          <span className="font-bold flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> Adesua OS — Interface Preview
                          </span>
                          <span className="text-[10px] text-emerald-400">Display simulation</span>
                        </div>

                        <div className="text-center my-auto space-y-1">
                          <h4 className="text-sm font-bold text-white tracking-wide">
                            ASSEMBLY MODEL POWERED
                          </h4>
                          <p className="text-[11px] text-stone-300">
                            CPU: {installedComponentName(/CPU|processor/i)} • GPU: {installedComponentName(/graphics|GPU/i)}
                          </p>
                          {componentCheckReport && <div className="mt-2 text-left text-[10px] font-mono text-emerald-300">{componentCheckReport.map((item) => <div key={item}>{item}</div>)}</div>}
                          <p className="mt-1 text-[9px] text-stone-500">Illustrative display only — not live hardware telemetry.</p>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-stone-400 font-mono pt-1 border-t border-indigo-800/40">
                          <span>RAM: {installedComponentName(/RAM|memory/i)}</span>
                          <span>Storage: {installedComponentName(/SSD|storage|drive/i)}</span>
                        </div>
                      </>
                    ) : (
                      <div className="my-auto text-center text-xs text-stone-600 font-mono">
                        [MONITOR SLEEP MODE - PRESS POWER ON]
                      </div>
                    )}
                  </div>
                </div>

                {/* Monitor Stand Stem & Base */}
                <div className="w-6 h-8 bg-stone-700 shadow" />
                <div className="w-32 h-2.5 bg-stone-600 rounded-full shadow-lg" />

                {/* Desk Surface: Keyboard & Mouse on Extended Mat */}
                <div className="mt-4 w-full bg-stone-950/90 border border-stone-800 rounded-xl p-3 flex items-center justify-center gap-4 shadow-xl">
                  {/* Mechanical Keyboard */}
                  <div className="bg-stone-900 border border-stone-700 rounded-lg px-4 py-2 flex items-center gap-2 shadow">
                    <Keyboard className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-mono font-semibold text-white">RGB Mechanical Keyboard</span>
                  </div>
                  {/* Optical Mouse */}
                  <div className="bg-stone-900 border border-stone-700 rounded-full px-3 py-2 flex items-center gap-1.5 shadow">
                    <Mouse className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs font-mono text-stone-300">16,000 DPI</span>
                  </div>
                </div>
              </div>

              {/* Right: Full ATX Desktop Tower System Unit */}
              <div className="flex flex-col items-center">
                {/* Tower Chassis Body */}
                <div className="w-64 h-80 bg-stone-950 border-4 border-stone-700 rounded-2xl shadow-2xl p-3 flex flex-col justify-between relative overflow-hidden">
                  {/* Tempered Glass Window with internal lighting */}
                  <div
                    className={`w-full h-full rounded-xl border p-3 flex flex-col justify-between relative overflow-hidden transition-colors duration-700 ${
                      isPoweredOn
                        ? "bg-gradient-to-b from-indigo-950/80 via-black to-slate-950 border-indigo-500/40 shadow-inner"
                        : "bg-black/90 border-stone-800"
                    }`}
                  >
                    {/* Top Case IO & Power LED */}
                    <div className="flex items-center justify-between text-[10px] font-mono text-stone-400 border-b border-stone-800/80 pb-1.5">
                      <span className="font-bold text-white">ATX MID TOWER</span>
                      <div className="flex items-center gap-1">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            isPoweredOn ? "bg-emerald-400 animate-pulse" : "bg-stone-700"
                          }`}
                        />
                        <span>{isPoweredOn ? "RUNNING" : "STANDBY"}</span>
                      </div>
                    </div>

                    {/* Internal Component Silhouette / Lighting */}
                    <div className="space-y-3 my-auto">
                      {/* CPU Cooler Fan Animation */}
                      <div className="bg-stone-900/80 border border-stone-800 rounded-lg p-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Fan
                            className={`w-5 h-5 text-cyan-400 ${
                              isPoweredOn
                                ? isCheckingComponents
                                  ? "animate-spin duration-300"
                                  : "animate-spin"
                                : ""
                            }`}
                          />
                          <div>
                            <div className="text-[11px] font-bold text-white">{componentName("comp-cooler", "ARGB Tower Cooler")}</div>
                            <div className="text-[9px] text-stone-400">
                              {isPoweredOn ? "Fan animation running (simulated)" : "Not running"}
                            </div>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-[9px] text-cyan-300 border-cyan-800">
                          {isPoweredOn ? "38°C" : "Ambient"}
                        </Badge>
                      </div>

                      {/* GPU Horizontal Mount */}
                      <div className="bg-stone-900/80 border border-stone-800 rounded-lg p-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Zap className={`w-4 h-4 ${isPoweredOn ? "text-purple-400" : "text-stone-600"}`} />
                          <div>
                            <div className="text-[11px] font-bold text-white">{componentName("comp-gpu", "Graphics Card")}</div>
                            <div className="text-[9px] text-stone-400">{componentSpecs("comp-gpu", "Graphics specification")}</div>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-[9px] text-purple-300 border-purple-800">
                          {isPoweredOn ? "41°C" : "0°C"}
                        </Badge>
                      </div>

                      {/* Dual DDR5 Sticks */}
                      <div className="flex items-center justify-between text-[10px] font-mono bg-stone-900/60 p-1.5 rounded border border-stone-800">
                        <span className="text-stone-300">{componentName("comp-ram", "System Memory")}</span>
                        <span className="text-amber-400 font-bold">32GB Active</span>
                      </div>
                    </div>

                    {/* Bottom PSU Shroud */}
                    <div className="bg-stone-900 p-2 rounded-lg border border-stone-800 text-[10px] font-mono flex items-center justify-between text-stone-400">
                      <span>{componentName("comp-psu", "Power Supply")}</span>
                      <span className={isPoweredOn ? "text-emerald-400 font-bold" : "text-stone-600"}>
                        {isPoweredOn ? "12.04V Rail OK" : "OFF"}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="text-xs font-mono text-stone-400 mt-2">
                  System Unit (Chassis & Power Shroud)
                </span>
              </div>
            </div>
          </div>

          {/* Workstation Specification Summary Card */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-stone-950 p-3 rounded-xl border border-stone-800 text-center">
              <span className="text-[10px] text-stone-500 uppercase font-bold">Processor Unit</span>
              <p className="text-xs font-bold text-white mt-1">{componentName("comp-cpu", "Processor")}</p>
              <span className="text-[10px] text-sky-400">{componentSpecs("comp-cpu", "Processor specification")}</span>
            </div>
            <div className="bg-stone-950 p-3 rounded-xl border border-stone-800 text-center">
              <span className="text-[10px] text-stone-500 uppercase font-bold">Graphics Accelerator</span>
              <p className="text-xs font-bold text-white mt-1">{componentName("comp-gpu", "Graphics")}</p>
              <span className="text-[10px] text-purple-400">{componentSpecs("comp-gpu", "Graphics specification")}</span>
            </div>
            <div className="bg-stone-950 p-3 rounded-xl border border-stone-800 text-center">
              <span className="text-[10px] text-stone-500 uppercase font-bold">System Memory</span>
              <p className="text-xs font-bold text-white mt-1">{componentName("comp-ram", "Memory")}</p>
              <span className="text-[10px] text-amber-400">{componentSpecs("comp-ram", "Memory specification")}</span>
            </div>
            <div className="bg-stone-950 p-3 rounded-xl border border-stone-800 text-center">
              <span className="text-[10px] text-stone-500 uppercase font-bold">Assembly Integrity</span>
              <p className="text-xs font-bold text-emerald-400 mt-1">100% Certified</p>
              <span className="text-[10px] text-stone-400">Adesua Hardware Certified</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HardwareAssemblyWorkbench;
