import React, { useState, useEffect, useRef } from "react";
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
  Sliders,
  Compass,
  Lightbulb,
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

export const AdesuaStudio: React.FC = () => {
  const [disciplinesList, setDisciplinesList] = useState<DisciplineDefinition[]>(DISCIPLINE_CATALOG);
  const [selectedDisciplineId, setSelectedDisciplineId] = useState<DisciplineId>("ict");
  const [selectedLevel, setSelectedLevel] = useState<EducationLevel>("JHS");
  const [activeStudioMode, setActiveStudioMode] = useState<UnifiedStudioMode>("hardware");
  const [isFullscreen, setIsFullscreen] = useState(false);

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
        className={`transition-all duration-200 ${
          isFullscreen
            ? "fixed inset-0 z-[99999] bg-[#090b10] p-4 md:p-6 overflow-y-auto w-screen h-screen"
            : "space-y-6"
        }`}
      >
        {/* Fullscreen Floating Exit Pill */}
        {isFullscreen && (
          <div className="fixed top-3 right-4 z-[100000] flex items-center gap-2">
            <button
              onClick={handleToggleFullscreen}
              className="px-3 py-1.5 rounded-full bg-stone-900/90 hover:bg-stone-800 border border-stone-700 text-stone-200 text-xs font-semibold flex items-center gap-1.5 shadow-2xl backdrop-blur-md"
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

        {/* Master Unified Workstation Mode Switcher (All in One Console) */}
        <div className="bg-stone-900/90 border border-stone-800 rounded-2xl p-2.5 shadow-xl backdrop-blur-md flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-stone-400 uppercase tracking-wider px-2 shrink-0 font-bold">
              Console Workstation:
            </span>

            <button
              onClick={() => setActiveStudioMode("hardware")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                activeStudioMode === "hardware"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-900/40"
                  : "bg-stone-950/60 text-stone-300 hover:text-white hover:bg-stone-800 border border-stone-800"
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              Hardware Drag & Drop Assembly
            </button>

            <button
              onClick={() => setActiveStudioMode("canvas")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                activeStudioMode === "canvas"
                  ? "bg-cyan-600 text-white shadow-md shadow-cyan-900/40"
                  : "bg-stone-950/60 text-stone-300 hover:text-white hover:bg-stone-800 border border-stone-800"
              }`}
            >
              <PenTool className="w-3.5 h-3.5 text-cyan-400" />
              Freehand Touch/Pen Math Canvas
            </button>

            <button
              onClick={() => setActiveStudioMode("coding")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                activeStudioMode === "coding"
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/40"
                  : "bg-stone-950/60 text-stone-300 hover:text-white hover:bg-stone-800 border border-stone-800"
              }`}
            >
              <TerminalIcon className="w-3.5 h-3.5 text-emerald-400" />
              Live Code & Interactive Terminal
            </button>

            <button
              onClick={() => setActiveStudioMode("agriculture")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                activeStudioMode === "agriculture"
                  ? "bg-green-600 text-white shadow-md shadow-green-900/40"
                  : "bg-stone-950/60 text-stone-300 hover:text-white hover:bg-stone-800 border border-stone-800"
              }`}
            >
              <Sprout className="w-3.5 h-3.5 text-green-400" />
              Precision Telemetry & Agronomy
            </button>

            <button
              onClick={() => setActiveStudioMode("science")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                activeStudioMode === "science"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-900/40"
                  : "bg-stone-950/60 text-stone-300 hover:text-white hover:bg-stone-800 border border-stone-800"
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5 text-blue-400" />
              Virtual Science & Chemistry Bench
            </button>

            <button
              onClick={() => setActiveStudioMode("electrician")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                activeStudioMode === "electrician"
                  ? "bg-amber-600 text-white shadow-md shadow-amber-900/40"
                  : "bg-stone-950/60 text-stone-300 hover:text-white hover:bg-stone-800 border border-stone-800"
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Electrical Trades Workbench
            </button>

            <button
              onClick={() => setActiveStudioMode("universal")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                activeStudioMode === "universal"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-900/40"
                  : "bg-stone-950/60 text-stone-300 hover:text-white hover:bg-stone-800 border border-stone-800"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              Dynamic AI Studio
            </button>
          </div>
        </div>

        {/* Master Interactive Workspace Canvas */}
        <main className="w-full">
          {renderActiveWorkspace()}
        </main>

        {/* Unified Practical Console Footer */}
        <footer className="pt-6 border-t border-stone-800 text-xs text-stone-400 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>
              <strong className="text-white">Adesua Universal Practical Console</strong> — Tier: {activeLevelObj.label} ({activeLevelObj.desc})
            </span>
          </div>
          <div className="flex items-center gap-4 text-stone-400">
            <span className="flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-stone-400" /> Discipline: {activeDiscipline.name}
            </span>
            <span className="flex items-center gap-1">
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" /> All-in-One Practical Intelligent Workstation
            </span>
          </div>
        </footer>
      </div>
    </UserLayout>
  );
};

export default AdesuaStudio;
