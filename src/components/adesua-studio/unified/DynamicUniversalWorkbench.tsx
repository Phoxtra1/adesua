import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Play,
  Pause,
  RotateCcw,
  Zap,
  Cable,
  Plus,
  Trash2,
  Sliders,
  Activity,
  Layers,
  Sparkles,
  Move,
  GripVertical,
  CheckCircle2,
  AlertTriangle,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Power,
  RotateCw,
} from "lucide-react";
import {
  InteractivePartItem,
  InteractiveSlotItem,
} from "@/lib/adesua-studio/dipaPracticalEngine";

export interface WorkbenchTerminal {
  id: string;
  name: string;
  type: "in" | "out" | "power" | "gnd";
  side: "left" | "right" | "top" | "bottom";
}

export interface WorkbenchNode {
  id: string;
  partId: string;
  name: string;
  category: string;
  color: string;
  x: number;
  y: number;
  rotation: number;
  isOn?: boolean;
  value?: number;
  unit?: string;
  terminals: WorkbenchTerminal[];
  correctSlotId?: string;
  isSnapped?: boolean;
}

export interface WorkbenchCable {
  id: string;
  fromNodeId: string;
  fromTerminalId: string;
  toNodeId: string;
  toTerminalId: string;
  color: string;
}

interface DynamicUniversalWorkbenchProps {
  initialParts: InteractivePartItem[];
  slots?: InteractiveSlotItem[];
  practicalTitle?: string;
  disciplineId?: string;
  onPartsChange?: (parts: InteractivePartItem[]) => void;
  onSelectPart?: (part: InteractivePartItem | null) => void;
  selectedPartId?: string | null;
  isLightMode?: boolean;
}

