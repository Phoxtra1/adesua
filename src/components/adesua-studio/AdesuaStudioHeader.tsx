import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Maximize2,
  Minimize2,
  ChevronDown,
  Sparkles,
  Cpu,
  PenTool,
  Terminal,
  FlaskConical,
  Sprout,
  Zap,
  Mountain,
  BookOpenCheck,
  Check,
  Sun,
  Moon,
  Search,
  Calculator,
} from "lucide-react";
import {
  DISCIPLINE_CATALOG,
  EDUCATION_LEVELS,
  type DisciplineId,
  type EducationLevel,
  type DisciplineDefinition,
} from "@/lib/adesua-studio/adesuaStudioData";

export type ConsoleModuleId =
  | "hardware"
  | "canvas"
  | "coding"
  | "science"
  | "agriculture"
  | "electrician"
  | "geography"
  | "history"
  | "universal";

interface AdesuaStudioHeaderProps {
  activeModuleId: ConsoleModuleId;
  onSelectModule: (mode: ConsoleModuleId) => void;
  activeDisciplineId: DisciplineId;
  onSelectDiscipline: (id: DisciplineId) => void;
  activeLevel: EducationLevel;
  onSelectLevel: (lvl: EducationLevel) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isLightMode?: boolean;
  onToggleLightMode?: () => void;
  availableDisciplines?: DisciplineDefinition[];
  onCustomDisciplineCreate?: (title: string) => void;
}

const MODULE_TABS: { id: ConsoleModuleId; label: string; icon: any }[] = [
  { id: "hardware", label: "HARDWARE RIG", icon: Cpu },
  { id: "canvas", label: "MATH & DRAWING", icon: PenTool },
  { id: "coding", label: "CODE TERMINAL", icon: Terminal },
  { id: "science", label: "SCIENCE LAB", icon: FlaskConical },
  { id: "agriculture", label: "AGRICULTURE", icon: Sprout },
  { id: "electrician", label: "ELECTRICIAN", icon: Zap },
  { id: "geography", label: "GEOGRAPHY", icon: Mountain },
  { id: "history", label: "HISTORY", icon: BookOpenCheck },
  { id: "universal", label: "UNIVERSAL LAB", icon: Sparkles },
];

