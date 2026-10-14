import { useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import type { PracticalActivity, PracticalTask } from "@/lib/practicalActivitiesData";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Activity, AlertTriangle, BatteryCharging, BookOpen, Cable, Check, ChevronRight,
  Circle, CircuitBoard, Compass, FlaskConical, Gauge, Lightbulb,
  MapPinned, Monitor, Network, Power, Ruler, Sprout, Waves, Wrench
} from "lucide-react";

type ModelState = Record<string, any>;

type Props = {
  activity: PracticalActivity;
  task: PracticalTask;
  state: ModelState;
  allTaskStates: Record<string, ModelState>;
  onChange: (patch: any) => void;
};

const fieldClass = "mt-1 bg-white/5 border-white/15 text-white placeholder:text-slate-500";
const buttonClass = "border-white/15 text-slate-200 hover:bg-white/10 hover:text-white";
const accentButtonClass = "bg-cyan-400 text-slate-950 hover:bg-cyan-300";

function Metric({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-slate-950/50 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-slate-400">{label}</div>
      <div className="mt-1 text-lg font-semibold tabular-nums text-white">
        {value}<span className="ml-1 text-xs font-normal text-slate-400">{unit}</span>
      </div>
    </div>
  );
}

function SceneTitle({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200">{icon}</div>
      <div>
        <div className="text-sm font-semibold text-white">{title}</div>
        <div className="text-xs text-slate-400">{detail}</div>
      </div>
    </div>
  );
}

function CircuitScene({ state, task, allTaskStates }: { state: ModelState; task: PracticalTask; allTaskStates: Record<string, ModelState> }) {
  const priorAssembly = allTaskStates["task-1-assemble"] || {};
  const connected: string[] = state.componentsConnected || priorAssembly.componentsConnected || [];
  const switchClosed = state.switchClosed ?? priorAssembly.switchClosed ?? false;
  const complete = ["battery", "resistor", "lamp"].every((id) => connected.includes(id));
  const faulted = task.id === "task-3-fault" && !state.replacementDone;
  const live = complete && Boolean(switchClosed) && !faulted;
  const voltage = Number(state.voltage ?? allTaskStates["task-2-calculate"]?.voltage ?? 12);
  const resistance = Math.max(0.1, Number(state.resistance ?? allTaskStates["task-2-calculate"]?.resistance ?? 10));
  const current = voltage / resistance;

  return (
    <div className="space-y-4">
      <SceneTitle icon={<CircuitBoard className="h-5 w-5" />} title="DC circuit bench" detail="12 V supply · series circuit · interactive component board" />
      <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#09131d]">
        <svg viewBox="0 0 720 360" className="block h-auto w-full" role="img" aria-label="Interactive circuit board showing a power supply, resistor, lamp, switch, and connecting wires">
          <defs>
            <pattern id="circuit-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#193044" strokeWidth="1" />
            </pattern>
            <linearGradient id="bench" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#122535" />
              <stop offset="100%" stopColor="#0b1722" />
            </linearGradient>
          </defs>
          <rect width="720" height="360" fill="url(#bench)" />
          <rect width="720" height="360" fill="url(#circuit-grid)" />
          <text x="24" y="28" fill="#91a6b8" fontSize="11" letterSpacing="2">EXPERIMENT BOARD / DC-01</text>
          <rect x="42" y="58" width="636" height="255" rx="16" fill="#10202d" stroke="#31495b" />
          <path d="M145 128 H288 M432 128 H575 V242 H145 V208" fill="none" stroke={live ? "#35d6c0" : "#425869"} strokeWidth="5" strokeLinecap="round" />
          <path d="M145 128 V166 M145 192 V242" fill="none" stroke={live ? "#35d6c0" : "#425869"} strokeWidth="5" strokeLinecap="round" />
          <path d="M288 128 L302 116 L316 140 L330 116 L344 140 L358 116 L372 140 L386 116 L400 140 L414 128 H432" fill="none" stroke={connected.includes("resistor") ? "#f0b45e" : "#425869"} strokeWidth="5" strokeLinejoin="round" />
          <circle cx="575" cy="128" r="25" fill={connected.includes("lamp") ? (live ? "#fff4ad" : "#263747") : "#142431"} stroke={connected.includes("lamp") ? (live ? "#f9d86b" : "#7890a3") : "#425869"} strokeWidth="3" />
          <path d="M560 113 L590 143 M590 113 L560 143" stroke={connected.includes("lamp") && live ? "#e9a824" : "#61798b"} strokeWidth="3" strokeLinecap="round" />
          {connected.includes("battery") ? (
            <g>
              <rect x="82" y="158" width="126" height="48" rx="7" fill="#183548" stroke="#4cc6d5" strokeWidth="2" />
              <rect x="94" y="168" width="18" height="28" rx="3" fill="#4cc6d5" />
              <text x="121" y="178" fill="#e8f8ff" fontSize="12" fontWeight="600">DC SUPPLY</text>
              <text x="121" y="194" fill="#84dce7" fontSize="11">{voltage} V</text>
            </g>
          ) : (
            <g opacity=".45">
              <rect x="82" y="158" width="126" height="48" rx="7" fill="#1b2935" stroke="#73889a" strokeDasharray="5 4" />
              <text x="145" y="186" textAnchor="middle" fill="#91a6b8" fontSize="11">Add supply</text>
            </g>
          )}
          <rect x="282" y="170" width="152" height="55" rx="8" fill="#132c3d" stroke="#31586d" />
          <text x="358" y="190" textAnchor="middle" fill="#8fa9bb" fontSize="10" letterSpacing="1">AMMETER</text>
          <text x="358" y="211" textAnchor="middle" fill={live ? "#62e6c6" : "#f0b45e"} fontSize="19" fontWeight="700">{task.id === "task-1-assemble" ? (live ? current.toFixed(2) : "0.00") : faulted ? "0.00" : current.toFixed(2)} A</text>
          <text x="358" y="248" textAnchor="middle" fill="#91a6b8" fontSize="10">R = {resistance} Ω</text>
          <circle cx="145" cy="179" r="6" fill={connected.includes("battery") ? "#63ddcd" : "#425869"} />
          <circle cx="145" cy="242" r="6" fill={live ? "#63ddcd" : "#425869"} />
          <rect x="505" y="224" width="140" height="43" rx="8" fill="#0b1722" stroke="#31495b" />
          <text x="575" y="241" textAnchor="middle" fill="#91a6b8" fontSize="10">MAIN SWITCH</text>
          <text x="575" y="256" textAnchor="middle" fill={switchClosed ? "#62e6c6" : "#f0b45e"} fontSize="11" fontWeight="700">{switchClosed ? "CLOSED / ON" : "OPEN / OFF"}</text>
          <text x="60" y="292" fill={live ? "#62e6c6" : "#91a6b8"} fontSize="11">{live ? "CIRCUIT ENERGISED · MODEL CURRENT FLOWING" : "CIRCUIT NOT ENERGISED · CHECK COMPONENTS AND SWITCH"}</text>
        </svg>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Metric label="Supply" value={voltage} unit="V" />
        <Metric label="Resistance" value={resistance} unit="Ω" />
        <Metric label="Model current" value={live || task.id !== "task-1-assemble" ? current.toFixed(2) : "0.00"} unit="A" />
      </div>
    </div>
  );
}

