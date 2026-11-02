import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildGuidedPracticalSteps } from "@/lib/adesua-studio/dipaPracticalEngine";
import { useProgressivePlayback } from "@/lib/useProgressivePlayback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Eye, RotateCcw, RotateCw, Layers3, ZoomIn, ZoomOut, Move3D, Save, Undo2, Redo2, Calculator, Ruler, BookOpen, Play, Pause } from "lucide-react";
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
  /** Original learner prompt, used for task-specific editable calculation controls. */
  query?: string;
  /** Editable parameters from the right Properties & Telemetry inspector. */
  modelParameters?: Array<{ label: string; value: string; unit?: string }>;
  /** Teacher-editable explanation and real-life guidance, kept in sync with the inspector. */
  diagramDescription?: string;
  formulaWorking?: string;
  realLifeUse?: string;
}

type XY = { x: number; y: number };

const VB_W = 1000;
const VB_H = 600;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const percentX = (n: number) => (n / 100) * VB_W;
const percentY = (n: number) => (n / 100) * VB_H;

function defaultSceneZoom(scene: GeneratedPracticalSceneSpec): number {
  const description = `${scene.title} ${scene.objective} ${scene.objects.map((object) => object.name).join(" ")}`.toLowerCase();
  // Small models such as molecules need a closer starting view; wide models like
  // solar systems and bridges must remain inside the viewport.
  if (/molecule|molecular|atom|bond angle/.test(description)) return 1.45;
  if (/solar system|planetary|bridge|truss|earth layers|globe/.test(description)) return 1.08;
  return scene.renderMode === "3d" ? 1.2 : 1;
}

type TriangleParams = { angleA: number; sideAB: number; sideAC: number };
type RectangleParams = { length: number; width: number };
type PieValue = { name: string; value: number; color: string };
type SceneSnapshot = {
  parts: InteractivePartItem[];
  floatingPositions: Record<string, XY>;
  renderMode: "2d" | "3d";
  rotationByPart: Record<string, number>;
  sceneObjectPositions: Record<string, XY>;
  sceneObjectRotations: Record<string, number>;
  sceneObjectSizes: Record<string, { width: number; height: number }>;
  sceneObjectLabels: Record<string, string>;
  sceneObjectColors: Record<string, string>;
  partSizes: Record<string, { width: number; height: number }>;
  canvasZoom: number;
  triangleParams: TriangleParams;
  rectangleParams: RectangleParams;
  circleRadius: number;
  angleDegrees: number;
  angleLength: number;
  pieValues: PieValue[];
  learnerCalculationAnswer: string;
  calculationFeedback: { ok: boolean; message: string } | null;
};

function requestedAngle(query: string, fallback = 60): number {
  const match = query.match(/(\d{1,3}(?:\.\d+)?)\s*(?:°|degrees?|degs?)/i);
  if (!match) return fallback;
  const value = Number(match[1]);
  return Number.isFinite(value) && value > 0 && value < 180 ? value : fallback;
}

function requestedRectangle(query: string, square = false): RectangleParams {
  const match = query.match(/(\d+(?:\.\d+)?)\s*(?:by|x|×)\s*(\d+(?:\.\d+)?)/i);
  if (match) {
    const length = clamp(Number(match[1]) || 8, 1, 20);
    const width = clamp(Number(match[2]) || 5, 1, 20);
    return square ? { length, width: length } : { length, width };
  }
  if (!square) {
    const lengthMatch = query.match(/\blength\s*(?:(?:of|is|=|:)\s*)?(\d+(?:\.\d+)?)/i);
    const widthMatch = query.match(/\bwidth\s*(?:(?:of|is|=|:)\s*)?(\d+(?:\.\d+)?)/i);
    if (lengthMatch || widthMatch) {
      return { length: clamp(Number(lengthMatch?.[1]) || 8, 1, 20), width: clamp(Number(widthMatch?.[1]) || 5, 1, 20) };
    }
  }
  if (square) {
    const sideMatch = query.match(/(?:side(?:\s+length)?(?:\s+(?:of|is|=|:))?\s*)(\d+(?:\.\d+)?)/i)
      || query.match(/\bsquare\s+(?:of\s+)?(\d+(?:\.\d+)?)/i)
      || query.match(/(\d+(?:\.\d+)?)\s*(?:unit|cm|mm|m|metre|meter)?\s+square\b/i);
    if (sideMatch) {
      const side = clamp(Number(sideMatch[1]) || 6, 1, 20);
      return { length: side, width: side };
    }
    return { length: 6, width: 6 };
  }
  return { length: 8, width: 5 };
}

function requestedCircleRadius(query: string): number {
  const match = query.match(/radius\s*(?:(?:of|is|=|:)\s*)?(\d+(?:\.\d+)?)/i)
    || query.match(/r\s*=\s*(\d+(?:\.\d+)?)/i);
  return match ? clamp(Number(match[1]) || 6, 1, 20) : 6;
}

function requestedPieValues(query: string): PieValue[] {
  const defaults: PieValue[] = [
    { name: "Transport", value: 35, color: "#38BDF8" },
    { name: "Food", value: 25, color: "#34D399" },
    { name: "Savings", value: 20, color: "#F59E0B" },
    { name: "Other", value: 20, color: "#A78BFA" },
  ];
  // Respect values supplied in the prompt, for example:
  // "Create a pie chart with Rent=40, Food=30, Transport=20, Savings=10".
  let dataText = query;
  const dataHeading = /\b(?:data|values|categories|expenses|sales|budget|pie chart|pie diagram|circle graph)\s*:\s*/i.exec(query);
  if (dataHeading) dataText = query.slice(dataHeading.index + dataHeading[0].length);
  else {
    const marker = /\b(?:pie chart|pie diagram|circle graph)\b/i.exec(query);
    if (marker) dataText = query.slice(marker.index + marker[0].length);
    dataText = dataText.replace(/^\s*(?:showing|of|for|with|using|from|containing)\s+/i, "");
  }
  const palette = defaults.map((item) => item.color);
  const extracted: PieValue[] = [];
  for (const chunk of dataText.split(/[,;\n]+/)) {
    const valueMatch = chunk.trim().match(/^(.*?)(?:\s*(?:=|:|\bis\b)\s*|\s+)(\d+(?:\.\d+)?)\s*%?$/i);
    if (!valueMatch) continue;
    const name = valueMatch[1]
      .replace(/^.*\b(?:showing|categories|values|data|expenses|sales|budget)\s+/i, "")
      .replace(/^\s*(?:and|with|of|for)\s+/i, "")
      .trim();
    const value = Number(valueMatch[2]);
    if (!name || !Number.isFinite(value) || value < 0 || name.length > 32) continue;
    if (/^(create|draw|make|construct|pie chart|pie diagram)$/i.test(name)) continue;
    extracted.push({ name, value, color: palette[extracted.length % palette.length] });
    if (extracted.length >= 8) break;
  }
  return extracted.length >= 2 ? extracted : defaults;
}

function requestedTriangleParams(query: string): TriangleParams {
  const read = (patterns: RegExp[], fallback: number) => {
    for (const pattern of patterns) {
      const match = query.match(pattern);
      if (match) return clamp(Number(match[1]) || fallback, 1, 12);
    }
    return fallback;
  };
  const sideAB = read([/\bside\s*AB\s*(?:(?:is|of|=|:)\s*)?(\d+(?:\.\d+)?)/i, /\bAB\s*=\s*(\d+(?:\.\d+)?)/i, /\bbase\s*(?:(?:is|of|=|:)\s*)?(\d+(?:\.\d+)?)/i], 12);
  const sideAC = read([/\bside\s*AC\s*(?:(?:is|of|=|:)\s*)?(\d+(?:\.\d+)?)/i, /\bAC\s*=\s*(\d+(?:\.\d+)?)/i, /\bside\s*(?:AC|2)\s*(?:(?:is|of|=|:)\s*)?(\d+(?:\.\d+)?)/i], 12);
  return { angleA: requestedAngle(query), sideAB, sideAC };
}

function triangleConstructionPoints(params: TriangleParams): Record<string, XY> {
  const angle = clamp(params.angleA, 20, 160) * Math.PI / 180;
  const sideAB = clamp(params.sideAB, 1, 12);
  const sideAC = clamp(params.sideAC, 1, 12);
  const a = { x: 30, y: 72 };
  const b = { x: a.x + sideAB * 2.4, y: a.y };
  const c = {
    x: clamp(a.x + sideAC * 2.4 * Math.cos(angle), 1, 98),
    y: clamp(a.y - sideAC * 2.4 * Math.sin(angle), 3, 95),
  };
  return { "vertex-a": a, "vertex-b": b, "vertex-c": c };
}

