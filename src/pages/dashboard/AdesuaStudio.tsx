import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { UserLayout } from "./UserLayout";
import { AdesuaStudioHeader, ConsoleModuleId } from "@/components/adesua-studio/AdesuaStudioHeader";
import { UniversalCommandBar } from "@/components/adesua-studio/unified/UniversalCommandBar";
import { UniversalPracticalWorkspace } from "@/components/adesua-studio/unified/UniversalPracticalWorkspace";
import {
  DISCIPLINE_CATALOG,
  EDUCATION_LEVELS,
  DisciplineId,
  EducationLevel,
  DisciplineDefinition,
  createDynamicDiscipline,
} from "@/lib/adesua-studio/adesuaStudioData";
import {
  solvePracticalTaskWithDipa,
  DipaPracticalSolution,
  InteractivePartItem,
} from "@/lib/adesua-studio/dipaPracticalEngine";
import { StudioGuidebookModal } from "@/components/adesua-studio/unified/StudioGuidebookModal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Sparkles,
  Layers,
  Wrench,
  CheckCircle2,
  AlertCircle,
  Activity,
  Sliders,
  Check,
  Compass,
  ArrowRight,
  ShieldCheck,
  Eye,
  Info,
  Move,
  GripVertical,
  Plus,
} from "lucide-react";
import { toast } from "sonner";