function MathematicsScene({ state, task, allTaskStates, onChange }: { state: ModelState; task: PracticalTask; allTaskStates: Record<string, ModelState>; onChange: (patch: any) => void }) {
  const [dragging, setDragging] = useState<string | null>(null);
  const coords = state.coords || allTaskStates["math-task-1"]?.coords || { A: [5, 5], B: [30, 5], C: [25, 25], D: [10, 20] };
  const targetNames = ["A", "B", "C", "D"] as const;
  const px = (corner: string) => 70 + (Number(coords[corner]?.[0] || 0) / 40) * 560;
  const py = (corner: string) => 360 - (Number(coords[corner]?.[1] || 0) / 30) * 320;
  const polygon = targetNames.map((name) => px(name) + "," + py(name)).join(" ");
  const updateFromPointer = (event: PointerEvent<SVGSVGElement>) => {
    if (!dragging || task.id !== "math-task-1") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const sx = ((event.clientX - rect.left) / rect.width) * 700;
    const sy = ((event.clientY - rect.top) / rect.height) * 420;
    const x = Math.max(0, Math.min(40, Math.round(((sx - 70) / 560 * 40) / 5) * 5));
    const y = Math.max(0, Math.min(30, Math.round(((360 - sy) / 320 * 30) / 5) * 5));
    onChange((prev: ModelState) => ({ coords: { ...(prev.coords || coords), [dragging]: [x, y] } }));
  };

  return (
    <div className="space-y-4">
      <SceneTitle icon={<Ruler className="h-5 w-5" />} title="Coordinate geometry table" detail="40 m × 30 m parcel · grid-snapped control points" />
      <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#0a1520]">
        <svg viewBox="0 0 700 420" className="block h-auto w-full touch-none" onPointerMove={updateFromPointer} onPointerUp={() => setDragging(null)} onPointerCancel={() => setDragging(null)} role="img" aria-label="Coordinate grid for positioning four survey boundary points">
          <defs>
            <pattern id="survey-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 L 0 0 0 28" fill="none" stroke="#21384b" strokeWidth="1" /></pattern>
          </defs>
          <rect width="700" height="420" fill="#0a1520" />
          <rect x="42" y="28" width="616" height="360" rx="12" fill="url(#survey-grid)" stroke="#243c4e" />
          <rect x="70" y="40" width="560" height="320" fill="none" stroke="#537188" strokeWidth="1.4" />
          {[0, 10, 20, 30, 40].map((v) => <g key={"x" + v}><line x1={70 + v / 40 * 560} y1="40" x2={70 + v / 40 * 560} y2="360" stroke="#294153" /><text x={70 + v / 40 * 560} y="380" textAnchor="middle" fill="#91a7b8" fontSize="11">{v} m</text></g>)}
          {[0, 10, 20, 30].map((v) => <g key={"y" + v}><line x1="70" y1={360 - v / 30 * 320} x2="630" y2={360 - v / 30 * 320} stroke="#294153" /><text x="56" y={364 - v / 30 * 320} textAnchor="end" fill="#91a7b8" fontSize="11">{v}</text></g>)}
          <polygon points={polygon} fill="#36c5b2" fillOpacity=".10" stroke="#36c5b2" strokeWidth="2" strokeDasharray={task.id === "math-task-1" ? "6 5" : "0"} />
          <line x1={px("A")} y1={py("A")} x2={px("C")} y2={py("C")} stroke="#f2b866" strokeWidth="2" strokeDasharray="5 5" />
          {targetNames.map((name) => (
            <g key={name} onPointerDown={(event) => { if (task.id === "math-task-1") { event.stopPropagation(); setDragging(name); event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId); } }} className={task.id === "math-task-1" ? "cursor-grab" : ""}>
              <circle cx={px(name)} cy={py(name)} r="12" fill={dragging === name ? "#f2b866" : "#36c5b2"} stroke="#d8fff7" strokeWidth="2" />
              <text x={px(name)} y={py(name) - 19} fill="#f5fbff" textAnchor="middle" fontSize="12" fontWeight="700">{name} ({coords[name]?.[0] ?? 0},{coords[name]?.[1] ?? 0})</text>
            </g>
          ))}
          <text x="52" y="18" fill="#91a7b8" fontSize="10" letterSpacing="2">SURVEY GRID / METRES</text>
        </svg>
      </div>
      <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
        <span className="rounded-full border border-cyan-300/20 px-2 py-1">Drag points to reposition</span>
        <span className="rounded-full border border-amber-300/20 px-2 py-1">Dashed diagonal = A–C</span>
        <span className="rounded-full border border-white/10 px-2 py-1">Snap interval: 5 m</span>
      </div>
    </div>
  );
}

