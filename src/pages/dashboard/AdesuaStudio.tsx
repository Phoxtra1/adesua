import React, { useState, useEffect } from "react";
import { UserLayout } from "./UserLayout";
import { AdesuaStudioHeader } from "@/components/adesua-studio/AdesuaStudioHeader";
import {
  DISCIPLINE_CATALOG,
  EDUCATION_LEVELS,
  DisciplineId,
  EducationLevel,
  DisciplineDefinition,
  createDynamicDiscipline,
} from "@/lib/adesua-studio/adesuaStudioData";
import { HardwareAssemblyWorkbench } from "@/components/adesua-studio/unified/HardwareAssemblyWorkbench";
import { MathDrawingCanvas } from "@/components/adesua-studio/unified/MathDrawingCanvas";
import { CodingTerminalStudio } from "@/components/adesua-studio/unified/CodingTerminalStudio";
import { AgricultureConsoleStudio } from "@/components/adesua-studio/studios/AgricultureConsoleStudio";
import { ScienceLabStudio } from "@/components/adesua-studio/studios/ScienceLabStudio";
import { ElectricianTradeStudio } from "@/components/adesua-studio/studios/ElectricianTradeStudio";
import { GeographyContourStudio } from "@/components/adesua-studio/studios/GeographyContourStudio";
import { HistoryTheoryStudio } from "@/components/adesua-studio/studios/HistoryTheoryStudio";
import { UniversalDynamicStudio } from "@/components/adesua-studio/studios/UniversalDynamicStudio";
import { DipaPracticalProblemBar } from "@/components/adesua-studio/unified/DipaPracticalProblemBar";
import { StudioGuidebookModal } from "@/components/adesua-studio/unified/StudioGuidebookModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  Cpu,
  PenTool,
  Terminal as TerminalIcon,
  Sprout,
  FlaskConical,
  Zap,
  Mountain,
  BookOpenCheck,
  Sparkles,
  Maximize2,
  Minimize2,
  ChevronDown,
  BookOpen,
  Sun,
  Moon,
  Printer,
  Compass,
  Lightbulb,
  Check,
} from "lucide-react";
import { toast } from "sonner";

type UnifiedStudioMode =
  | "hardware"
  | "canvas"
  | "coding"
  | "agriculture"
  | "science"
  | "electrician"
  | "geography"
  | "history"
  | "universal";

const WORKSTATION_OPTIONS: {
  id: UnifiedStudioMode;
  name: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}[] = [
  {
    id: "hardware",
    name: "Hardware Assembly Workbench",
    tagline: "Component Drag & Drop, Diagnostics & Complete Rig View",
    icon: Cpu,
    color: "#6366f1",
  },
  {
    id: "canvas",
    name: "Math & Freehand Touch Canvas",
    tagline: "Cartesian Grid, Stylus Pen, Ruler, Geometry & Formula Evaluator",
    icon: PenTool,
    color: "#06b6d4",
  },
  {
    id: "coding",
    name: "Live Code Editor & Terminal",
    tagline: "Multi-Language REPL (JS, Python, TS, HTML, SQL, C++)",
    icon: TerminalIcon,
    color: "#10b981",
  },
  {
    id: "agriculture",
    name: "Agronomy & Precision Telemetry",
    tagline: "Sensors, Soil Chemistry, Irrigation & Climate Analytics",
    icon: Sprout,
    color: "#22c55e",
  },
  {
    id: "science",
    name: "Virtual Science & Chemistry Bench",
    tagline: "Titrations, Spectrometry & Molecular Balances",
    icon: FlaskConical,
    color: "#3b82f6",
  },
  {
    id: "electrician",
    name: "Electrical Trades Workbench",
    tagline: "Circuits, Multimeter Testing & Relay Schematics",
    icon: Zap,
    color: "#f59e0b",
  },
  {
    id: "geography",
    name: "Topography & Contour Studio",
    tagline: "Elevation Maps, Relief Grids & Vector Bearing Analysis",
    icon: Mountain,
    color: "#14b8a6",
  },
  {
    id: "history",
    name: "Archaeology & Theory Studio",
    tagline: "Excavation Stratigraphy, Carbon Dating & Historiography",
    icon: BookOpenCheck,
    color: "#8b5cf6",
  },
  {
    id: "universal",
    name: "Universal Dynamic AI Studio",
    tagline: "Synthesized Workbenches for Any Specialized Discipline",
    icon: Sparkles,
    color: "#ec4899",
  },
];