export const DynamicUniversalWorkbench: React.FC<DynamicUniversalWorkbenchProps> = ({
  initialParts,
  slots = [],
  practicalTitle = "Universal Practical Workbench",
  disciplineId = "science",
  onPartsChange,
  onSelectPart,
  selectedPartId,
  isLightMode = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Placed nodes on the workbench canvas
  const [nodes, setNodes] = useState<WorkbenchNode[]>([]);
  // Cables connecting terminals
  const [cables, setCables] = useState<WorkbenchCable[]>([]);
  // Wiring in progress: terminal selected awaiting destination
  const [wiringSource, setWiringSource] = useState<{ nodeId: string; terminalId: string } | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Simulation Running State
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationTelemetry, setSimulationTelemetry] = useState<{
    voltage: number;
    current: number;
    throughput: number;
    status: string;
  }>({
    voltage: 12.0,
    current: 1.85,
    throughput: 94,
    status: "STANDBY",
  });

  // Active dragging node
  const [dragNodeId, setDragNodeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Zoom scale
  const [zoom, setZoom] = useState(1);

  // Helper to derive standard terminals for a component based on its name/category
  const deriveTerminals = useCallback((part: InteractivePartItem): WorkbenchTerminal[] => {
    const n = part.name.toLowerCase();
    if (n.includes("battery") || n.includes("power") || n.includes("supply")) {
      return [
        { id: "term-pos", name: "V+ (12V)", type: "power", side: "right" },
        { id: "term-neg", name: "GND", type: "gnd", side: "left" },
      ];
    }
    if (n.includes("probe") || n.includes("multimeter") || n.includes("sensor") || n.includes("telemetry")) {
      return [
        { id: "term-in", name: "Sig In", type: "in", side: "left" },
        { id: "term-gnd", name: "Ref GND", type: "gnd", side: "bottom" },
      ];
    }
    if (n.includes("valve") || n.includes("pump") || n.includes("pipe")) {
      return [
        { id: "term-inlet", name: "Inlet", type: "in", side: "left" },
        { id: "term-outlet", name: "Outlet", type: "out", side: "right" },
      ];
    }
    if (n.includes("piston") || n.includes("crank") || n.includes("rod") || n.includes("shaft")) {
      return [
        { id: "term-mech-in", name: "Drive In", type: "in", side: "left" },
        { id: "term-mech-out", name: "Torque Out", type: "out", side: "right" },
      ];
    }
    // Default dual terminals for any general physical/electric component
    return [
      { id: "term-a", name: "Port A", type: "in", side: "left" },
      { id: "term-b", name: "Port B", type: "out", side: "right" },
    ];
  }, []);

  // Initialize nodes when initialParts changes
  useEffect(() => {
    // Generate initial workbench layout placing parts across the canvas
    const newNodes: WorkbenchNode[] = initialParts.map((part, idx) => {
      // Calculate responsive layout grid across workbench
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const defaultX = 140 + col * 220;
      const defaultY = 80 + row * 160;

      return {
        id: `node-${part.id}`,
        partId: part.id,
        name: part.name,
        category: part.category || "Component",
        color: part.color || "#38BDF8",
        x: defaultX,
        y: defaultY,
        rotation: 0,
        isOn: true,
        value: typeof part.value === "number" ? part.value : 100,
        unit: "",
        terminals: deriveTerminals(part),
        correctSlotId: part.correctSlotId,
        isSnapped: part.currentSlotId !== null,
      };
    });

    setNodes(newNodes);
    setCables([]);
    setWiringSource(null);
    setIsSimulating(false);
  }, [initialParts, deriveTerminals]);

  // Handle Drag Over Canvas (HTML5 Drag from Left Panel or external)
  const handleCanvasDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  // Handle Drop onto Canvas
  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const partId = e.dataTransfer.getData("partId") || e.dataTransfer.getData("text/plain");
    if (!partId) return;

    const bounds = containerRef.current?.getBoundingClientRect();
    if (!bounds) return;

    // Convert mouse client coords to workbench relative coords
    const dropX = (e.clientX - bounds.left) / zoom - 80;
    const dropY = (e.clientY - bounds.top) / zoom - 40;

    // Check if node already exists on canvas
    const existingIndex = nodes.findIndex((n) => n.partId === partId);
    if (existingIndex >= 0) {
      // Reposition existing node
      setNodes((prev) =>
        prev.map((n, idx) => (idx === existingIndex ? { ...n, x: Math.max(20, dropX), y: Math.max(20, dropY) } : n))
      );
      toast.info(`Moved ${nodes[existingIndex].name} on workbench.`);
    } else {
      // Spawn from initialParts
      const targetPart = initialParts.find((p) => p.id === partId);
      if (targetPart) {
        const newNode: WorkbenchNode = {
          id: `node-${targetPart.id}-${Date.now()}`,
          partId: targetPart.id,
          name: targetPart.name,
          category: targetPart.category || "Tool",
          color: targetPart.color || "#38BDF8",
          x: Math.max(20, dropX),
          y: Math.max(20, dropY),
          rotation: 0,
          isOn: true,
          terminals: deriveTerminals(targetPart),
          correctSlotId: targetPart.correctSlotId,
          isSnapped: false,
        };
        setNodes((prev) => [...prev, newNode]);
        toast.success(`Dropped ${targetPart.name} onto workbench!`);
      }
    }
  };

  // Node Dragging Pointer Handlers
  const handleNodePointerDown = (e: React.PointerEvent, nodeId: string) => {
    // If clicking a button or terminal, don't drag the whole node
    if ((e.target as HTMLElement).closest(".terminal-port") || (e.target as HTMLElement).closest("button")) {
      return;
    }
    e.stopPropagation();
    const node = nodes.find((n) => n.id === nodeId);
    if (!node || !containerRef.current) return;

    const bounds = containerRef.current.getBoundingClientRect();
    const pointerX = (e.clientX - bounds.left) / zoom;
    const pointerY = (e.clientY - bounds.top) / zoom;

    setDragNodeId(nodeId);
    setDragOffset({
      x: pointerX - node.x,
      y: pointerY - node.y,
    });

    onSelectPart?.(initialParts.find((p) => p.id === node.partId) || null);
  };

  const handleContainerPointerMove = (e: React.PointerEvent) => {
    if (!containerRef.current) return;
    const bounds = containerRef.current.getBoundingClientRect();
    const currentX = (e.clientX - bounds.left) / zoom;
    const currentY = (e.clientY - bounds.top) / zoom;

    setMousePos({ x: currentX, y: currentY });

    if (dragNodeId) {
      setNodes((prev) =>
        prev.map((n) => {
          if (n.id !== dragNodeId) return n;
          const newX = Math.max(10, Math.min(1100, currentX - dragOffset.x));
          const newY = Math.max(10, Math.min(650, currentY - dragOffset.y));
          return { ...n, x: newX, y: newY };
        })
      );
    }
  };

  const handleContainerPointerUp = () => {
    if (dragNodeId) {
      setDragNodeId(null);
    }
  };

  // Terminal click handler for wiring
  const handleTerminalClick = (nodeId: string, terminalId: string) => {
    if (!wiringSource) {
      // Start wiring from this terminal
      setWiringSource({ nodeId, terminalId });
      toast.info("Cable started! Click a terminal on another component to connect.");
    } else {
      // Complete wiring to destination
      if (wiringSource.nodeId === nodeId) {
        toast.warning("Cannot connect a component to itself.");
        setWiringSource(null);
        return;
      }

      // Check if cable already exists
      const exists = cables.some(
        (c) =>
          (c.fromNodeId === wiringSource.nodeId &&
            c.fromTerminalId === wiringSource.terminalId &&
            c.toNodeId === nodeId &&
            c.toTerminalId === terminalId) ||
          (c.fromNodeId === nodeId &&
            c.fromTerminalId === terminalId &&
            c.toNodeId === wiringSource.nodeId &&
            c.toTerminalId === wiringSource.terminalId)
      );

      if (exists) {
        toast.warning("Connection cable already active.");
        setWiringSource(null);
        return;
      }

      const newCable: WorkbenchCable = {
        id: `cable-${Date.now()}`,
        fromNodeId: wiringSource.nodeId,
        fromTerminalId: wiringSource.terminalId,
        toNodeId: nodeId,
        toTerminalId: terminalId,
        color: isSimulating ? "#10B981" : "#38BDF8",
      };

      setCables((prev) => [...prev, newCable]);
      setWiringSource(null);
      toast.success("⚡ Terminals connected successfully!");
    }
  };

  // Remove a cable
  const handleRemoveCable = (cableId: string) => {
    setCables((prev) => prev.filter((c) => c.id !== cableId));
    toast.info("Connection severed.");
  };

  // Rotate a component node
  const handleRotateNode = (nodeId: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, rotation: (n.rotation + 90) % 360 } : n))
    );
  };

  // Toggle on/off power on component
  const handleToggleNodePower = (nodeId: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, isOn: !n.isOn } : n))
    );
  };

  // Remove/Detach node from workbench back to tray
  const handleRemoveNode = (nodeId: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setCables((prev) => prev.filter((c) => c.fromNodeId !== nodeId && c.toNodeId !== nodeId));
    toast.info("Component returned to inventory tray.");
  };

  // Add a generic custom tool on the fly
  const handleAddCustomPart = (type: "power" | "resistor" | "sensor" | "switch" | "meter") => {
    const typeConfigs = {
      power: { name: "12V DC Regulated Source", category: "Power", color: "#EF4444" },
      resistor: { name: "100Ω Load Rheostat", category: "Passive", color: "#F59E0B" },
      sensor: { name: "Optical Flux Telemetry Sensor", category: "Sensor", color: "#10B981" },
      switch: { name: "Single-Pole Knife Switch", category: "Control", color: "#A855F7" },
      meter: { name: "Precision Digital Galvanometer", category: "Metering", color: "#06B6D4" },
    };

    const cfg = typeConfigs[type];
    const newNode: WorkbenchNode = {
      id: `custom-${Date.now()}`,
      partId: `custom-${type}-${Date.now()}`,
      name: cfg.name,
      category: cfg.category,
      color: cfg.color,
      x: 350 + Math.random() * 80,
      y: 180 + Math.random() * 80,
      rotation: 0,
      isOn: true,
      terminals: [
        { id: "term-in", name: "In", type: "in", side: "left" },
        { id: "term-out", name: "Out", type: "out", side: "right" },
      ],
    };

    setNodes((prev) => [...prev, newNode]);
    toast.success(`Added ${cfg.name} to workbench!`);
  };

  // Run simulation toggle
  const handleToggleSimulation = () => {
    const nextState = !isSimulating;
    setIsSimulating(nextState);

    if (nextState) {
      const activeCablesCount = cables.length;
      const isCompleteCircuit = activeCablesCount >= Math.min(2, nodes.length - 1);

      if (isCompleteCircuit) {
        setSimulationTelemetry({
          voltage: 12.04,
          current: 2.15,
          throughput: 98,
          status: "NOMINAL ENERGIZED",
        });
        toast.success("⚡ System energized! Active flow calibrated through connected terminals.");
      } else {
        setSimulationTelemetry({
          voltage: 0.42,
          current: 0.05,
          throughput: 18,
          status: "OPEN CIRCUIT",
        });
        toast.warning("Open circuit: connect remaining component terminals to establish full loop.");
      }
    } else {
      setSimulationTelemetry((prev) => ({ ...prev, status: "DE-ENERGIZED" }));
      toast.info("System de-energized.");
    }
  };

  // Calculate terminal absolute position on canvas for cable curves
  const getTerminalCoords = (nodeId: string, terminalId: string): { x: number; y: number } | null => {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return null;

    const termIndex = node.terminals.findIndex((t) => t.id === terminalId);
    const totalTerms = node.terminals.length;

    // Node card dimensions: width=180, height=90
    const nodeW = 180;
    const nodeH = 90;

    const term = node.terminals[termIndex];
    if (!term) return { x: node.x + nodeW / 2, y: node.y + nodeH / 2 };

    if (term.side === "left") {
      const yOffset = (nodeH / (totalTerms + 1)) * (termIndex + 1);
      return { x: node.x, y: node.y + yOffset };
    } else if (term.side === "right") {
      const yOffset = (nodeH / (totalTerms + 1)) * (termIndex + 1);
      return { x: node.x + nodeW, y: node.y + yOffset };
    } else if (term.side === "top") {
      return { x: node.x + nodeW / 2, y: node.y };
    } else {
      return { x: node.x + nodeW / 2, y: node.y + nodeH };
    }
  };

  return (
    <div
      ref={containerRef}
      onDragOver={handleCanvasDragOver}
      onDrop={handleCanvasDrop}
      onPointerMove={handleContainerPointerMove}
      onPointerUp={handleContainerPointerUp}
      className={`relative w-full h-full min-h-[540px] flex flex-col overflow-hidden select-none transition-colors ${
        isLightMode ? "bg-slate-50 text-slate-900" : "bg-[#07090E] text-stone-100"
      }`}
    >
      {/* 1. Universal Workbench Top Interactive HUD Bar */}
      <div
        className={`h-11 px-4 border-b flex items-center justify-between text-xs font-mono shrink-0 z-30 transition-colors ${
          isLightMode ? "bg-white/90 border-slate-200" : "bg-[#090C12]/95 border-stone-800/80 backdrop-blur-md"
        }`}
      >
        {/* Left: Workbench Status & Run Simulation Toggle */}
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            onClick={handleToggleSimulation}
            className={`h-7 px-3 text-[11px] font-bold rounded-lg flex items-center gap-1.5 transition-all shadow-md ${
              isSimulating
                ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/25"
                : "bg-teal-600 hover:bg-teal-500 text-white shadow-teal-500/20"
            }`}
          >
            {isSimulating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isSimulating ? "STOP RUN" : "RUN SIMULATION"}</span>
          </Button>

          <div className="hidden sm:flex items-center gap-2 text-[11px]">
            <span
              className={`w-2 h-2 rounded-full ${
                isSimulating ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
              }`}
            />
            <span className="text-stone-400 font-bold uppercase tracking-wider text-[10px]">
              {simulationTelemetry.status}
            </span>
          </div>
        </div>

        {/* Center: Live Physical / Circuit Telemetry Pills */}
        <div className="hidden md:flex items-center gap-3 text-[11px]">
          <div className="flex items-center gap-1.5 bg-stone-900/80 px-2.5 py-1 rounded-md border border-stone-800">
            <Zap className="w-3 h-3 text-amber-400" />
            <span className="text-stone-400">V:</span>
            <span className="font-bold text-amber-300">
              {isSimulating ? simulationTelemetry.voltage.toFixed(2) : "0.00"}V
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-stone-900/80 px-2.5 py-1 rounded-md border border-stone-800">
            <Activity className="w-3 h-3 text-cyan-400" />
            <span className="text-stone-400">Current:</span>
            <span className="font-bold text-cyan-300">
              {isSimulating ? simulationTelemetry.current.toFixed(2) : "0.00"}A
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-stone-900/80 px-2.5 py-1 rounded-md border border-stone-800">
            <span className="text-stone-400">Cables:</span>
            <span className="font-bold text-teal-300">{cables.length} Active</span>
          </div>
        </div>

        {/* Right: Add Custom Part Menu & Zoom Controls */}
        <div className="flex items-center gap-2">
          {/* Quick Add Custom Component Pills */}
          <div className="hidden lg:flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleAddCustomPart("power")}
              title="Add 12V Power Source"
              className="h-6 px-2 text-[10px] rounded border border-stone-700 bg-stone-900 text-stone-300 hover:text-white"
            >
              + Source
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleAddCustomPart("resistor")}
              title="Add Resistor / Load"
              className="h-6 px-2 text-[10px] rounded border border-stone-700 bg-stone-900 text-stone-300 hover:text-white"
            >
              + Load
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleAddCustomPart("switch")}
              title="Add Knife Switch"
              className="h-6 px-2 text-[10px] rounded border border-stone-700 bg-stone-900 text-stone-300 hover:text-white"
            >
              + Switch
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleAddCustomPart("sensor")}
              title="Add Telemetry Sensor"
              className="h-6 px-2 text-[10px] rounded border border-stone-700 bg-stone-900 text-stone-300 hover:text-white"
            >
              + Sensor
            </Button>
          </div>

          <div className="flex items-center gap-1 border-l pl-2 border-stone-800">
            <button
              onClick={() => setZoom((z) => Math.max(0.7, z - 0.1))}
              className="p-1 text-stone-400 hover:text-white rounded hover:bg-stone-800"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] w-9 text-center text-stone-400 font-mono">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))}
              className="p-1 text-stone-400 hover:text-white rounded hover:bg-stone-800"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="p-1 text-stone-400 hover:text-white rounded hover:bg-stone-800"
              title="Reset View"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Main Workbench Surface (2D Spatial Interactive Workspace) */}
      <div
        className="flex-1 relative overflow-auto custom-scrollbar"
        style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
      >
        {/* Subtle Engineering Dot Grid */}
        <svg
          className="absolute inset-0 w-[1400px] h-[900px] pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="dotGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill={isLightMode ? "#CBD5E1" : "#1E2433"} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dotGrid)" />

          {/* SVG Connection Cables */}
          {cables.map((cable) => {
            const start = getTerminalCoords(cable.fromNodeId, cable.fromTerminalId);
            const end = getTerminalCoords(cable.toNodeId, cable.toTerminalId);
            if (!start || !end) return null;

            // Bezier curve control points
            const dx = Math.abs(end.x - start.x) * 0.5;
            const pathD = `M ${start.x} ${start.y} C ${start.x + dx} ${start.y}, ${end.x - dx} ${end.y}, ${end.x} ${end.y}`;

            return (
              <g key={cable.id} className="cursor-pointer group" onClick={() => handleRemoveCable(cable.id)}>
                {/* Glow shadow */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={isSimulating ? "#10B981" : "#0284C7"}
                  strokeWidth="8"
                  strokeOpacity="0.15"
                />
                {/* Main Cable Line */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={isSimulating ? "#34D399" : "#38BDF8"}
                  strokeWidth="3.5"
                  strokeDasharray={isSimulating ? "8 4" : "none"}
                  className={isSimulating ? "animate-[dash_1s_linear_infinite]" : ""}
                />
                {/* Cable Disconnect Indicator Pill on Hover */}
                <circle
                  cx={(start.x + end.x) / 2}
                  cy={(start.y + end.y) / 2}
                  r="7"
                  fill="#EF4444"
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                />
                <text
                  x={(start.x + end.x) / 2}
                  y={(start.y + end.y) / 2 + 3}
                  fill="#FFFFFF"
                  fontSize="8"
                  fontWeight="bold"
                  textAnchor="middle"
                  className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                >
                  ×
                </text>
              </g>
            );
          })}

          {/* Active Wiring Rubberband Line (follows mouse during wiring) */}
          {wiringSource && (() => {
            const start = getTerminalCoords(wiringSource.nodeId, wiringSource.terminalId);
            if (!start) return null;
            return (
              <line
                x1={start.x}
                y1={start.y}
                x2={mousePos.x}
                y2={mousePos.y}
                stroke="#F59E0B"
                strokeWidth="2.5"
                strokeDasharray="4 4"
              />
            );
          })()}
        </svg>

        {/* 3. Draggable Component Nodes on Canvas */}
        {nodes.map((node) => {
          const isSelected = selectedPartId === node.partId;

          return (
            <div
              key={node.id}
              onPointerDown={(e) => handleNodePointerDown(e, node.id)}
              style={{
                transform: `translate(${node.x}px, ${node.y}px) rotate(${node.rotation}deg)`,
                borderColor: node.color,
              }}
              className={`absolute w-44 rounded-xl border p-2.5 backdrop-blur-md shadow-xl cursor-grab active:cursor-grabbing transition-shadow z-20 ${
                isSelected
                  ? "ring-2 ring-teal-400 shadow-teal-500/20"
                  : ""
              } ${
                isLightMode
                  ? "bg-white/95 border-slate-300 text-slate-800"
                  : "bg-[#0E121A]/95 border-stone-800 text-stone-200"
              }`}
            >
              {/* Node Card Header */}
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <div className="flex items-center gap-1.5 truncate">
                  <GripVertical className="w-3 h-3 text-stone-500 shrink-0" />
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: node.color }}
                  />
                  <span className="font-bold text-[11px] truncate text-white leading-tight">
                    {node.name}
                  </span>
                </div>

                {/* Quick Component Actions (Rotate & Detach) */}
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRotateNode(node.id);
                    }}
                    title="Rotate 90°"
                    className="p-1 rounded text-stone-400 hover:text-white hover:bg-stone-800"
                  >
                    <RotateCw className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveNode(node.id);
                    }}
                    title="Remove back to tray"
                    className="p-1 rounded text-stone-400 hover:text-rose-400 hover:bg-stone-800"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Node Category & State Badges */}
              <div className="flex items-center justify-between text-[9px] mb-2 font-mono">
                <span className="text-stone-400 uppercase">{node.category}</span>
                <span
                  className={`px-1.5 py-0.2 rounded font-semibold ${
                    node.isOn && isSimulating
                      ? "bg-emerald-950/80 text-emerald-300 border border-emerald-500/30"
                      : "bg-stone-900 text-stone-400 border border-stone-800"
                  }`}
                >
                  {node.isOn && isSimulating ? "ENERGIZED" : "STANDBY"}
                </span>
              </div>

              {/* Component Interactive Controls (On/Off Toggle Switch) */}
              <div className="flex items-center justify-between pt-1 border-t border-stone-800/80 text-[10px]">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleNodePower(node.id);
                  }}
                  className={`px-2 py-0.5 rounded text-[9px] font-bold flex items-center gap-1 border transition-all ${
                    node.isOn
                      ? "bg-teal-950/80 text-teal-300 border-teal-500/40"
                      : "bg-stone-900 text-stone-500 border-stone-800"
                  }`}
                >
                  <Power className="w-2.5 h-2.5" />
                  <span>{node.isOn ? "ON" : "OFF"}</span>
                </button>

                <span className="text-stone-400 font-mono text-[9px]">
                  {node.terminals.length} Terminals
                </span>
              </div>

              {/* Connection Terminals (Interactive Clickable Pins) */}
              {node.terminals.map((term, tIdx) => {
                const isLeft = term.side === "left";
                const isWiringActive =
                  wiringSource?.nodeId === node.id && wiringSource?.terminalId === term.id;

                return (
                  <button
                    key={term.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTerminalClick(node.id, term.id);
                    }}
                    title={`Click to connect: ${term.name}`}
                    style={{
                      top: `${30 + tIdx * 24}px`,
                      [isLeft ? "left" : "right"]: "-7px",
                    }}
                    className={`terminal-port absolute w-3.5 h-3.5 rounded-full border-2 transition-all cursor-pointer z-30 shadow-md ${
                      isWiringActive
                        ? "bg-amber-400 border-white ring-4 ring-amber-400/30 animate-ping"
                        : term.type === "power"
                        ? "bg-rose-500 border-white hover:scale-125"
                        : term.type === "gnd"
                        ? "bg-stone-700 border-stone-400 hover:scale-125"
                        : "bg-teal-400 border-white hover:scale-125"
                    }`}
                  />
                );
              })}
            </div>
          );
        })}

        {/* Empty Canvas Notice if all parts are cleared */}
        {nodes.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center space-y-3 pointer-events-none">
            <Layers className="w-10 h-10 text-stone-600 animate-pulse" />
            <h4 className="text-sm font-bold text-stone-300">
              Workbench Ready for Hands-On Practice
            </h4>
            <p className="text-xs text-stone-500 max-w-sm">
              Drag components from the left tools panel onto this canvas, or click any "+ Component" button above to practice!
            </p>
          </div>
        )}
      </div>

      {/* 4. Bottom Instructional Bar */}
      <div
        className={`h-9 px-4 border-t flex items-center justify-between text-[11px] font-mono shrink-0 transition-colors ${
          isLightMode ? "bg-slate-100 border-slate-200 text-slate-700" : "bg-[#090C12] border-stone-800 text-stone-400"
        }`}
      >
        <div className="flex items-center gap-2">
          <Move className="w-3.5 h-3.5 text-teal-400" />
          <span>Click &amp; drag parts freely across workbench. Click terminal dots to draw cables.</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setNodes([]);
              setCables([]);
              toast.info("Workbench cleared. All parts returned to tray.");
            }}
            className="h-6 px-2 text-[10px] rounded border border-stone-700 bg-stone-900 text-stone-400 hover:text-white"
          >
            Clear All
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              // Re-populate initial components
              const newNodes: WorkbenchNode[] = initialParts.map((part, idx) => ({
                id: `node-${part.id}-${Date.now()}`,
                partId: part.id,
                name: part.name,
                category: part.category || "Component",
                color: part.color || "#38BDF8",
                x: 140 + (idx % 3) * 220,
                y: 80 + Math.floor(idx / 3) * 160,
                rotation: 0,
                isOn: true,
                terminals: deriveTerminals(part),
                correctSlotId: part.correctSlotId,
                isSnapped: false,
              }));
              setNodes(newNodes);
              toast.success("Restored standard component layout.");
            }}
            className="h-6 px-2 text-[10px] rounded border border-stone-700 bg-stone-900 text-stone-300 hover:text-white"
          >
            Reset Layout
          </Button>
        </div>
      </div>
    </div>
  );
};

export default DynamicUniversalWorkbench;