function AgricultureScene({ state, allTaskStates }: { state: ModelState; allTaskStates: Record<string, ModelState> }) {
  const priorPlanting = allTaskStates["agri-task-1"] || {};
  const row = Math.max(10, Number(state.rowSpacingCm ?? priorPlanting.rowSpacingCm ?? 100));
  const plant = Math.max(10, Number(state.plantSpacingCm ?? priorPlanting.plantSpacingCm ?? 50));
  const density = 10000 / ((row / 100) * (plant / 100));
  const rows = Math.max(3, Math.min(9, Math.round(560 / (row * 0.9))));
  const plants = Math.max(4, Math.min(16, Math.round(360 / (plant * 0.55))));
  return (
    <div className="space-y-4">
      <SceneTitle icon={<Sprout className="h-5 w-5" />} title="Farm planning plot" detail="One-hectare maize field · planting and soil model" />
      <div className="overflow-hidden rounded-xl border border-emerald-900 bg-[#0c1a19]">
        <svg viewBox="0 0 700 380" className="block h-auto w-full" role="img" aria-label="Interactive farm plot showing planting rows and irrigation lines">
          <defs><pattern id="soil-lines" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M0 0H34M0 0V34" stroke="#294940" strokeWidth="1" fill="none" /></pattern></defs>
          <rect width="700" height="380" fill="#102820" />
          <rect x="24" y="24" width="652" height="332" rx="14" fill="#18392b" stroke="#42654b" />
          <rect x="24" y="24" width="652" height="332" rx="14" fill="url(#soil-lines)" />
          {Array.from({ length: rows }).map((_, r) => (
            <g key={"row" + r}>
              <path d={"M70 " + (65 + r * (250 / Math.max(1, rows - 1))) + " H625"} stroke="#8a7447" strokeWidth="3" strokeLinecap="round" />
              {Array.from({ length: plants }).map((__, c) => (
                <g key={"plant" + c} transform={"translate(" + (82 + c * (520 / Math.max(1, plants - 1))) + " " + (65 + r * (250 / Math.max(1, rows - 1))) + ")"}>
                  <path d="M0 6 V-7 M0 -2 L-5 -7 M0 1 L6 -4" stroke="#a9e18a" strokeWidth="2" strokeLinecap="round" />
                  <circle cy="-7" r="3.2" fill="#6cbf70" />
                </g>
              ))}
            </g>
          ))}
          <path d="M52 324 C170 290 268 350 386 315 S573 323 648 291" stroke="#38bdf8" strokeWidth="5" fill="none" strokeDasharray="7 7" opacity=".9" />
          <circle cx="620" cy="70" r="22" fill="#183d56" stroke="#38bdf8" strokeWidth="2" /><path d="M620 54 V70 L632 78" stroke="#a5e8ff" strokeWidth="2.5" fill="none" />
          <text x="50" y="50" fill="#d9f99d" fontSize="11" letterSpacing="1.5">FIELD A / MAIZE</text>
          <text x="52" y="344" fill="#a5e8ff" fontSize="10">DRIP LINE</text>
        </svg>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Metric label="Row spacing" value={row} unit="cm" />
        <Metric label="Plant spacing" value={plant} unit="cm" />
        <Metric label="Calculated density" value={Math.round(density).toLocaleString()} unit="/ ha" />
      </div>
    </div>
  );
}

function HistoryScene({ state, task }: { state: ModelState; task: PracticalTask }) {
  return (
    <div className="space-y-4">
      <SceneTitle icon={<BookOpen className="h-5 w-5" />} title="Historical evidence desk" detail="Source provenance · corroboration · chronology" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <article className="min-h-[210px] rounded-xl border border-amber-200/20 bg-[#e9ddbd] p-4 text-[#433a2a] shadow-lg">
          <div className="flex items-center justify-between border-b border-[#b6a681] pb-2 text-[10px] uppercase tracking-widest"><span>Archive A</span><span>1844</span></div>
          <h3 className="mt-4 font-serif text-xl font-bold">Royal Decree</h3>
          <p className="mt-2 font-serif text-sm leading-relaxed">A contemporaneous administrative record bearing a date and originating authority. Examine when it was created and how close it is to the events it describes.</p>
          <div className="mt-4 border-t border-[#b6a681] pt-2 text-[10px] uppercase tracking-wider">Provenance · original record</div>
        </article>
        <article className="min-h-[210px] rounded-xl border border-slate-600 bg-[#dce5e8] p-4 text-[#253646] shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-400 pb-2 text-[10px] uppercase tracking-widest"><span>Archive B</span><span>1998</span></div>
          <h3 className="mt-4 font-serif text-xl font-bold">History Textbook</h3>
          <p className="mt-2 font-serif text-sm leading-relaxed">A later account that interprets past events. Check which records the author cites and whether another source supports the interpretation.</p>
          <div className="mt-4 border-t border-slate-400 pt-2 text-[10px] uppercase tracking-wider">Interpretation · later account</div>
        </article>
      </div>
      {task.id === "hist-task-3" && (
        <div className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
          <div className="text-xs font-semibold text-white">Timeline under construction</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(state.sequence || []).map((event: string, index: number) => (
              <span key={event + index} className="rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-xs text-cyan-100">{index + 1}. {event === "bond1844" ? "Bond · 1844" : event === "cocoa1879" ? "Cocoa · 1879" : "Independence · 1957"}</span>
            ))}
            {!state.sequence?.length && <span className="text-xs text-slate-500">Select evidence events and place them in chronological order using the tools.</span>}
          </div>
        </div>
      )}
    </div>
  );
}