export const AdesuaStudioHeader: React.FC<AdesuaStudioHeaderProps> = ({
  activeModuleId,
  onSelectModule,
  activeDisciplineId,
  onSelectDiscipline,
  activeLevel,
  onSelectLevel,
  isFullscreen,
  onToggleFullscreen,
  isLightMode = false,
  onToggleLightMode,
  availableDisciplines = DISCIPLINE_CATALOG,
  onCustomDisciplineCreate,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const activeDiscipline =
    availableDisciplines.find((d) => d.id === activeDisciplineId) ||
    DISCIPLINE_CATALOG[0];

  return (
    <header
      className={`border-b transition-colors px-4 py-2.5 flex items-center justify-between gap-3 shrink-0 ${
        isLightMode
          ? "bg-white border-slate-200 text-slate-900"
          : "bg-[#0B0D14] border-stone-800/80 text-stone-100"
      }`}
    >
      {/* 1. Left Branding: Practical Studio and Formula System */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 via-indigo-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-purple-900/20">
          <Sparkles className="w-4 h-4 text-teal-200" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xs sm:text-sm font-extrabold tracking-wider uppercase text-white font-mono">
              Practical Studio and Formula System
            </h1>
          </div>
          <p className="text-[10px] font-mono tracking-tight text-stone-400">
            PRACTICAL WORKSPACE &amp; FORMULA SYSTEM · MULTI-DISCIPLINARY LAB
          </p>
        </div>
      </div>

      {/* 2. Middle Navigation: Horizontal Module Tabs (Aerial Control layout) */}
      <nav className="hidden lg:flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 max-w-[50vw]">
        {MODULE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeModuleId;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectModule(tab.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono tracking-wider uppercase font-semibold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                isActive
                  ? "bg-teal-950/60 text-teal-300 border border-teal-500/40 shadow-xs shadow-teal-900/30 font-bold"
                  : isLightMode
                  ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  : "text-stone-400 hover:text-stone-200 hover:bg-stone-900/80"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? "text-teal-400" : "text-stone-400"}`} />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 3. Right Controls: Subject Selector, Tier Selector, Theme, Fullscreen Icon */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Module Selector for smaller screens */}
        <div className="lg:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className={`h-8 px-2.5 text-xs font-semibold rounded-lg border ${
                  isLightMode
                    ? "bg-slate-100 border-slate-300 text-slate-800"
                    : "bg-[#0E121A] border-stone-800 text-stone-200 hover:bg-stone-800"
                }`}
              >
                <span className="font-mono uppercase text-[11px]">
                  {MODULE_TABS.find((m) => m.id === activeModuleId)?.label || "MODULES"}
                </span>
                <ChevronDown className="w-3 h-3 ml-1 text-stone-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 bg-stone-950 border-stone-800 text-stone-200">
              <DropdownMenuLabel className="text-[10px] font-mono text-stone-400 uppercase">
                Console Workstations
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-stone-800" />
              {MODULE_TABS.map((tab) => {
                const Icon = tab.icon;
                const isSelected = tab.id === activeModuleId;
                return (
                  <DropdownMenuItem
                    key={tab.id}
                    onClick={() => onSelectModule(tab.id)}
                    className="text-xs cursor-pointer flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5 text-teal-400" />
                      <span>{tab.label}</span>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-teal-400 ml-2" />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Compact Subject / Discipline Selector (Default: Auto-detect) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={`h-8 px-2.5 text-xs rounded-lg border flex items-center gap-1.5 ${
                isLightMode
                  ? "bg-slate-100 border-slate-300 text-slate-800"
                  : "bg-[#0E121A] border-stone-800 text-stone-200 hover:bg-stone-800"
              }`}
            >
              <span className="text-[10px] font-mono text-teal-400 uppercase font-bold">Auto:</span>
              <span className="max-w-[110px] truncate font-medium text-[11px]">
                {activeDiscipline.name.split("&")[0].trim()}
              </span>
              <ChevronDown className="w-3 h-3 text-stone-400 ml-0.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-72 bg-stone-950 border-stone-800 text-stone-200 max-h-80 overflow-y-auto">
            <DropdownMenuLabel className="text-[10px] font-mono text-stone-400 uppercase">
              Select or Auto-Recognise Subject
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-stone-800" />
            {availableDisciplines.map((d) => (
              <DropdownMenuItem
                key={d.id}
                onClick={() => onSelectDiscipline(d.id)}
                className="text-xs cursor-pointer flex items-center justify-between py-1.5"
              >
                <div>
                  <div className="font-semibold text-white">{d.name}</div>
                  <div className="text-[10px] text-stone-400">{d.category}</div>
                </div>
                {d.id === activeDisciplineId && (
                  <Check className="w-3.5 h-3.5 text-teal-400 ml-2 shrink-0" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Education Tier Selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={`h-8 px-2 text-xs rounded-lg border font-mono font-semibold ${
                isLightMode
                  ? "bg-slate-100 border-slate-300 text-slate-800"
                  : "bg-[#0E121A] border-stone-800 text-amber-300 hover:bg-stone-800"
              }`}
            >
              <span className="text-[11px]">{activeLevel}</span>
              <ChevronDown className="w-3 h-3 text-stone-400 ml-1" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56 bg-stone-950 border-stone-800 text-stone-200">
            <DropdownMenuLabel className="text-[10px] font-mono text-stone-400 uppercase">
              Education Level
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-stone-800" />
            {EDUCATION_LEVELS.map((lvl) => (
              <DropdownMenuItem
                key={lvl.id}
                onClick={() => onSelectLevel(lvl.id)}
                className="text-xs cursor-pointer flex items-center justify-between py-1.5"
              >
                <div>
                  <div className="font-semibold text-white">{lvl.label}</div>
                  <div className="text-[10px] text-stone-400">{lvl.desc}</div>
                </div>
                {lvl.id === activeLevel && <Check className="w-3.5 h-3.5 text-amber-400 ml-2" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Direct Link to Formula System */}
        <a
          href="/formulas"
          title="Switch to Formula System"
          className={`h-8 px-2.5 rounded-lg border text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors ${
            isLightMode
              ? "bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100"
              : "bg-purple-950/40 border-purple-500/30 text-purple-300 hover:bg-purple-900/40"
          }`}
        >
          <Calculator className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden sm:inline">Formula System</span>
        </a>

        {/* Theme Toggle Button */}
        {onToggleLightMode && (
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleLightMode}
            title={isLightMode ? "Switch to Dark Studio Mode" : "Switch to Light Classroom Mode"}
            className={`h-8 w-8 p-0 rounded-lg border ${
              isLightMode
                ? "bg-slate-100 border-slate-300 text-slate-800"
                : "bg-[#0E121A] border-stone-800 text-amber-400 hover:bg-stone-800"
            }`}
          >
            {isLightMode ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </Button>
        )}

        {/* Small Icon-Based Fullscreen Control (Aerial Control layout) */}
        <Button
          variant="outline"
          size="sm"
          onClick={onToggleFullscreen}
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Practical Console"}
          className={`h-8 w-8 p-0 rounded-lg border transition-all ${
            isFullscreen
              ? "bg-teal-500/20 border-teal-500/50 text-teal-300"
              : isLightMode
              ? "bg-slate-100 border-slate-300 text-slate-800"
              : "bg-[#0E121A] border-stone-800 text-stone-300 hover:text-white hover:bg-stone-800"
          }`}
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5 text-teal-400" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5 text-stone-300" />
          )}
        </Button>
      </div>
    </header>
  );
};

export default AdesuaStudioHeader;