export const AdesuaStudio: React.FC = () => {
  const [disciplinesList, setDisciplinesList] = useState<DisciplineDefinition[]>(DISCIPLINE_CATALOG);
  const [selectedDisciplineId, setSelectedDisciplineId] = useState<DisciplineId>("ict");
  const [selectedLevel, setSelectedLevel] = useState<EducationLevel>("JHS");
  const [activeModuleId, setActiveModuleId] = useState<ConsoleModuleId>("hardware");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLightMode, setIsLightMode] = useState(false);
  const [isGuidebookOpen, setIsGuidebookOpen] = useState(false);
  const [isLoadingPractical, setIsLoadingPractical] = useState(false);

  // Collapsible panels (Aerial Control layout)
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);

  // Active solution & selected component part
  const [solution, setSolution] = useState<DipaPracticalSolution | null>(null);
  const [selectedPart, setSelectedPart] = useState<InteractivePartItem | null>(null);

  const [searchParams] = useSearchParams();
  const urlModule = searchParams.get("module") as ConsoleModuleId | null;
  const urlPrompt = searchParams.get("prompt");

  // Initialize practical from URL query or fallback to default
  useEffect(() => {
    let mounted = true;
    const initialPrompt = urlPrompt || "Draw and calculate a bearing of 054°, including the back bearing.";
    solvePracticalTaskWithDipa(initialPrompt, selectedLevel)
      .then((sol) => {
        if (mounted) {
          setSolution(sol);
          if (urlModule) {
            setActiveModuleId(urlModule);
          } else {
            setActiveModuleId(sol.targetMode as ConsoleModuleId);
          }
          if (urlModule === "coding") {
            setSelectedDisciplineId("ict");
          } else {
            setSelectedDisciplineId(sol.matchedDiscipline);
          }
        }
      })
      .catch((err) => console.error(err));
    return () => {
      mounted = false;
    };
  }, [urlPrompt, urlModule]);

  // Sync fullscreen state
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

  // Execute universal practical query from user
  const handleExecutePractical = async (queryText: string, attachedImage?: string) => {
    setIsLoadingPractical(true);
    try {
      const res = await solvePracticalTaskWithDipa(queryText, selectedLevel, attachedImage);
      setSolution(res);
      setSelectedDisciplineId(res.matchedDiscipline);
      setActiveModuleId(res.targetMode as ConsoleModuleId);
      // Generated-scene activities should start with an empty selection so the
      // learner chooses a label/component intentionally before placing it.
      setSelectedPart(res.taskType === "generated_scene" ? null : res.parts?.[0] || null);
      if (res.scene?.generationNotice) {
        toast.warning("A basic planning canvas is shown, but Dipa did not return a task-specific model. Check the AI connection and try again.");
      } else {
        toast.success(`Practical synthesized: ${res.summary}`);
      }
    } catch (err) {
      console.error(err);
      toast.error("Unable to synthesize practical task. Please check your request.");
    } finally {
      setIsLoadingPractical(false);
    }
  };

  // Switch module from header tabs
  const handleSelectModule = async (moduleId: ConsoleModuleId) => {
    setActiveModuleId(moduleId);
    // Find representative prompt for this module to update central practical
    let moduleQuery = "";
    switch (moduleId) {
      case "hardware":
        moduleQuery = "Assemble a desktop computer from individual components.";
        break;
      case "canvas":
        moduleQuery = "Draw and calculate a bearing of 054°, including the back bearing.";
        break;
      case "coding":
        moduleQuery = "Write a Python script in terminal to compute roots.";
        break;
      case "science":
        moduleQuery = "Construct a labelled chemistry titration apparatus.";
        break;
      case "agriculture":
        moduleQuery = "Calibrate soil moisture telemetry and drip irrigation.";
        break;
      case "electrician":
        moduleQuery = "Wire a two-way staircase corridor switch circuit.";
        break;
      case "geography":
        moduleQuery = "Draw and label a geography diagram with contour lines.";
        break;
      case "history":
        moduleQuery = "Compare historical archaeological findings and identify their differences.";
        break;
      case "universal":
      default:
        moduleQuery = "Create a building site plan with statutory setbacks.";
        break;
    }

    if (moduleQuery) {
      setIsLoadingPractical(true);
      try {
        const res = await solvePracticalTaskWithDipa(moduleQuery, selectedLevel);
        setSolution(res);
        setSelectedDisciplineId(res.matchedDiscipline);
        setSelectedPart(res.taskType === "generated_scene" ? null : res.parts?.[0] || null);
      } finally {
        setIsLoadingPractical(false);
      }
    }
  };

  const activeDiscipline =
    disciplinesList.find((d) => d.id === selectedDisciplineId) || disciplinesList[0];

  return (
    <UserLayout activeKey="adesua-studio">
      <div
        className={`transition-colors duration-200 select-none ${
          isLightMode ? "text-slate-900" : "text-stone-100"
        } ${
          isFullscreen
            ? "fixed inset-0 z-[99999] bg-[#07090E] w-screen h-screen flex flex-col overflow-hidden"
            : "flex flex-col h-[calc(100vh-5.5rem)] min-h-[680px] bg-[#07090E] rounded-2xl border border-stone-800/80 shadow-2xl overflow-hidden"
        }`}
      >
        {/* 1. Aerial Control Header & Navigation */}
        <AdesuaStudioHeader
          activeModuleId={activeModuleId}
          onSelectModule={handleSelectModule}
          activeDisciplineId={selectedDisciplineId}
          onSelectDiscipline={setSelectedDisciplineId}
          activeLevel={selectedLevel}
          onSelectLevel={(lvl) => {
            setSelectedLevel(lvl);
            if (solution) {
              handleExecutePractical(solution.query);
            }
          }}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          isLightMode={isLightMode}
          onToggleLightMode={() => setIsLightMode(!isLightMode)}
          availableDisciplines={disciplinesList}
        />

        {/* 2. Compact Universal Practical Input Field (Replaces old Dipa AI section) */}
        <UniversalCommandBar
          onExecutePractical={handleExecutePractical}
          isLoading={isLoadingPractical}
          currentLevel={selectedLevel}
          currentDisciplineId={selectedDisciplineId}
          isLightMode={isLightMode}
        />

        {/* 3. Aerial Control 3-Panel Workspace: Left Tools/Inventory, Center Workspace, Right Properties */}
        <div className="flex-1 flex min-h-0 relative overflow-hidden">
          {/* A. LEFT CONTEXTUAL TOOLS & INVENTORY PANEL */}
          {isLeftPanelOpen && (
            <aside
              className={`shrink-0 w-64 md:w-72 border-r flex flex-col justify-between transition-all z-20 ${
                isLightMode
                  ? "bg-slate-50/90 border-slate-200 text-slate-900"
                  : "bg-[#090C12] border-stone-800/80 text-stone-200"
              }`}
            >
              {/* Left Panel Header */}
              <div className="h-10 border-b px-3 flex items-center justify-between border-inherit shrink-0">
                <div className="flex items-center gap-2">
                  <Wrench className="w-3.5 h-3.5 text-teal-400" />
                  <span className="text-xs font-mono font-bold uppercase tracking-wider">
                    Tools &amp; Inventory
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Badge
                    variant="outline"
                    className="text-[9px] font-mono font-bold text-teal-400 border-teal-500/30 bg-teal-950/40 px-1.5 py-0"
                  >
                    READY
                  </Badge>
                  <button
                    onClick={() => setIsLeftPanelOpen(false)}
                    title="Collapse tools panel"
                    className="text-stone-400 hover:text-white p-1 rounded hover:bg-stone-800"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Left Panel Content: Component Parts & Disassembly Tray */}
              <div className="flex-1 p-3 space-y-3 overflow-y-auto custom-scrollbar">
                {/* Parts Tray */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-400">
                      Components ({solution?.parts?.length || 0})
                    </span>
                    <span className="text-[9px] text-teal-400 font-mono font-semibold flex items-center gap-1">
                      <Move className="w-2.5 h-2.5" /> Drag &amp; Drop
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {solution?.parts && solution.parts.length > 0 ? (
                      solution.parts.map((part) => {
                        const isSelected = selectedPart?.id === part.id;
                        const isPlaced = part.currentSlotId !== null;
                        return (
                          <div
                            key={part.id}
                            draggable={true}
                            onDragStart={(e) => {
                              e.dataTransfer.setData("partId", part.id);
                              e.dataTransfer.setData("text/plain", part.id);
                              setSelectedPart(part);
                            }}
                            onClick={() => setSelectedPart(part)}
                            className={`p-2 rounded-xl border text-xs cursor-grab active:cursor-grabbing transition-all ${
                              isSelected
                                ? "bg-teal-950/50 border-teal-500/60 shadow-xs"
                                : isLightMode
                                ? "bg-white border-slate-200 hover:border-slate-300"
                                : "bg-[#0E121A] border-stone-800/80 hover:border-teal-500/50"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 truncate">
                                <GripVertical className="w-3 h-3 text-stone-500 shrink-0" />
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: part.color }}
                                />
                                <span className="font-semibold text-white truncate text-[11px]">
                                  {part.name}
                                </span>
                              </div>
                              <span
                                className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                                  isPlaced
                                    ? "bg-emerald-950/60 text-emerald-300 border border-emerald-500/30"
                                    : "bg-amber-950/60 text-amber-300 border border-amber-500/30"
                                }`}
                              >
                                {isPlaced ? "Placed" : "In Tray"}
                              </span>
                            </div>

                            {part.description && (
                              <p className="text-[10px] text-stone-400 mt-1 line-clamp-1">
                                {part.description}
                              </p>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <div className="p-3 text-center text-xs text-stone-500 italic">
                        No separate parts in this practical.
                      </div>
                    )}
                  </div>

                  {solution && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const newPart: InteractivePartItem = {
                          id: `custom-part-${Date.now()}`,
                          name: `Auxiliary Tool #${(solution.parts?.length || 0) + 1}`,
                          category: "Custom Tool",
                          color: "#06B6D4",
                          correctSlotId: `custom-slot-${Date.now()}`,
                          currentSlotId: null,
                          description: "User-defined draggable workbench component",
                        };
                        const updatedParts = [...(solution.parts || []), newPart];
                        setSolution({ ...solution, parts: updatedParts });
                        setSelectedPart(newPart);
                        toast.success("Added new draggable component to inventory tray!");
                      }}
                      className="w-full mt-2 h-7 text-[10px] rounded-lg border border-dashed border-stone-700 bg-stone-900/60 text-stone-300 hover:text-white hover:border-teal-400 flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5 text-teal-400" />
                      <span>+ Add Part / Tool</span>
                    </Button>
                  )}
                </div>

                {/* Selected Component Inspection Readout */}
                {selectedPart && (
                  <div
                    className={`p-2.5 rounded-xl border text-xs space-y-1.5 ${
                      isLightMode
                        ? "bg-white border-slate-200"
                        : "bg-[#0B0E14] border-stone-800"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase font-bold text-teal-400">
                        Part Inspector
                      </span>
                      <span className="text-[10px] font-mono text-stone-400">
                        {selectedPart.category || "Component"}
                      </span>
                    </div>
                    <div className="font-semibold text-white text-[11px]">{selectedPart.name}</div>
                    {selectedPart.description && (
                      <p className="text-[10px] text-stone-400 leading-relaxed">
                        {selectedPart.description}
                      </p>
                    )}
                    {selectedPart.value && (
                      <div className="text-[10px] font-mono text-amber-300">
                        Value / Angle: <strong>{selectedPart.value}</strong>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Left Panel Footer */}
              <div className="p-3 border-t border-inherit shrink-0 flex items-center justify-between text-[10px] font-mono text-stone-500">
                <span>STAGE: {selectedLevel}</span>
                <span className="text-teal-400 font-bold uppercase">DIAGNOSTIC OK</span>
              </div>
            </aside>
          )}

          {/* Left Panel Collapsed Indicator Pill */}
          {!isLeftPanelOpen && (
            <button
              onClick={() => setIsLeftPanelOpen(true)}
              title="Expand Tools & Inventory Panel"
              className="absolute left-2 top-2 z-30 p-1.5 rounded-lg bg-stone-900 border border-stone-700 text-stone-300 hover:text-white shadow-xl flex items-center gap-1 text-[10px] font-mono"
            >
              <ChevronRight className="w-3.5 h-3.5 text-teal-400" />
              <span>TOOLS</span>
            </button>
          )}

          {/* B. CENTRAL PRACTICAL WORKSPACE (Largest & Most Important Display) */}
          <main className="flex-1 min-w-0 flex flex-col bg-[#07090E] relative overflow-hidden">
            {solution ? (
              <UniversalPracticalWorkspace
                solution={solution}
                onPartsChange={(parts) => setSolution((current) => current ? { ...current, parts } : current)}
                selectedPartId={selectedPart?.id}
                onSelectPart={setSelectedPart}
                onExecutePrompt={handleExecutePractical}
                isLightMode={isLightMode}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <Sparkles className="w-10 h-10 text-teal-400 animate-pulse" />
                <h3 className="text-sm font-bold text-stone-200">
                  Ready to Synthesize Practical Learning Task
                </h3>
                <p className="text-xs text-stone-400 max-w-md leading-relaxed">
                  Enter any homework assignment, calculation, or vocational task in the universal practical input above.
                </p>
              </div>
            )}
          </main>

          {/* Right Panel Collapsed Indicator Pill */}
          {!isRightPanelOpen && (
            <button
              onClick={() => setIsRightPanelOpen(true)}
              title="Expand Properties & Telemetry Panel"
              className="absolute right-2 top-2 z-30 p-1.5 rounded-lg bg-stone-900 border border-stone-700 text-stone-300 hover:text-white shadow-xl flex items-center gap-1 text-[10px] font-mono"
            >
              <span>TELEMETRY</span>
              <ChevronLeft className="w-3.5 h-3.5 text-indigo-400" />
            </button>
          )}

          {/* C. RIGHT CONTEXTUAL PROPERTIES & TELEMETRY PANEL */}
          {isRightPanelOpen && (
            <aside
              className={`shrink-0 w-72 md:w-80 border-l flex flex-col justify-between transition-all z-20 ${
                isLightMode
                  ? "bg-slate-50/90 border-slate-200 text-slate-900"
                  : "bg-[#090C12] border-stone-800/80 text-stone-200"
              }`}
            >
              {/* Right Panel Header */}
              <div className="h-10 border-b px-3 flex items-center justify-between border-inherit shrink-0">
                <div className="flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="text-xs font-mono font-bold uppercase tracking-wider">
                    Properties &amp; Telemetry
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setIsGuidebookOpen(true)}
                    title="Open Studio Guidebook"
                    className="text-indigo-400 hover:text-indigo-300 p-1 rounded hover:bg-stone-800"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setIsRightPanelOpen(false)}
                    title="Collapse properties panel"
                    className="text-stone-400 hover:text-white p-1 rounded hover:bg-stone-800"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Right Panel Content */}
              <div className="flex-1 p-3 space-y-4 overflow-y-auto custom-scrollbar">
                {/* Practical Summary */}
                {solution && (
                  <div className="space-y-1 border-b border-stone-800/80 pb-3">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-teal-400 block">
                      Active Task:
                    </span>
                    <h3 className="text-xs font-bold text-white leading-snug">
                      {solution.summary}
                    </h3>
                    <p className="text-[10px] text-stone-400 leading-relaxed mt-1">
                      {solution.educationalStageNote}
                    </p>
                  </div>
                )}

                {/* Key Parameter Readouts (Aerial Control style grid) */}
                {solution?.labeledVisual?.keyParameters && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-400 block">
                      Live Telemetry &amp; Specs:
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {solution.labeledVisual.keyParameters.map((param, idx) => (
                        <div
                          key={idx}
                          className={`p-2 rounded-xl border text-left ${
                            isLightMode
                              ? "bg-white border-slate-200"
                              : "bg-[#0E121A] border-stone-800/80"
                          }`}
                        >
                          <span className="text-[9px] font-mono text-stone-400 uppercase block truncate">
                            {param.label}
                          </span>
                          <span className="text-xs font-mono font-bold text-teal-300 truncate block mt-0.5">
                            {param.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step-by-Step Practical Method */}
                {solution?.stepByStepSolution && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-400 block">
                      Syllabus Procedure:
                    </span>
                    <div className="space-y-1 text-xs">
                      {solution.stepByStepSolution.map((step, idx) => (
                        <div
                          key={idx}
                          className={`p-2 rounded-lg border text-[11px] leading-relaxed ${
                            isLightMode
                              ? "bg-white border-slate-200 text-slate-700"
                              : "bg-[#0E121A]/70 border-stone-800/60 text-stone-300"
                          }`}
                        >
                          {step}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mathematical Formulation Working */}
                {solution?.formulaWorking && (
                  <div
                    className={`p-2.5 rounded-xl border space-y-1 font-mono text-[10px] ${
                      isLightMode
                        ? "bg-white border-slate-200"
                        : "bg-[#0B0E14] border-stone-800"
                    }`}
                  >
                    <span className="text-teal-400 font-bold uppercase block">
                      Formula &amp; Verification:
                    </span>
                    <pre className="text-stone-300 whitespace-pre-wrap leading-relaxed font-mono">
                      {solution.formulaWorking}
                    </pre>
                  </div>
                )}
              </div>

              {/* Right Panel Footer */}
              <div className="p-3 border-t border-inherit shrink-0 flex items-center justify-between text-[10px] font-mono text-stone-500">
                <span>DISCIPLINE: {activeDiscipline.name.toUpperCase()}</span>
                <span className="text-indigo-400 font-bold">CALIBRATED</span>
              </div>
            </aside>
          )}
        </div>

        {/* Studio Guidebook Modal */}
        <StudioGuidebookModal
          open={isGuidebookOpen}
          onOpenChange={setIsGuidebookOpen}
        />
      </div>
    </UserLayout>
  );
};

export default AdesuaStudio;