function NetworkScene({ state, task, allTaskStates }: { state: ModelState; task: PracticalTask; allTaskStates: Record<string, ModelState> }) {
  const priorTopology = allTaskStates["ict-task-1"] || {};
  const first = Boolean(state.pcConnected ?? priorTopology.pcConnected);
  const second = Boolean(state.routerConnected ?? priorTopology.routerConnected);
  const interfaceUp = Boolean(state.interfaceUp);
  const online = task.id === "ict-task-3" && interfaceUp && Boolean(state.pingSuccess);
  return (
    <div className="space-y-4">
      <SceneTitle icon={<Network className="h-5 w-5" />} title="Network operations bench" detail="LAN topology · IPv4 configuration · connectivity testing" />
      <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#09131d]">
        <svg viewBox="0 0 700 360" className="block h-auto w-full" role="img" aria-label="Network topology showing a workstation, network switch, and gateway router">
          <defs><pattern id="net-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#172b3b" /></pattern></defs>
          <rect width="700" height="360" fill="#0b1621" /><rect width="700" height="360" fill="url(#net-grid)" />
          <text x="24" y="28" fill="#91a7b8" fontSize="11" letterSpacing="2">LOCAL AREA NETWORK / 192.168.1.0/24</text>
          <path d="M188 176 H275" stroke={first ? "#35d6c0" : "#435b6d"} strokeWidth="5" strokeDasharray={first ? "0" : "7 7"} />
          <path d="M425 176 H510" stroke={second ? "#35d6c0" : "#435b6d"} strokeWidth="5" strokeDasharray={second ? "0" : "7 7"} />
          <rect x="44" y="122" width="144" height="108" rx="12" fill="#152b3c" stroke={first ? "#35d6c0" : "#486174"} strokeWidth="2" />
          <rect x="74" y="140" width="84" height="53" rx="4" fill="#08121b" stroke="#678194" /><path d="M84 181 L100 165 L112 174 L130 151 L147 178" stroke="#35d6c0" fill="none" strokeWidth="2" />
          <text x="116" y="211" fill="#eef7ff" textAnchor="middle" fontSize="12" fontWeight="700">PC-01</text>
          <rect x="275" y="136" width="150" height="80" rx="12" fill="#173449" stroke="#5b88a2" strokeWidth="2" />
          {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={292 + i * 15} y="154" width="9" height="12" rx="2" fill={first && second ? "#35d6c0" : "#536d7f"} />)}
          <text x="350" y="192" fill="#eef7ff" textAnchor="middle" fontSize="12" fontWeight="700">SWITCH-01</text>
          <rect x="510" y="122" width="146" height="108" rx="12" fill="#172b3b" stroke={interfaceUp ? "#35d6c0" : "#bd8351"} strokeWidth="2" />
          <path d="M542 160 Q583 125 624 160 Q583 195 542 160Z" fill="none" stroke="#7dc1d4" strokeWidth="2" /><circle cx="583" cy="160" r="10" fill="#1d5765" stroke="#35d6c0" />
          <text x="583" y="207" fill="#eef7ff" textAnchor="middle" fontSize="12" fontWeight="700">GATEWAY</text>
          <text x="116" y="255" fill="#91a7b8" textAnchor="middle" fontSize="10">192.168.1.50</text>
          <text x="350" y="239" fill={first && second ? "#35d6c0" : "#91a7b8"} textAnchor="middle" fontSize="10">{first && second ? "LINKS UP" : "LINKS NOT COMPLETE"}</text>
          <text x="583" y="255" fill={interfaceUp ? "#35d6c0" : "#f0b45e"} textAnchor="middle" fontSize="10">{interfaceUp ? "Gi0/0 · UP" : "Gi0/0 · DOWN"}</text>
          <rect x="210" y="292" width="280" height="42" rx="8" fill="#101f2c" stroke="#31495b" />
          <circle cx="230" cy="313" r="5" fill={online ? "#35d6c0" : "#f0b45e"} />
          <text x="245" y="317" fill={online ? "#8ff5df" : "#c1d2df"} fontSize="11">{online ? "PING SUCCESS · 4/4 PACKETS RECEIVED" : "AWAITING VALID CONFIGURATION AND DIAGNOSTICS"}</text>
        </svg>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Metric label="PC link" value={first ? "UP" : "OFF"} />
        <Metric label="Router link" value={second ? "UP" : "OFF"} />
        <Metric label="Gateway" value={interfaceUp ? "UP" : "DOWN"} />
      </div>
    </div>
  );
}

function GeographyScene({ state, task }: { state: ModelState; task: PracticalTask }) {
  const rise = task.id === "geo-task-1" ? Number(state.riseInput || 0) : 140;
  const gradient = task.id === "geo-task-2" ? Number(state.gradientInput || 0) : 10;
  return (
    <div className="space-y-4">
      <SceneTitle icon={<MapPinned className="h-5 w-5" />} title="Terrain and contour station" detail="Contour interval 20 m · elevation transect A–B" />
      <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#0a1720]">
        <svg viewBox="0 0 700 360" className="block h-auto w-full" role="img" aria-label="Topographic contour map with elevation lines and transect A to B">
          <defs><linearGradient id="terrain" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#173b39" /><stop offset="100%" stopColor="#263c36" /></linearGradient></defs>
          <rect width="700" height="360" fill="url(#terrain)" />
          {[0,1,2,3,4].map((i) => <path key={"contour-a"+i} d={"M" + (65+i*15) + " " + (180-i*10) + " C" + (130+i*20) + " " + (45+i*18) + " " + (280+i*8) + " " + (40+i*22) + " " + (345+i*8) + " " + (155+i*10) + " S" + (565-i*12) + " " + (285-i*20) + " " + (650-i*16) + " " + (160+i*12)} fill="none" stroke={i===2 ? "#dfc178" : "#8dbb88"} strokeWidth={i===2 ? 2.5 : 1.3} opacity=".9" />)}
          {[0,1,2,3].map((i) => <path key={"contour-b"+i} d={"M" + (140+i*10) + " " + (210+i*5) + " C" + (190+i*15) + " " + (110+i*8) + " " + (290+i*6) + " " + (100+i*10) + " " + (355+i*4) + " " + (205+i*7) + " S" + (500-i*5) + " " + (270-i*10) + " " + (570-i*10) + " " + (190+i*8)} fill="none" stroke="#6c9f7b" strokeWidth="1.2" opacity=".8" />)}
          <path d="M105 275 L590 70" stroke="#f0c36e" strokeWidth="3" strokeDasharray="8 6" />
          <circle cx="105" cy="275" r="8" fill="#f0c36e" stroke="#fff4d6" strokeWidth="2" /><circle cx="590" cy="70" r="8" fill="#f0c36e" stroke="#fff4d6" strokeWidth="2" />
          <text x="86" y="300" fill="#fff0c7" fontSize="13" fontWeight="700">A · 200 m</text><text x="572" y="51" fill="#fff0c7" fontSize="13" fontWeight="700">B · 340 m</text>
          <rect x="25" y="24" width="175" height="34" rx="8" fill="#0b1c22" fillOpacity=".8" stroke="#44665b" />
          <text x="40" y="45" fill="#cfe7c7" fontSize="11">CONTOUR INTERVAL 20 m</text>
          <rect x="422" y="285" width="240" height="48" rx="8" fill="#0b1c22" fillOpacity=".9" stroke="#44665b" />
          <text x="438" y="304" fill="#9fb6a2" fontSize="10">MODEL READOUT</text>
          <text x="438" y="321" fill="#f0c36e" fontSize="14" fontWeight="700">{task.id === "geo-task-1" ? "Rise: " + rise + " m" : "Gradient: " + gradient + "%"}</text>
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Metric label="Point A elevation" value="200" unit="m" />
        <Metric label="Point B elevation" value="340" unit="m" />
      </div>
    </div>
  );
}

