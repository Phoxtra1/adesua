import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Eye, RotateCcw, RotateCw, Layers3, MousePointer2 } from "lucide-react";
import type {
  GeneratedPracticalScene as GeneratedPracticalSceneSpec,
  GeneratedSceneObject,
  InteractivePartItem,
} from "@/lib/adesua-studio/dipaPracticalEngine";

interface GeneratedPracticalSceneProps {
  scene: GeneratedPracticalSceneSpec;
  initialParts: InteractivePartItem[];
  onPartsChange?: (parts: InteractivePartItem[]) => void;
  onSelectPart?: (part: InteractivePartItem | null) => void;
  selectedPartId?: string | null;
  isLightMode?: boolean;
}

type XY = { x: number; y: number };

const VB_W = 1000;
const VB_H = 600;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const percentX = (n: number) => (n / 100) * VB_W;
const percentY = (n: number) => (n / 100) * VB_H;

function renderSceneObject(object: GeneratedSceneObject, renderMode: "2d" | "3d") {
  const x = percentX(object.x);
  const y = percentY(object.y);
  const w = percentX(object.width);
  const h = percentY(object.height);
  const transform = `translate(${x} ${y}) rotate(${object.rotation || 0} ${w / 2} ${h / 2})`;
  const color = object.color || "#38BDF8";
  const shape = object.shape;
  const is3d = renderMode === "3d";
  const label = object.label || object.name;

  if (shape === "orbit") {
    return (
      <g key={object.id} transform={transform}>
        <ellipse cx={w / 2} cy={h / 2} rx={w * .47} ry={h * .44} fill="none" stroke={color} strokeWidth={2} strokeDasharray="5 6" opacity={.78} />
      </g>
    );
  }

  if (shape === "line" || shape === "arrow") {
    return (
      <g key={object.id} transform={transform}>
        <line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke={color} strokeWidth={4} strokeLinecap="round" />
        {shape === "arrow" && <path d={`M ${w - 13} ${h / 2 - 8} L ${w} ${h / 2} L ${w - 13} ${h / 2 + 8}`} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}
        {label && <text x={w / 2} y={h / 2 - 9} textAnchor="middle" fill={color} fontSize={13} fontWeight={700}>{label}</text>}
      </g>
    );
  }

  if (shape === "volcano" || shape === "mountain") {
    return (
      <g key={object.id} transform={transform}>
        <defs>
          <linearGradient id={`mountain-gradient-${object.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
        </defs>
        <path d={`M 0 ${h} L ${w * .18} ${h * .62} L ${w * .34} ${h * .26} L ${w * .43} ${h * .18} L ${w * .52} ${h * .3} L ${w * .72} ${h * .65} L ${w} ${h} Z`} fill={`url(#mountain-gradient-${object.id})`} stroke="#F59E0B" strokeWidth={2} />
        {shape === "volcano" && <path d={`M ${w * .37} ${h * .25} Q ${w * .49} ${h * .37} ${w * .61} ${h * .28}`} fill="none" stroke="#1F2937" strokeWidth={Math.max(6, w * .04)} strokeLinecap="round" />}
        <path d={`M ${w * .45} ${h * .32} Q ${w * .48} ${h * .55} ${w * .51} ${h * .78}`} fill="none" stroke="#F97316" strokeWidth={Math.max(3, w * .018)} opacity={0.9} />
        {label && <text x={w / 2} y={h + 20} textAnchor="middle" fill={is3d ? "#F8FAFC" : "currentColor"} fontSize={14} fontWeight={700}>{label}</text>}
      </g>
    );
  }

  if (is3d && (shape === "cube" || shape === "pyramid" || shape === "cone" || shape === "cylinder" || shape === "sphere" || shape === "plant" || shape === "cell")) {
    if (shape === "sphere") {
      return (
        <g key={object.id} transform={transform}>
          <defs><radialGradient id={`sphere-${object.id}`} cx="30%" cy="25%" r="75%"><stop offset="0%" stopColor="#FFFFFF" stopOpacity=".9" /><stop offset="25%" stopColor={color} /><stop offset="100%" stopColor="#0F172A" /></radialGradient></defs>
          <ellipse cx={w / 2} cy={h * .54} rx={w * .44} ry={h * .42} fill={`url(#sphere-${object.id})`} stroke={color} strokeWidth={1.5} />
          <ellipse cx={w * .34} cy={h * .35} rx={w * .09} ry={h * .06} fill="#FFFFFF" opacity=".45" />
          {label && <text x={w / 2} y={h + 20} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={700}>{label}</text>}
        </g>
      );
    }
    if (shape === "cone" || shape === "pyramid" || shape === "plant") {
      return (
        <g key={object.id} transform={transform}>
          <path d={`M ${w / 2} 0 L ${w * .08} ${h * .86} L ${w * .5} ${h} Z`} fill={color} stroke="#0F172A" strokeWidth={1} />
          <path d={`M ${w / 2} 0 L ${w * .92} ${h * .86} L ${w * .5} ${h} Z`} fill="#0F172A" fillOpacity=".3" stroke="#0F172A" strokeWidth={1} />
          <path d={`M ${w * .08} ${h * .86} L ${w * .5} ${h} L ${w * .92} ${h * .86} Z`} fill="#1F2937" fillOpacity=".65" stroke="#0F172A" strokeWidth={1} />
          {label && <text x={w / 2} y={h + 20} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={700}>{label}</text>}
        </g>
      );
    }
    if (shape === "cylinder" || shape === "cell") {
      return (
        <g key={object.id} transform={transform}>
          <rect x={w * .12} y={h * .18} width={w * .76} height={h * .66} fill={color} stroke="#0F172A" strokeWidth={1.5} />
          <ellipse cx={w / 2} cy={h * .18} rx={w * .38} ry={h * .15} fill={color} stroke="#0F172A" strokeWidth={1.5} />
          <ellipse cx={w / 2} cy={h * .84} rx={w * .38} ry={h * .15} fill="#0F172A" fillOpacity=".23" stroke="#0F172A" strokeWidth={1.5} />
          {label && <text x={w / 2} y={h + 20} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={700}>{label}</text>}
        </g>
      );
    }
    return (
      <g key={object.id} transform={transform}>
        <path d={`M ${w * .18} ${h * .18} L ${w * .68} 0 L ${w} ${h * .18} L ${w * .5} ${h * .36} Z`} fill={color} stroke="#0F172A" strokeWidth={1.5} />
        <path d={`M ${w * .18} ${h * .18} L ${w * .18} ${h * .78} L ${w * .5} ${h} L ${w * .5} ${h * .36} Z`} fill={color} fillOpacity=".75" stroke="#0F172A" strokeWidth={1.5} />
        <path d={`M ${w * .5} ${h * .36} L ${w} ${h * .18} L ${w} ${h * .78} L ${w * .5} ${h} Z`} fill="#0F172A" fillOpacity=".28" stroke="#0F172A" strokeWidth={1.5} />
        {label && <text x={w / 2} y={h + 20} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={700}>{label}</text>}
      </g>
    );
  }

  // Every supported primitive must also have a useful 2D representation. AI
  // plans often choose a real-world primitive (sphere, cell, plant, cylinder)
  // even when the learner requests a flat diagram; never let those objects vanish.
  if (!is3d && shape === "sphere") {
    return (
      <g key={object.id} transform={transform}>
        <defs><radialGradient id={`flat-sphere-${object.id}`} cx="30%" cy="25%" r="75%"><stop offset="0%" stopColor="#FFFFFF" stopOpacity=".9" /><stop offset="35%" stopColor={color} /><stop offset="100%" stopColor="#0F172A" stopOpacity=".55" /></radialGradient></defs>
        <ellipse cx={w / 2} cy={h / 2} rx={w * .45} ry={h * .43} fill={`url(#flat-sphere-${object.id})`} stroke={color} strokeWidth={1.5} />
        {label && <text x={w / 2} y={h + 18} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={700}>{label}</text>}
      </g>
    );
  }
  if (!is3d && shape === "cube") {
    return (
      <g key={object.id} transform={transform}>
        <path d={`M ${w * .12} ${h * .22} L ${w * .55} ${h * .03} L ${w * .94} ${h * .22} L ${w * .51} ${h * .42} Z`} fill={color} stroke="#334155" strokeWidth={1.5} />
        <path d={`M ${w * .12} ${h * .22} L ${w * .12} ${h * .77} L ${w * .51} ${h * .98} L ${w * .51} ${h * .42} Z`} fill={color} fillOpacity=".78" stroke="#334155" strokeWidth={1.5} />
        <path d={`M ${w * .51} ${h * .42} L ${w * .94} ${h * .22} L ${w * .94} ${h * .77} L ${w * .51} ${h * .98} Z`} fill="#0F172A" fillOpacity=".2" stroke="#334155" strokeWidth={1.5} />
        {label && <text x={w / 2} y={h + 18} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={700}>{label}</text>}
      </g>
    );
  }
  if (!is3d && shape === "cylinder") {
    return (
      <g key={object.id} transform={transform}>
        <rect x={w * .13} y={h * .2} width={w * .74} height={h * .62} fill={color} fillOpacity=".8" stroke={color} strokeWidth={1.5} />
        <ellipse cx={w / 2} cy={h * .2} rx={w * .37} ry={h * .16} fill={color} stroke={color} strokeWidth={1.5} />
        <path d={`M ${w * .13} ${h * .82} Q ${w / 2} ${h * 1.08} ${w * .87} ${h * .82}`} fill="none" stroke={color} strokeWidth={1.5} />
        {label && <text x={w / 2} y={h + 18} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={700}>{label}</text>}
      </g>
    );
  }
  if (!is3d && (shape === "cone" || shape === "pyramid")) {
    return (
      <g key={object.id} transform={transform}>
        <path d={`M ${w / 2} 0 L ${w * .96} ${h * .94} L ${w * .04} ${h * .94} Z`} fill={color} fillOpacity=".86" stroke="#334155" strokeWidth={1.5} />
        {shape === "pyramid" && <path d={`M ${w / 2} 0 L ${w / 2} ${h * .94} M ${w * .04} ${h * .94} L ${w * .62} ${h * .66} L ${w * .96} ${h * .94}`} fill="none" stroke="#334155" strokeWidth={1.2} />}
        {label && <text x={w / 2} y={h + 18} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={700}>{label}</text>}
      </g>
    );
  }
  if (!is3d && shape === "plant") {
    return (
      <g key={object.id} transform={transform}>
        <path d={`M ${w / 2} ${h} L ${w / 2} ${h * .3}`} fill="none" stroke="#15803D" strokeWidth={Math.max(3, w * .035)} strokeLinecap="round" />
        <ellipse cx={w * .34} cy={h * .48} rx={w * .24} ry={h * .13} fill={color} transform={`rotate(-28 ${w * .34} ${h * .48})`} />
        <ellipse cx={w * .67} cy={h * .35} rx={w * .23} ry={h * .13} fill={color} transform={`rotate(28 ${w * .67} ${h * .35})`} />
        <ellipse cx={w * .5} cy={h * .18} rx={w * .18} ry={h * .2} fill={color} />
        {label && <text x={w / 2} y={h + 18} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={700}>{label}</text>}
      </g>
    );
  }
  if (!is3d && shape === "cell") {
    return (
      <g key={object.id} transform={transform}>
        <ellipse cx={w / 2} cy={h / 2} rx={w * .46} ry={h * .42} fill={color} fillOpacity=".5" stroke={color} strokeWidth={3} />
        <ellipse cx={w * .52} cy={h * .48} rx={w * .16} ry={h * .17} fill="#8B5CF6" stroke="#6D28D9" strokeWidth={1.5} />
        <circle cx={w * .53} cy={h * .47} r={Math.min(w, h) * .035} fill="#EDE9FE" />
        {label && <text x={w / 2} y={h + 18} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={700}>{label}</text>}
      </g>
    );
  }

  return (
    <g key={object.id} transform={transform}>
      {shape === "circle" && <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * .46} fill={color} fillOpacity=".88" stroke={is3d ? "#0F172A" : color} strokeWidth={2} />}
      {shape === "ellipse" && <ellipse cx={w / 2} cy={h / 2} rx={w * .47} ry={h * .4} fill={color} fillOpacity=".82" stroke={color} strokeWidth={2} />}
      {shape === "triangle" && <path d={`M ${w / 2} 0 L ${w} ${h} L 0 ${h} Z`} fill={color} fillOpacity=".85" stroke={color} strokeWidth={2} />}
      {shape === "polygon" && <path d={`M ${w * .5} 0 L ${w} ${h * .3} L ${w * .8} ${h} L ${w * .18} ${h * .86} L 0 ${h * .35} Z`} fill={color} fillOpacity=".85" stroke={color} strokeWidth={2} />}
      {shape === "layer" && <path d={`M 0 ${h * .18} Q ${w * .2} 0 ${w * .4} ${h * .18} T ${w} ${h * .18} L ${w} ${h} L 0 ${h} Z`} fill={color} fillOpacity=".8" stroke={color} strokeWidth={1.5} />}
      {(shape === "rect" || shape === "roundRect" || shape === "text") && <rect width={w} height={h} rx={shape === "roundRect" ? 14 : 2} fill={color} fillOpacity={shape === "text" ? 0 : .8} stroke={color} strokeWidth={2} />}
      {label && <text x={w / 2} y={h / 2 + 5} textAnchor="middle" fill={shape === "text" ? color : "#F8FAFC"} fontSize={Math.max(10, Math.min(18, w / Math.max(label.length * .65, 10)))} fontWeight={700}>{label}</text>}
    </g>
  );
}

export const GeneratedPracticalScene: React.FC<GeneratedPracticalSceneProps> = ({
  scene,
  initialParts,
  onPartsChange,
  onSelectPart,
  selectedPartId,
  isLightMode = false,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ partId: string; pointerId: number } | null>(null);
  const [parts, setParts] = useState<InteractivePartItem[]>(initialParts);
  // Keep a stable clean baseline for Reset. The parent receives every update,
  // so `initialParts` itself can change as learners place components.
  const resetPartsRef = useRef<InteractivePartItem[]>(initialParts.map((part) => ({ ...part, currentSlotId: null })));
  const [floatingPositions, setFloatingPositions] = useState<Record<string, XY>>({});
  const [renderMode, setRenderMode] = useState<"2d" | "3d">(scene.renderMode);
  const [rotationByPart, setRotationByPart] = useState<Record<string, number>>({});
  const [verification, setVerification] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    const cleanParts = initialParts.map((part) => ({ ...part, currentSlotId: null }));
    resetPartsRef.current = cleanParts;
    setParts(cleanParts);
    setFloatingPositions({});
    setRenderMode(scene.renderMode);
    setRotationByPart({});
    setVerification(null);
  }, [scene.id]);

  const notifyParts = useCallback((next: InteractivePartItem[]) => {
    setParts(next);
    onPartsChange?.(next);
    setVerification(null);
  }, [onPartsChange]);

  const getSvgPoint = useCallback((clientX: number, clientY: number): XY | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const matrix = svg.getScreenCTM();
    if (matrix) {
      const point = svg.createSVGPoint();
      point.x = clientX;
      point.y = clientY;
      const local = point.matrixTransform(matrix.inverse());
      return {
        x: clamp((local.x / VB_W) * 100, 0, 100),
        y: clamp((local.y / VB_H) * 100, 0, 100),
      };
    }
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: clamp(((clientX - rect.left) / rect.width) * 100, 0, 100),
      y: clamp(((clientY - rect.top) / rect.height) * 100, 0, 100),
    };
  }, []);

  const nearestTarget = useCallback((point: XY) => {
    let winner: typeof scene.targets[number] | null = null;
    let winnerDistance = Number.POSITIVE_INFINITY;
    for (const target of scene.targets) {
      const d = Math.hypot(point.x - target.x, point.y - target.y);
      if (d < winnerDistance) {
        winnerDistance = d;
        winner = target;
      }
    }
    if (!winner) return null;
    const tolerance = Math.max(5, Math.min(10, (winner.width || 14) * 0.45));
    return winnerDistance <= tolerance ? winner : null;
  }, [scene.targets]);

  const placePart = useCallback((partId: string, point: XY) => {
    const target = nearestTarget(point);
    const part = parts.find((p) => p.id === partId);
    if (!part) return;
    if (target) {
      // A target accepts only one component at a time. Moving a new part onto
      // an occupied target returns the previous occupant to the inventory.
      const next = parts.map((p) => {
        if (p.id === partId) return { ...p, currentSlotId: target.id };
        if (p.currentSlotId === target.id) return { ...p, currentSlotId: null };
        return p;
      });
      notifyParts(next);
      setFloatingPositions((prev) => {
        const copy = { ...prev };
        delete copy[partId];
        return copy;
      });
      const correct = part.correctSlotId === target.id;
      toast[correct ? "success" : "warning"](correct ? `${part.name} placed correctly.` : `${part.name} is not in its correct position. Try again.`);
    } else {
      const next = parts.map((p) => p.id === partId ? { ...p, currentSlotId: null } : p);
      notifyParts(next);
      setFloatingPositions((prev) => ({ ...prev, [partId]: point }));
    }
  }, [nearestTarget, notifyParts, parts]);

  const onCanvasDrop = (event: React.DragEvent<SVGSVGElement>) => {
    event.preventDefault();
    const partId = event.dataTransfer.getData("partId") || event.dataTransfer.getData("text/plain");
    const point = getSvgPoint(event.clientX, event.clientY);
    if (partId && point) placePart(partId, point);
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current || dragRef.current.pointerId !== event.pointerId) return;
    const point = getSvgPoint(event.clientX, event.clientY);
    if (!point) return;
    setFloatingPositions((prev) => ({ ...prev, [dragRef.current!.partId]: point }));
  };

  const onPointerUp = (event: React.PointerEvent<SVGSVGElement>) => {
    const point = getSvgPoint(event.clientX, event.clientY);
    if (!dragRef.current || dragRef.current.pointerId !== event.pointerId) return;
    const partId = dragRef.current.partId;
    dragRef.current = null;
    if (point) placePart(partId, point);
  };

  const handleCheck = () => {
    const correct = parts.filter((part) => part.currentSlotId === part.correctSlotId).length;
    const ok = parts.length > 0 && correct === parts.length;
    const message = ok
      ? `Correct — all ${parts.length} components are in their target positions.`
      : `${correct} of ${parts.length} components placed correctly. Review the labels and try again.`;
    setVerification({ ok, message });
    toast[ok ? "success" : "warning"](message);
  };

  const handleReset = () => {
    notifyParts(resetPartsRef.current.map((part) => ({ ...part, currentSlotId: null })));
    setFloatingPositions({});
    setRotationByPart({});
    setVerification(null);
  };

  const partLocations = useMemo(() => {
    const locations: Record<string, XY> = {};
    for (const part of parts) {
      // A temporary drag position must win over the last snapped slot so the
      // component follows the pointer continuously during drag operations.
      if (floatingPositions[part.id]) {
        locations[part.id] = floatingPositions[part.id];
      } else if (part.currentSlotId) {
        const target = scene.targets.find((t) => t.id === part.currentSlotId);
        if (target) locations[part.id] = { x: target.x, y: target.y };
      }
    }
    return locations;
  }, [parts, scene.targets, floatingPositions]);

  const background = isLightMode ? "#F8FAFC" : "#080D16";
  const foreground = isLightMode ? "#0F172A" : "#E2E8F0";
  const subtle = isLightMode ? "#64748B" : "#718096";

  return (
    <div className={`flex h-full min-h-[520px] flex-col ${isLightMode ? "bg-slate-50 text-slate-900" : "bg-[#070A11] text-stone-100"}`}>
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 ${isLightMode ? "border-slate-200 bg-white" : "border-stone-800 bg-[#0B0F17]"}`}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">{scene.discipline.toUpperCase()}</Badge>
            <Badge className="bg-teal-500/15 text-teal-300 border border-teal-400/25">{renderMode === "3d" ? "3D VIEW" : "2D VIEW"}</Badge>
            <span className={`text-[11px] truncate ${isLightMode ? "text-slate-500" : "text-stone-400"}`}>{scene.title}</span>
          </div>
          <p className={`mt-1 text-xs ${isLightMode ? "text-slate-600" : "text-stone-400"}`}>{scene.objective}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button size="sm" variant={renderMode === "2d" ? "default" : "outline"} onClick={() => setRenderMode("2d")} className="h-7 px-2 text-[10px]">2D</Button>
          <Button size="sm" variant={renderMode === "3d" ? "default" : "outline"} onClick={() => setRenderMode("3d")} className="h-7 px-2 text-[10px]">3D</Button>
          <Button size="sm" variant="outline" onClick={handleReset} className="h-7 px-2 text-[10px]"><RotateCcw className="mr-1 h-3 w-3" /> Reset</Button>
          <Button size="sm" onClick={handleCheck} className="h-7 px-2 text-[10px]"><CheckCircle2 className="mr-1 h-3 w-3" /> Check work</Button>
        </div>
      </div>

      {scene.generationNotice && (
        <div role="status" className={`mx-3 mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${isLightMode ? "border-amber-300 bg-amber-50 text-amber-900" : "border-amber-500/30 bg-amber-500/10 text-amber-100"}`}>
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{scene.generationNotice}</span>
        </div>
      )}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 p-3 xl:grid-cols-[minmax(0,1fr)_230px]">
        <div className={`relative min-h-[380px] overflow-hidden rounded-xl border ${isLightMode ? "border-slate-200" : "border-stone-800"}`} style={{ background }}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VB_W} ${VB_H}`}
            preserveAspectRatio="xMidYMid meet"
            className="h-full min-h-[380px] w-full touch-none select-none"
            onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }}
            onDrop={onCanvasDrop}
            onClick={(event) => {
              // Touch-friendly alternative to HTML drag-and-drop: select a part
              // in the inventory, then tap the canvas to place it. Ignore clicks
              // on an already-rendered part so selection does not move it.
              const target = event.target as Element | null;
              if (target?.closest?.("[data-generated-part='true']")) return;
              if (!selectedPartId) return;
              const point = getSvgPoint(event.clientX, event.clientY);
              if (point) placePart(selectedPartId, point);
            }}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={(event) => {
              if (!dragRef.current || dragRef.current.pointerId !== event.pointerId) return;
              const cancelledPartId = dragRef.current.partId;
              dragRef.current = null;
              setFloatingPositions((prev) => {
                const next = { ...prev };
                delete next[cancelledPartId];
                return next;
              });
            }}
          >
            <defs>
              <pattern id="generated-scene-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke={isLightMode ? "#CBD5E1" : "#263244"} strokeWidth="1" />
              </pattern>
              <linearGradient id="volcano-ground-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#65A30D" /><stop offset="100%" stopColor="#365314" />
              </linearGradient>
              <linearGradient id="volcano-rock-gradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#92400E" /><stop offset="48%" stopColor="#B45309" /><stop offset="100%" stopColor="#451A03" />
              </linearGradient>
              <linearGradient id="volcano-magma-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FBBF24" /><stop offset="45%" stopColor="#F97316" /><stop offset="100%" stopColor="#DC2626" />
              </linearGradient>
              <radialGradient id="volcano-ash-gradient">
                <stop offset="0%" stopColor="#CBD5E1" stopOpacity=".95" /><stop offset="100%" stopColor="#64748B" stopOpacity=".55" />
              </radialGradient>
              <radialGradient id="generated-sphere-gradient">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity=".85" /><stop offset="100%" stopColor="#0F172A" stopOpacity=".5" />
              </radialGradient>
            </defs>
            <rect width={VB_W} height={VB_H} fill="url(#generated-scene-grid)" />
            {scene.sceneKind === "volcano_cross_section" && (
              <g>
                <rect x="0" y="0" width={VB_W} height={VB_H} fill={isLightMode ? "#E0F2FE" : "#0C1A2A"} opacity=".35" />
                <path d="M 0 478 Q 180 468 340 482 T 1000 480 L 1000 600 L 0 600 Z" fill="url(#volcano-ground-gradient)" opacity=".92" />
                <path d="M 185 480 L 330 310 L 405 190 Q 440 148 468 198 L 500 230 Q 530 174 555 205 L 690 355 L 825 480 Z" fill="url(#volcano-rock-gradient)" stroke="#78350F" strokeWidth="3" />
                {renderMode === "3d" && <path d="M 505 218 L 555 205 L 690 355 L 825 480 L 505 480 Z" fill="#1C1917" fillOpacity=".38" />}
                <path d="M 236 480 L 350 342 L 420 235 L 461 228 L 489 255 L 509 245 L 549 230 L 592 350 L 760 480 Z" fill="#D97706" opacity=".7" />
                <path d="M 275 480 L 380 365 L 429 280 L 482 300 L 535 275 L 574 370 L 720 480 Z" fill="#92400E" opacity=".76" />
                <path d="M 322 480 L 415 392 L 459 328 L 490 342 L 527 323 L 568 400 L 662 480 Z" fill="#78350F" opacity=".9" />
                <path d="M 400 480 Q 430 453 450 426 Q 470 400 500 410 Q 535 415 553 447 Q 562 465 590 480 Z" fill="url(#volcano-magma-gradient)" stroke="#F97316" strokeWidth="3" />
                <path d="M 485 435 C 482 390 494 350 493 316 C 491 285 497 263 500 236" fill="none" stroke="#F97316" strokeWidth="20" strokeLinecap="round" />
                <path d="M 485 435 C 482 390 494 350 493 316 C 491 285 497 263 500 236" fill="none" stroke="#FDE68A" strokeWidth="7" strokeLinecap="round" />
                <path d="M 525 280 Q 575 300 610 338 Q 637 370 674 375" fill="none" stroke="#F97316" strokeWidth="13" strokeLinecap="round" />
                <path d="M 525 280 Q 575 300 610 338 Q 637 370 674 375" fill="none" stroke="#FDE68A" strokeWidth="4" strokeLinecap="round" />
                <ellipse cx="505" cy="211" rx="65" ry="20" fill="#1F2937" stroke="#F59E0B" strokeWidth="3" />
                <ellipse cx="505" cy="211" rx="35" ry="9" fill="#7C2D12" />
                <g fill="url(#volcano-ash-gradient)">
                  <ellipse cx="532" cy="150" rx="45" ry="26" /><ellipse cx="568" cy="125" rx="48" ry="35" /><ellipse cx="520" cy="116" rx="37" ry="30" /><ellipse cx="489" cy="139" rx="32" ry="25" />
                </g>
                <text x="34" y="42" fill={foreground} fontSize="20" fontWeight="700">Volcano cross-section</text>
                <text x="34" y="68" fill={subtle} fontSize="13">Drag labels from the inventory onto the dashed target markers.</text>
              </g>
            )}

            {scene.sceneKind !== "volcano_cross_section" && scene.sceneKind !== "concept_map" && (
              <text x="26" y="34" fill={foreground} fontSize="19" fontWeight="700">{scene.title}</text>
            )}
            {scene.sceneKind !== "volcano_cross_section" && scene.objects.map((object) => renderSceneObject(object, renderMode))}

            {scene.targets.map((target) => {
              const placedCorrectly = parts.some((p) => p.currentSlotId === target.id && p.correctSlotId === target.id);
              const hasPart = parts.some((p) => p.currentSlotId === target.id);
              const tx = percentX(target.x);
              const ty = percentY(target.y);
              const tw = percentX(target.width || 14);
              const th = percentY(target.height || 10);
              return (
                <g key={target.id} pointerEvents="none">
                  <rect x={tx - tw / 2} y={ty - th / 2} width={tw} height={th} rx="12"
                    fill={placedCorrectly ? "#059669" : hasPart ? "#DC2626" : "#6366F1"}
                    fillOpacity={placedCorrectly ? .2 : .09}
                    stroke={placedCorrectly ? "#34D399" : hasPart ? "#F87171" : "#A5B4FC"}
                    strokeWidth={placedCorrectly ? 3 : 2} strokeDasharray={hasPart && !placedCorrectly ? "0" : "7 5"} />
                  {scene.sceneKind === "assembly" && (
                    <text x={tx} y={ty - th / 2 - 7} textAnchor="middle" fill={foreground} fontSize="12" fontWeight="700">
                      {target.label.length > 24 ? `${target.label.slice(0, 22)}…` : target.label}
                    </text>
                  )}
                  {!hasPart && scene.sceneKind !== "assembly" && <text x={tx} y={ty + 5} textAnchor="middle" fill={subtle} fontSize="13">?</text>}
                </g>
              );
            })}

            {parts.map((part) => {
              const point = partLocations[part.id];
              if (!point) return null;
              const x = percentX(point.x);
              const y = percentY(point.y);
              const target = scene.targets.find((t) => t.id === part.currentSlotId);
              const selected = selectedPartId === part.id;
              const label = part.name;
              const boxWidth = clamp(label.length * 8.4 + 30, 112, 250);
              const rotation = rotationByPart[part.id] || 0;
              const is3DPart = renderMode === "3d" && ["cube", "sphere", "cylinder", "cone", "pyramid", "plant", "cell"].includes(part.shape || "");
              const isVisualPart = !!part.shape && part.shape !== "text";
              return (
                <g
                  key={part.id}
                  data-generated-part="true"
                  transform={isVisualPart
                    ? is3DPart
                      ? `translate(${x - 26} ${y - 35}) rotate(${rotation} 26 35)`
                      : `translate(${x - 50} ${y - 40}) rotate(${rotation} 50 40)`
                    : `translate(${x - boxWidth / 2} ${y - 19}) rotate(${rotation} ${boxWidth / 2} 19)`}
                  className="cursor-grab active:cursor-grabbing"
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    event.stopPropagation();
                    dragRef.current = { partId: part.id, pointerId: event.pointerId };
                    event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
                    onSelectPart?.(part);
                  }}
                >
                  {isVisualPart ? (
                    <>
                      {renderSceneObject({
                        id: `part-shape-${part.id}`,
                        name: part.name,
                        shape: part.shape!,
                        x: 0, y: 0, width: is3DPart ? 5.2 : 9.5, height: is3DPart ? 7.2 : 7.5,
                        color: part.color, label: "",
                      }, renderMode)}
                      <text x={is3DPart ? 26 : 50} y={is3DPart ? 72 : 79} textAnchor="middle" fontSize="12" fontWeight="700" fill={foreground}>
                        {label.length > 18 ? `${label.slice(0, 16)}…` : label}
                      </text>
                      {target && part.correctSlotId === target.id && <path d={is3DPart ? "M 34 8 l 5 5 l 8 -9" : "M 72 9 l 5 5 l 8 -9"} fill="none" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
                    </>
                  ) : (
                    <>
                      <rect width={boxWidth} height="38" rx="11" fill={selected ? "#0F766E" : isLightMode ? "#FFFFFF" : "#111827"} stroke={selected ? "#2DD4BF" : part.color} strokeWidth={selected ? 3 : 2} />
                      <circle cx="15" cy="19" r="5" fill={part.color} />
                      <text x="28" y="23" fontSize="12" fontWeight="700" fill={isLightMode ? "#0F172A" : "#F8FAFC"}>{label.length > 25 ? `${label.slice(0, 23)}…` : label}</text>
                      {target && part.correctSlotId === target.id && <path d={`M ${boxWidth - 19} 11 l 5 5 l 8 -9`} fill="none" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
                    </>
                  )}
                </g>
              );
            })}
          </svg>
          <div className={`absolute bottom-2 left-2 rounded-lg px-2 py-1 text-[10px] backdrop-blur ${isLightMode ? "bg-white/85 text-slate-600" : "bg-black/55 text-stone-300"}`}>
            <MousePointer2 className="mr-1 inline h-3 w-3" /> Drag labels/components. Drop near a target to snap.
          </div>
        </div>

        <aside className={`flex min-h-[200px] flex-col gap-3 rounded-xl border p-3 ${isLightMode ? "border-slate-200 bg-white" : "border-stone-800 bg-[#0B0F17]"}`}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide"><Layers3 className="h-4 w-4 text-teal-400" /> Scene guide</div>
          <p className={`text-xs leading-relaxed ${isLightMode ? "text-slate-600" : "text-stone-400"}`}>{scene.objective}</p>
          <div className="space-y-2">
            {scene.instructions.map((instruction, index) => (
              <div key={`${scene.id}-step-${index}`} className={`rounded-lg border p-2 text-xs leading-relaxed ${isLightMode ? "border-slate-200 bg-slate-50" : "border-stone-800 bg-[#10151E]"}`}>
                <span className="mr-1 font-mono text-teal-400">{index + 1}.</span>{instruction}
              </div>
            ))}
          </div>
          <div className="border-t border-stone-800 pt-3">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide"><Eye className="h-3.5 w-3.5 text-indigo-400" /> Component inventory</div>
            <p className={`mb-2 text-[10px] leading-relaxed ${isLightMode ? "text-slate-500" : "text-stone-500"}`}>Drag a part onto the canvas, or select it here and tap its target. You can move a placed part again to correct it.</p>
            <div className="space-y-1.5">
              {parts.map((part) => {
                const placed = !!part.currentSlotId || !!floatingPositions[part.id];
                const correct = part.currentSlotId === part.correctSlotId;
                return (
                  <div
                    key={part.id}
                    draggable
                    role="button"
                    tabIndex={0}
                    aria-label={`Select or drag ${part.name} into the practical scene`}
                    onClick={() => onSelectPart?.(part)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onSelectPart?.(part);
                      }
                    }}
                    onDragStart={(event) => {
                      event.dataTransfer.setData("partId", part.id);
                      event.dataTransfer.setData("text/plain", part.id);
                      event.dataTransfer.effectAllowed = "move";
                      onSelectPart?.(part);
                    }}
                    className={`cursor-grab rounded-lg border p-2 transition-colors active:cursor-grabbing ${selectedPartId === part.id ? "border-teal-400 ring-1 ring-teal-400/50" : ""} ${isLightMode ? "border-slate-200 bg-white hover:bg-teal-50" : "border-stone-800 bg-[#10151E] hover:border-teal-500/50 hover:bg-teal-950/20"}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: part.color }} />
                      <span className="min-w-0 flex-1 truncate text-[11px] font-semibold">{part.name}</span>
                      <span className={`text-[9px] ${correct ? "text-emerald-400" : placed ? "text-amber-300" : selectedPartId === part.id ? "text-teal-300" : "text-stone-500"}`}>{correct ? "Correct" : placed ? "Placed" : selectedPartId === part.id ? "Selected" : "In tray"}</span>
                      {placed && <button type="button" title="Rotate part" className="text-stone-400 hover:text-teal-300" onClick={(event) => { event.stopPropagation(); setRotationByPart((prev) => ({ ...prev, [part.id]: ((prev[part.id] || 0) + 15) % 360 })); }}><RotateCw className="h-3 w-3" /></button>}
                    </div>
                    {part.description && <p className={`mt-1 text-[10px] leading-relaxed ${isLightMode ? "text-slate-500" : "text-stone-500"}`}>{part.description}</p>}
                  </div>
                );
              })}
            </div>
          </div>
          {verification && <div className={`rounded-lg border p-2 text-xs ${verification.ok ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-amber-500/40 bg-amber-500/10 text-amber-200"}`}>{verification.message}</div>}
        </aside>
      </div>
    </div>
  );
};

export default GeneratedPracticalScene;
