import React, { useState, useEffect, useRef } from "react";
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
  GeneratedSceneShape,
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
  Trash2,
  Save,
  Undo2,
  Redo2,
  PlusCircle,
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
  const solutionUndoStack = useRef<DipaPracticalSolution[]>([]);
  const solutionRedoStack = useRef<DipaPracticalSolution[]>([]);
  const [historyRevision, setHistoryRevision] = useState(0);

  const cloneSolution = (value: DipaPracticalSolution) =>
    JSON.parse(JSON.stringify(value)) as DipaPracticalSolution;

  // Edits made from the right-side inspector are real edits to the current
  // practical model. Keep a small local history so teachers can safely revise.
  const commitSolutionChange = (
    change: (current: DipaPracticalSolution) => DipaPracticalSolution
  ) => {
    if (!solution) return;
    solutionUndoStack.current.push(cloneSolution(solution));
    if (solutionUndoStack.current.length > 50) solutionUndoStack.current.shift();
    solutionRedoStack.current = [];
    const next = change(cloneSolution(solution));
    setSolution(next);
    setSelectedPart((current) => current ? next.parts.find((part) => part.id === current.id) || null : null);
    setHistoryRevision((revision) => revision + 1);
  };

  const undoInspectorEdit = () => {
    if (!solution || solutionUndoStack.current.length === 0) return;
    solutionRedoStack.current.push(cloneSolution(solution));
    const previous = solutionUndoStack.current.pop()!;
    setSolution(previous);
    setSelectedPart((current) => current ? previous.parts.find((part) => part.id === current.id) || null : null);
    setHistoryRevision((revision) => revision + 1);
  };

  const redoInspectorEdit = () => {
    if (!solution || solutionRedoStack.current.length === 0) return;
    solutionUndoStack.current.push(cloneSolution(solution));
    const next = solutionRedoStack.current.pop()!;
    setSolution(next);
    setSelectedPart((current) => current ? next.parts.find((part) => part.id === current.id) || null : null);
    setHistoryRevision((revision) => revision + 1);
  };

  const getSavedPracticalKey = (value: DipaPracticalSolution) =>
    `adesua:studio:editable-practical:v1:${value.query.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").slice(0, 100)}`;

  const getSavedPracticalDocId = (value: DipaPracticalSolution) => {
    const slug = value.query.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").slice(0, 45);
    return `prac_${slug}`.replace(/[^a-zA-Z0-9_-]/g, "");
  };

  const saveEditablePractical = async () => {
    if (!solution) return;
    const key = getSavedPracticalKey(solution);
    const docId = getSavedPracticalDocId(solution);
    const payload = {
      version: 1,
      savedAt: new Date().toISOString(),
      query: solution.query,
      summary: solution.summary,
      solution,
    };

    let localOk = false;
    try {
      localStorage.setItem(key, JSON.stringify(payload));
      localOk = true;
    } catch (e) {
      console.warn("Local storage write notice for practical:", e);
    }

    let remoteOk = false;
    try {
      const docData = {
        query: solution.query,
        summary: solution.summary,
        solution_json: JSON.stringify(solution),
        updated_at: new Date().toISOString(),
      };
      await import("@/lib/appwriteServer").then(({ appwriteUpsertDocument }) =>
        appwriteUpsertDocument("practicals", docId, docData)
      );
      remoteOk = true;
    } catch (e) {
      try {
        const { appwrite } = await import("@/lib/appwrite");
        const existing = await appwrite.getDocument("practicals", docId);
        if (existing) {
          await appwrite.updateDocument("practicals", docId, {
            query: solution.query,
            summary: solution.summary,
            solution_json: JSON.stringify(solution),
            updated_at: new Date().toISOString(),
          });
        } else {
          await appwrite.createDocument("practicals", {
            query: solution.query,
            summary: solution.summary,
            solution_json: JSON.stringify(solution),
            updated_at: new Date().toISOString(),
          }, docId);
        }
        remoteOk = true;
      } catch (clientErr) {
        console.warn("Remote Appwrite save for practical notice:", clientErr);
      }
    }

    if (remoteOk && localOk) {
      toast.success("Practical saved to Appwrite cloud backend & browser storage.");
    } else if (remoteOk) {
      toast.success("Practical saved to Appwrite backend storage.");
    } else if (localOk) {
      toast.success("Practical saved to browser storage (Appwrite backend offline).");
    } else {
      toast.error("Could not save this practical.");
    }
  };

  const loadSavedPractical = async () => {
    if (!solution) return;
    const key = getSavedPracticalKey(solution);
    const docId = getSavedPracticalDocId(solution);
    let loadedSolution: DipaPracticalSolution | null = null;
    let sourceLabel = "";

    // 1. Try Appwrite backend first
    try {
      const { appwrite } = await import("@/lib/appwrite");
      const doc: any = await appwrite.getDocument("practicals", docId);
      if (doc && (doc.solution_json || doc.solution)) {
        const rawJson = doc.solution_json || (typeof doc.solution === "string" ? doc.solution : JSON.stringify(doc.solution));
        const parsedSol = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;
        if (parsedSol && parsedSol.query && parsedSol.labeledVisual) {
          loadedSolution = parsedSol;
          sourceLabel = "Appwrite backend storage";
        }
      }
    } catch (e) {
      console.warn("Appwrite practical fetch notice:", e);
    }

    // 2. Fall back to localStorage if remote not available
    if (!loadedSolution) {
      try {
        const saved = localStorage.getItem(key);
        if (saved) {
          const parsed = JSON.parse(saved) as { solution?: DipaPracticalSolution };
          if (parsed.solution?.query && parsed.solution.labeledVisual) {
            loadedSolution = parsed.solution;
            sourceLabel = "browser storage";
          }
        }
      } catch (e) {
        console.warn("Local practical fetch notice:", e);
      }
    }

    if (!loadedSolution) {
      toast.info("No saved property version was found for this practical in Appwrite backend or browser storage.");
      return;
    }

    try {
      solutionUndoStack.current.push(cloneSolution(solution));
      solutionRedoStack.current = [];
      setSolution(loadedSolution);
      setSelectedPart((current) => current ? loadedSolution!.parts.find((part) => part.id === current.id) || null : null);
      setHistoryRevision((revision) => revision + 1);
      toast.success(`Saved practical properties restored from ${sourceLabel}.`);
    } catch {
      toast.error("The saved practical could not be restored. The current working copy was kept.");
    }
  };

  const updateTelemetryParameter = (index: number, field: "label" | "value" | "unit", value: string) => {
    commitSolutionChange((current) => {
      const parameter = current.labeledVisual.keyParameters[index];
      if (!parameter) return current;
      const keyParameters = current.labeledVisual.keyParameters.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      );
      const interactiveState = current.interactiveState ? { ...current.interactiveState } : {};
      let parts = current.parts;

      if (field === "value") {
        const label = parameter.label.toLowerCase();
        const numericValue = Number.parseFloat(value.replace(/,/g, ""));
        const normalizedKey = label.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
        if (value.trim() !== "" && Number.isFinite(numericValue)) {
          interactiveState[normalizedKey] = numericValue;
          const dimensionKey = /\b(width|breadth)\b/.test(label) ? "width"
            : /\b(height)\b/.test(label) ? "height"
              : /\b(depth|thickness)\b/.test(label) ? "depth"
                : /\b(radius)\b/.test(label) ? "radius"
                  : /\b(diameter)\b/.test(label) ? "diameter"
                    : /\b(length|base|side)\b/.test(label) ? "length" : null;
          if (dimensionKey) interactiveState[dimensionKey] = numericValue;
          if (/\b(angle|degrees?|rotation)\b/.test(label)) interactiveState.angle_degrees = numericValue;
        }

        // Specs like “RAM Standard” or “PSU Rating” should update the matching
        // physical part's model data as well as the telemetry row. The workbench
        // renders that value in its live component specification.
        const partMatchers: Array<{ label: RegExp; part: RegExp }> = [
          { label: /\b(cpu|processor|socket)\b/i, part: /\b(cpu|processor)\b/i },
          { label: /\b(ram|memory|ddr)\b/i, part: /\b(ram|memory|ddr)\b/i },
          { label: /\b(gpu|graphics|video card)\b/i, part: /\b(gpu|graphics|video card)\b/i },
          { label: /\b(psu|power supply|power unit)\b/i, part: /\b(psu|power supply|power unit)\b/i },
          { label: /\b(ssd|storage|drive)\b/i, part: /\b(ssd|storage|drive)\b/i },
          { label: /\b(cooler|fan|thermal)\b/i, part: /\b(cooler|fan|thermal)\b/i },
          { label: /\b(monitor|display|screen)\b/i, part: /\b(monitor|display|screen)\b/i },
          { label: /\b(keyboard)\b/i, part: /\b(keyboard)\b/i },
          { label: /\b(mouse)\b/i, part: /\b(mouse)\b/i },
        ];
        const matcher = partMatchers.find((item) => item.label.test(parameter.label));
        if (matcher) {
          const target = current.parts.find((part) => matcher.part.test(`${part.name} ${part.category || ""} ${part.description || ""}`));
          if (target) parts = parts.map((part) => part.id === target.id ? { ...part, value } : part);
        }

        // Dimension values can also be edited in telemetry. Apply them to the
        // selected component, or to a component explicitly referenced by its label.
        const dimensionField = /\b(width|breadth)\b/.test(label) ? "width"
          : /\b(height)\b/.test(label) ? "height"
            : /\b(depth|thickness)\b/.test(label) ? "depth" : null;
        if (dimensionField && value.trim() !== "" && Number.isFinite(numericValue)) {
          const explicit = current.parts.find((part) => `${part.name} ${part.category || ""}`.toLowerCase().split(/\s+/).some((word) => word.length > 2 && label.includes(word)));
          const target = explicit || current.parts.find((part) => part.id === selectedPart?.id);
          if (target) parts = parts.map((part) => part.id === target.id ? {
            ...part,
            dimensions: { ...(part.dimensions || {}), [dimensionField]: Math.max(0, numericValue), unit: parameter.unit || part.dimensions?.unit || "units" },
          } : part);
        }
      }

      return {
        ...current,
        parts,
        interactiveState,
        labeledVisual: { ...current.labeledVisual, keyParameters },
      };
    });
  };

  const updateStep = (index: number, value: string) => commitSolutionChange((current) => ({
    ...current,
    stepByStepSolution: current.stepByStepSolution.map((step, stepIndex) => stepIndex === index ? value : step),
    scene: current.scene ? { ...current.scene, instructions: current.scene.instructions.map((step, stepIndex) => stepIndex === index ? value : step) } : current.scene,
  }));

  const removeProcedureStep = (index: number) => commitSolutionChange((current) => ({
    ...current,
    stepByStepSolution: current.stepByStepSolution.filter((_, stepIndex) => stepIndex !== index),
    scene: current.scene ? { ...current.scene, instructions: current.scene.instructions.filter((_, stepIndex) => stepIndex !== index) } : current.scene,
  }));

  const updatePartProperty = (partId: string, property: Partial<InteractivePartItem>) => commitSolutionChange((current) => ({
    ...current,
    parts: current.parts.map((part) => part.id === partId ? { ...part, ...property } : part),
  }));

  const updatePartDimension = (partId: string, key: "width" | "height" | "depth" | "unit", value: string) => commitSolutionChange((current) => ({
    ...current,
    parts: current.parts.map((part) => {
      if (part.id !== partId) return part;
      const next = { ...(part.dimensions || {}) };
      if (key === "unit") next.unit = value;
      else next[key] = value.trim() === "" ? undefined : Math.max(0, Number(value) || 0);
      return { ...part, dimensions: next };
    }),
  }));

  const updatePartScale = (partId: string, key: "width" | "height", value: number) => commitSolutionChange((current) => ({
    ...current,
    parts: current.parts.map((part) => {
      if (part.id !== partId) return part;
      const next = { width: part.sizeScale?.width ?? 1, height: part.sizeScale?.height ?? 1, ...(part.sizeScale || {}) };
      next[key] = Math.max(0.5, Math.min(2.5, Number(value) || 1));
      return { ...part, sizeScale: next };
    }),
  }));

  const updateSceneObject = (objectId: string, property: string, value: string | number) => commitSolutionChange((current) => {
    if (!current.scene) return current;
    const updatedObjects = current.scene.objects.map((object) => {
      if (object.id !== objectId) return object;
      if (["x", "y", "width", "height", "rotation"].includes(property)) {
        const number = Number(value) || 0;
        if (property === "x" || property === "y") return { ...object, [property]: Math.max(0, Math.min(100, number)) };
        if (property === "width" || property === "height") return { ...object, [property]: Math.max(2, Math.min(65, number)) };
        return { ...object, rotation: ((number % 360) + 360) % 360 };
      }
      return { ...object, [property]: value } as typeof object;
    });
    return { ...current, scene: { ...current.scene, objects: updatedObjects } };
  });

  const updateSceneTarget = (targetId: string, property: string, value: string | number) => commitSolutionChange((current) => {
    if (!current.scene) return current;
    const targets = current.scene.targets.map((target) => target.id === targetId ? { ...target, [property]: value } : target);
    return { ...current, scene: { ...current.scene, targets } };
  });

  const updateSlot = (slotId: string, property: "name" | "label" | "expectedPartId", value: string) => commitSolutionChange((current) => ({
    ...current,
    slots: current.slots.map((slot) => slot.id === slotId ? { ...slot, [property]: value } : slot),
  }));

  const addTelemetryParameter = () => commitSolutionChange((current) => ({
    ...current, labeledVisual: { ...current.labeledVisual, keyParameters: [...current.labeledVisual.keyParameters, { label: "New specification", value: "", unit: "" }] },
  }));

  const addProcedureStep = () => commitSolutionChange((current) => ({
    ...current,
    stepByStepSolution: [...current.stepByStepSolution, "New practical step"],
    scene: current.scene ? { ...current.scene, instructions: [...current.scene.instructions, "New practical step"] } : current.scene,
  }));

  const removePart = (partId: string) => {
    commitSolutionChange((current) => ({
      ...current,
      parts: current.parts.filter((part) => part.id !== partId),
      slots: current.slots.map((slot) => slot.expectedPartId === partId ? { ...slot, expectedPartId: "" } : slot),
      scene: current.scene ? { ...current.scene, targets: current.scene.targets.map((target) => target.expectedPartId === partId ? { ...target, expectedPartId: "" } : target) } : current.scene,
    }));
    if (selectedPart?.id === partId) setSelectedPart(null);
  };

  const addCustomPart = () => {
    if (!solution) return;
    const stamp = Date.now();
    const part: InteractivePartItem = {
      id: `custom-part-${stamp}`,
      name: `New Component ${(solution.parts?.length || 0) + 1}`,
      category: "Custom component",
      color: "#06B6D4",
      correctSlotId: `custom-slot-${stamp}`,
      currentSlotId: null,
      description: "Teacher-defined draggable component. Edit its specifications in the right inspector.",
      shape: "cube",
      sizeScale: { width: 1, height: 1 },
      dimensions: { unit: "units" },
    };
    const slot = { id: part.correctSlotId, name: part.name, expectedPartId: part.id, label: part.name, x: 50, y: 50, width: 14, height: 10 };
    commitSolutionChange((current) => ({
      ...current,
      parts: [...current.parts, part],
      slots: [...current.slots, slot],
      scene: current.scene ? { ...current.scene, targets: [...current.scene.targets, { ...slot }] } : current.scene,
    }));
    setSelectedPart(part);
    toast.success("Custom practical component added. Edit its name, dimensions and specifications in the inspector.");
  };

  const addSceneObject = () => {
    if (!solution?.scene) return;
    const stamp = Date.now();
    commitSolutionChange((current) => current.scene ? ({
      ...current,
      scene: {
        ...current.scene,
        objects: [...current.scene.objects, { id: `custom-object-${stamp}`, name: "New object", label: "New object", shape: "cube", x: 42, y: 35, width: 16, height: 16, color: "#38BDF8", description: "Teacher-defined scene object" }],
      },
    }) : current);
  };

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
            ? "fixed inset-0 z-[50] bg-[#07090E] w-screen h-screen flex flex-col overflow-hidden"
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
                      onClick={addCustomPart}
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

              {/* Right Panel Content: editable teacher/learner properties */}
              <div className="flex-1 p-3 space-y-4 overflow-y-auto custom-scrollbar">
                {solution ? (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button type="button" size="sm" variant="outline" onClick={saveEditablePractical} className="h-7 px-2 text-[10px]">
                        <Save className="w-3 h-3 mr-1" /> Save
                      </Button>
                      <Button type="button" size="sm" variant="outline" onClick={loadSavedPractical} className="h-7 px-2 text-[10px]">
                        Restore
                      </Button>
                      <Button type="button" size="sm" variant="outline" disabled={solutionUndoStack.current.length === 0} onClick={undoInspectorEdit} title="Undo inspector edit" className="h-7 w-7 p-0">
                        <Undo2 className="w-3 h-3" />
                      </Button>
                      <Button type="button" size="sm" variant="outline" disabled={solutionRedoStack.current.length === 0} onClick={redoInspectorEdit} title="Redo inspector edit" className="h-7 w-7 p-0">
                        <Redo2 className="w-3 h-3" />
                      </Button>
                      <span className="text-[9px] text-stone-500 ml-auto">LOCAL EDITS · {historyRevision > 0 ? "MODIFIED" : "READY"}</span>
                    </div>

                    <section className="space-y-2 border-b border-stone-800/80 pb-3">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-teal-400 block">Active practical</span>
                      <label className="block text-[10px] text-stone-400">Task / object name
                        <input value={solution.summary} onChange={(event) => commitSolutionChange((current) => ({
                          ...current,
                          summary: event.target.value,
                          scene: current.scene ? { ...current.scene, title: event.target.value } : current.scene,
                        }))} className="mt-1 w-full rounded-lg border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-xs text-stone-100" maxLength={160} />
                      </label>
                      <label className="block text-[10px] text-stone-400">Learning level / context
                        <textarea value={solution.educationalStageNote} onChange={(event) => commitSolutionChange((current) => ({ ...current, educationalStageNote: event.target.value }))} rows={2} className="mt-1 w-full resize-y rounded-lg border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-xs text-stone-100" />
                      </label>
                      {solution.scene && <>
                        <label className="block text-[10px] text-stone-400">Scene objective
                          <textarea value={solution.scene.objective} onChange={(event) => commitSolutionChange((current) => current.scene ? ({ ...current, scene: { ...current.scene, objective: event.target.value } }) : current)} rows={2} className="mt-1 w-full resize-y rounded-lg border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-xs text-stone-100" />
                        </label>
                        <label className="block text-[10px] text-stone-400">2D / 3D mode
                          <select value={solution.scene.renderMode} onChange={(event) => commitSolutionChange((current) => current.scene ? ({ ...current, scene: { ...current.scene, renderMode: event.target.value as "2d" | "3d" } }) : current)} className="mt-1 w-full rounded-lg border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-xs text-stone-100">
                            <option value="2d">2D practical</option><option value="3d">3D practical</option>
                          </select>
                        </label>
                      </>}
                    </section>

                    {/* Values here are editable model data, not read-only telemetry cards. */}
                    <section className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-400">Live telemetry &amp; specs</span>
                        <button type="button" onClick={addTelemetryParameter} title="Add specification" className="rounded p-1 text-teal-300 hover:bg-stone-800"><PlusCircle className="h-3.5 w-3.5" /></button>
                      </div>
                      <p className="text-[9px] leading-relaxed text-stone-500">Edit the names, values and units. These values are saved with this practical; use Scene Objects or Component Properties below to change the actual model geometry.</p>
                      <div className="space-y-2">
                        {solution.labeledVisual.keyParameters.map((param, idx) => (
                          <div key={`telemetry-${idx}`} className={`rounded-xl border p-2 space-y-1.5 ${isLightMode ? "bg-white border-slate-200" : "bg-[#0E121A] border-stone-800/80"}`}>
                            <div className="flex items-start gap-1.5">
                              <label className="block min-w-0 flex-1 text-[9px] text-stone-500">Property name
                                <input value={param.label} onChange={(event) => updateTelemetryParameter(idx, "label", event.target.value)} maxLength={60} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-1.5 py-1 text-[10px] text-stone-100" />
                              </label>
                              <button type="button" onClick={() => commitSolutionChange((current) => ({ ...current, labeledVisual: { ...current.labeledVisual, keyParameters: current.labeledVisual.keyParameters.filter((_, parameterIndex) => parameterIndex !== idx) } }))} title="Remove specification" className="mt-4 p-1 text-stone-500 hover:text-rose-400"><Trash2 className="h-3 w-3" /></button>
                            </div>
                            <div className="grid grid-cols-[minmax(0,1fr)_72px] gap-2">
                              <label className="block text-[9px] text-stone-500">Value
                                <input value={param.value} onChange={(event) => updateTelemetryParameter(idx, "value", event.target.value)} maxLength={80} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-1.5 py-1.5 text-[11px] font-mono font-bold text-teal-300" />
                              </label>
                              <label className="block text-[9px] text-stone-500">Unit / type
                                <input value={param.unit || ""} onChange={(event) => updateTelemetryParameter(idx, "unit", event.target.value)} maxLength={30} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-1.5 py-1.5 text-[10px] text-stone-200" />
                              </label>
                            </div>
                          </div>
                        ))}
                        {solution.labeledVisual.keyParameters.length === 0 && <p className="text-[10px] text-stone-500">No specifications yet. Use + to add the first property.</p>}
                      </div>
                    </section>

                    {selectedPart && solution.parts.some((part) => part.id === selectedPart.id) && (() => {
                      const part = solution.parts.find((entry) => entry.id === selectedPart.id)!;
                      return <section className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-2.5">
                        <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">Selected component properties</span><button type="button" title="Remove selected component" onClick={() => removePart(part.id)} className="rounded p-1 text-stone-400 hover:text-rose-400"><Trash2 className="h-3.5 w-3.5" /></button></div>
                        <label className="block text-[10px] text-stone-400">Component name
                          <input value={part.name} onChange={(event) => updatePartProperty(part.id, { name: event.target.value })} maxLength={100} className="mt-1 w-full rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-xs text-stone-100" />
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="block text-[10px] text-stone-400">Category / module
                            <input value={part.category || ""} onChange={(event) => updatePartProperty(part.id, { category: event.target.value })} maxLength={60} className="mt-1 w-full rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-[11px] text-stone-100" />
                          </label>
                          <label className="block text-[10px] text-stone-400">Value / angle
                            <input value={part.value ?? ""} onChange={(event) => updatePartProperty(part.id, { value: event.target.value })} className="mt-1 w-full rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-[11px] text-stone-100" />
                          </label>
                        </div>
                        <label className="block text-[10px] text-stone-400">Part description / specification
                          <textarea value={part.description || ""} onChange={(event) => updatePartProperty(part.id, { description: event.target.value })} rows={2} maxLength={500} className="mt-1 w-full resize-y rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-[11px] text-stone-100" />
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="block text-[10px] text-stone-400">Width scale
                            <input type="number" min="0.5" max="2.5" step="0.1" value={part.sizeScale?.width ?? 1} onChange={(event) => updatePartScale(part.id, "width", Number(event.target.value) || 1)} className="mt-1 w-full rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-xs text-stone-100" />
                          </label>
                          <label className="block text-[10px] text-stone-400">Height scale
                            <input type="number" min="0.5" max="2.5" step="0.1" value={part.sizeScale?.height ?? 1} onChange={(event) => updatePartScale(part.id, "height", Number(event.target.value) || 1)} className="mt-1 w-full rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-xs text-stone-100" />
                          </label>
                          <label className="block text-[10px] text-stone-400">Real width
                            <input type="number" min="0" step="any" value={part.dimensions?.width ?? ""} onChange={(event) => updatePartDimension(part.id, "width", event.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-xs text-stone-100" />
                          </label>
                          <label className="block text-[10px] text-stone-400">Real height
                            <input type="number" min="0" step="any" value={part.dimensions?.height ?? ""} onChange={(event) => updatePartDimension(part.id, "height", event.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-xs text-stone-100" />
                          </label>
                          <label className="block text-[10px] text-stone-400">Real depth
                            <input type="number" min="0" step="any" value={part.dimensions?.depth ?? ""} onChange={(event) => updatePartDimension(part.id, "depth", event.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-xs text-stone-100" />
                          </label>
                          <label className="block text-[10px] text-stone-400">Units
                            <input value={part.dimensions?.unit || "units"} onChange={(event) => updatePartDimension(part.id, "unit", event.target.value)} maxLength={20} className="mt-1 w-full rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-xs text-stone-100" />
                          </label>
                        </div>
                        <label className="flex items-center justify-between gap-2 text-[10px] text-stone-400">Component colour
                          <input type="color" value={part.color || "#38BDF8"} onChange={(event) => updatePartProperty(part.id, { color: event.target.value })} className="h-7 w-12 rounded border border-stone-700 bg-transparent" />
                        </label>
                        <p className="text-[9px] leading-relaxed text-stone-500">Name, specification, colour and model scale update the selected component. Real dimensions are stored with this practical so a teacher can specify the target size and unit.</p>
                      </section>;
                    })()}

                    {solution.scene && <section className="space-y-2">
                      <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-400">Scene objects — editable model</span><button type="button" onClick={addSceneObject} title="Add a scene object" className="rounded p-1 text-teal-300 hover:bg-stone-800"><PlusCircle className="h-3.5 w-3.5" /></button></div>
                      <p className="text-[9px] leading-relaxed text-stone-500">Edit the actual shapes. Position and size use percentages of the scene canvas; changes flow back into the visual model.</p>
                      <div className="space-y-2">
                        {solution.scene.objects.map((object) => <details key={object.id} className="rounded-xl border border-stone-800 bg-[#0E121A] p-2">
                          <summary className="cursor-pointer text-[10px] font-semibold text-indigo-200">{object.name || object.label || "Unnamed object"}</summary>
                          <div className="mt-2 space-y-2">
                            <label className="block text-[9px] text-stone-500">Object name
                              <input value={object.name} onChange={(event) => updateSceneObject(object.id, "name", event.target.value)} maxLength={100} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] text-stone-100" />
                            </label>
                            <label className="block text-[9px] text-stone-500">Visible label
                              <input value={object.label || ""} onChange={(event) => updateSceneObject(object.id, "label", event.target.value)} maxLength={100} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] text-stone-100" />
                            </label>
                            <label className="block text-[9px] text-stone-500">Object description
                              <textarea value={object.description || ""} onChange={(event) => updateSceneObject(object.id, "description", event.target.value)} rows={2} className="mt-1 w-full resize-y rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] text-stone-100" />
                            </label>
                            <label className="block text-[9px] text-stone-500">Shape
                              <select value={object.shape} onChange={(event) => updateSceneObject(object.id, "shape", event.target.value as GeneratedSceneShape)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] text-stone-100">
                                {(["cube", "sphere", "cylinder", "cone", "pyramid", "cell", "plant", "volcano", "mountain", "triangle", "rect", "roundRect", "circle", "ellipse", "polygon", "line", "arrow", "orbit", "layer", "text"] as GeneratedSceneShape[]).map((shape) => <option key={shape} value={shape}>{shape}</option>)}
                              </select>
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              {(["x", "y", "width", "height", "rotation"] as const).map((field) => <label key={field} className="block text-[9px] capitalize text-stone-500">{field}
                                <input type="number" min="0" max={field === "rotation" ? 360 : field === "width" || field === "height" ? 65 : 100} value={object[field]} onChange={(event) => updateSceneObject(object.id, field, Number(event.target.value) || 0)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] text-stone-100" />
                              </label>)}
                            </div>
                            <label className="flex items-center justify-between text-[9px] text-stone-500">Object colour<input type="color" value={object.color || "#38BDF8"} onChange={(event) => updateSceneObject(object.id, "color", event.target.value)} className="h-7 w-10 rounded border border-stone-700 bg-transparent" /></label>
                          </div>
                        </details>)}
                        {solution.scene.objects.length === 0 && <p className="text-[10px] text-stone-500">No independent scene objects were returned. Edit the components or regenerate the practical with more specific object details.</p>}
                      </div>
                    </section>}

                    {solution.scene && solution.scene.targets.length > 0 && <section className="space-y-2">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-400 block">Assembly targets / modules</span>
                      {solution.scene.targets.map((target) => <details key={target.id} className="rounded-lg border border-stone-800 p-2"><summary className="cursor-pointer text-[10px] text-stone-200">{target.label}</summary><div className="mt-2 space-y-2">
                        <label className="block text-[9px] text-stone-500">Target name<input value={target.name} onChange={(event) => updateSceneTarget(target.id, "name", event.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] text-stone-100" /></label>
                        <label className="block text-[9px] text-stone-500">Target label<input value={target.label} onChange={(event) => updateSceneTarget(target.id, "label", event.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] text-stone-100" /></label>
                        <label className="block text-[9px] text-stone-500">Target description<textarea value={target.description || ""} onChange={(event) => updateSceneTarget(target.id, "description", event.target.value)} rows={2} className="mt-1 w-full resize-y rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] text-stone-100" /></label>
                      </div></details>)}
                    </section>}

                    {solution.slots?.length > 0 && <section className="space-y-2">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-400 block">Workspace slots / modules</span>
                      {solution.slots.map((slot) => <details key={slot.id} className="rounded-lg border border-stone-800 p-2"><summary className="cursor-pointer text-[10px] text-stone-200">{slot.label || slot.name}</summary><div className="mt-2 space-y-2">
                        <label className="block text-[9px] text-stone-500">Module name<input value={slot.name} onChange={(event) => updateSlot(slot.id, "name", event.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] text-stone-100" /></label>
                        <label className="block text-[9px] text-stone-500">Visible label<input value={slot.label} onChange={(event) => updateSlot(slot.id, "label", event.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] text-stone-100" /></label>
                        <label className="block text-[9px] text-stone-500">Expected component<select value={slot.expectedPartId} onChange={(event) => updateSlot(slot.id, "expectedPartId", event.target.value)} className="mt-1 w-full rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] text-stone-100"><option value="">No assigned part</option>{solution.parts.map((part) => <option key={part.id} value={part.id}>{part.name}</option>)}</select></label>
                      </div></details>)}
                    </section>}

                    <section className="space-y-2">
                      <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-400">Syllabus procedure</span><button type="button" onClick={addProcedureStep} title="Add instruction" className="rounded p-1 text-teal-300 hover:bg-stone-800"><PlusCircle className="h-3.5 w-3.5" /></button></div>
                      <p className="text-[9px] text-stone-500">Edit or remove steps. These instructions are saved with the teacher's practical.</p>
                      <div className="space-y-2">{solution.stepByStepSolution.map((step, idx) => <div key={`step-${idx}`} className={`rounded-lg border p-2 ${isLightMode ? "bg-white border-slate-200" : "bg-[#0E121A]/70 border-stone-800/60"}`}>
                        <div className="mb-1 flex items-center justify-between gap-2"><span className="text-[9px] font-mono text-stone-500">STEP {idx + 1}</span><button type="button" title="Remove step" onClick={() => removeProcedureStep(idx)} className="p-1 text-stone-500 hover:text-rose-400"><Trash2 className="h-3 w-3" /></button></div>
                        <textarea value={step} onChange={(event) => updateStep(idx, event.target.value)} rows={2} className="w-full resize-y rounded border border-stone-700 bg-black/20 px-2 py-1.5 text-[11px] leading-relaxed text-stone-100" />
                      </div>)}</div>
                    </section>

                    <section className="space-y-2 rounded-xl border border-stone-800 p-2.5">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-teal-400 block">Formula &amp; verification</span>
                      <textarea value={solution.formulaWorking || ""} onChange={(event) => commitSolutionChange((current) => ({ ...current, formulaWorking: event.target.value }))} rows={5} placeholder="Enter formula, working, expected result and verification rules..." className="w-full resize-y rounded-lg border border-stone-700 bg-[#0B0E14] px-2 py-1.5 text-[11px] leading-relaxed text-stone-100 font-mono" />
                      <label className="block text-[10px] text-stone-400">Meaning and diagram description
                        <textarea value={solution.labeledVisual.diagramDescription} onChange={(event) => commitSolutionChange((current) => ({ ...current, labeledVisual: { ...current.labeledVisual, diagramDescription: event.target.value } }))} rows={3} className="mt-1 w-full resize-y rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-[11px] leading-relaxed text-stone-100" />
                      </label>
                      <label className="block text-[10px] text-stone-400">Real-life application / learner guidance
                        <textarea value={solution.suggestedAction} onChange={(event) => commitSolutionChange((current) => ({ ...current, suggestedAction: event.target.value }))} rows={2} className="mt-1 w-full resize-y rounded border border-stone-700 bg-[#0E121A] px-2 py-1.5 text-[11px] leading-relaxed text-stone-100" />
                      </label>
                    </section>
                  </>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-xs text-stone-500">
                    <Activity className="h-6 w-6 text-indigo-400" />
                    Generate a practical to edit its object properties, specifications, calculations and procedure.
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
