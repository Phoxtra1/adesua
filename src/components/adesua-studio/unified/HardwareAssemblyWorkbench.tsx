import React, { useState } from "react";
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
} from "lucide-react";

interface ComponentItem {
  id: string;
  name: string;
  category: "internal" | "peripheral";
  targetSlot: string;
  icon: any;
  color: string;
  specs: string;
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

export const HardwareAssemblyWorkbench: React.FC = () => {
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

  // Determine which components are still in the inventory tray
  const unseatedComponents = AVAILABLE_COMPONENTS.filter(
    (comp) => !Object.values(seatedSlots).includes(comp.id)
  );

  const totalInstalled = Object.values(seatedSlots).filter(Boolean).length;
  const isFullyAssembled = totalInstalled === AVAILABLE_COMPONENTS.length;

  const handleDragStart = (e: React.DragEvent, componentId: string) => {
    e.dataTransfer.setData("componentId", componentId);
    setDraggedComponentId(componentId);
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

  // Also support click-to-seat for quick access and mobile touch devices
  const seatComponentInSlot = (componentId: string, slotId: string) => {
    const comp = AVAILABLE_COMPONENTS.find((c) => c.id === componentId);
    if (!comp) return;

    // Check if slot matches component requirements
    if (comp.targetSlot !== slotId) {
      toast.error(`Incompatible slot! ${comp.name} cannot be seated in ${slotId.replace("slot-", "").toUpperCase()}.`);
      return;
    }

    // Dependency check: Cooler requires CPU first
    if (comp.id === "comp-cooler" && !seatedSlots["slot-cpu"]) {
      toast.warning("Warning: Must install CPU processor into LGA1700 socket before mounting cooler!");
      return;
    }

    setSeatedSlots((prev) => ({ ...prev, [slotId]: componentId }));
    toast.success(`Successfully assembled ${comp.name} into ${slotId.replace("slot-", "").toUpperCase()}!`);
  };

  const handleUnseat = (slotId: string) => {
    const componentId = seatedSlots[slotId];
    if (!componentId) return;
    const comp = AVAILABLE_COMPONENTS.find((c) => c.id === componentId);

    // If removing CPU, cooler must also be removed
    if (slotId === "slot-cpu" && seatedSlots["slot-cooler"]) {
      setSeatedSlots((prev) => ({
        ...prev,
        "slot-cpu": null,
        "slot-cooler": null,
      }));
      toast.info("Removed Cooler and CPU from socket.");
      return;
    }

    setSeatedSlots((prev) => ({ ...prev, [slotId]: null }));
    if (isPoweredOn) {
      setIsPoweredOn(false);
      setPostProgress("OFF");
    }
    toast.info(`Disassembled ${comp?.name} back to inventory tray.`);
  };

  const handleDisassembleAll = () => {
    setSeatedSlots({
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
    setIsPoweredOn(false);
    setPostProgress("OFF");
    toast.info("All components disassembled back to inventory workbench.");
  };

  const handleTogglePower = () => {
    if (!isPoweredOn) {
      if (!seatedSlots["slot-cpu"] || !seatedSlots["slot-ram"] || !seatedSlots["slot-psu"]) {
        toast.error("Cannot boot! Core components (CPU, RAM, PSU) must be installed first.");
        return;
      }
      if (!seatedSlots["slot-monitor"]) {
        toast.warning("PC powered on, but no Monitor is connected to display output!");
      }

      setIsPoweredOn(true);
      setPostProgress("CPU_TEST");

      // Sequential POST diagnostics
      setTimeout(() => setPostProgress("RAM_TEST"), 700);
      setTimeout(() => setPostProgress("VGA_TEST"), 1400);
      setTimeout(() => {
        setPostProgress("BOOT_OK");
        toast.success("POST Diagnostics Passed! Adesua OS UEFI Booting...");
      }, 2100);
    } else {
      setIsPoweredOn(false);
      setPostProgress("OFF");
      toast.info("Workstation powered down.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top HUD Status Banner */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              Hardware Laboratory Workbench
            </span>
            <span className="text-xs text-stone-400">
              Assembled: <strong className="text-white">{totalInstalled} / {AVAILABLE_COMPONENTS.length}</strong> modules
            </span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight mt-1 flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-400" />
            Computer Hardware Assembly & Disassembly Studio
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Drag components from the tray and drop them into designated motherboard & desk slots.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            onClick={handleDisassembleAll}
            className="text-xs h-9 border-stone-700 text-stone-300 hover:bg-stone-800"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Disassemble All
          </Button>

          <Button
            size="sm"
            onClick={handleTogglePower}
            className={`text-xs h-9 px-4 font-semibold shadow-lg ${
              isPoweredOn
                ? "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/30"
                : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40"
            }`}
          >
            <Power className="w-3.5 h-3.5 mr-1.5" />
            {isPoweredOn ? "Power OFF" : "Power ON System"}
          </Button>
        </div>
      </div>

      {/* Main Assembly Grid */}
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
              <div className="py-8 text-center border border-dashed border-stone-800 rounded-xl space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <p className="text-xs font-semibold text-stone-300">All components installed!</p>
                <p className="text-[11px] text-stone-500">Press 'Power ON System' to run POST boot.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {unseatedComponents.map((comp) => {
                  const Icon = comp.icon;
                  return (
                    <div
                      key={comp.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, comp.id)}
                      onClick={() => seatComponentInSlot(comp.id, comp.targetSlot)}
                      className="cursor-grab active:cursor-grabbing p-3 rounded-xl border border-stone-800 bg-stone-950/70 hover:border-indigo-500/60 hover:bg-stone-900/80 transition-all flex items-center justify-between gap-3 group select-none shadow-sm"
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
                          <Icon className="w-4 h-4" />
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
                      <Monitor className="w-4 h-4 text-cyan-400" /> Monitor Slot
                    </span>
                    {seatedSlots["slot-monitor"] && (
                      <span className="text-[10px] text-rose-400 hover:underline cursor-pointer">Click to Disassemble</span>
                    )}
                  </div>

                  {seatedSlots["slot-monitor"] ? (
                    <div className="my-auto text-center space-y-1">
                      {/* Live Monitor Screen Display */}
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
                                <div className="text-[9px] text-indigo-300">Intel i7 • 32GB RAM • RTX 4070</div>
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
                      <Keyboard className="w-4 h-4 text-emerald-400" /> Keyboard Slot
                    </span>
                    {seatedSlots["slot-keyboard"] && (
                      <span className="text-[10px] text-rose-400 hover:underline cursor-pointer">Disassemble</span>
                    )}
                  </div>

                  {seatedSlots["slot-keyboard"] ? (
                    <div className="my-auto text-center space-y-1">
                      <div className="text-xs font-bold text-white">Mechanical Keyboard Connected</div>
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
                      <Mouse className="w-4 h-4 text-amber-400" /> Mouse Slot
                    </span>
                    {seatedSlots["slot-mouse"] && (
                      <span className="text-[10px] text-rose-400 hover:underline cursor-pointer">Disassemble</span>
                    )}
                  </div>

                  {seatedSlots["slot-mouse"] ? (
                    <div className="my-auto text-center space-y-1">
                      <div className="text-xs font-bold text-white">Optical Mouse Connected</div>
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

              {/* Motherboard Visual PCB Layout */}
              <div className="bg-[#0f1118] border-2 border-stone-700 rounded-xl p-4 relative overflow-hidden shadow-inner space-y-4">
                {/* Circuit Traces background */}
                <div
                  className="absolute inset-0 opacity-10 pointer-events-none"
                  style={{
                    backgroundImage:
                      "radial-gradient(#38bdf8 1px, transparent 1px), linear-gradient(to right, #1e293b 1px, transparent 1px)",
                    backgroundSize: "24px 24px",
                  }}
                />

                {/* Internal Sockets Row 1: CPU, Cooler, RAM */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 relative z-10">
                  {/* Socket: CPU */}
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
                      <span className="font-bold text-sky-400">Socket LGA1700</span>
                      {seatedSlots["slot-cpu"] && <span className="text-[9px] text-rose-400">Click to eject</span>}
                    </div>
                    <div className="my-auto text-center">
                      {seatedSlots["slot-cpu"] ? (
                        <div className="text-xs font-bold text-white">Intel Core i7-14700K Seated</div>
                      ) : (
                        <span className="text-[11px] text-stone-500">Drop CPU Here</span>
                      )}
                    </div>
                    <span className="text-[9px] text-stone-500">Alignment Pin 1 Tri-mark</span>
                  </div>

                  {/* Socket: CPU Cooler */}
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
                      <span className="font-bold text-emerald-400">CPU Cooler Mount</span>
                      {seatedSlots["slot-cooler"] && <span className="text-[9px] text-rose-400">Click to eject</span>}
                    </div>
                    <div className="my-auto text-center">
                      {seatedSlots["slot-cooler"] ? (
                        <div className="text-xs font-bold text-white flex items-center justify-center gap-1.5">
                          <Fan className={`w-3.5 h-3.5 text-emerald-400 ${isPoweredOn ? "animate-spin" : ""}`} />
                          Tower Cooler Mounted
                        </div>
                      ) : (
                        <span className="text-[11px] text-stone-500">Drop Cooler Fan Here</span>
                      )}
                    </div>
                    <span className="text-[9px] text-stone-500">4-Pin PWM Header</span>
                  </div>

                  {/* Socket: RAM DIMM Slots */}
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
                      <span className="font-bold text-amber-400">DIMM_A2 & B2 Slots</span>
                      {seatedSlots["slot-ram"] && <span className="text-[9px] text-rose-400">Click to eject</span>}
                    </div>
                    <div className="my-auto text-center">
                      {seatedSlots["slot-ram"] ? (
                        <div className="text-xs font-bold text-white">32GB DDR5 6000MHz Dual</div>
                      ) : (
                        <span className="text-[11px] text-stone-500">Drop DDR5 RAM Sticks Here</span>
                      )}
                    </div>
                    <span className="text-[9px] text-stone-500">Dual Channel Locked</span>
                  </div>
                </div>

                {/* Internal Sockets Row 2: GPU PCIe, M.2 SSD, ATX PSU */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 relative z-10">
                  {/* Socket: GPU PCIe x16 */}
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
                      <span className="font-bold text-purple-400">PCIe 4.0 x16 Slot</span>
                      {seatedSlots["slot-gpu"] && <span className="text-[9px] text-rose-400">Click to eject</span>}
                    </div>
                    <div className="my-auto text-center">
                      {seatedSlots["slot-gpu"] ? (
                        <div className="text-xs font-bold text-white">NVIDIA RTX 4070 12GB</div>
                      ) : (
                        <span className="text-[11px] text-stone-500">Drop GPU Card Here</span>
                      )}
                    </div>
                    <span className="text-[9px] text-stone-500">Retention Latch Engaged</span>
                  </div>

                  {/* Socket: M.2 NVMe SSD */}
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
                      <span className="font-bold text-pink-400">M.2_1 NVMe Slot</span>
                      {seatedSlots["slot-ssd"] && <span className="text-[9px] text-rose-400">Click to eject</span>}
                    </div>
                    <div className="my-auto text-center">
                      {seatedSlots["slot-ssd"] ? (
                        <div className="text-xs font-bold text-white">1TB Gen4 NVMe SSD</div>
                      ) : (
                        <span className="text-[11px] text-stone-500">Drop M.2 SSD Here</span>
                      )}
                    </div>
                    <span className="text-[9px] text-stone-500">Heatsink Shield Attached</span>
                  </div>

                  {/* Socket: 24-Pin ATX Power Supply */}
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
                      <span className="font-bold text-orange-400">24-Pin ATX Power Line</span>
                      {seatedSlots["slot-psu"] && <span className="text-[9px] text-rose-400">Click to eject</span>}
                    </div>
                    <div className="my-auto text-center">
                      {seatedSlots["slot-psu"] ? (
                        <div className="text-xs font-bold text-white">750W 80+ Gold PSU Line</div>
                      ) : (
                        <span className="text-[11px] text-stone-500">Drop PSU Power Cable Here</span>
                      )}
                    </div>
                    <span className="text-[9px] text-stone-500">Main Power 12V Rail</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HardwareAssemblyWorkbench;