function GenericTaskControls({ task, state, onChange }: { task: PracticalTask; state: ModelState; onChange: (patch: any) => void }) {
  const entries = Object.keys(task.initialState || {});
  if (entries.length === 0) {
    return <p className="text-xs leading-relaxed text-slate-300">This activity has no configurable state fields. Implement the required interaction in its activity definition before publishing it.</p>;
  }
  return (
    <div className="space-y-4">
      <p className="text-xs leading-relaxed text-slate-300">Task-specific controls are generated from this activity's declared starting state. The task validation rule determines whether the output is accepted.</p>
      {entries.map((key) => {
        const value = state[key] ?? task.initialState[key];
        if (typeof value === "boolean") {
          return <Button key={key} type="button" variant="outline" className={"w-full justify-between " + (value ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : buttonClass)} onClick={() => onChange({ [key]: !value })}><span>{key.replace(/([A-Z])/g, " $1")}</span><span>{value ? "Enabled" : "Disabled"}</span></Button>;
        }
        if (typeof value === "number") {
          return <div key={key}><Label className="text-xs capitalize text-slate-300">{key.replace(/([A-Z])/g, " $1")}</Label><Input type="number" value={value} onChange={(event) => onChange({ [key]: Number(event.target.value) })} className={fieldClass} /></div>;
        }
        if (typeof value === "string") {
          return <div key={key}><Label className="text-xs capitalize text-slate-300">{key.replace(/([A-Z])/g, " $1")}</Label>{value.length > 80 ? <Textarea value={value} onChange={(event) => onChange({ [key]: event.target.value })} className={fieldClass} /> : <Input value={value} onChange={(event) => onChange({ [key]: event.target.value })} className={fieldClass} />}</div>;
        }
        return <div key={key}><Label className="text-xs capitalize text-slate-300">{key.replace(/([A-Z])/g, " $1")} (JSON)</Label><Textarea value={JSON.stringify(value, null, 2)} onChange={(event) => { try { onChange({ [key]: JSON.parse(event.target.value) }); } catch { /* Keep invalid JSON in the editor until it can be parsed. */ } }} className={fieldClass + " font-mono"} /></div>;
      })}
    </div>
  );
}