export const AdesuaStudio: React.FC = () => {
  const [disciplinesList, setDisciplinesList] = useState<DisciplineDefinition[]>(DISCIPLINE_CATALOG);
  const [selectedDisciplineId, setSelectedDisciplineId] = useState<DisciplineId>("ict");
  const [selectedLevel, setSelectedLevel] = useState<EducationLevel>("JHS");
  const [activeStudioMode, setActiveStudioMode] = useState<UnifiedStudioMode>("hardware");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLightMode, setIsLightMode] = useState(false);
  const [isGuidebookOpen, setIsGuidebookOpen] = useState(false);

  // Sync studio mode automatically when discipline changes
  useEffect(() => {
    const id = selectedDisciplineId.toLowerCase();
    if (id.includes("code") || id.includes("program") || id.includes("soft") || id.includes("python") || id.includes("java")) {
      setActiveStudioMode("coding");
    } else if (id.includes("math") || id.includes("geomet") || id.includes("draw") || id.includes("art")) {
      setActiveStudioMode("canvas");
    } else if (id.includes("ict") || id.includes("hard") || id.includes("assembl") || id.includes("pc")) {
      setActiveStudioMode("hardware");
    } else if (id.includes("agri") || id.includes("farm") || id.includes("crop")) {
      setActiveStudioMode("agriculture");
    } else if (id.includes("sci") || id.includes("chem") || id.includes("bio") || id.includes("phys")) {
      setActiveStudioMode("science");
    } else if (id.includes("electr") || id.includes("trade") || id.includes("wire")) {
      setActiveStudioMode("electrician");
    } else if (id.includes("geo") || id.includes("map") || id.includes("contour")) {
      setActiveStudioMode("geography");
    } else if (id.includes("hist") || id.includes("theory")) {
      setActiveStudioMode("history");
    } else {
      setActiveStudioMode("universal");
    }
  }, [selectedDisciplineId]);

  // Non-blinking robust fullscreen listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        setIsFullscreen(true);
      });
    } else {
      document.exitFullscreen?.().catch(() => {
        setIsFullscreen(false);
      });
    }
  };

  const handleCreateCustomDiscipline = (rawTitle: string) => {
    const newDiscipline = createDynamicDiscipline(rawTitle, selectedLevel);
    setDisciplinesList((prev) => {
      const exists = prev.find((d) => d.id === newDiscipline.id);
      if (exists) return prev;
      return [newDiscipline, ...prev];
    });
    setSelectedDisciplineId(newDiscipline.id);
    toast.success(`Universal Studio configured for ${newDiscipline.name}!`);
  };

  const activeDiscipline =
    disciplinesList.find((d) => d.id === selectedDisciplineId) || disciplinesList[0];

  const activeScenario =
    activeDiscipline.scenarios.find((s) => s.level === selectedLevel) ||
    activeDiscipline.scenarios[0];

  const activeLevelObj =
    EDUCATION_LEVELS.find((l) => l.id === selectedLevel) || EDUCATION_LEVELS[0];

  const currentWorkstation =
    WORKSTATION_OPTIONS.find((w) => w.id === activeStudioMode) || WORKSTATION_OPTIONS[0];
  const CurrentIcon = currentWorkstation.icon;

  const renderActiveWorkspace = () => {
    switch (activeStudioMode) {
      case "hardware":
        return <HardwareAssemblyWorkbench />;
      case "canvas":
        return <MathDrawingCanvas level={selectedLevel} />;
      case "coding":
        return <CodingTerminalStudio />;
      case "agriculture":
        return <AgricultureConsoleStudio scenario={activeScenario} />;
      case "science":
        return <ScienceLabStudio scenario={activeScenario} />;
      case "electrician":
        return <ElectricianTradeStudio scenario={activeScenario} />;
      case "geography":
        return <GeographyContourStudio scenario={activeScenario} />;
      case "history":
        return <HistoryTheoryStudio scenario={activeScenario} />;
      case "universal":
      default:
        return (
          <UniversalDynamicStudio
            discipline={activeDiscipline}
            scenario={activeScenario}
            level={selectedLevel}
          />
        );
    }
  };

  return (
    <UserLayout activeKey="adesua-studio">
      <div
        className={`transition-colors duration-200 ${
          isLightMode
            ? "bg-slate-50 text-slate-900"
            : "text-stone-100"
        } ${
          isFullscreen
            ? "fixed inset-0 z-[99999] bg-[#090b10] p-4 md:p-6 overflow-y-auto w-screen h-screen"
            : "space-y-5"
        }`}
      >
        {/* Fullscreen Floating Exit Pill */}
        {isFullscreen && (
          <div className="fixed top-3 right-4 z-[100000] flex items-center gap-2">
            <button
              onClick={handleToggleFullscreen}
              className="px-3.5 py-1.5 rounded-full bg-stone-900/95 hover:bg-stone-800 border border-stone-700/80 text-stone-200 text-xs font-semibold flex items-center gap-1.5 shadow-2xl backdrop-blur-md"
            >
              <Minimize2 className="w-3.5 h-3.5 text-emerald-400" />
              Exit Fullscreen <kbd className="text-[10px] bg-stone-800 px-1 rounded text-stone-400">Esc</kbd>
            </button>
          </div>
        )}

        {/* Universal Studio Header */}
        <AdesuaStudioHeader
          activeDisciplineId={selectedDisciplineId}
          activeLevel={selectedLevel}
          onSelectDiscipline={setSelectedDisciplineId}
          onSelectLevel={setSelectedLevel}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onCustomDisciplineCreate={handleCreateCustomDiscipline}
          availableDisciplines={disciplinesList}
        />

        {/* Dipa AI Assignment & Problem Input Bar (Homework, Bearing, PC Assembly, Stratigraphy) */}
        <DipaPracticalProblemBar
          currentStage={selectedLevel}
          onAutoSwitchMode={(disciplineId, mode) => {
            setSelectedDisciplineId(disciplineId);
            setActiveStudioMode(mode as UnifiedStudioMode);
          }}
          isLightMode={isLightMode}
        />

        {/* Master Workstation Console Control Bar (Clean Dropdowns, No Harsh White Dividers) */}
        <div
          className={`rounded-2xl p-3 shadow-lg flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 border transition-colors ${
            isLightMode
              ? "bg-white border-slate-200/90 text-slate-900"
              : "bg-[#0d0e17] border-white/5 text-stone-200"
          }`}
        >
          {/* Workstation Dropdown Selector */}
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded ${
                isLightMode ? "text-slate-500 bg-slate-100" : "text-stone-400 bg-stone-900/80"
              }`}
            >
              Console Workstation
            </span>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={`h-9 text-xs font-semibold rounded-xl flex items-center gap-2 border ${
                    isLightMode
                      ? "bg-slate-100/80 border-slate-300 text-slate-800 hover:bg-slate-200"
                      : "bg-stone-900/90 border-stone-800 text-stone-100 hover:bg-stone-800"
                  }`}
                >
                  <CurrentIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="font-semibold">{currentWorkstation.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-400 ml-1 shrink-0" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className={`w-80 p-1.5 shadow-2xl rounded-xl border ${
                  isLightMode
                    ? "bg-white border-slate-200 text-slate-900"
                    : "bg-stone-950 border-stone-800 text-stone-100"
                }`}
              >
                <DropdownMenuLabel className="text-[10px] font-mono uppercase tracking-wider text-stone-400">
                  Switch Practical Studio Workstation
                </DropdownMenuLabel>
                <DropdownMenuSeparator className={isLightMode ? "bg-slate-200" : "bg-stone-800"} />
                {WORKSTATION_OPTIONS.map((ws) => {
                  const Icon = ws.icon;
                  const isSelected = ws.id === activeStudioMode;
                  return (
                    <DropdownMenuItem
                      key={ws.id}
                      onClick={() => setActiveStudioMode(ws.id)}
                      className={`cursor-pointer rounded-lg px-2.5 py-2 text-xs flex items-center justify-between transition-colors ${
                        isSelected
                          ? isLightMode
                            ? "bg-emerald-50 text-emerald-900 font-semibold"
                            : "bg-emerald-950/60 text-emerald-300 font-semibold"
                          : isLightMode
                          ? "hover:bg-slate-100"
                          : "hover:bg-stone-900"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <div
                          className="p-1.5 rounded-md shrink-0"
                          style={{ backgroundColor: `${ws.color}20` }}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="truncate">
                          <div className="truncate font-medium">{ws.name}</div>
                          <div className="text-[10px] text-stone-400 truncate">{ws.tagline}</div>
                        </div>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 ml-2 shrink-0" />}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Quick-Access Pills */}
            <div className="hidden lg:flex items-center gap-1.5 ml-2">
              {[
                { id: "hardware", label: "🖥️ Hardware Rig", icon: Cpu },
                { id: "canvas", label: "📐 Math / Drawing", icon: PenTool },
                { id: "coding", label: "💻 Code Terminal", icon: TerminalIcon },
                { id: "universal", label: "✨ Dynamic AI", icon: Sparkles },
              ].map((pill) => (
                <button
                  key={pill.id}
                  onClick={() => setActiveStudioMode(pill.id as UnifiedStudioMode)}
                  className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-all ${
                    activeStudioMode === pill.id
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : isLightMode
                      ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                      : "text-stone-400 hover:text-stone-200 hover:bg-stone-900"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Right Action Tools: Studio Guidebook, Theme Switcher & Print Worksheet */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Studio Guidebook & Component Manual Modal Trigger */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsGuidebookOpen(true)}
              className={`h-9 px-3 text-xs font-semibold rounded-xl flex items-center gap-1.5 border transition-all ${
                isLightMode
                  ? "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
                  : "bg-indigo-950/60 border-indigo-800/80 text-indigo-300 hover:bg-indigo-900"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
              <span>Studio Guidebook</span>
            </Button>

            {/* Light / Classroom Printable Theme Toggle */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const next = !isLightMode;
                setIsLightMode(next);
                toast.info(
                  next
                    ? "Classroom Light Mode enabled — optimized for printing & reading"
                    : "Dark Studio Mode enabled"
                );
              }}
              title={isLightMode ? "Switch to Dark Studio Mode" : "Switch to Light Mode for Worksheet Printing"}
              className={`h-9 px-2.5 text-xs font-semibold rounded-xl flex items-center gap-1.5 border ${
                isLightMode
                  ? "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
                  : "bg-stone-900/90 border-stone-800 text-stone-300 hover:bg-stone-800"
              }`}
            >
              {isLightMode ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-amber-600" />
                  <span className="hidden sm:inline">Dark Mode</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light Mode</span>
                </>
              )}
            </Button>

            {/* Print / Export Worksheet */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              title="Print or Export Practical Assignment Worksheet"
              className={`h-9 px-2.5 text-xs font-semibold rounded-xl flex items-center gap-1.5 border ${
                isLightMode
                  ? "bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200"
                  : "bg-stone-900/90 border-stone-800 text-stone-300 hover:bg-stone-800"
              }`}
            >
              <Printer className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Print</span>
            </Button>
          </div>
        </div>

        {/* Master Interactive Workspace Canvas */}
        <main className="w-full">
          {renderActiveWorkspace()}
        </main>

        {/* Unified Practical Console Footer */}
        <footer
          className={`pt-5 pb-2 text-xs flex flex-col sm:flex-row items-center justify-between gap-3 border-t transition-colors ${
            isLightMode
              ? "border-slate-200 text-slate-500"
              : "border-stone-800/60 text-stone-400"
          }`}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>
              <strong className={isLightMode ? "text-slate-900" : "text-white"}>
                Adesua Universal Practical Console
              </strong>{" "}
              — Tier: {activeLevelObj.label} ({activeLevelObj.desc})
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-stone-400" /> Discipline: {activeDiscipline.name}
            </span>
            <span className="flex items-center gap-1">
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" /> All-in-One Universal Intelligence
            </span>
          </div>
        </footer>

        {/* Studio Guidebook & Component Manual Dialog */}
        <StudioGuidebookModal
          open={isGuidebookOpen}
          onOpenChange={setIsGuidebookOpen}
        />
      </div>
    </UserLayout>
  );
};

export default AdesuaStudio;