function pieSectorPath(cx: number, cy: number, radius: number, startDegrees: number, endDegrees: number): string {
  const toPoint = (degrees: number) => {
    const angle = (degrees - 90) * Math.PI / 180;
    return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
  };
  const start = toPoint(startDegrees);
  const end = toPoint(endDegrees);
  const largeArc = endDegrees - startDegrees > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
}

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

  if (shape === "contour") {
    return (
      <g key={object.id} transform={transform}>
        <path
          d={`M ${w * .5} ${h * .04} C ${w * .82} ${h * .02} ${w * 1.02} ${h * .25} ${w * .9} ${h * .52} C ${w * .84} ${h * .8} ${w * .66} ${h * .98} ${w * .48} ${h * .94} C ${w * .2} ${h * 1.02} ${w * -.03} ${h * .75} ${w * .08} ${h * .46} C ${w * .12} ${h * .19} ${w * .3} ${h * .06} ${w * .5} ${h * .04} Z`}
          fill="none" stroke={color} strokeWidth={Math.max(2.5, Math.min(5, w / 110))} strokeLinecap="round" strokeLinejoin="round"
        />
        {label && <text x={w * .75} y={h * .32} textAnchor="middle" fill={color} fontSize="15" fontWeight="800">{label}</text>}
      </g>
    );
  }

  if (shape === "outlineRect") {
    return (
      <g key={object.id} transform={transform}>
        <rect x="0" y="0" width={w} height={h} fill="none" stroke={color} strokeWidth="3" />
        {label && <text x={w / 2} y={h / 2} textAnchor="middle" dominantBaseline="middle" fill={color} fontSize="14" fontWeight="800">{label}</text>}
      </g>
    );
  }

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

  if (is3d && (shape === "rect" || shape === "roundRect")) {
    const depth = Math.max(4, Math.min(24, h * 0.55));
    return (
      <g key={object.id} transform={transform}>
        <path d={`M 0 ${depth} L ${depth} 0 L ${w} 0 L ${w - depth} ${depth} Z`} fill={color} stroke="#0F172A" strokeWidth={1.5} />
        <path d={`M 0 ${depth} L ${w - depth} ${depth} L ${w - depth} ${h} L 0 ${h} Z`} fill={color} fillOpacity=".9" stroke="#0F172A" strokeWidth={1.5} />
        <path d={`M ${w - depth} ${depth} L ${w} 0 L ${w} ${h - depth} L ${w - depth} ${h} Z`} fill="#0F172A" fillOpacity=".34" stroke="#0F172A" strokeWidth={1.5} />
        {label && <text x={w / 2} y={h / 2 + 5} textAnchor="middle" fill="#F8FAFC" fontSize={13} fontWeight={700}>{label}</text>}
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

function componentVisualShape(part: InteractivePartItem, scene: GeneratedPracticalSceneSpec): GeneratedSceneObject["shape"] {
  if (part.shape && part.shape !== "text") return part.shape;
  const name = part.name.toLowerCase();
  const title = `${scene.title} ${scene.objective}`.toLowerCase();
  if (scene.sceneKind === "geometry" && /vertex|point|corner/.test(name)) return scene.renderMode === "3d" ? "sphere" : "circle";
  if (/\b(atom|hydrogen|oxygen|nitrogen|planet|globe|earth|nucleus|inner core|outer core)\b/.test(name)) return "sphere";
  if (/\b(beam|girder|strut|brace|truss|deck|railing|plank|rod|bar|bridge member|bond|link)\b/.test(name)) return "roundRect";
  if (/\b(joint|node|connector|bolt|fastener|hinge)\b/.test(name)) return scene.renderMode === "3d" ? "sphere" : "circle";
  if (/\b(pipe|shaft|pillar|column|post|cylinder|vent|tube|support leg)\b/.test(name)) return "cylinder";
  if (/\b(crust|mantle|shell|cell membrane|cell wall|cytoplasm)\b/.test(name) && /earth|globe|cell|planet|interior/.test(title)) return scene.renderMode === "3d" ? "sphere" : "ellipse";
  if (/\b(petal|leaf|sepal|wing|blade|stigma|style)\b/.test(name)) return "ellipse";
  if (/\b(nucleus|mitochondria|chloroplast|cell)\b/.test(name)) return scene.renderMode === "3d" ? "sphere" : "ellipse";
  if (/\b(crater|magma chamber|chamber|engine block|housing|case|foundation|base|mount)\b/.test(name)) return scene.renderMode === "3d" ? "cube" : "roundRect";
  if (scene.sceneKind === "assembly") return scene.renderMode === "3d" ? "cube" : "roundRect";
  // Labelling exercises can intentionally use real text labels; only construction/assembly
  // tasks are required to put physical object thumbnails in the tray.
  return "text";
}

function ComponentThumbnail({ part, scene, isLightMode }: { part: InteractivePartItem; scene: GeneratedPracticalSceneSpec; isLightMode: boolean }) {
  const shape = componentVisualShape(part, scene);
  const color = part.color || "#38BDF8";
  if (shape === "text") {
    const short = part.name.length > 12 ? `${part.name.slice(0, 11)}…` : part.name;
    return (
      <svg viewBox="0 0 100 58" className="h-10 w-14 shrink-0" aria-hidden="true">
        <rect x="4" y="9" width="92" height="40" rx="7" fill={isLightMode ? "#F1F5F9" : "#1E293B"} stroke={color} strokeWidth="2" />
        <text x="50" y="33" textAnchor="middle" fontSize="9" fontWeight="700" fill={isLightMode ? "#0F172A" : "#F8FAFC"}>{short}</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 58" className="h-10 w-14 shrink-0" aria-hidden="true">
      {shape === "sphere" && <><defs><radialGradient id={`tray-sphere-${part.id}`} cx="30%" cy="25%" r="75%"><stop offset="0%" stopColor="#FFFFFF" stopOpacity=".95"/><stop offset="35%" stopColor={color}/><stop offset="100%" stopColor="#0F172A"/></radialGradient></defs><circle cx="50" cy="27" r="21" fill={`url(#tray-sphere-${part.id})`} stroke={color} strokeWidth="1.5"/><ellipse cx="42" cy="19" rx="5" ry="3" fill="#FFFFFF" opacity=".45"/></>}
      {(shape === "circle" || shape === "ellipse") && <ellipse cx="50" cy="29" rx={shape === "circle" ? 19 : 25} ry={shape === "circle" ? 19 : 14} fill={color} fillOpacity=".9" stroke="#0F172A" strokeWidth="1.5"/>}
      {shape === "cube" && <><path d="M22 17 L49 5 L78 18 L50 32 Z" fill={color} stroke="#0F172A"/><path d="M22 17 L22 42 L50 54 L50 32 Z" fill={color} fillOpacity=".78" stroke="#0F172A"/><path d="M50 32 L78 18 L78 42 L50 54 Z" fill="#0F172A" fillOpacity=".33" stroke="#0F172A"/></>}
      {shape === "cylinder" && <><rect x="30" y="15" width="40" height="28" fill={color} stroke="#0F172A"/><ellipse cx="50" cy="15" rx="20" ry="7" fill={color} stroke="#0F172A"/><ellipse cx="50" cy="43" rx="20" ry="7" fill="#0F172A" fillOpacity=".25" stroke="#0F172A"/></>}
      {(shape === "roundRect" || shape === "rect") && <><path d="M10 20 L18 12 L89 12 L81 20 Z" fill={color} stroke="#0F172A"/><rect x="10" y="20" width="71" height="19" rx={shape === "roundRect" ? 5 : 1} fill={color} stroke="#0F172A"/><path d="M81 20 L89 12 L89 30 L81 39 Z" fill="#0F172A" fillOpacity=".3" stroke="#0F172A"/></>}
      {shape === "triangle" && <path d="M50 5 L90 49 L10 49 Z" fill={color} fillOpacity=".9" stroke="#0F172A" strokeWidth="1.5"/>}
      {(shape === "cone" || shape === "pyramid" || shape === "plant") && <><path d="M50 4 L14 48 L50 55 Z" fill={color} stroke="#0F172A"/><path d="M50 4 L86 48 L50 55 Z" fill="#0F172A" fillOpacity=".28" stroke="#0F172A"/></>}
      {shape === "cell" && <><ellipse cx="50" cy="29" rx="38" ry="24" fill={color} fillOpacity=".45" stroke={color} strokeWidth="3"/><circle cx="51" cy="28" r="10" fill="#8B5CF6" stroke="#6D28D9"/></>}
      {(shape === "layer" || shape === "volcano" || shape === "mountain") && <path d="M7 48 L27 29 L38 12 L53 31 L68 22 L93 48 Z" fill={color} fillOpacity=".9" stroke="#0F172A" strokeWidth="1.5"/>}
      {shape === "orbit" && <ellipse cx="50" cy="28" rx="38" ry="20" fill="none" stroke={color} strokeWidth="3" strokeDasharray="5 3"/>}
      {shape === "line" && <line x1="8" y1="29" x2="92" y2="29" stroke={color} strokeWidth="6" strokeLinecap="round"/>}
      {shape === "arrow" && <path d="M8 29 L82 29 M68 15 L84 29 L68 43" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>}
    </svg>
  );
}

export const GeneratedPracticalScene: React.FC<GeneratedPracticalSceneProps> = ({
  scene,
  initialParts,
  onPartsChange,
  onSelectPart,
  selectedPartId,
  isLightMode = false,
  query = "",
  modelParameters = [],
  diagramDescription = "",
  formulaWorking = "",
  realLifeUse = "",
}) => {
  const requestText = `${query} ${scene.title} ${scene.objective}`.toLowerCase();
  const modelParametersSignature = modelParameters.map((item) => `${item.label}=${item.value} ${item.unit || ""}`).join("\u001f");
  const isTriangleConstruction = scene.sceneKind === "geometry" && /triangle/i.test(requestText);
  const isPieChart = /pie chart|pie diagram|circle graph/i.test(requestText);
  const isSquareCalculation = /\bsquare\b/i.test(requestText) && !/root|number|equation/i.test(requestText);
  const isRectangleCalculation = (/rectangle|rectangular/i.test(requestText) || isSquareCalculation) && !/pie chart|circle graph/i.test(requestText);
  const isFullTurnRequest = /(?:\b360\s*(?:°|degrees?)(?![a-z])|\bfull\s+turn\b|\bcomplete\s+rotation\b)/i.test(requestText) && /\b(?:circle|round|turn|rotation|angle)\b/i.test(requestText);
  const isCircleCalculation = (/\bcircle\b|circumference|\bround(?: shape)?\b/.test(requestText) || isFullTurnRequest) && !isPieChart && !isTriangleConstruction;
  const isAngleConstruction = /\bangle\b|\bdegrees?\b|°/.test(requestText) && !isTriangleConstruction && !isPieChart && !isRectangleCalculation && !isCircleCalculation;
  const isCustomMathScene = isTriangleConstruction || isPieChart || isRectangleCalculation || isCircleCalculation || isAngleConstruction;
  const [triangleParams, setTriangleParams] = useState<TriangleParams>(() => requestedTriangleParams(query || scene.title));
  const [rectangleParams, setRectangleParams] = useState<RectangleParams>(() => requestedRectangle(query || scene.title, isSquareCalculation));
  const [circleRadius, setCircleRadius] = useState<number>(() => requestedCircleRadius(query || scene.title));
  const [angleDegrees, setAngleDegrees] = useState<number>(() => requestedAngle(query || scene.title, 95));
  const [angleLength, setAngleLength] = useState<number>(8);
  const [pieValues, setPieValues] = useState<PieValue[]>(() => requestedPieValues(query || scene.title));
  const [learnerCalculationAnswer, setLearnerCalculationAnswer] = useState("");
  const [calculationFeedback, setCalculationFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sceneObjectSizes, setSceneObjectSizes] = useState<Record<string, { width: number; height: number }>>({});
  const [sceneObjectLabels, setSceneObjectLabels] = useState<Record<string, string>>({});
  const [sceneObjectColors, setSceneObjectColors] = useState<Record<string, string>>({});
  const [partSizes, setPartSizes] = useState<Record<string, { width: number; height: number }>>({});
  const [stateRestored, setStateRestored] = useState(false);
  const [historyAvailability, setHistoryAvailability] = useState({ canUndo: false, canRedo: false });
  const undoStackRef = useRef<SceneSnapshot[]>([]);
  const redoStackRef = useRef<SceneSnapshot[]>([]);
  const currentSnapshotRef = useRef<SceneSnapshot | null>(null);
  const storageKey = `adesua:practical-scene:v2:${(query || scene.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 120)}`;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    kind: "part" | "scene-object";
    itemId: string;
    pointerId: number;
    startPoint: XY;
    startPosition: XY;
  } | null>(null);
  const [parts, setParts] = useState<InteractivePartItem[]>(initialParts);
  const lastInitialPartsRef = useRef(initialParts);
  const lastSceneObjectsRef = useRef(scene.objects);
  // Keep a stable clean baseline for Reset. The parent receives every update,
  // so `initialParts` itself can change as learners place components.
  const resetPartsRef = useRef<InteractivePartItem[]>(initialParts.map((part) => ({ ...part, currentSlotId: null })));
  const [floatingPositions, setFloatingPositions] = useState<Record<string, XY>>({});
  const [renderMode, setRenderMode] = useState<"2d" | "3d">(scene.renderMode);
  const [rotationByPart, setRotationByPart] = useState<Record<string, number>>({});
  const [sceneObjectPositions, setSceneObjectPositions] = useState<Record<string, XY>>({});
  const [sceneObjectRotations, setSceneObjectRotations] = useState<Record<string, number>>({});
  const [selectedSceneObjectId, setSelectedSceneObjectId] = useState<string | null>(null);
  const [canvasZoom, setCanvasZoom] = useState(defaultSceneZoom(scene));
  const [verification, setVerification] = useState<{ ok: boolean; message: string } | null>(null);
  const [activeInstructionIndex, setActiveInstructionIndex] = useState(0);
  const [acknowledgedInstructionIndexes, setAcknowledgedInstructionIndexes] = useState<number[]>([]);
  const constructionSteps = useMemo(() => scene.constructionSteps || [], [scene.constructionSteps]);
  const playback = useProgressivePlayback(constructionSteps, scene.id);
  const { index: constructionIndex, setIndex: setConstructionIndex, playing: isConstructionPlaying,
    setPlaying: setIsConstructionPlaying, audio: constructionNarration, setAudio: setConstructionNarration,
    speed: constructionSpeed, setSpeed: setConstructionSpeed, complete: constructionComplete,
    setComplete: setConstructionComplete, stage: activeConstructionStep,
    moveTo: goToConstructionStep, restart: restartConstruction, stop: stopConstruction } = playback;
  const [constructionPracticeMode, setConstructionPracticeMode] = useState(false);
  const visibleConstructionObjectIds = useMemo(() => constructionPracticeMode || !constructionSteps.length ? null :
    new Set(constructionSteps.slice(0, constructionIndex + 1).flatMap((step) => step.objectIds || [])),
    [constructionSteps, constructionIndex, constructionPracticeMode]);
  const visibleConstructionPartIds = useMemo(() => constructionPracticeMode || !constructionSteps.length ? null :
    new Set(constructionSteps.slice(0, constructionIndex + 1).flatMap((step) => step.partIds || [])),
    [constructionSteps, constructionIndex, constructionPracticeMode]);

  const notifyParts = useCallback((next: InteractivePartItem[]) => {
    setParts(next);
    onPartsChange?.(next);
    setVerification(null);
    setConstructionIndex(0);
    setConstructionComplete(false);
    setIsConstructionPlaying(false);
  }, [onPartsChange]);

  const makeSnapshot = useCallback((): SceneSnapshot => ({
    parts: parts.map((part) => ({ ...part })),
    floatingPositions: { ...floatingPositions },
    renderMode,
    rotationByPart: { ...rotationByPart },
    sceneObjectPositions: { ...sceneObjectPositions },
    sceneObjectRotations: { ...sceneObjectRotations },
    sceneObjectSizes: { ...sceneObjectSizes },
    sceneObjectLabels: { ...sceneObjectLabels },
    sceneObjectColors: { ...sceneObjectColors },
    partSizes: { ...partSizes },
    canvasZoom,
    triangleParams: { ...triangleParams },
    rectangleParams: { ...rectangleParams },
    circleRadius,
    angleDegrees,
    angleLength,
    pieValues: pieValues.map((item) => ({ ...item })),
    learnerCalculationAnswer,
    calculationFeedback: calculationFeedback ? { ...calculationFeedback } : null,
  }), [parts, floatingPositions, renderMode, rotationByPart, sceneObjectPositions, sceneObjectRotations, sceneObjectSizes, sceneObjectLabels, sceneObjectColors, partSizes, canvasZoom, triangleParams, rectangleParams, circleRadius, angleDegrees, angleLength, pieValues, learnerCalculationAnswer, calculationFeedback]);
  currentSnapshotRef.current = makeSnapshot();

  const updateHistoryAvailability = useCallback(() => {
    setHistoryAvailability({ canUndo: undoStackRef.current.length > 0, canRedo: redoStackRef.current.length > 0 });
  }, []);
  const recordUndoPoint = useCallback(() => {
    if (currentSnapshotRef.current) {
      undoStackRef.current.push(JSON.parse(JSON.stringify(currentSnapshotRef.current)) as SceneSnapshot);
      if (undoStackRef.current.length > 60) undoStackRef.current.shift();
    }
    redoStackRef.current = [];
    updateHistoryAvailability();
  }, [updateHistoryAvailability]);

  const restoreSnapshot = useCallback((snapshot: SceneSnapshot) => {
    setParts(snapshot.parts.map((part) => ({ ...part })));
    onPartsChange?.(snapshot.parts.map((part) => ({ ...part })));
    setFloatingPositions({ ...snapshot.floatingPositions });
    setRenderMode(snapshot.renderMode);
    setRotationByPart({ ...snapshot.rotationByPart });
    setSceneObjectPositions({ ...snapshot.sceneObjectPositions });
    setSceneObjectRotations({ ...snapshot.sceneObjectRotations });
    setSceneObjectSizes({ ...snapshot.sceneObjectSizes });
    setSceneObjectLabels({ ...snapshot.sceneObjectLabels });
    setSceneObjectColors({ ...snapshot.sceneObjectColors });
    setPartSizes({ ...(snapshot.partSizes || {}) });
    setCanvasZoom(snapshot.canvasZoom);
    setTriangleParams({ ...snapshot.triangleParams });
    setRectangleParams({ ...snapshot.rectangleParams });
    setCircleRadius(snapshot.circleRadius);
    setAngleDegrees(snapshot.angleDegrees);
    setAngleLength(snapshot.angleLength);
    setPieValues(snapshot.pieValues.map((item) => ({ ...item })));
    setLearnerCalculationAnswer(snapshot.learnerCalculationAnswer || "");
    setCalculationFeedback(snapshot.calculationFeedback || null);
    currentSnapshotRef.current = JSON.parse(JSON.stringify(snapshot)) as SceneSnapshot;
    setVerification(null);
  }, [onPartsChange]);

  const handleUndo = useCallback(() => {
    const previous = undoStackRef.current.pop();
    if (!previous) return;
    if (currentSnapshotRef.current) redoStackRef.current.push(JSON.parse(JSON.stringify(currentSnapshotRef.current)) as SceneSnapshot);
    restoreSnapshot(previous);
    updateHistoryAvailability();
  }, [restoreSnapshot, updateHistoryAvailability]);
  const handleRedo = useCallback(() => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    if (currentSnapshotRef.current) undoStackRef.current.push(JSON.parse(JSON.stringify(currentSnapshotRef.current)) as SceneSnapshot);
    restoreSnapshot(next);
    updateHistoryAvailability();
  }, [restoreSnapshot, updateHistoryAvailability]);

  const saveCurrentPractical = useCallback(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 2, title: scene.title, query, savedAt: new Date().toISOString(), state: makeSnapshot() }));
      toast.success("Practical saved on this device. It will reopen with your latest edits in this browser.");
    } catch {
      toast.error("This practical could not be saved in browser storage. Check available storage or browser privacy settings.");
    }
  }, [storageKey, scene.title, query, makeSnapshot]);

  useEffect(() => {
    setStateRestored(false);
    const defaults = initialParts.map((part) => ({ ...part, currentSlotId: isTriangleConstruction ? "free-canvas" : null }));
    const initialTriangleParams = requestedTriangleParams(query || scene.title);
    resetPartsRef.current = defaults.map((part) => ({ ...part }));
    setParts(defaults);
    setTriangleParams(initialTriangleParams);
    setRectangleParams(requestedRectangle(query || scene.title, isSquareCalculation));
    setCircleRadius(requestedCircleRadius(query || scene.title));
    setAngleDegrees(requestedAngle(query || scene.title, 95));
    setAngleLength(8);
    setPieValues(requestedPieValues(query || scene.title));
    setLearnerCalculationAnswer("");
    setCalculationFeedback(null);
    setFloatingPositions(isTriangleConstruction ? triangleConstructionPoints(initialTriangleParams) : {});
    setRenderMode(scene.renderMode);
    setRotationByPart({});
    setSceneObjectPositions({});
    setSceneObjectRotations({});
    setSceneObjectSizes({});
    setSceneObjectLabels({});
    setSceneObjectColors({});
    setPartSizes({});
    setSelectedSceneObjectId(null);
    setCanvasZoom(defaultSceneZoom(scene));
    setVerification(null);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setHistoryAvailability({ canUndo: false, canRedo: false });

    // A stable key based on the learner's prompt restores their work even when
    // the server assigns a new scene ID after regenerating the same practical.
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as { state?: SceneSnapshot };
        if (parsed.state && Array.isArray(parsed.state.parts)) {
          const state = parsed.state;
          setParts(state.parts);
          onPartsChange?.(state.parts);
          setFloatingPositions(state.floatingPositions || {});
          setRenderMode(state.renderMode || scene.renderMode);
          setRotationByPart(state.rotationByPart || {});
          setSceneObjectPositions(state.sceneObjectPositions || {});
          setSceneObjectRotations(state.sceneObjectRotations || {});
          setSceneObjectSizes(state.sceneObjectSizes || {});
          setSceneObjectLabels(state.sceneObjectLabels || {});
          setSceneObjectColors(state.sceneObjectColors || {});
          setPartSizes(state.partSizes || {});
          setCanvasZoom(state.canvasZoom || defaultSceneZoom(scene));
          setTriangleParams(state.triangleParams || initialTriangleParams);
          setRectangleParams(state.rectangleParams || requestedRectangle(query || scene.title, isSquareCalculation));
          setCircleRadius(state.circleRadius || requestedCircleRadius(query || scene.title));
          setAngleDegrees(state.angleDegrees || requestedAngle(query || scene.title, 95));
          setAngleLength(state.angleLength || 8);
          setPieValues(state.pieValues || requestedPieValues(query || scene.title));
          setLearnerCalculationAnswer(state.learnerCalculationAnswer || "");
          setCalculationFeedback(state.calculationFeedback || null);
        }
      }
    } catch {
      // Corrupt or outdated saved data is ignored; the current scene remains usable.
    }
    setStateRestored(true);
  }, [scene.id, storageKey]);

  // Values edited in the outer Properties & Telemetry panel are authoritative
  // for formula-driven geometry. This keeps the right inspector and the actual
  // drawing in sync, rather than merely changing a readout card.
  useEffect(() => {
    if (!modelParameters.length) return;
    const parse = (pattern: RegExp): number | undefined => {
      const item = modelParameters.find((candidate) => pattern.test(candidate.label));
      if (!item) return undefined;
      const value = Number.parseFloat(String(item.value).replace(/,/g, ""));
      return Number.isFinite(value) ? value : undefined;
    };

    if (isTriangleConstruction) {
      const angle = parse(/included angle|vertex angle|\bangle(?:\s*a)?\b/i);
      const sideAB = parse(/\bside\s*ab\b|\bbase\b|\bside\s*1\b|\bfirst side\b|\blength\b/i);
      const sideAC = parse(/\bside\s*ac\b|\bside\s*2\b|\bsecond side\b|\bheight\b/i);
      if (angle !== undefined || sideAB !== undefined || sideAC !== undefined) {
        const next = {
          angleA: angle === undefined ? triangleParams.angleA : clamp(angle, 20, 160),
          sideAB: sideAB === undefined ? triangleParams.sideAB : clamp(sideAB, 1, 12),
          sideAC: sideAC === undefined ? triangleParams.sideAC : clamp(sideAC, 1, 12),
        };
        if (next.angleA !== triangleParams.angleA || next.sideAB !== triangleParams.sideAB || next.sideAC !== triangleParams.sideAC) {
          setTriangleParams(next);
          setFloatingPositions(triangleConstructionPoints(next));
          setLearnerCalculationAnswer("");
          setCalculationFeedback(null);
        }
      }
    }

    if (isRectangleCalculation) {
      const side = parse(/\bside(?: length)?\b/i);
      const length = parse(/\blength\b|\blong side\b|\bside a\b|\bside 1\b/i);
      const width = parse(/\bwidth\b|\bbreadth\b|\bside b\b|\bside 2\b/i);
      if (side !== undefined || length !== undefined || width !== undefined) {
        const nextLength = clamp(isSquareCalculation && side !== undefined ? side : length ?? rectangleParams.length, 1, 20);
        const nextWidth = clamp(isSquareCalculation && side !== undefined ? side : width ?? rectangleParams.width, 1, 20);
        if (nextLength !== rectangleParams.length || nextWidth !== rectangleParams.width) {
          setRectangleParams({ length: nextLength, width: nextWidth });
          setLearnerCalculationAnswer("");
          setCalculationFeedback(null);
        }
      }
    }

    if (isCircleCalculation) {
      const radius = parse(/\bradius\b/i);
      const diameter = parse(/\bdiameter\b/i);
      const nextRadius = radius ?? (diameter === undefined ? undefined : diameter / 2);
      if (nextRadius !== undefined) {
        const next = clamp(nextRadius, 0.5, 30);
        if (next !== circleRadius) {
          setCircleRadius(next);
          setLearnerCalculationAnswer("");
          setCalculationFeedback(null);
        }
      }
    }

    if (isAngleConstruction) {
      const angle = parse(/\bangle\b|\bdegrees?\b|\brotation\b/i);
      if (angle !== undefined) {
        const next = clamp(angle, 1, 179);
        if (next !== angleDegrees) {
          setAngleDegrees(next);
          setLearnerCalculationAnswer("");
          setCalculationFeedback(null);
        }
      }
    }

    if (isPieChart) {
      const genericMetric = /^(total|total value|total percentage|percentage|percent|area|angle|sector angle|radius|diameter|circumference|category count|number of categories|formula|value|data|ram standard|psu rating|diagnostic|socket)$/i;
      const metricLike = /\b(total|percent(?:age)?|sector angle|circumference|radius|diameter|formula|diagnostic|standard|rating|socket|voltage|current|power|temperature|frequency|pressure|dimension|width|height|depth|length)\b/i;
      const candidates = modelParameters.map((item) => ({
        name: item.label.trim(),
        value: Number.parseFloat(String(item.value).replace(/,/g, "")),
      })).filter((item) => item.name && !genericMetric.test(item.name) && !metricLike.test(item.name) && Number.isFinite(item.value) && item.value >= 0);
      if (candidates.length >= 2) {
        setPieValues((previous) => {
          const oldByName = new Map(previous.map((item) => [item.name.trim().toLowerCase(), item]));
          const hasOverlap = candidates.some((item) => oldByName.has(item.name.toLowerCase()));
          const palette = previous.map((item) => item.color);
          const next = candidates.slice(0, 8).map((item, index) => ({
            name: item.name,
            value: item.value,
            color: oldByName.get(item.name.toLowerCase())?.color || palette[index % Math.max(palette.length, 1)] || ["#38BDF8", "#34D399", "#F59E0B", "#A78BFA"][index % 4],
          }));
          if (hasOverlap || next.length >= 2) {
            const unchanged = next.length === previous.length && next.every((item, index) => item.name === previous[index]?.name && item.value === previous[index]?.value);
            if (unchanged) return previous;
            setLearnerCalculationAnswer("");
            setCalculationFeedback(null);
            return next;
          }
          return previous;
        });
      }
    }
  // modelParametersSignature is the stable semantic dependency: parent inspector edits change
  // it, while unrelated part drags/cloned solution objects don't reinitialise a learner's work.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelParametersSignature, isTriangleConstruction, triangleParams, isRectangleCalculation, isSquareCalculation, rectangleParams, isCircleCalculation, circleRadius, isAngleConstruction, angleDegrees, isPieChart]);

  // Keep the canvas in sync when the outer Properties & Telemetry panel edits
  // part names/specifications/sizing. Preserve current placement state, while
  // allowing the parent's edited metadata to take precedence.
  useEffect(() => {
    if (lastInitialPartsRef.current === initialParts) return;
    const previousById = new Map(lastInitialPartsRef.current.map((part) => [part.id, part]));
    setParts((current) => {
      const currentById = new Map(current.map((part) => [part.id, part]));
      return initialParts.map((incoming) => {
        const local = currentById.get(incoming.id);
        return local ? { ...local, ...incoming } : { ...incoming };
      });
    });
    setPartSizes((current) => {
      const next = { ...current };
      for (const incoming of initialParts) {
        const previous = previousById.get(incoming.id);
        if (!previous || JSON.stringify(previous.sizeScale) !== JSON.stringify(incoming.sizeScale)) {
          if (incoming.sizeScale) {
            next[incoming.id] = { width: incoming.sizeScale.width, height: incoming.sizeScale.height };
          } else {
            delete next[incoming.id];
          }
        }
      }
      return next;
    });
    lastInitialPartsRef.current = initialParts;
  }, [initialParts]);

  // If the outer inspector changes the underlying scene object, clear only the
  // local override for the fields that changed so the new values render at once.
  useEffect(() => {
    if (lastSceneObjectsRef.current === scene.objects) return;
    const previousById = new Map(lastSceneObjectsRef.current.map((object) => [object.id, object]));
    const changed: { position: string[]; size: string[]; rotation: string[]; label: string[]; color: string[] } = {
      position: [], size: [], rotation: [], label: [], color: [],
    };
    for (const object of scene.objects) {
      const previous = previousById.get(object.id);
      if (!previous) continue;
      if (previous.x !== object.x || previous.y !== object.y) changed.position.push(object.id);
      if (previous.width !== object.width || previous.height !== object.height) changed.size.push(object.id);
      if (previous.rotation !== object.rotation) changed.rotation.push(object.id);
      if (previous.name !== object.name || previous.label !== object.label) changed.label.push(object.id);
      if (previous.color !== object.color) changed.color.push(object.id);
    }
    const withoutChanged = (source: Record<string, any>, keys: string[]) => {
      if (!keys.length) return source;
      const next = { ...source };
      keys.forEach((key) => delete next[key]);
      return next;
    };
    setSceneObjectPositions((current) => withoutChanged(current, changed.position));
    setSceneObjectSizes((current) => withoutChanged(current, changed.size));
    setSceneObjectRotations((current) => withoutChanged(current, changed.rotation));
    setSceneObjectLabels((current) => withoutChanged(current, changed.label));
    setSceneObjectColors((current) => withoutChanged(current, changed.color));
    lastSceneObjectsRef.current = scene.objects;
  }, [scene.objects]);

  useEffect(() => {
    if (!stateRestored) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 2, title: scene.title, query, savedAt: new Date().toISOString(), state: currentSnapshotRef.current || makeSnapshot() }));
    } catch {
      // Autosave must never interrupt the learning interaction.
    }
  }, [stateRestored, storageKey, scene.title, query, parts, floatingPositions, renderMode, rotationByPart, sceneObjectPositions, sceneObjectRotations, sceneObjectSizes, sceneObjectLabels, sceneObjectColors, partSizes, canvasZoom, triangleParams, rectangleParams, circleRadius, angleDegrees, angleLength, pieValues, learnerCalculationAnswer, calculationFeedback, makeSnapshot]);

  const applyTriangleParams = (nextParams: TriangleParams) => {
    recordUndoPoint();
    const safeParams = {
      angleA: clamp(nextParams.angleA, 20, 160),
      sideAB: clamp(nextParams.sideAB, 1, 12),
      sideAC: clamp(nextParams.sideAC, 1, 12),
    };
    setTriangleParams(safeParams);
    const points = triangleConstructionPoints(safeParams);
    setFloatingPositions((prev) => ({ ...prev, ...points }));
    notifyParts(parts.map((part) => points[part.id] ? { ...part, currentSlotId: "free-canvas" } : part));
  };

  const applyRectangleParams = (nextParams: RectangleParams) => {
    recordUndoPoint();
    setRectangleParams({ length: clamp(nextParams.length, 1, 20), width: clamp(nextParams.width, 1, 20) });
  };
  const applyCircleRadius = (value: number) => {
    recordUndoPoint();
    setCircleRadius(clamp(value, 1, 20));
  };
  const applyAngleParameters = (degrees: number, length = angleLength) => {
    recordUndoPoint();
    setAngleDegrees(clamp(degrees, 1, 179));
    setAngleLength(clamp(length, 2, 16));
  };
  const applyPieValue = (index: number, field: "name" | "value", value: string) => {
    recordUndoPoint();
    setPieValues((previous) => previous.map((item, currentIndex) => currentIndex !== index ? item : {
      ...item,
      [field]: field === "value" ? clamp(Number(value) || 0, 0, 1000000) : value.slice(0, 32),
    }));
  };

  const updateSelectedObject = (field: "x" | "y" | "width" | "height" | "rotation" | "label" | "color", value: string | number) => {
    if (!selectedSceneObjectId) return;
    recordUndoPoint();
    const object = scene.objects.find((entry) => entry.id === selectedSceneObjectId);
    if (!object) return;
    if (field === "x" || field === "y") {
      const current = sceneObjectPositions[selectedSceneObjectId] || { x: object.x, y: object.y };
      const next = clamp(Number(value) || 0, 0, 100 - (sceneObjectSizes[selectedSceneObjectId]?.[field === "x" ? "width" : "height"] ?? object[field === "x" ? "width" : "height"]));
      setSceneObjectPositions((previous) => ({ ...previous, [selectedSceneObjectId]: { ...current, [field]: next } }));
    } else if (field === "width" || field === "height") {
      const current = sceneObjectSizes[selectedSceneObjectId] || { width: object.width, height: object.height };
      setSceneObjectSizes((previous) => ({ ...previous, [selectedSceneObjectId]: { ...current, [field]: clamp(Number(value) || 2, 2, 65) } }));
    } else if (field === "rotation") {
      setSceneObjectRotations((previous) => ({ ...previous, [selectedSceneObjectId]: ((Number(value) || 0) % 360 + 360) % 360 }));
    } else if (field === "label") {
      setSceneObjectLabels((previous) => ({ ...previous, [selectedSceneObjectId]: String(value).slice(0, 70) }));
    } else {
      setSceneObjectColors((previous) => ({ ...previous, [selectedSceneObjectId]: String(value) }));
    }
  };

  const selectedPhysicalPart = parts.find((part) => part.id === selectedPartId) || null;

  const updateSelectedPart = (field: "name" | "description" | "color" | "angle", value: string | number) => {
    if (!selectedPartId) return;
    recordUndoPoint();
    const next = parts.map((part) => {
      if (part.id !== selectedPartId) return part;
      if (field === "angle") return { ...part, angle: ((Number(value) || 0) % 360 + 360) % 360 };
      if (field === "name") return { ...part, name: String(value).slice(0, 80) };
      if (field === "description") return { ...part, description: String(value).slice(0, 240) };
      return { ...part, color: String(value) };
    });
    notifyParts(next);
  };

  const updateSelectedPartSize = (field: "width" | "height", value: number) => {
    if (!selectedPartId) return;
    recordUndoPoint();
    const currentSize = partSizes[selectedPartId] || parts.find((part) => part.id === selectedPartId)?.sizeScale || { width: 1, height: 1 };
    const nextSize = {
      width: clamp(field === "width" ? value : currentSize.width, 0.5, 2.5),
      height: clamp(field === "height" ? value : currentSize.height, 0.5, 2.5),
    };
    setPartSizes((previous) => ({ ...previous, [selectedPartId]: nextSize }));
    notifyParts(parts.map((part) => part.id === selectedPartId ? { ...part, sizeScale: nextSize } : part));
  };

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
    const activeStep = buildGuidedPracticalSteps(scene.instructions, parts)[activeInstructionIndex];
    if (!isTriangleConstruction && !activeStep?.requiredPartIds.includes(partId)) {
      toast.info("Follow the highlighted instruction first. Return to an earlier instruction to edit its components.");
      return;
    }

    // Geometry construction points are physical handles, not labels that snap to a
    // preselected answer. Let learners freely place and move the vertices.
    if (isTriangleConstruction) {
      const next = parts.map((p) => p.id === partId ? { ...p, currentSlotId: "free-canvas" } : p);
      notifyParts(next);
      setFloatingPositions((prev) => ({ ...prev, [partId]: point }));
      return;
    }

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
  }, [nearestTarget, notifyParts, parts, isTriangleConstruction, activeInstructionIndex, scene.instructions]);

  const onCanvasDrop = (event: React.DragEvent<SVGSVGElement>) => {
    event.preventDefault();
    recordUndoPoint();
    const partId = event.dataTransfer.getData("partId") || event.dataTransfer.getData("text/plain");
    const point = getSvgPoint(event.clientX, event.clientY);
    if (partId && point) placePart(partId, point);
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const point = getSvgPoint(event.clientX, event.clientY);
    if (!point) return;
    if (drag.kind === "part") {
      setFloatingPositions((prev) => ({ ...prev, [drag.itemId]: point }));
      return;
    }
    const object = scene.objects.find((entry) => entry.id === drag.itemId);
    if (!object) return;
    setSceneObjectPositions((prev) => ({
      ...prev,
      [drag.itemId]: {
        x: clamp(drag.startPosition.x + point.x - drag.startPoint.x, 0, 100 - (sceneObjectSizes[drag.itemId]?.width ?? object.width)),
        y: clamp(drag.startPosition.y + point.y - drag.startPoint.y, 0, 100 - (sceneObjectSizes[drag.itemId]?.height ?? object.height)),
      },
    }));
  };

  const onPointerUp = (event: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    const point = getSvgPoint(event.clientX, event.clientY);
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (!point) return;
    if (drag.kind === "part") placePart(drag.itemId, point);
  };

  const onPointerCancel = (event: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (drag.kind === "part") {
      setFloatingPositions((prev) => {
        const next = { ...prev };
        delete next[drag.itemId];
        return next;
      });
    } else {
      setSceneObjectPositions((prev) => ({ ...prev, [drag.itemId]: drag.startPosition }));
    }
  };

  const handleCheck = () => {
    if (constructionSteps.length > 0 && scene.targets.length > 0 && !constructionPracticeMode) {
      const message = "This is the guided demonstration. Choose Practice to assemble the components yourself, then check your work.";
      setVerification({ ok: false, message });
      toast.info(message);
      return;
    }
    if (isTriangleConstruction) {
      const count = triangleVertices.length;
      const area = triangleMeasurements?.area || 0;
      const ok = count === 3 && area > 0.15;
      const message = count < 3
        ? `Place all three vertex objects on the grid. ${count} of 3 vertices placed.`
        : area <= 0.15
          ? "The three vertices are almost collinear. Move one vertex to form a triangle with a non-zero area."
          : `Triangle constructed. Approximate area: ${area.toFixed(2)} grid units².`;
      setVerification({ ok, message });
      toast[ok ? "success" : "warning"](message);
      return;
    }
    if (isCustomMathScene) {
      const ok = isPieChart ? totalPieValue > 0
        : isRectangleCalculation ? rectangleParams.length > 0 && rectangleParams.width > 0
        : isCircleCalculation ? circleRadius > 0
        : isAngleConstruction ? angleDegrees > 0 && angleDegrees < 180
        : true;
      const message = !ok
        ? "This diagram needs valid positive measurements. Correct the values in the properties panel and try again."
        : isPieChart
          ? `Pie chart is valid. The ${pieValueDetails.length} sector angles add to 360° and values total ${totalPieValue.toFixed(2)}.`
          : "Diagram constructed. Its displayed dimensions and calculated measurements are updated from the editable values.";
      setVerification({ ok, message });
      toast[ok ? "success" : "warning"](message);
      return;
    }
    const correct = parts.filter((part) => part.currentSlotId === part.correctSlotId).length;
    const ok = parts.length > 0 && correct === parts.length;
    const message = ok
      ? `Correct — all ${parts.length} components are in their target positions.`
      : `${correct} of ${parts.length} components placed correctly. Review the parts and try again.`;
    setVerification({ ok, message });
    toast[ok ? "success" : "warning"](message);
  };

  const handleReset = () => {
    recordUndoPoint();
    const cleanParts = resetPartsRef.current.map((part) => ({ ...part, currentSlotId: isTriangleConstruction ? "free-canvas" : null }));
    notifyParts(cleanParts);
    setFloatingPositions(isTriangleConstruction ? triangleConstructionPoints(triangleParams) : {});
    setRotationByPart({});
    setSceneObjectPositions({});
    setSceneObjectRotations({});
    setSceneObjectSizes({});
    setSceneObjectLabels({});
    setSceneObjectColors({});
    setPartSizes({});
    setSelectedSceneObjectId(null);
    setCanvasZoom(defaultSceneZoom(scene));
    setTriangleParams(requestedTriangleParams(query || scene.title));
    setRectangleParams(requestedRectangle(query || scene.title, isSquareCalculation));
    setCircleRadius(requestedCircleRadius(query || scene.title));
    setAngleDegrees(requestedAngle(query || scene.title, 95));
    setAngleLength(8);
    setPieValues(requestedPieValues(query || scene.title));
    setLearnerCalculationAnswer("");
    setCalculationFeedback(null);
    setVerification(null);
    setActiveInstructionIndex(0);
    setAcknowledgedInstructionIndexes([]);
  };

  const partLocations = useMemo(() => {
    const locations: Record<string, XY> = {};
    const autoPlacedIds = new Set<string>();
    if (!constructionPracticeMode && constructionSteps.length) {
      constructionSteps.slice(0, constructionIndex + 1).forEach((step) => {
        (step.partIds || []).forEach((id) => autoPlacedIds.add(id));
      });
    }
    for (const part of parts) {
      // Manual learner placement and drag positions always take precedence over
      // the guided sequence's illustrative automatic placement.
      if (floatingPositions[part.id]) {
        locations[part.id] = floatingPositions[part.id];
      } else if (part.currentSlotId) {
        const target = scene.targets.find((t) => t.id === part.currentSlotId);
        if (target) locations[part.id] = { x: target.x, y: target.y };
      } else if (autoPlacedIds.has(part.id)) {
        const target = scene.targets.find((t) => t.id === part.correctSlotId);
        if (target) locations[part.id] = { x: target.x, y: target.y };
      }
    }
    return locations;
  }, [parts, scene.targets, floatingPositions, constructionSteps, constructionIndex, constructionPracticeMode]);

  const triangleVertices = useMemo(() => {
    if (!isTriangleConstruction) return [] as Array<{ id: string; label: string; point: XY }>;
    const names = ["vertex-a", "vertex-b", "vertex-c"];
    return names.flatMap((id, index) => {
      const part = parts.find((entry) => entry.id === id);
      const point = partLocations[id];
      return part && point ? [{ id, label: ["A", "B", "C"][index], point }] : [];
    });
  }, [isTriangleConstruction, parts, partLocations]);
  const triangleMeasurements = useMemo(() => {
    if (triangleVertices.length !== 3) return null;
    const [a, b, c] = triangleVertices.map((vertex) => ({ x: percentX(vertex.point.x), y: percentY(vertex.point.y) }));
    const distance = (p1: XY, p2: XY) => Math.hypot(p1.x - p2.x, p1.y - p2.y) / 24;
    const ab = distance(a, b), bc = distance(b, c), ca = distance(c, a);
    const area = Math.abs(a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)) / (2 * 24 * 24);
    const toAngle = (side1: number, side2: number, opposite: number) => {
      const cosine = clamp((side1 * side1 + side2 * side2 - opposite * opposite) / Math.max(0.0001, 2 * side1 * side2), -1, 1);
      return Math.acos(cosine) * 180 / Math.PI;
    };
    return { ab, bc, ca, area, angleA: toAngle(ab, ca, bc), angleB: toAngle(ab, bc, ca), angleC: toAngle(bc, ca, ab), perimeter: ab + bc + ca };
  }, [triangleVertices]);
  const guidedPracticalSteps = useMemo(
    () => buildGuidedPracticalSteps(scene.instructions, parts),
    [scene.instructions, parts],
  );
  const activeGuidedStep = guidedPracticalSteps[activeInstructionIndex] || guidedPracticalSteps[0];
  const activeStepParts = activeGuidedStep
    ? parts.filter((part) => activeGuidedStep.requiredPartIds.includes(part.id))
    : [];
  const isPartInActiveGuidedStep = (partId: string) =>
    !!activeGuidedStep?.requiredPartIds.includes(partId);
  const activeGuidedStepComplete = activeStepParts.length > 0
    ? activeStepParts.every((part) =>
        isTriangleConstruction
          ? part.currentSlotId === "free-canvas" && !!partLocations[part.id]
          : part.currentSlotId === part.correctSlotId,
      )
    : acknowledgedInstructionIndexes.includes(activeInstructionIndex);
  const advanceGuidedStep = () => {
    if (!activeGuidedStep) return;
    if (activeStepParts.length === 0 && !acknowledgedInstructionIndexes.includes(activeInstructionIndex)) {
      setAcknowledgedInstructionIndexes((previous) => [...previous, activeInstructionIndex]);
      return;
    }
    if (!activeGuidedStepComplete) {
      toast.warning("Complete the required practical action before moving to the next instruction.");
      return;
    }
    if (activeInstructionIndex < guidedPracticalSteps.length - 1) {
      setActiveInstructionIndex((index) => index + 1);
    }
  };


  useEffect(() => {
    if (!isTriangleConstruction || triangleVertices.length !== 3 || !triangleMeasurements) return;
    const measured = {
      angleA: triangleMeasurements.angleA,
      sideAB: triangleMeasurements.ab,
      sideAC: triangleMeasurements.ca,
    };
    setTriangleParams((previous) => {
      const same = Math.abs(previous.angleA - measured.angleA) < 0.03
        && Math.abs(previous.sideAB - measured.sideAB) < 0.03
        && Math.abs(previous.sideAC - measured.sideAC) < 0.03;
      return same ? previous : measured;
    });
  }, [isTriangleConstruction, triangleVertices, triangleMeasurements]);

  const rectangleScale = Math.min(27, 500 / rectangleParams.length, 360 / rectangleParams.width);
  const totalPieValue = pieValues.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  const pieValueDetails = pieValues.map((item) => ({ ...item, percentage: totalPieValue > 0 ? item.value / totalPieValue * 100 : 0, angle: totalPieValue > 0 ? item.value / totalPieValue * 360 : 0 }));
  const selectedSceneObject = scene.objects.find((object) => object.id === selectedSceneObjectId) || null;
  const selectedObjectPosition = selectedSceneObject ? (sceneObjectPositions[selectedSceneObject.id] || { x: selectedSceneObject.x, y: selectedSceneObject.y }) : null;
  const selectedObjectSize = selectedSceneObject ? (sceneObjectSizes[selectedSceneObject.id] || { width: selectedSceneObject.width, height: selectedSceneObject.height }) : null;
  const selectedObjectLabel = selectedSceneObject ? (sceneObjectLabels[selectedSceneObject.id] ?? selectedSceneObject.label ?? selectedSceneObject.name) : "";
  const selectedObjectColor = selectedSceneObject ? (sceneObjectColors[selectedSceneObject.id] ?? selectedSceneObject.color) : "#38BDF8";
  const calculationTarget = isTriangleConstruction ? (triangleMeasurements?.area ?? 0)
    : isRectangleCalculation ? rectangleParams.length * rectangleParams.width
    : isCircleCalculation ? Math.PI * circleRadius * circleRadius
    : isPieChart ? (pieValueDetails[0]?.angle ?? 0)
    : isAngleConstruction ? angleDegrees
    : null;
  const calculationTargetLabel = isTriangleConstruction ? "triangle area (square units)"
    : isRectangleCalculation ? "rectangle area (square units)"
    : isCircleCalculation ? "circle area (square units)"
    : isPieChart ? `sector angle for ${pieValueDetails[0]?.name || "first category"} (degrees)`
    : isAngleConstruction ? "angle size (degrees)"
    : "calculation result";
  const defaultRealLifeApplication = isTriangleConstruction
    ? "Triangles are used in roof trusses, bridge bracing, surveying and construction because their fixed sides form a stable frame."
    : isPieChart
      ? "Pie charts compare parts of a whole, such as household budgets, survey responses, class attendance or a business’s expense categories."
      : isRectangleCalculation
        ? (isSquareCalculation ? "Square area and perimeter are used to estimate floor tiles, paving, garden beds and the amount of border material needed." : "Rectangle area and perimeter are used to estimate floor tiles, fencing, paint coverage, garden space and room dimensions.")
        : isCircleCalculation
          ? "Circle area and circumference are used for wheels, circular gardens, pipes, lids and measuring round surfaces."
          : isAngleConstruction
            ? "Angles are used in roof pitch, road junctions, navigation bearings, ramps, design and measuring turns."
            : /bridge|truss/i.test(requestText)
              ? "Bridge members distribute loads through the deck, braces and supports. Engineers use this arrangement to reason about force paths and structural stability."
              : "Changing a model’s dimensions and properties helps connect the visible object to its measurements, function and real-world use.";
  const realLifeApplication = realLifeUse.trim() || defaultRealLifeApplication;
  const conceptExplanation = formulaWorking.trim() || (isTriangleConstruction
    ? "Area = ½ab sin(C) uses two side lengths and the included angle. Dragging any vertex changes the measured sides, angles and area."
    : isPieChart
      ? "Each sector angle is its share of the total multiplied by 360°. All sector angles add to 360° and all percentages add to 100%."
      : isRectangleCalculation
        ? "Area is length multiplied by width. Perimeter is twice the sum of length and width. The diagonal follows Pythagoras: d = √(length² + width²). For a square, d = side × √2."
        : isCircleCalculation
          ? "Area is π multiplied by the radius squared. Circumference is 2π times the radius."
          : isAngleConstruction
            ? "A straight line is 180°. The supplement is the amount needed to make the angle and its adjacent angle total 180°."
            : "Change the editable properties, observe the visual result and use the practical context to explain what the object represents.");

  const checkCalculationAnswer = () => {
    if (calculationTarget === null || !Number.isFinite(Number(learnerCalculationAnswer))) {
      setCalculationFeedback({ ok: false, message: "Enter a numeric answer before checking your calculation." });
      return;
    }
    const submitted = Number(learnerCalculationAnswer);
    const tolerance = Math.max(0.05, Math.abs(calculationTarget) * 0.01);
    const ok = Math.abs(submitted - calculationTarget) <= tolerance;
    const message = ok
      ? `Correct. Expected ${calculationTarget.toFixed(2)}; your answer is within tolerance.`
      : `Not quite. Your answer is ${submitted.toFixed(2)}. Recheck the formula and values; the calculated result is ${calculationTarget.toFixed(2)}.`;
    setCalculationFeedback({ ok, message });
    toast[ok ? "success" : "warning"](ok ? "Calculation answer is correct." : "Review the calculation and try again.");
  };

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
        {constructionSteps.length > 0 && (
          <div className={`w-full basis-full rounded-lg border px-3 py-2 ${isLightMode ? "border-indigo-200 bg-indigo-50" : "border-indigo-400/20 bg-indigo-500/10"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-indigo-300">
                  <BookOpen className="h-3.5 w-3.5" /> Guided construction · {constructionIndex + 1}/{constructionSteps.length}
                </div>
                <div className={`mt-1 text-xs font-semibold ${isLightMode ? "text-slate-900" : "text-white"}`}>{activeConstructionStep?.title}</div>
                <p className={`mt-1 text-[11px] leading-relaxed ${isLightMode ? "text-slate-600" : "text-stone-300"}`}>{activeConstructionStep?.explanation}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <Button size="sm" variant="outline" title="Previous construction step" disabled={constructionIndex === 0} onClick={() => goToConstructionStep(constructionIndex - 1)} className="h-7 px-2 text-[10px]">Previous</Button>
                <Button size="sm" variant="outline" onClick={() => { if (isConstructionPlaying) stopConstruction(); else { if (constructionPracticeMode) handleReset(); setConstructionPracticeMode(false); if (constructionIndex >= constructionSteps.length - 1) setConstructionIndex(0); setConstructionComplete(false); setIsConstructionPlaying(true); } }} className="h-7 px-2 text-[10px]">
                  {isConstructionPlaying ? <><Pause className="mr-1 h-3 w-3"/>Pause</> : <><Play className="mr-1 h-3 w-3"/>Play</>}
                </Button>
                <Button size="sm" variant="outline" title="Next construction step" disabled={constructionIndex >= constructionSteps.length - 1} onClick={() => goToConstructionStep(constructionIndex + 1)} className="h-7 px-2 text-[10px]">Next</Button>
                <Button size="sm" variant="outline" title="Restart construction" onClick={() => { handleReset(); setConstructionPracticeMode(false); restartConstruction(); }} className="h-7 w-7 px-0"><RotateCcw className="h-3 w-3"/></Button>
                {scene.targets.length > 0 && (
                  <Button size="sm" variant={constructionPracticeMode ? "default" : "outline"} title={constructionPracticeMode ? "Watch the guided construction" : "Try the construction yourself"} onClick={() => { stopConstruction(); handleReset(); setConstructionPracticeMode((value) => !value); setConstructionIndex(0); setConstructionComplete(false); }} className="h-7 px-2 text-[10px]">{constructionPracticeMode ? "Watch again" : "Practice"}</Button>
                )}
                <Button size="sm" variant={constructionNarration ? "default" : "outline"} aria-label="Toggle spoken explanation" title="Toggle spoken explanation" onClick={() => setConstructionNarration(!constructionNarration)} className="h-7 w-7 px-0"><BookOpen className="h-3 w-3"/></Button>
                <select aria-label="Construction playback speed" value={constructionSpeed} onChange={(event) => setConstructionSpeed(Number(event.target.value))} className={`h-7 rounded border px-1 text-[10px] ${isLightMode ? "bg-white border-slate-300" : "bg-slate-900 border-stone-700"}`}>
                  <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={1.5}>1.5×</option><option value={2}>2×</option>
                </select>
              </div>
            </div>
            <div className={`mt-2 h-1.5 overflow-hidden rounded-full ${isLightMode ? "bg-indigo-100" : "bg-slate-800"}`}>
              <div className="h-full rounded-full bg-indigo-400 transition-all duration-300" style={{ width: `${((constructionIndex + 1) / constructionSteps.length) * 100}%` }} />
            </div>
            {constructionComplete && <div className="mt-1 text-[10px] font-semibold text-emerald-500">Construction sequence completed. You can restart or step through it again.</div>}
          </div>
        )}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <Button size="sm" variant="outline" disabled={!historyAvailability.canUndo} title="Undo last edit" onClick={handleUndo} className="h-7 w-7 px-0"><Undo2 className="h-3 w-3" /></Button>
          <Button size="sm" variant="outline" disabled={!historyAvailability.canRedo} title="Redo edit" onClick={handleRedo} className="h-7 w-7 px-0"><Redo2 className="h-3 w-3" /></Button>
          <Button size="sm" variant={renderMode === "2d" ? "default" : "outline"} onClick={() => { recordUndoPoint(); setRenderMode("2d"); }} className="h-7 px-2 text-[10px]">2D</Button>
          <Button size="sm" variant={renderMode === "3d" ? "default" : "outline"} onClick={() => { recordUndoPoint(); setRenderMode("3d"); }} className="h-7 px-2 text-[10px]">3D</Button>
          <Button size="sm" variant="outline" disabled={!selectedSceneObjectId} title="Rotate the selected scene object" onClick={() => { if (selectedSceneObjectId) { recordUndoPoint(); setSceneObjectRotations((prev) => ({ ...prev, [selectedSceneObjectId]: ((prev[selectedSceneObjectId] || 0) + 15) % 360 })); } }} className="h-7 px-2 text-[10px]"><RotateCw className="mr-1 h-3 w-3" /> Rotate object</Button>
          <Button size="sm" variant="outline" title="Zoom out" disabled={canvasZoom <= 0.7} onClick={() => { recordUndoPoint(); setCanvasZoom((zoom) => Math.max(0.7, Math.round((zoom - 0.15) * 100) / 100)); }} className="h-7 w-7 px-0"><ZoomOut className="h-3 w-3" /></Button>
          <Button size="sm" variant="outline" title="Zoom in" disabled={canvasZoom >= 1.8} onClick={() => { recordUndoPoint(); setCanvasZoom((zoom) => Math.min(1.8, Math.round((zoom + 0.15) * 100) / 100)); }} className="h-7 w-7 px-0"><ZoomIn className="h-3 w-3" /></Button>
          <Button size="sm" variant="outline" onClick={handleReset} className="h-7 px-2 text-[10px]"><RotateCcw className="mr-1 h-3 w-3" /> Reset</Button>
          <Button size="sm" variant="outline" onClick={saveCurrentPractical} className="h-7 px-2 text-[10px]"><Save className="mr-1 h-3 w-3" /> Save</Button>
          <Button size="sm" onClick={handleCheck} className="h-7 px-2 text-[10px]"><CheckCircle2 className="mr-1 h-3 w-3" /> Check practical</Button>
        </div>
      </div>

      {scene.generationNotice && (
        <div role="status" className={`mx-3 mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${isLightMode ? "border-amber-300 bg-amber-50 text-amber-900" : "border-amber-500/30 bg-amber-500/10 text-amber-100"}`}>
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{scene.generationNotice}</span>
        </div>
      )}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 p-3 xl:grid-cols-[190px_minmax(0,1fr)_285px]">
        <aside className={`flex min-h-[160px] flex-col gap-3 rounded-xl border p-3 ${isLightMode ? "border-slate-200 bg-white" : "border-stone-800 bg-[#0B0F17]"}`}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide"><Layers3 className="h-4 w-4 text-teal-400" /> Physical components</div>
          <p className={`text-[10px] leading-relaxed ${isLightMode ? "text-slate-500" : "text-stone-500"}`}>{isTriangleConstruction ? "Select or drag the vertex handles to reshape the triangle." : scene.sceneKind === "assembly" ? "Drag the actual part thumbnails onto the matching target. Do not drag just the name." : "Select a component and drag the physical item onto the canvas. Use the right panel to edit values and inspect calculations."}</p>
          <div className="space-y-1.5 overflow-y-auto">
            {parts.length === 0 ? <div className="rounded-lg border border-dashed border-stone-700 p-3 text-center text-[10px] text-stone-500">No movable parts were generated for this practical.</div> : parts.map((part) => {
              const placed = !!part.currentSlotId || !!floatingPositions[part.id];
              const correct = part.currentSlotId === part.correctSlotId;
              return <div key={part.id} draggable={isPartInActiveGuidedStep(part.id) || isTriangleConstruction} role="button" tabIndex={0} aria-disabled={!isPartInActiveGuidedStep(part.id) && !isTriangleConstruction} aria-label={`Select or drag ${part.name}`} onClick={() => { if (isPartInActiveGuidedStep(part.id) || isTriangleConstruction) onSelectPart?.(part); }} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && (isPartInActiveGuidedStep(part.id) || isTriangleConstruction)) { event.preventDefault(); onSelectPart?.(part); } }} onDragStart={(event) => { if (!isPartInActiveGuidedStep(part.id) && !isTriangleConstruction) { event.preventDefault(); return; } event.dataTransfer.setData("partId", part.id); event.dataTransfer.setData("text/plain", part.id); event.dataTransfer.effectAllowed = "move"; onSelectPart?.(part); }} className={`cursor-grab rounded-lg border p-2 transition-colors active:cursor-grabbing ${selectedPartId === part.id ? "border-teal-400 ring-1 ring-teal-400/50" : isLightMode ? "border-slate-200 bg-white hover:bg-teal-50" : "border-stone-800 bg-[#10151E] hover:border-teal-500/50"}`}>
                <div className="flex items-center gap-2"><ComponentThumbnail part={part} scene={scene} isLightMode={isLightMode} /><div className="min-w-0 flex-1"><div className="truncate text-[11px] font-semibold">{part.name}</div><span className={`text-[9px] ${correct ? "text-emerald-400" : placed ? "text-amber-300" : "text-stone-500"}`}>{correct ? "Correct" : placed ? "On canvas" : "In tray"}</span></div></div>
                {part.description && <p className={`mt-1 text-[10px] leading-relaxed ${isLightMode ? "text-slate-500" : "text-stone-500"}`}>{part.description}</p>}
              </div>;
            })}
          </div>
          <div className={`mt-auto border-t pt-2 text-[10px] ${isLightMode ? "border-slate-200 text-slate-500" : "border-stone-800 text-stone-500"}`}>Saved locally · {parts.length} component{parts.length === 1 ? "" : "s"}</div>
        </aside>
        <div className={`relative min-h-[380px] overflow-hidden rounded-xl border ${isLightMode ? "border-slate-200" : "border-stone-800"}`} style={{ background }}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VB_W} ${VB_H}`}
            preserveAspectRatio="xMidYMid meet"
            className="h-full min-h-[380px] w-full touch-none select-none transition-transform duration-150"
            style={{ transform: `scale(${canvasZoom})`, transformOrigin: "center center" }}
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
              if (point) { recordUndoPoint(); placePart(selectedPartId, point); }
            }}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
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
            {isPieChart && totalPieValue > 0 && <g>
              <circle cx="500" cy="305" r="148" fill="#FFFFFF" fillOpacity=".025" stroke={foreground} strokeOpacity=".18" />
              {(() => { let cursor = 0; return pieValueDetails.map((item, index) => { const start = cursor; cursor += item.angle; const mid = (start + cursor) / 2; const angle = (mid - 90) * Math.PI / 180; const labelX = 500 + Math.cos(angle) * 83; const labelY = 305 + Math.sin(angle) * 83; return <g key={`pie-sector-${index}`}><path d={pieSectorPath(500, 305, 136, start, cursor)} fill={item.color} fillOpacity=".92" stroke="#07111E" strokeWidth="3"/><text x={labelX} y={labelY} textAnchor="middle" dominantBaseline="middle" fontSize="13" fontWeight="800" fill="#07111E">{item.percentage.toFixed(0)}%</text></g>; }); })()}
              <text x="500" y="470" fill={foreground} textAnchor="middle" fontSize="14" fontWeight="700">Total: {totalPieValue}</text>
            </g>}
            {isRectangleCalculation && <g>
              <rect x="250" y="150" width={rectangleParams.length * rectangleScale} height={rectangleParams.width * rectangleScale} rx="2" fill="#38BDF8" fillOpacity=".2" stroke="#38BDF8" strokeWidth="4" />
              <text x={250 + rectangleParams.length * rectangleScale / 2} y={140} fill={foreground} textAnchor="middle" fontSize="16" fontWeight="700">Length = {rectangleParams.length}</text>
              <text x={265 + rectangleParams.length * rectangleScale} y={150 + rectangleParams.width * rectangleScale / 2} fill={foreground} fontSize="16" fontWeight="700">Width = {rectangleParams.width}</text>
              <text x={250 + rectangleParams.length * rectangleScale / 2} y={170 + rectangleParams.width * rectangleScale} fill={foreground} textAnchor="middle" fontSize="15">Area = {(rectangleParams.length * rectangleParams.width).toFixed(2)} units²</text>
            </g>}
            {isCircleCalculation && <g>
              <circle cx="500" cy="300" r={circleRadius * 10.5} fill="#A78BFA" fillOpacity=".18" stroke="#A78BFA" strokeWidth="4" />
              <line x1="500" y1="300" x2={500 + circleRadius * 10.5} y2="300" stroke="#F59E0B" strokeWidth="3" />
              <circle cx="500" cy="300" r="4" fill={foreground} />
              <text x={500 + circleRadius * 5.25} y="285" fill={foreground} textAnchor="middle" fontSize="15" fontWeight="700">r = {circleRadius}</text>
              {isFullTurnRequest && <text x="500" y="300" fill={foreground} textAnchor="middle" dominantBaseline="middle" fontSize="17" fontWeight="800">360° full turn</text>}
              <text x="500" y={315 + circleRadius * 10.5} fill={foreground} textAnchor="middle" fontSize="15">Area = {(Math.PI * circleRadius * circleRadius).toFixed(2)} units²</text>
            </g>}
            {isAngleConstruction && <g>
              {(() => { const ox = 410, oy = 430, ray = angleLength * 19, ex = ox + ray * Math.cos(angleDegrees * Math.PI / 180), ey = oy - ray * Math.sin(angleDegrees * Math.PI / 180), arcR = 62, arcX = ox + arcR * Math.cos(angleDegrees * Math.PI / 180), arcY = oy - arcR * Math.sin(angleDegrees * Math.PI / 180); return <>
                <line x1={ox} y1={oy} x2={ox + ray} y2={oy} stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
                <line x1={ox} y1={oy} x2={ex} y2={ey} stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
                <path d={`M ${ox + arcR} ${oy} A ${arcR} ${arcR} 0 ${angleDegrees > 180 ? 1 : 0} 0 ${arcX} ${arcY}`} fill="none" stroke="#34D399" strokeWidth="4" />
                <circle cx={ox} cy={oy} r="5" fill={foreground} />
                <text x={ox + 86} y={oy - 15} fill={foreground} fontSize="18" fontWeight="800">{angleDegrees}°</text>
                <text x={ox + ray / 2} y={oy + 24} fill={foreground} textAnchor="middle" fontSize="13">Reference ray</text>
              </>; })()}
            </g>}
            {!isCustomMathScene && scene.sceneKind !== "volcano_cross_section" && scene.objects.filter((object) => !visibleConstructionObjectIds || visibleConstructionObjectIds.has(object.id)).map((object) => {
              const position = sceneObjectPositions[object.id] || { x: object.x, y: object.y };
              const size = sceneObjectSizes[object.id] || { width: object.width, height: object.height };
              const rotation = (sceneObjectRotations[object.id] ?? object.rotation) || 0;
              const positionedObject = { ...object, x: position.x, y: position.y, width: size.width, height: size.height, color: sceneObjectColors[object.id] ?? object.color, label: sceneObjectLabels[object.id] ?? object.label, rotation };
              const selected = selectedSceneObjectId === object.id;
              return (
                <g
                  key={`movable-object-${object.id}`}
                  className="cursor-move"
                  data-scene-object="true"
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    event.stopPropagation();
                    const point = getSvgPoint(event.clientX, event.clientY);
                    if (!point) return;
                    recordUndoPoint();
                    dragRef.current = { kind: "scene-object", itemId: object.id, pointerId: event.pointerId, startPoint: point, startPosition: position };
                    setSelectedSceneObjectId(object.id);
                    event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
                  }}
                  onDoubleClick={(event) => {
                    event.stopPropagation();
                    setSelectedSceneObjectId(object.id);
                    setSceneObjectRotations((prev) => ({ ...prev, [object.id]: (((prev[object.id] ?? object.rotation ?? 0) + 15) % 360) }));
                  }}
                >
                  {renderSceneObject(positionedObject, renderMode)}
                  {selected && <rect x={percentX(position.x) - 5} y={percentY(position.y) - 5} width={percentX(object.width) + 10} height={percentY(object.height) + 10} rx="7" fill="none" stroke="#2DD4BF" strokeWidth="2" strokeDasharray="5 4" pointerEvents="none" />}
                </g>
              );
            })}

            {isTriangleConstruction && triangleVertices.length >= 2 && (
              <g pointerEvents="none">
                <polyline
                  points={triangleVertices.map((vertex) => `${percentX(vertex.point.x)},${percentY(vertex.point.y)}`).join(" ") + (triangleVertices.length === 3 ? ` ${percentX(triangleVertices[0].point.x)},${percentY(triangleVertices[0].point.y)}` : "")}
                  fill={triangleVertices.length === 3 ? "#38BDF8" : "none"}
                  fillOpacity=".12"
                  stroke="#38BDF8"
                  strokeWidth="4"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {triangleMeasurements && <g fill={foreground} fontSize="14" fontWeight="700">
                  <text x={(percentX(triangleVertices[0].point.x) + percentX(triangleVertices[1].point.x)) / 2} y={(percentY(triangleVertices[0].point.y) + percentY(triangleVertices[1].point.y)) / 2 + 20} textAnchor="middle">AB {triangleMeasurements.ab.toFixed(2)} u</text>
                  <text x={(percentX(triangleVertices[1].point.x) + percentX(triangleVertices[2].point.x)) / 2 + 18} y={(percentY(triangleVertices[1].point.y) + percentY(triangleVertices[2].point.y)) / 2} textAnchor="middle">BC {triangleMeasurements.bc.toFixed(2)} u</text>
                  <text x={(percentX(triangleVertices[2].point.x) + percentX(triangleVertices[0].point.x)) / 2 - 18} y={(percentY(triangleVertices[2].point.y) + percentY(triangleVertices[0].point.y)) / 2} textAnchor="middle">CA {triangleMeasurements.ca.toFixed(2)} u</text>
                  <text x={percentX(triangleVertices[0].point.x) + 18} y={percentY(triangleVertices[0].point.y) - 18} fill="#34D399">A {triangleMeasurements.angleA.toFixed(1)}°</text>
                </g>}
              </g>
            )}

            {!isTriangleConstruction && scene.targets.map((target) => {
              const guidedPlaced = !constructionPracticeMode && !!visibleConstructionPartIds?.has(target.expectedPartId);
              const placedCorrectly = parts.some((p) => p.currentSlotId === target.id && p.correctSlotId === target.id) || guidedPlaced;
              const hasPart = parts.some((p) => p.currentSlotId === target.id) || guidedPlaced;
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
                  {(scene.sceneKind === "assembly" || (scene.discipline === "civil" && !!scene.constructionSteps?.length)) && (
                    <text x={tx} y={ty - th / 2 - 7} textAnchor="middle" fill={foreground} fontSize="12" fontWeight="700">
                      {target.label.length > 24 ? `${target.label.slice(0, 22)}…` : target.label}
                    </text>
                  )}
                  {!hasPart && scene.sceneKind !== "assembly" && <text x={tx} y={ty + 5} textAnchor="middle" fill={subtle} fontSize="13">?</text>}
                </g>
              );
            })}

            {parts.filter((part) => !visibleConstructionPartIds || visibleConstructionPartIds.has(part.id)).map((part) => {
              const point = partLocations[part.id];
              if (!point) return null;
              const x = percentX(point.x);
              const y = percentY(point.y);
              const target = scene.targets.find((t) => t.id === part.currentSlotId);
              const selected = selectedPartId === part.id;
              const label = part.name;
              const boxWidth = clamp(label.length * 8.4 + 30, 112, 250);
              const partShape = componentVisualShape(part, scene);
              const isVisualPart = partShape !== "text";
              const is3DPart = renderMode === "3d" && ["cube", "sphere", "cylinder", "cone", "pyramid", "plant", "cell", "roundRect", "rect"].includes(partShape);
              const linearPart = /\b(beam|girder|strut|brace|truss|deck|railing|plank|rod|bar|bond|link|chord)\b/i.test(part.name);
              const isBridgeMember = /\b(beam|girder|strut|brace|truss|deck|railing|plank|chord)\b/i.test(part.name) && /bridge|truss/i.test(`${scene.title} ${scene.objective}`);
              const isDeckMember = isBridgeMember && /deck/i.test(part.name);
              const partSize = partSizes[part.id] || { width: part.sizeScale?.width ?? 1, height: part.sizeScale?.height ?? 1 };
              const partWidthPct = isVisualPart
                ? (isDeckMember ? 28 : isBridgeMember ? 20 : linearPart ? 12 : is3DPart ? 8.5 : 10.5) * partSize.width
                : 0;
              const partHeightPct = isVisualPart
                ? (isBridgeMember ? 3.8 : linearPart ? 2.8 : is3DPart ? 8.4 : 7.5) * partSize.height
                : 0;
              const partWidthPx = percentX(partWidthPct);
              const partHeightPx = percentY(partHeightPct);
              const rotation = rotationByPart[part.id] ?? part.angle ?? 0;
              const startPosition = partLocations[part.id] || { x: 50, y: 50 };
              return (
                <g
                  key={part.id}
                  data-generated-part="true"
                  transform={isVisualPart
                    ? `translate(${x - partWidthPx / 2} ${y - partHeightPx / 2}) rotate(${rotation} ${partWidthPx / 2} ${partHeightPx / 2})`
                    : `translate(${x - boxWidth / 2} ${y - 19}) rotate(${rotation} ${boxWidth / 2} 19)`}
                  className="cursor-grab active:cursor-grabbing"
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    event.stopPropagation();
                    if (!isPartInActiveGuidedStep(part.id) && !isTriangleConstruction) {
                      toast.info("Return to the instruction that owns this component before changing it.");
                      return;
                    }
                    const point = getSvgPoint(event.clientX, event.clientY);
                    if (!point) return;
                    recordUndoPoint();
                    dragRef.current = { kind: "part", itemId: part.id, pointerId: event.pointerId, startPoint: point, startPosition };
                    event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
                    onSelectPart?.(part);
                  }}
                >
                  {isVisualPart ? (
                    <>
                      {renderSceneObject({
                        id: `part-shape-${part.id}`,
                        name: part.name,
                        shape: partShape,
                        x: 0, y: 0, width: partWidthPct, height: partHeightPct,
                        color: part.color, label: "",
                      }, renderMode)}
                      {isTriangleConstruction && <text x={partWidthPx / 2} y={partHeightPx / 2 + 5} textAnchor="middle" fontSize="15" fontWeight="800" fill="#0F172A">{part.name.slice(-1)}</text>}
                      {!isTriangleConstruction && <text x={partWidthPx / 2} y={partHeightPx + 14} textAnchor="middle" fontSize="11" fontWeight="700" fill={foreground}>
                        {label.length > 18 ? `${label.slice(0, 16)}…` : label}
                      </text>}
                      {target && part.correctSlotId === target.id && <path d={`M ${partWidthPx - 18} 4 l 5 5 l 8 -9`} fill="none" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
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
          {isTriangleConstruction && (
            <div className={`absolute right-2 top-2 rounded-lg border px-3 py-2 text-[10px] leading-relaxed backdrop-blur ${isLightMode ? "border-slate-200 bg-white/90 text-slate-700" : "border-slate-700 bg-black/65 text-slate-200"}`}>
              {triangleMeasurements ? (
                <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                  <span>AB: {triangleMeasurements.ab.toFixed(2)} u</span><span>BC: {triangleMeasurements.bc.toFixed(2)} u</span>
                  <span>CA: {triangleMeasurements.ca.toFixed(2)} u</span><strong>Area: {triangleMeasurements.area.toFixed(2)} u²</strong>
                </div>
              ) : "Place vertices A, B and C to construct a triangle."}
            </div>
          )}
          <div className={`absolute bottom-2 left-2 rounded-lg px-2 py-1 text-[10px] backdrop-blur ${isLightMode ? "bg-white/85 text-slate-600" : "bg-black/55 text-stone-300"}`}>
            <Move3D className="mr-1 inline h-3 w-3" /> {isTriangleConstruction ? "Drag the vertex objects freely to reshape the triangle." : "Drag a scene object to move it; select it and choose Rotate object. Drag tray parts to their matching targets."}
          </div>
        </div>

        <aside className={`flex min-h-[200px] flex-col gap-3 rounded-xl border p-3 ${isLightMode ? "border-slate-200 bg-white" : "border-stone-800 bg-[#0B0F17]"}`}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide"><Layers3 className="h-4 w-4 text-teal-400" /> Scene guide</div>
          <p className={`text-xs leading-relaxed ${isLightMode ? "text-slate-600" : "text-stone-400"}`}>{scene.objective}</p>
          {diagramDescription.trim() && <p className={`text-[11px] leading-relaxed ${isLightMode ? "text-slate-500" : "text-stone-500"}`}>{diagramDescription}</p>}
          <section className={`rounded-xl border p-3 space-y-3 ${isLightMode ? "border-teal-200 bg-teal-50/70" : "border-teal-500/30 bg-teal-500/5"}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wide text-teal-500">Guided practical sequence</span>
              <span className={`text-[10px] font-mono ${isLightMode ? "text-slate-500" : "text-stone-400"}`}>Step {activeInstructionIndex + 1} / {guidedPracticalSteps.length}</span>
            </div>
            <div className={`h-1.5 overflow-hidden rounded-full ${isLightMode ? "bg-teal-100" : "bg-stone-800"}`}>
              <div className="h-full rounded-full bg-teal-500 transition-all" style={{ width: `${((activeInstructionIndex + (activeGuidedStepComplete ? 1 : 0)) / Math.max(1, guidedPracticalSteps.length)) * 100}%` }} />
            </div>
            <div className="flex items-start gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[11px] font-bold text-white">{activeInstructionIndex + 1}</span>
              <div className="min-w-0">
                <p className="text-xs font-semibold leading-relaxed">{activeGuidedStep?.instruction}</p>
                <p className={`mt-1 text-[10px] ${isLightMode ? "text-slate-500" : "text-stone-400"}`}>
                  {activeStepParts.length
                    ? `Work on: ${activeStepParts.map((part) => part.name).join(", ")}. Complete their placements to unlock the next instruction.`
                    : "This is an observation or reasoning checkpoint. Read the instruction, complete the task mentally or in the workspace, then confirm it."}
                </p>
              </div>
            </div>
            {activeStepParts.length > 0 && <div className="space-y-1">
              {activeStepParts.map((part) => {
                const complete = isTriangleConstruction
                  ? part.currentSlotId === "free-canvas" && !!partLocations[part.id]
                  : part.currentSlotId === part.correctSlotId;
                return <div key={part.id} className="flex items-center gap-2 text-[10px]">
                  <CheckCircle2 className={`h-3.5 w-3.5 ${complete ? "text-emerald-500" : "text-stone-500"}`} />
                  <span className={complete ? "text-emerald-500" : ""}>{part.name}</span>
                </div>;
              })}
            </div>}
            <div className="flex items-center justify-between gap-2">
              <Button size="sm" variant="outline" disabled={activeInstructionIndex === 0} onClick={() => setActiveInstructionIndex((index) => Math.max(0, index - 1))} className="h-7 px-2 text-[10px]">Previous</Button>
              {activeInstructionIndex < guidedPracticalSteps.length - 1 ? (
                <Button size="sm" onClick={advanceGuidedStep} disabled={activeStepParts.length > 0 && !activeGuidedStepComplete} className="h-7 px-3 text-[10px]">
                  {activeStepParts.length === 0 && !activeGuidedStepComplete ? "Confirm step" : "Next instruction"}
                </Button>
              ) : (
                <span className={`text-[10px] font-semibold ${activeGuidedStepComplete ? "text-emerald-500" : "text-stone-500"}`}>
                  {activeGuidedStepComplete ? "Sequence complete — check your practical" : "Complete this final instruction"}
                </span>
              )}
            </div>
          </section>
          <div className="border-t border-stone-800 pt-3 space-y-3">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide"><Ruler className="h-3.5 w-3.5 text-indigo-400" /> Editable properties & calculations</div>
            <p className={`text-[10px] leading-relaxed ${isLightMode ? "text-slate-500" : "text-stone-500"}`}>Change a value below to update the diagram. Drawings and calculations are assessed separately.</p>

            {isTriangleConstruction && <section className="space-y-2 rounded-lg border border-stone-800 p-2">
              <h4 className="text-[11px] font-semibold">Triangle dimensions</h4>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[10px]">Angle A (°)<input aria-label="Triangle angle A degrees" type="number" min="20" max="160" value={triangleParams.angleA} onChange={(e) => applyTriangleParams({ ...triangleParams, angleA: Number(e.target.value) || 20 })} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
                <label className="text-[10px]">Side AB<input aria-label="Triangle side AB" type="number" min="1" max="12" step="0.5" value={triangleParams.sideAB} onChange={(e) => applyTriangleParams({ ...triangleParams, sideAB: Number(e.target.value) || 1 })} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
                <label className="col-span-2 text-[10px]">Side AC<input aria-label="Triangle side AC" type="number" min="1" max="12" step="0.5" value={triangleParams.sideAC} onChange={(e) => applyTriangleParams({ ...triangleParams, sideAC: Number(e.target.value) || 1 })} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
              </div>
              {triangleMeasurements && <div className="grid grid-cols-2 gap-2 text-[10px]"><div>AB: {triangleMeasurements.ab.toFixed(2)} u</div><div>BC: {triangleMeasurements.bc.toFixed(2)} u</div><div>CA: {triangleMeasurements.ca.toFixed(2)} u</div><div>Perimeter: {triangleMeasurements.perimeter.toFixed(2)} u</div><div>∠A: {triangleMeasurements.angleA.toFixed(1)}°</div><div>∠B: {triangleMeasurements.angleB.toFixed(1)}°</div><div>∠C: {triangleMeasurements.angleC.toFixed(1)}°</div><strong className="text-teal-300">Area: {triangleMeasurements.area.toFixed(2)} u²</strong></div>}
              <p className="text-[10px] text-stone-500">Formula: Area = ½ × AB × AC × sin(A). Move vertices on the canvas or edit the measurements here.</p>
            </section>}

            {isRectangleCalculation && <section className="space-y-2 rounded-lg border border-stone-800 p-2">
              <h4 className="text-[11px] font-semibold">{isSquareCalculation ? "Square dimensions" : "Rectangle dimensions"}</h4>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[10px]">{isSquareCalculation ? "Side length" : "Length"}<input type="number" min="1" max="20" step="0.5" value={rectangleParams.length} onChange={(e) => applyRectangleParams({ length: Number(e.target.value) || 1, width: isSquareCalculation ? Number(e.target.value) || 1 : rectangleParams.width })} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
                {!isSquareCalculation && <label className="text-[10px]">Width<input type="number" min="1" max="20" step="0.5" value={rectangleParams.width} onChange={(e) => applyRectangleParams({ ...rectangleParams, width: Number(e.target.value) || 1 })} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>}
              </div>
              <div className="space-y-1 text-[10px]"><div>Area = {rectangleParams.length} × {rectangleParams.width} = <strong className="text-teal-300">{(rectangleParams.length * rectangleParams.width).toFixed(2)} units²</strong></div><div>Perimeter = 2 × ({rectangleParams.length} + {rectangleParams.width}) = <strong>{(2 * (rectangleParams.length + rectangleParams.width)).toFixed(2)} units</strong></div><div>Diagonal = √({rectangleParams.length}² + {rectangleParams.width}²) = <strong>{Math.hypot(rectangleParams.length, rectangleParams.width).toFixed(2)} units</strong></div></div>
              <p className="text-[10px] text-stone-500">These measurements support floor plans, fencing, paving, room layouts and checking the diagonal of a square or rectangle.</p>
            </section>}

            {isCircleCalculation && <section className="space-y-2 rounded-lg border border-stone-800 p-2">
              <h4 className="text-[11px] font-semibold">Circle measurements</h4>
              <label className="block text-[10px]">Radius<input type="number" min="1" max="20" step="0.5" value={circleRadius} onChange={(e) => applyCircleRadius(Number(e.target.value) || 1)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
              <div className="space-y-1 text-[10px]">Area = πr² = <strong className="text-teal-300">{(Math.PI * circleRadius * circleRadius).toFixed(2)} units²</strong><div>Circumference = 2πr = <strong>{(2 * Math.PI * circleRadius).toFixed(2)} units</strong></div></div>
              <p className="text-[10px] text-stone-500">Used in circular gardens, wheels, pipes and round surfaces.</p>
            </section>}

            {isAngleConstruction && <section className="space-y-2 rounded-lg border border-stone-800 p-2">
              <h4 className="text-[11px] font-semibold">Angle construction</h4>
              <label className="block text-[10px]">Angle (degrees)<input type="number" min="1" max="179" value={angleDegrees} onChange={(e) => applyAngleParameters(Number(e.target.value) || 1)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
              <label className="block text-[10px]">Ray length<input type="number" min="2" max="16" value={angleLength} onChange={(e) => applyAngleParameters(angleDegrees, Number(e.target.value) || 2)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
              <div className="text-[10px]">Straight-line supplement: <strong>{(180 - angleDegrees).toFixed(1)}°</strong></div>
              <p className="text-[10px] text-stone-500">Angles are used for bearings, roofs, ramps, road junctions and technical drawing.</p>
            </section>}

            {isPieChart && <section className="space-y-2 rounded-lg border border-stone-800 p-2">
              <h4 className="text-[11px] font-semibold">Pie-chart data</h4>
              {pieValues.map((item, index) => <div key={`pie-data-${index}`} className="grid grid-cols-[minmax(0,1fr)_72px] gap-2 items-end"><label className="text-[10px]">Category<input type="text" value={item.name} onChange={(e) => applyPieValue(index, "name", e.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px]" /></label><label className="text-[10px]">Value<input type="number" min="0" value={item.value} onChange={(e) => applyPieValue(index, "value", e.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px]" /></label></div>)}
              <div className="border-t border-stone-800 pt-2 text-[10px]"><div>Total = <strong>{totalPieValue.toFixed(2)}</strong></div>{pieValueDetails.map((item, index) => <div key={`pie-calc-${index}`} className="flex justify-between gap-2"><span>{item.name || `Category ${index + 1}`}</span><span>{item.percentage.toFixed(1)}% · {item.angle.toFixed(1)}°</span></div>)}</div>
              <p className="text-[10px] text-stone-500">Sector angle = category value ÷ total × 360°. Pie charts represent parts of a whole, such as budgets and survey results.</p>
            </section>}

            {calculationTarget !== null && <section className="space-y-2 rounded-lg border border-teal-500/25 bg-teal-500/5 p-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold"><Calculator className="h-3.5 w-3.5 text-teal-400" /> Test your calculation</div>
              <p className="text-[10px] leading-relaxed text-stone-500">Calculate the {calculationTargetLabel} yourself, then enter your answer. The visual and the calculation are checked independently.</p>
              <input type="number" value={learnerCalculationAnswer} onChange={(e) => { recordUndoPoint(); setLearnerCalculationAnswer(e.target.value); setCalculationFeedback(null); }} aria-label={`Your answer for ${calculationTargetLabel}`} placeholder="Enter your answer" className="w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" />
              <Button type="button" size="sm" onClick={checkCalculationAnswer} className="h-7 w-full text-[10px]">Check calculation</Button>
              {calculationFeedback && <div role="status" className={`rounded p-2 text-[10px] ${calculationFeedback.ok ? "bg-emerald-500/10 text-emerald-300" : "bg-amber-500/10 text-amber-200"}`}>{calculationFeedback.message}</div>}
            </section>}

            {selectedSceneObject && selectedObjectPosition && selectedObjectSize && <section className="space-y-2 rounded-lg border border-indigo-500/25 p-2">
              <h4 className="text-[11px] font-semibold">Selected object: {selectedSceneObject.name}</h4>
              <label className="block text-[10px]">Object label<input type="text" maxLength={70} value={selectedObjectLabel} onChange={(e) => updateSelectedObject("label", e.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
              <div className="grid grid-cols-2 gap-2">{(["x", "y", "width", "height", "rotation"] as const).map((field) => <label key={field} className="text-[10px] capitalize">{field}<input type="number" min="0" max={field === "rotation" ? 360 : field === "width" || field === "height" ? 65 : 100} value={field === "x" || field === "y" ? selectedObjectPosition[field] : field === "width" || field === "height" ? selectedObjectSize[field] : sceneObjectRotations[selectedSceneObject.id] ?? selectedSceneObject.rotation ?? 0} onChange={(e) => updateSelectedObject(field, Number(e.target.value) || 0)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>)}</div>
              <label className="flex items-center gap-2 text-[10px]">Colour<input type="color" value={selectedObjectColor} onChange={(e) => updateSelectedObject("color", e.target.value)} className="h-7 w-10 rounded border border-stone-700 bg-transparent" /></label>
              <p className="text-[10px] text-stone-500">Select a shape in the workspace to edit its label, position, size, rotation and colour here.</p>
            </section>}

            {selectedPhysicalPart && <section className="space-y-2 rounded-lg border border-amber-500/25 p-2">
              <h4 className="text-[11px] font-semibold">Selected component: {selectedPhysicalPart.name}</h4>
              <label className="block text-[10px]">Component name / label<input type="text" maxLength={80} value={selectedPhysicalPart.name} onChange={(event) => updateSelectedPart("name", event.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
              <label className="block text-[10px]">Description<input type="text" maxLength={240} value={selectedPhysicalPart.description || ""} onChange={(event) => updateSelectedPart("description", event.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[10px]">Rotation (°)<input type="number" min="-360" max="360" value={rotationByPart[selectedPhysicalPart.id] ?? selectedPhysicalPart.angle ?? 0} onChange={(event) => { const nextAngle = Number(event.target.value) || 0; setRotationByPart((previous) => ({ ...previous, [selectedPhysicalPart.id]: nextAngle })); updateSelectedPart("angle", nextAngle); }} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
                <label className="text-[10px]">Colour<input type="color" value={selectedPhysicalPart.color || "#38BDF8"} onChange={(event) => updateSelectedPart("color", event.target.value)} className="mt-1 h-7 w-full rounded border border-stone-700 bg-transparent" /></label>
                <label className="text-[10px]">Width scale<input type="number" min="0.5" max="2.5" step="0.1" value={(partSizes[selectedPhysicalPart.id]?.width ?? selectedPhysicalPart.sizeScale?.width ?? 1)} onChange={(event) => updateSelectedPartSize("width", Number(event.target.value) || 1)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
                <label className="text-[10px]">Height scale<input type="number" min="0.5" max="2.5" step="0.1" value={(partSizes[selectedPhysicalPart.id]?.height ?? selectedPhysicalPart.sizeScale?.height ?? 1)} onChange={(event) => updateSelectedPartSize("height", Number(event.target.value) || 1)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-xs" /></label>
              </div>
              <p className="text-[10px] text-stone-500">Changes apply to this physical part on the canvas. You can still drag it, reposition it and undo or redo edits.</p>
            </section>}

            <section className="rounded-lg border border-stone-800 p-2">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold"><BookOpen className="h-3.5 w-3.5 text-indigo-400" /> Meaning & real-life use</div>
              <p className="text-[10px] leading-relaxed text-stone-500">{realLifeApplication}</p>
              <details className="mt-2"><summary className="cursor-pointer text-[10px] font-semibold text-teal-300">Explain the formula / concept</summary><p className="mt-1 whitespace-pre-wrap text-[10px] leading-relaxed text-stone-400">{conceptExplanation}</p></details>
            </section>
          </div>
          {verification && <div className={`rounded-lg border p-2 text-xs ${verification.ok ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-amber-500/40 bg-amber-500/10 text-amber-200"}`}>{verification.message}</div>}
        </aside>
      </div>
    </div>
  );
};

export default GeneratedPracticalScene;