export function PracticalEnvironment({ activity, task, state, allTaskStates, onChange }: Props) {
  const discipline = activity.discipline;
  const registeredTaskIds = new Set([
    "task-1-assemble", "task-2-calculate", "task-3-fault", "task-4-reflection",
    "math-task-1", "math-task-2", "math-task-3",
    "agri-task-1", "agri-task-2", "agri-task-3",
    "hist-task-1", "hist-task-2", "hist-task-3",
    "ict-task-1", "ict-task-2", "ict-task-3",
    "geo-task-1", "geo-task-2"
  ]);
  const toggleComponent = (component: string) => {
    const list: string[] = state.componentsConnected || [];
    onChange({ componentsConnected: list.includes(component) ? list.filter((item) => item !== component) : [...list, component] });
  };
  const scienceCurrent = Number(state.voltage ?? 12) / Math.max(0.1, Number(state.resistance ?? 10));
  const density = 10000 / ((Math.max(10, Number(state.rowSpacingCm ?? 100)) / 100) * (Math.max(10, Number(state.plantSpacingCm ?? 50)) / 100));

  const runNetworkPing = () => {
    const topology = allTaskStates["ict-task-1"] || {};
    const config = allTaskStates["ict-task-2"] || {};
    const configurationValid =
      String(config.ip || "").trim() === "192.168.1.50" &&
      String(config.subnet || "").trim() === "255.255.255.0" &&
      String(config.gateway || "").trim() === "192.168.1.1";
    const connected = Boolean(topology.pcConnected && topology.routerConnected);
    onChange({ pingSuccess: Boolean(state.interfaceUp && connected && configurationValid) });
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-700 bg-[#0c1721] shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#101e2b] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-300/10 text-cyan-200">
            {discipline === "science" ? <FlaskConical className="h-4 w-4" /> :
             discipline === "mathematics" ? <Ruler className="h-4 w-4" /> :
             discipline === "agriculture" ? <Sprout className="h-4 w-4" /> :
             discipline === "geography" ? <Compass className="h-4 w-4" /> :
             discipline === "history" ? <BookOpen className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-white">
              {discipline === "science" ? "Virtual laboratory" :
               discipline === "mathematics" ? "Mathematical workspace" :
               discipline === "agriculture" ? "Farm simulation" :
               discipline === "geography" ? "Spatial analysis environment" :
               discipline === "history" ? "Evidence investigation room" : "Technical operations bench"}
            </div>
            <div className="text-[10px] text-slate-400">Activity model · {activity.id}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Model ready
          </span>
          <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-slate-400">{task.stage}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,.75fr)]">
        <div className="min-w-0 space-y-4 p-4 sm:p-5">
          {discipline === "science" && <CircuitScene state={state} task={task} allTaskStates={allTaskStates} />}
          {discipline === "mathematics" && <MathematicsScene state={state} task={task} allTaskStates={allTaskStates} onChange={onChange} />}
          {discipline === "agriculture" && <AgricultureScene state={state} allTaskStates={allTaskStates} />}
          {discipline === "history" && <HistoryScene state={state} task={task} />}
          {discipline === "ict" && <NetworkScene state={state} task={task} allTaskStates={allTaskStates} />}
          {discipline === "geography" && <GeographyScene state={state} task={task} />}
        </div>

        <aside className="border-t border-white/10 bg-[#101e2b] p-4 sm:p-5 xl:border-l xl:border-t-0">
          <div className="mb-4 flex items-center gap-2">
            <Wrench className="h-4 w-4 text-cyan-200" />
            <div>
              <h3 className="text-sm font-semibold text-white">Tools & controls</h3>
              <p className="text-[11px] text-slate-400">Controls update the activity model</p>
            </div>
          </div>

          {discipline === "science" && (
            <div className="space-y-4">
              {task.id === "task-1-assemble" && (
                <>
                  <p className="text-xs leading-relaxed text-slate-300">Install the required parts on the circuit board, then close the switch to complete the series loop.</p>
                  <div className="space-y-2">
                    {([{ id: "battery", name: "12 V DC power source", icon: <BatteryCharging className="h-4 w-4" /> },
                      { id: "resistor", name: "10 Ω resistor", icon: <Activity className="h-4 w-4" /> },
                      { id: "lamp", name: "LED lamp", icon: <Lightbulb className="h-4 w-4" /> }]).map((item) => {
                        const active = (state.componentsConnected || []).includes(item.id);
                        return (
                          <button key={item.id} type="button" onClick={() => toggleComponent(item.id)} className={"flex w-full items-center justify-between rounded-xl border px-3 py-3 text-left transition " + (active ? "border-cyan-300/50 bg-cyan-300/10" : "border-white/10 bg-slate-950/30 hover:border-white/25")}>
                            <span className="flex items-center gap-2.5 text-xs text-white">{item.icon}{item.name}</span>
                            <span className={"flex h-5 w-5 items-center justify-center rounded-full border " + (active ? "border-cyan-300 bg-cyan-300 text-slate-950" : "border-slate-500 text-slate-500")}>{active ? <Check className="h-3 w-3" /> : <Circle className="h-3 w-3" />}</span>
                          </button>
                        );
                      })}
                  </div>
                  <div className="rounded-xl border border-white/10 bg-slate-950/30 p-3">
                    <div className="mb-2 flex items-center justify-between text-xs text-slate-300"><span className="flex items-center gap-2"><Power className="h-4 w-4" /> Main switch</span><span className={state.switchClosed ? "text-emerald-300" : "text-amber-300"}>{state.switchClosed ? "CLOSED" : "OPEN"}</span></div>
                    <Button variant="outline" className={"w-full " + (state.switchClosed ? accentButtonClass : buttonClass)} onClick={() => onChange({ switchClosed: !state.switchClosed })}>{state.switchClosed ? "Open switch" : "Close switch"}</Button>
                  </div>
                </>
              )}
              {task.id === "task-2-calculate" && (
                <>
                  <div><div className="mb-2 flex justify-between text-xs text-slate-300"><Label className="text-slate-300">Supply voltage</Label><strong>{Number(state.voltage ?? 12)} V</strong></div><input aria-label="Supply voltage" type="range" min="1" max="24" step="1" value={Number(state.voltage ?? 12)} onChange={(e) => onChange({ voltage: Number(e.target.value) })} className="w-full accent-cyan-300" /></div>
                  <div><div className="mb-2 flex justify-between text-xs text-slate-300"><Label className="text-slate-300">Resistance</Label><strong>{Number(state.resistance ?? 24)} Ω</strong></div><input aria-label="Resistance" type="range" min="1" max="100" step="1" value={Number(state.resistance ?? 24)} onChange={(e) => onChange({ resistance: Number(e.target.value) })} className="w-full accent-cyan-300" /></div>
                  <Metric label="Calculated current · V ÷ R" value={scienceCurrent.toFixed(3)} unit="A" />
                  <div><Label className="text-xs text-slate-300">Your ammeter calculation (A)</Label><Input type="number" step="0.01" value={state.userCurrentInput || ""} onChange={(e) => onChange({ userCurrentInput: e.target.value })} placeholder="Enter measured current" className={fieldClass} /></div>
                </>
              )}
              {task.id === "task-3-fault" && (
                <>
                  <p className="text-xs leading-relaxed text-slate-300">The simulated circuit shows zero current. Inspect the evidence and select the fault you believe caused the failure.</p>
                  <div className="space-y-2">
                    <Button variant="outline" className={"w-full justify-start " + (state.diagnosedFault === "blown_fuse" ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : buttonClass)} onClick={() => onChange({ diagnosedFault: "blown_fuse", replacementDone: false })}><AlertTriangle className="mr-2 h-4 w-4" /> Blown protective fuse</Button>
                    <Button variant="outline" className={"w-full justify-start " + (state.diagnosedFault === "open_resistor" ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : buttonClass)} onClick={() => onChange({ diagnosedFault: "open_resistor", replacementDone: false })}><Activity className="mr-2 h-4 w-4" /> Open resistor</Button>
                  </div>
                  <Button className={"w-full " + accentButtonClass} disabled={!state.diagnosedFault} onClick={() => onChange({ replacementDone: true })}><Wrench className="mr-2 h-4 w-4" /> Replace selected component</Button>
                  {state.replacementDone && <p className="text-xs text-emerald-200">Replacement recorded. Validate the repaired circuit.</p>}
                </>
              )}
              {task.id === "task-4-reflection" && (
                <div><Label className="text-xs text-slate-300">Engineering reflection</Label><Textarea value={state.responseText || ""} onChange={(e) => onChange({ responseText: e.target.value })} placeholder="Explain how parallel branches affect equivalent resistance and total current..." className={"min-h-32 " + fieldClass} /></div>
              )}
            </div>
          )}

          {discipline === "mathematics" && (
            <div className="space-y-4">
              {task.id === "math-task-1" && (
                <>
                  <p className="text-xs leading-relaxed text-slate-300">Drag the four boundary points on the grid. Keyboard users can enter each point's coordinates below.</p>
                  {(["A", "B", "C", "D"] as const).map((name) => (
                    <div key={name} className="grid grid-cols-[22px_1fr_1fr] items-end gap-2">
                      <span className="pb-2 text-xs font-bold text-cyan-200">{name}</span>
                      <div><Label className="text-[10px] text-slate-400">Easting (m)</Label><Input aria-label={name + " easting"} type="number" min="0" max="40" step="5" value={state.coords?.[name]?.[0] ?? 0} onChange={(e) => onChange((prev: ModelState) => ({ coords: { ...(prev.coords || {}), [name]: [Number(e.target.value), Number(prev.coords?.[name]?.[1] ?? 0)] } }))} className={fieldClass} /></div>
                      <div><Label className="text-[10px] text-slate-400">Northing (m)</Label><Input aria-label={name + " northing"} type="number" min="0" max="30" step="5" value={state.coords?.[name]?.[1] ?? 0} onChange={(e) => onChange((prev: ModelState) => ({ coords: { ...(prev.coords || {}), [name]: [Number(prev.coords?.[name]?.[0] ?? 0), Number(e.target.value)] } }))} className={fieldClass} /></div>
                    </div>
                  ))}
                </>
              )}
              {task.id === "math-task-2" && (
                <div className="space-y-3">
                  <div><Label className="text-xs text-slate-300">Parcel area (m²)</Label><Input type="number" value={state.areaSqm || ""} onChange={(e) => onChange({ areaSqm: e.target.value })} placeholder="Width × length" className={fieldClass} /></div>
                  <div><Label className="text-xs text-slate-300">Area converted to acres</Label><Input type="number" value={state.areaAcres || ""} onChange={(e) => onChange({ areaAcres: e.target.value })} placeholder="Area ÷ 4,046.86" className={fieldClass} /></div>
                  <p className="text-[11px] text-slate-400">Use the 40 m × 30 m boundary shown on the grid.</p>
                </div>
              )}
              {task.id === "math-task-3" && <div><Label className="text-xs text-slate-300">Diagonal A–C (m)</Label><Input type="number" value={state.diagonalInput || ""} onChange={(e) => onChange({ diagonalInput: e.target.value })} placeholder="Apply the Pythagorean theorem" className={fieldClass} /></div>}
            </div>
          )}

          {discipline === "agriculture" && (
            <div className="space-y-4">
              {task.id === "agri-task-1" && (
                <>
                  <div><div className="mb-2 flex justify-between text-xs text-slate-300"><Label className="text-slate-300">Row spacing</Label><strong>{Number(state.rowSpacingCm ?? 100)} cm</strong></div><input aria-label="Row spacing in centimetres" type="range" min="40" max="120" step="5" value={Number(state.rowSpacingCm ?? 100)} onChange={(e) => onChange({ rowSpacingCm: Number(e.target.value) })} className="w-full accent-emerald-300" /></div>
                  <div><div className="mb-2 flex justify-between text-xs text-slate-300"><Label className="text-slate-300">Plant spacing</Label><strong>{Number(state.plantSpacingCm ?? 50)} cm</strong></div><input aria-label="Plant spacing in centimetres" type="range" min="10" max="60" step="5" value={Number(state.plantSpacingCm ?? 50)} onChange={(e) => onChange({ plantSpacingCm: Number(e.target.value) })} className="w-full accent-emerald-300" /></div>
                  <Metric label="Estimated density" value={Math.round(density).toLocaleString()} unit="plants/ha" />
                  <p className="text-[11px] leading-relaxed text-slate-400">Simplified spacing model: density = 10,000 m² ÷ (row spacing × plant spacing in metres).</p>
                </>
              )}
              {task.id === "agri-task-2" && (
                <>
                  <div className="mb-2 flex justify-between text-xs text-slate-300"><Label className="text-slate-300">Agricultural lime added</Label><strong>{Number(state.limeKgAdded || 0)} kg</strong></div>
                  <input aria-label="Lime amount in kilograms" type="range" min="0" max="600" step="50" value={Number(state.limeKgAdded || 0)} onChange={(e) => onChange({ limeKgAdded: Number(e.target.value) })} className="w-full accent-emerald-300" />
                  <Metric label="Modelled soil pH" value={(5.2 + Number(state.limeKgAdded || 0) * 0.003).toFixed(2)} />
                  <p className="text-[11px] text-slate-400">This activity uses a simplified teaching model; real lime requirements depend on soil testing and local agronomic guidance.</p>
                </>
              )}
              {task.id === "agri-task-3" && <div><Label className="text-xs text-slate-300">Daily irrigation requirement (m³)</Label><Input type="number" step="0.1" value={state.waterInputM3 || ""} onChange={(e) => onChange({ waterInputM3: e.target.value })} placeholder="Convert total litres to m³" className={fieldClass} /></div>}
            </div>
          )}

          {discipline === "history" && (
            <div className="space-y-4">
              {task.id === "hist-task-1" && (
                <>
                  <p className="text-xs leading-relaxed text-slate-300">Classify each item by how it relates to the period being studied.</p>
                  {([{ key: "docAClassification", label: "Archive A · Royal Decree (1844)" }, { key: "docBClassification", label: "Archive B · Textbook (1998)" }]).map((doc) => (
                    <div key={doc.key} className="space-y-2">
                      <Label className="text-xs text-slate-200">{doc.label}</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button variant="outline" className={state[doc.key] === "primary" ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : buttonClass} onClick={() => onChange({ [doc.key]: "primary" })}>Primary</Button>
                        <Button variant="outline" className={state[doc.key] === "secondary" ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : buttonClass} onClick={() => onChange({ [doc.key]: "secondary" })}>Secondary</Button>
                      </div>
                    </div>
                  ))}
                </>
              )}
              {task.id === "hist-task-2" && (
                <>
                  <div className="rounded-xl border border-white/10 bg-slate-950/30 p-3">
                    <div className="text-xs font-semibold text-white">Merchant shipment logbooks · 1852</div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">Records list active shipments after another account claims trade routes closed in 1850.</p>
                  </div>
                  <Button variant="outline" className={"w-full " + (state.selectedReliableDoc === "merchant_logs" ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : buttonClass)} onClick={() => onChange({ selectedReliableDoc: "merchant_logs" })}>Use logbooks as corroborating evidence</Button>
                  <div><Label className="text-xs text-slate-300">Justify your source evaluation</Label><Textarea value={state.reasoning || ""} onChange={(e) => onChange({ reasoning: e.target.value })} placeholder="Compare provenance, timing, bias, and corroboration..." className={"min-h-28 " + fieldClass} /></div>
                </>
              )}
              {task.id === "hist-task-3" && (
                <>
                  <p className="text-xs text-slate-300">Build a chronological timeline by selecting the events in order.</p>
                  {[{ id: "bond1844", label: "Bond of 1844 · 1844" }, { id: "cocoa1879", label: "Cocoa introduction · 1879" }, { id: "ind1957", label: "Independence · 1957" }].map((event) => {
                    const selected = (state.sequence || []).includes(event.id);
                    return <Button key={event.id} variant="outline" className={"w-full justify-start " + (selected ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : buttonClass)} onClick={() => { const seq = state.sequence || []; onChange({ sequence: selected ? seq.filter((id: string) => id !== event.id) : [...seq, event.id] }); }}><span className="mr-2">{selected ? <Check className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span>{event.label}</Button>;
                  })}
                  <div className="flex items-center justify-between text-xs text-slate-400"><span>{(state.sequence || []).length} of 3 placed</span><Button variant="ghost" className="h-7 text-xs text-slate-300" onClick={() => onChange({ sequence: [] })}>Clear timeline</Button></div>
                </>
              )}
            </div>
          )}

          {discipline === "ict" && (
            <div className="space-y-4">
              {task.id === "ict-task-1" && (
                <>
                  <p className="text-xs leading-relaxed text-slate-300">Establish both physical links in the LAN topology.</p>
                  <Button variant="outline" className={"w-full justify-start " + (state.pcConnected ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : buttonClass)} onClick={() => onChange({ pcConnected: !state.pcConnected })}><Cable className="mr-2 h-4 w-4" /> PC-01 ↔ Switch-01 <span className="ml-auto">{state.pcConnected ? "Connected" : "Connect"}</span></Button>
                  <Button variant="outline" className={"w-full justify-start " + (state.routerConnected ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : buttonClass)} onClick={() => onChange({ routerConnected: !state.routerConnected })}><Cable className="mr-2 h-4 w-4" /> Switch-01 ↔ Gateway <span className="ml-auto">{state.routerConnected ? "Connected" : "Connect"}</span></Button>
                </>
              )}
              {task.id === "ict-task-2" && (
                <>
                  {[{ key: "ip", label: "IPv4 address", placeholder: "192.168.1.50" }, { key: "subnet", label: "Subnet mask", placeholder: "255.255.255.0" }, { key: "gateway", label: "Default gateway", placeholder: "192.168.1.1" }].map((item) => <div key={item.key}><Label className="text-xs text-slate-300">{item.label}</Label><Input value={state[item.key] || ""} onChange={(e) => onChange({ [item.key]: e.target.value })} placeholder={item.placeholder} className={fieldClass + " font-mono"} /></div>)}
                </>
              )}
              {task.id === "ict-task-3" && (
                <>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/30 p-3"><div><div className="text-xs font-semibold text-white">GigabitEthernet0/0</div><div className="text-[11px] text-slate-400">Gateway interface</div></div><Button variant="outline" className={state.interfaceUp ? accentButtonClass : buttonClass} onClick={() => onChange({ interfaceUp: !state.interfaceUp, pingSuccess: false })}>{state.interfaceUp ? "Interface UP" : "Bring UP"}</Button></div>
                  <Button className={"w-full " + accentButtonClass} onClick={runNetworkPing}>Run ping 192.168.1.1</Button>
                  <p className={"text-xs " + (state.pingSuccess ? "text-emerald-200" : "text-slate-400")}>{state.pingSuccess ? "4 packets received. The current configuration and modelled links passed the connectivity check." : "Ping will only pass when the links, IP configuration, and gateway interface are valid."}</p>
                </>
              )}
            </div>
          )}

          {discipline === "geography" && (
            <div className="space-y-4">
              {task.id === "geo-task-1" && <div><Label className="text-xs text-slate-300">Elevation rise (m)</Label><Input type="number" value={state.riseInput || ""} onChange={(e) => onChange({ riseInput: e.target.value })} placeholder="340 m − 200 m" className={fieldClass} /><p className="mt-2 text-[11px] text-slate-400">Subtract the starting elevation from the ending elevation.</p></div>}
              {task.id === "geo-task-2" && <div><Label className="text-xs text-slate-300">Slope gradient (%)</Label><Input type="number" step="0.1" value={state.gradientInput || ""} onChange={(e) => onChange({ gradientInput: e.target.value })} placeholder="(Rise ÷ 1,400 m) × 100" className={fieldClass} /><p className="mt-2 text-[11px] text-slate-400">Use the measured rise and horizontal distance to calculate gradient.</p></div>}
              <div className="rounded-xl border border-white/10 bg-slate-950/30 p-3"><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-white"><Waves className="h-4 w-4 text-cyan-200" /> Map interpretation</div><p className="text-[11px] leading-relaxed text-slate-400">Closer contour lines indicate steeper slopes. The amber transect marks the line between the two elevation points.</p></div>
            </div>
          )}

          {!registeredTaskIds.has(task.id) && (
            <div className="rounded-xl border border-white/10 bg-slate-950/30 p-3">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-white"><Wrench className="h-4 w-4 text-cyan-200" /> Activity-defined controls</div>
              <GenericTaskControls task={task} state={state} onChange={onChange} />
            </div>
          )}

          <div className="mt-5 border-t border-white/10 pt-4">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><Gauge className="h-3.5 w-3.5" /> Model state</div>
            <div className="flex items-center justify-between text-xs"><span className="text-slate-400">Active step</span><span className="font-medium capitalize text-white">{task.stage}</span></div>
            <div className="mt-2 flex items-center justify-between text-xs"><span className="text-slate-400">Input changes</span><span className="font-medium text-cyan-200">Applied immediately</span></div>
          </div>
        </aside>
      </div>
    </section>
  );
}
