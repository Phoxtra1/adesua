import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  Sparkles,
  RotateCcw,
  Play,
  Pause,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Download,
  Printer,
  FileText,
  Sliders,
  Layers,
  Wrench,
  Check,
  Compass,
  Activity,
  Box,
  Cpu,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  ChevronDown,
  Zap,
  Move,
  Calculator,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
  HelpCircle,
  MessageSquare,
  Send,
  X,
} from "lucide-react";
import {
  DipaPracticalSolution,
  InteractivePartItem,
  InteractiveSlotItem,
  ensureDemonstrationSteps,
  answerPracticalQuestion,
  PracticalDemoStep,
} from "@/lib/adesua-studio/dipaPracticalEngine";
import { usePracticalNarration } from "@/lib/usePracticalNarration";
import {
  exportPracticalResultAsImage,
  exportPracticalResultAsPdf,
} from "@/lib/adesua-studio/practicalExport";
import { HardwareAssemblyWorkbench } from "./HardwareAssemblyWorkbench";
import { CodingTerminalStudio } from "./CodingTerminalStudio";
import { DynamicUniversalWorkbench } from "./DynamicUniversalWorkbench";
import { GeneratedPracticalScene } from "./GeneratedPracticalScene";

interface UniversalPracticalWorkspaceProps {
  solution: DipaPracticalSolution;
  onPartsChange?: (parts: InteractivePartItem[]) => void;
  onSelectPart?: (part: InteractivePartItem | null) => void;
  selectedPartId?: string | null;
  onVerify?: () => void;
  onExecutePrompt?: (prompt: string) => void;
  isLightMode?: boolean;
}

export const UniversalPracticalWorkspace: React.FC<UniversalPracticalWorkspaceProps> = ({
  solution,
  onPartsChange,
  onSelectPart,
  selectedPartId,
  onExecutePrompt,
  isLightMode = false,
}) => {
  const navigate = useNavigate();

  // Mode: "schematic" vs "workbench" (Freeform Interactive Drag & Drop Workbench)
  const [viewMode, setViewMode] = useState<"schematic" | "workbench">(
    solution.taskType === "universal_simulation" ? "workbench" : "schematic"
  );

  // Preserve a clean task baseline separately from learner placements so Reset
  // never restores the learner's latest edited state from the parent component.
  const prepareInitialParts = (parts: InteractivePartItem[]) =>
    parts.map((part) => ({ ...part, currentSlotId: null }));
  const initialPartsRef = useRef<InteractivePartItem[]>(prepareInitialParts(solution.parts || []));

  // Assembly-based practicals begin with components in the inventory, not already installed.
  const initialAssemblyState = Boolean(solution.canDisassemble && initialPartsRef.current.length > 0);
  const [isDisassembled, setIsDisassembled] = useState(initialAssemblyState);
  const [currentParts, setCurrentParts] = useState<InteractivePartItem[]>(initialPartsRef.current);
  const [showLabels, setShowLabels] = useState(true);
  const [isWorkspaceMaximized, setIsWorkspaceMaximized] = useState(false);
  const [validationResult, setValidationResult] = useState<{ success: boolean; message: string } | null>(null);

  // Chemistry specific state
  const [titrationDrops, setTitrationDrops] = useState(0);
  const [valveOpen, setValveOpen] = useState(false);

  // Site plan building position
  const [buildingPos, setBuildingPos] = useState({ x: 125, y: 60 });
  const buildingDragRef = useRef<{ pointerId: number; offsetX: number; offsetY: number } | null>(null);

  // Math expression dynamic coefficients
  const [coeffA, setCoeffA] = useState<number>(solution.interactiveState?.a ?? 1);
  const [coeffB, setCoeffB] = useState<number>(solution.interactiveState?.b ?? -4);
  const [coeffC, setCoeffC] = useState<number>(solution.interactiveState?.c ?? 3);

  // Engine state (4-stroke cycle)
  const [engineCycleIndex, setEngineCycleIndex] = useState(0); // 0: Intake, 1: Compression, 2: Power, 3: Exhaust
  const strokeNames = ["Intake Stroke", "Compression Stroke", "Power / Combustion Stroke", "Exhaust Stroke"];

  // Diagnostic pin state
  const [activePinId, setActivePinId] = useState<string>(solution.interactiveState?.activePin ?? "slot-pin-3");

  // Demonstration vs Learner Practice state
  const demoSteps: PracticalDemoStep[] = useMemo(() => {
    return ensureDemonstrationSteps(solution);
  }, [solution]);

  const [workspaceStage, setWorkspaceStage] = useState<"demonstration" | "practice">("demonstration");
  const [demoStepIndex, setDemoStepIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);

  // Spoken audio narration hook
  const narration = usePracticalNarration({
    rate: playbackSpeed,
    onEnd: () => {
      if (isAutoPlaying) {
        if (demoStepIndex < demoSteps.length - 1) {
          setDemoStepIndex((prev) => prev + 1);
        } else {
          setIsAutoPlaying(false);
        }
      }
    },
  });

  // Dynamic Context-aware Practical Assistant state
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [assistantInput, setAssistantInput] = useState("");
  const [isAskingAssistant, setIsAskingAssistant] = useState(false);
  const [assistantHistory, setAssistantHistory] = useState<
    Array<{ role: "user" | "assistant"; text: string; time: string }>
  >([
    {
      role: "assistant",
      text: `Hello! I am your dynamic practical guide for "${solution.summary || solution.labeledVisual.title}". Ask me any question about the steps, calculations, scientific principles, or statutory requirements!`,
      time: "Just now",
    },
  ]);

  // Handle asking practical assistant
  const handleAskAssistant = async (qText?: string) => {
    const queryToAsk = (qText || assistantInput).trim();
    if (!queryToAsk) return;

    const userMsg = {
      role: "user" as const,
      text: queryToAsk,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setAssistantHistory((prev) => [...prev, userMsg]);
    setAssistantInput("");
    setIsAskingAssistant(true);

    try {
      const answer = await answerPracticalQuestion(solution, queryToAsk, {
        activeStep: demoStepIndex,
        placedPartsCount: currentParts.filter((p) => p.currentSlotId !== null).length,
        totalPartsCount: currentParts.length,
      });

      const assistantMsg = {
        role: "assistant" as const,
        text: answer,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setAssistantHistory((prev) => [...prev, assistantMsg]);
    } catch {
      setAssistantHistory((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "I am ready to assist with this practical step. Review the component alignments and governing principles in the checklist.",
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setIsAskingAssistant(false);
    }
  };

  // Synchronized spoken narration when demonstration step changes
  useEffect(() => {
    if (workspaceStage === "demonstration" && demoSteps.length > 0) {
      const step = demoSteps[demoStepIndex];
      if (step) {
        narration.speak(step.narration || step.operation);
      }
    }
  }, [demoStepIndex, workspaceStage, solution]);

  // When stage changes, halt narration if moving to practice
  useEffect(() => {
    if (workspaceStage === "practice") {
      narration.stop();
      setIsAutoPlaying(false);
    } else if (workspaceStage === "demonstration") {
      const step = demoSteps[demoStepIndex];
      if (step) {
        narration.speak(step.narration || step.operation);
      }
    }
  }, [workspaceStage]);

  // Demo playback controls
  const handleTogglePlay = () => {
    if (isAutoPlaying) {
      setIsAutoPlaying(false);
      narration.pause();
    } else {
      if (demoStepIndex >= demoSteps.length - 1) {
        setDemoStepIndex(0);
      }
      setIsAutoPlaying(true);
      narration.resume();
      if (!narration.isPlaying) {
        const step = demoSteps[demoStepIndex >= demoSteps.length - 1 ? 0 : demoStepIndex];
        if (step) narration.speak(step.narration || step.operation);
      }
    }
  };

  const handlePrevStep = () => {
    setIsAutoPlaying(false);
    narration.stop();
    setDemoStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextStep = () => {
    setIsAutoPlaying(false);
    narration.stop();
    setDemoStepIndex((prev) => Math.min(demoSteps.length - 1, prev + 1));
  };

  const handleRestartDemo = () => {
    narration.stop();
    setDemoStepIndex(0);
    setIsAutoPlaying(true);
  };

  // Sync parts when solution changes
  useEffect(() => {
    const initial = prepareInitialParts(solution.parts || []);
    initialPartsRef.current = initial;
    setCurrentParts(initial);
    setIsDisassembled(Boolean(solution.canDisassemble && initial.length > 0));
    setValidationResult(null);
    setTitrationDrops(0);
    setValveOpen(false);
    setBuildingPos({ x: 125, y: 60 });
    setCoeffA(solution.interactiveState?.a ?? 1);
    setCoeffB(solution.interactiveState?.b ?? -4);
    setCoeffC(solution.interactiveState?.c ?? 3);
    setEngineCycleIndex(0);
    setActivePinId(solution.interactiveState?.activePin ?? "slot-pin-3");
    setDemoStepIndex(0);
    setIsAutoPlaying(false);
    narration.stop();
  }, [solution.query, solution.taskType]);

  // Propagate inspector edits while preserving the learner's current placements.
  // The reset baseline tracks configuration edits but remains unplaced.
  useEffect(() => {
    const incoming = solution.parts || [];
    initialPartsRef.current = prepareInitialParts(incoming);
    setCurrentParts((previous) => {
      const previousById = new Map<string, InteractivePartItem>(previous.map((part) => [part.id, part] as [string, InteractivePartItem]));
      return incoming.map((part) => ({
        ...part,
        currentSlotId: previousById.get(part.id)?.currentSlotId ?? null,
      }));
    });
  }, [solution.parts]);

  // Separate parts for learner-led reconstruction. Never auto-complete the task.
  const handleToggleDisassemble = () => {
    if (!isDisassembled) {
      const disassembled = currentParts.map((part) => ({ ...part, currentSlotId: null }));
      setCurrentParts(disassembled);
      setIsDisassembled(true);
      setValidationResult(null);
      onPartsChange?.(disassembled);
      toast.info("Parts are now in the inventory. Reconstruct the system manually in the correct order.");
      return;
    }
    toast.info("Manual reconstruction is in progress. Place each component in its designated slot; use Reset to restart.");
  };

  // Reset to original solution
  const handleReset = () => {
    const cleanBaseline = initialPartsRef.current.map((part) => ({ ...part, currentSlotId: null }));
    setCurrentParts(cleanBaseline);
    setIsDisassembled(Boolean(solution.canDisassemble && cleanBaseline.length > 0));
    setValidationResult(null);
    setTitrationDrops(0);
    setValveOpen(false);
    setBuildingPos({ x: 125, y: 60 });
    setCoeffA(solution.interactiveState?.a ?? 1);
    setCoeffB(solution.interactiveState?.b ?? -4);
    setCoeffC(solution.interactiveState?.c ?? 3);
    setEngineCycleIndex(0);
    setActivePinId(solution.interactiveState?.activePin ?? "slot-pin-3");
    onPartsChange?.(cleanBaseline);
    toast.info("Practical reset to the original unassembled task state.");
  };

  // Manual slotting action: slot a part into a designated slot
  const handleSlotPart = (partId: string, slotId: string) => {
    const updated = currentParts.map((p) => {
      if (p.id === partId) return { ...p, currentSlotId: slotId };
      // If another part was in this slot, remove it
      if (p.currentSlotId === slotId && p.id !== partId) return { ...p, currentSlotId: null };
      return p;
    });
    setCurrentParts(updated);
    onPartsChange?.(updated);
    if (updated.length > 0 && updated.every((part) => part.currentSlotId === part.correctSlotId)) {
      setIsDisassembled(false);
      toast.success("All components have been manually placed in their designated positions.");
    }

    // Check if correct
    const targetPart = updated.find((p) => p.id === partId);
    if (targetPart && targetPart.correctSlotId === slotId) {
      toast.success(`${targetPart.name} correctly placed!`);
    } else {
      toast.warning(`${targetPart?.name || "Part"} placed in non-standard position.`);
    }
  };

  // Check / Verify result
  const handleVerify = () => {
    if (solution.taskType === "pie_chart") {
      const correctCount = currentParts.filter((part) => part.currentSlotId === part.correctSlotId).length;
      const totalAngle = currentParts.reduce((sum, part) => sum + Number(part.angle || 0), 0);
      const valid = currentParts.length >= 2
        && correctCount === currentParts.length
        && Math.abs(totalAngle - 360) < 0.1;
      const message = valid
        ? "All " + currentParts.length + " learner-supplied categories are in their designated sectors. Their calculated angles total 360°."
        : correctCount + " of " + currentParts.length + " categories are correctly placed; the sector angles currently total " + totalAngle.toFixed(1) + "°. Check the placements and data.";
      setValidationResult({ success: valid, message });
      toast[valid ? "success" : "warning"](valid ? "Pie chart reconstruction verified." : "Pie chart reconstruction needs correction.");
    } else if (solution.taskType === "bearing") {
      const correctCount = currentParts.filter((p) => p.currentSlotId === p.correctSlotId).length;
      if (correctCount === currentParts.length) {
        setValidationResult({ success: true, message: `Azimuth ray and Station B calibrated accurately at ${solution.labeledVisual.keyParameters[0]?.value}.` });
        toast.success("Bearing vector alignment verified!");
      } else {
        setValidationResult({ success: false, message: "Displacement vector or waypoint misplaced from azimuth baseline." });
        toast.error("Azimuth misalignment detected.");
      }
    } else if (solution.taskType === "chemistry_titration") {
      const valid = titrationDrops === 25;
      const message = valid
        ? "The simulated titration reached the modelled endpoint at 25.0 mL. The pH and indicator display are educational approximations, not laboratory measurements."
        : titrationDrops < 25
          ? "The modelled endpoint has not been reached. Continue dispensing in measured increments and observe the indicator."
          : "The modelled endpoint was passed. Reset the titration and approach the colour change using smaller increments.";
      setValidationResult({ success: valid, message });
      toast[valid ? "success" : "warning"](valid ? "Modelled titration endpoint reached." : "Titration practice needs another attempt.");
    } else if (solution.taskType === "building_site_plan") {
      const isCompliant = buildingPos.x >= 135 && buildingPos.x <= 225 && buildingPos.y >= 80 && buildingPos.y <= 120;
      if (isCompliant) {
        setValidationResult({ success: true, message: "Building footprint is within the 3.0m setback envelope in this training model. This is an illustrative exercise, not legal approval for a real site." });
        toast.success("Training setback check passed.");
      } else {
        setValidationResult({ success: false, message: "The building footprint is outside the training model setback envelope. Reposition it and check again." });
        toast.warning("Training setback check needs adjustment.");
      }
    } else if (solution.taskType === "engine_assembly") {
      const correctCount = currentParts.filter((p) => p.currentSlotId === p.correctSlotId).length;
      if (correctCount === currentParts.length) {
        setValidationResult({
          success: true,
          message: "All engine components are correctly positioned in the assembly model. Torque values, clearances and real engine operation are not measured by this simulation.",
        });
        toast.success("Car Engine Assembly verified successfully!");
      } else {
        setValidationResult({
          success: false,
          message: `${correctCount}/${currentParts.length} engine components correctly seated. Ensure piston, connecting rod, and crankshaft are mounted.`,
        });
        toast.warning("Engine assembly incomplete. Review mechanical slots.");
      }
    } else if (solution.taskType === "math_expression") {
      const discriminant = coeffB * coeffB - 4 * coeffA * coeffC;
      const valid = Number.isFinite(discriminant) && coeffA !== 0
        && Number.isFinite(coeffB) && Number.isFinite(coeffC);
      const message = !valid
        ? "The quadratic model is invalid: coefficient a must be non-zero and all coefficients must be finite."
        : "The quadratic model is mathematically valid. Discriminant Δ = " + discriminant.toFixed(2)
          + (discriminant > 0 ? " (two distinct real roots)." : discriminant === 0 ? " (one repeated real root)." : " (a complex-conjugate pair; no real x-intercepts).");
      setValidationResult({ success: valid, message });
      toast[valid ? "success" : "warning"](message);
    } else if (solution.taskType === "photo_diagnosis") {
      const message = "This workspace currently displays an image and illustrative training readouts; it does not run computer-vision fault detection or measure the uploaded hardware. No component fault can be certified by this check. Record real voltage and continuity readings with suitable instruments before diagnosing or repairing physical equipment.";
      setValidationResult({ success: false, message });
      toast.warning("No physical fault diagnosis has been verified.");
    } else if (solution.taskType === "history_investigation") {
      const evidenceIds = ["hist-evidence-text", "hist-evidence-oral", "hist-evidence-material"];
      const placedCorrectly = currentParts.filter((part) => evidenceIds.includes(part.id) && part.currentSlotId === part.correctSlotId).length;
      const valid = placedCorrectly === evidenceIds.length;
      const message = valid
        ? "All three evidence categories are organised in the correct matrix positions. This checks classification only; it does not authenticate the sources or prove that their accounts corroborate one another."
        : placedCorrectly + " of " + evidenceIds.length + " evidence categories are correctly classified. Recheck the matrix before continuing.";
      setValidationResult({ success: valid, message });
      toast[valid ? "success" : "warning"](valid ? "Evidence classification complete." : "Evidence classification needs correction.");
    } else {
      const correctCount = currentParts.filter((p) => p.currentSlotId === p.correctSlotId).length;
      if (currentParts.length > 0 && correctCount === currentParts.length) {
        setValidationResult({ success: true, message: "All " + currentParts.length + " task components are in their designated positions. This verifies placement only, not real-world operation or certification." });
        toast.success("Practical task verified successfully!");
      } else {
        setValidationResult({ success: false, message: currentParts.length === 0 ? "This task has no verifiable physical components. Add a specific practical task before checking it." : `${correctCount}/${currentParts.length} components positioned correctly.` });
        toast.warning("Practical verification requires adjustments.");
      }
    }
  };

  // Export handlers
  const handleExportPng = async () => {
    toast.info("Generating crisp practical result PNG (cropped to result bounds)...");
    const ok = await exportPracticalResultAsImage({
      elementId: "practical-result-viewport",
      title: solution.labeledVisual.title,
      discipline: solution.matchedDiscipline,
      level: solution.educationalStageNote.split(":")[0],
    });
    if (ok) toast.success("Result image exported successfully!");
    else toast.error("Failed to export result image.");
  };

  const handleExportPdf = () => {
    toast.info("Preparing result-only examination PDF worksheet...");
    const ok = exportPracticalResultAsPdf({
      elementId: "practical-result-viewport",
      title: solution.labeledVisual.title,
      discipline: solution.matchedDiscipline,
      level: solution.educationalStageNote.split(":")[0],
    });
    if (ok) toast.success("Print dialog opened for PDF export.");
    else toast.error("Failed to prepare PDF export.");
  };

  // Render specific practical visual based on taskType
  const renderPracticalCanvas = () => {
    // Request-specific 2D/3D scene generated from an open-ended learner prompt.
    // This branch must run before the generic universal workbench so it cannot
    // accidentally render the default electrical/telemetry rig for unrelated tasks.
    // Code Terminal is the only legacy workstation retained in Practical Studio.
    // Route explicit coding prompts here before the generic generated-scene renderer.
    if (
      solution.taskType === "coding" ||
      (solution.targetMode === "coding" && /\\b(code|program|python|javascript|terminal|script)\\b/i.test(solution.query))
    ) {
      return (
        <div className="w-full h-full min-h-[520px]">
          <CodingTerminalStudio />
        </div>
      );
    }

    if (solution.taskType === "generated_scene" && solution.scene) {
      return (
        <div id="practical-result-viewport" className="w-full h-full min-h-[520px]">
          <GeneratedPracticalScene
            key={solution.scene.id}
            scene={solution.scene}
            // Preserve the learner's exact prompt so scene-specific dimensions,
            // angles, chart values, calculations, and saved state use the original request.
            query={solution.query}
            modelParameters={solution.labeledVisual.keyParameters}
            diagramDescription={solution.labeledVisual.diagramDescription}
            formulaWorking={solution.formulaWorking || ""}
            realLifeUse={solution.suggestedAction || ""}
            // Use the solution's canonical parts on first mount. `currentParts`
            // belongs to the previous task until the parent sync effect runs;
            // passing it here briefly seeds a new scene with old components.
            initialParts={solution.parts || []}
            onPartsChange={onPartsChange}
            onSelectPart={onSelectPart}
            selectedPartId={selectedPartId}
            isLightMode={isLightMode}
          />
        </div>
      );
    }

    // If hardware assembly is requested
    if (solution.taskType === "hardware_assembly") {
      return (
        <div className="w-full h-full min-h-[520px]">
          <HardwareAssemblyWorkbench
            parts={currentParts}
            slots={solution.slots || []}
            onPartsChange={onPartsChange}
            onSelectPart={onSelectPart}
            selectedPartId={selectedPartId}
            practicalTitle={solution.summary}
          />
        </div>
      );
    }

    // If coding REPL is requested
    if (solution.taskType === "coding") {
      return (
        <div className="w-full h-full min-h-[520px]">
          <CodingTerminalStudio />
        </div>
      );
    }

    // Clarification required prompt
    if (solution.taskType === "clarification_needed") {
      return (
        <div className="w-full h-full min-h-[460px] flex items-center justify-center p-6 select-none">
          <div
            className={`max-w-xl w-full p-6 sm:p-8 rounded-2xl border backdrop-blur-md shadow-2xl text-center space-y-4 ${
              isLightMode
                ? "bg-white/95 border-slate-200 text-slate-800"
                : "bg-[#0D111A]/95 border-stone-800 text-stone-200"
            }`}
          >
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center mx-auto text-purple-400">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white mb-1">
                Describe Your Practical in Detail
              </h3>
              <p className="text-xs text-stone-400 leading-relaxed">
                {solution.clarificationQuestion ||
                  "Please specify what you would like to construct, calculate, draw, or simulate. Describe any experiment, assembly, or concept."}
              </p>
            </div>
            <div className="pt-2 border-t border-stone-800/80">
              <span className="text-[10px] font-mono uppercase tracking-wider text-stone-500 block mb-3">
                Suggested practical tasks to try:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                {[
                  "Assemble a desktop computer from individual components",
                  "Disassemble and reassemble a car engine",
                  "Calculate quadratic equation f(x) = x^2 - 4x + 3 and plot curve",
                  "Construct a labelled chemistry titration apparatus",
                ].map((eg, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onExecutePrompt?.(eg)}
                    className="p-2.5 rounded-lg border border-stone-800 bg-stone-900/60 hover:bg-stone-800 hover:border-purple-500/50 text-[11px] text-stone-300 hover:text-white transition-all group flex items-start gap-2"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5 group-hover:translate-x-0.5 transition-transform" />
                    <span>{eg}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Dynamic Universal Drag-and-Drop Workbench Mode
    if (viewMode === "workbench" || solution.taskType === "universal_simulation") {
      return (
        <div id="practical-result-viewport" className="w-full h-full min-h-[520px]">
          <DynamicUniversalWorkbench
            initialParts={currentParts}
            slots={solution.slots}
            practicalTitle={solution.summary}
            disciplineId={solution.matchedDiscipline}
            onPartsChange={onPartsChange}
            onSelectPart={onSelectPart}
            selectedPartId={selectedPartId}
            isLightMode={isLightMode}
          />
        </div>
      );
    }

    // Visual SVG & Interactive Canvas
    return (
      <div
        id="practical-result-viewport"
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
        }}
        onDrop={(e) => {
          e.preventDefault();
          const partId = e.dataTransfer.getData("partId") || e.dataTransfer.getData("text/plain");
          if (partId && solution.slots?.[0]) {
            handleSlotPart(partId, solution.slots[0].id);
          }
        }}
        className="w-full h-full min-h-[460px] flex items-center justify-center p-4 relative select-none"
      >
        <svg
          className="w-full max-w-4xl h-auto max-h-[520px] filter drop-shadow-md"
          viewBox="0 0 500 240"
        >
          {/* Subtle grid pattern background */}
          <defs>
            <pattern id="gridPat" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1E2330" strokeWidth="0.7" />
            </pattern>
            {/* Gradients */}
            <radialGradient id="pieGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#0B0E14" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="100%" height="100%" fill="url(#gridPat)" />

          {/* 1. PIE CHART PRACTICAL */}
          {solution.taskType === "pie_chart" && (
            <g transform="translate(190, 120)">
              {/* Outer circular guideline */}
              <circle r="85" fill="none" stroke="#334155" strokeWidth="1.5" strokeDasharray="3 3" />


              {/* Correctly scaled target sectors for the learner's actual dataset. */}
              {isDisassembled && (
                <g>
                  {solution.slots.map((slot, index) => {
                    const angle = Number(slot.angle ?? currentParts.find((part) => part.id === slot.expectedPartId)?.angle ?? 0);
                    const startAngle = solution.slots.slice(0, index).reduce((sum, previous) =>
                      sum + Number(previous.angle ?? currentParts.find((part) => part.id === previous.expectedPartId)?.angle ?? 0), 0);
                    const endAngle = startAngle + angle;
                    const start = { x: 85 * Math.cos(startAngle * Math.PI / 180), y: 85 * Math.sin(startAngle * Math.PI / 180) };
                    const end = { x: 85 * Math.cos(endAngle * Math.PI / 180), y: 85 * Math.sin(endAngle * Math.PI / 180) };
                    const largeArc = angle > 180 ? 1 : 0;
                    return (
                      <path
                        key={slot.id}
                        d={`M 0 0 L ${start.x} ${start.y} A 85 85 0 ${largeArc} 1 ${end.x} ${end.y} Z`}
                        fill="#1E293B"
                        fillOpacity="0.4"
                        stroke="#64748B"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                        className="cursor-pointer hover:fill-indigo-900/40 transition-all"
                        onClick={() => {
                          if (selectedPartId) handleSlotPart(selectedPartId, slot.id);
                        }}
                      />
                    );
                  })}
                </g>
              )}

              {/* Individual Pie Sectors */}
              {currentParts.map((part, pIdx) => {
                if (workspaceStage === "demonstration" && pIdx > demoStepIndex) return null;

                const isPlaced = part.currentSlotId !== null;
                const slotIndex = solution.slots.findIndex((s) => s.id === part.currentSlotId);

                // If disassembled and not placed in practice mode, don't show inside circle
                if (isDisassembled && !isPlaced && workspaceStage === "practice") return null;

                // Slice angles based on assigned slot or default
                const sliceConfigs = [
                  { d: "M 0 0 L 85 0 A 85 85 0 0 1 -42.5 73.6 Z", labelX: 42, labelY: 40, offset: isDisassembled ? { x: 12, y: 10 } : { x: 0, y: 0 } },
                  { d: "M 0 0 L -42.5 73.6 A 85 85 0 0 1 -85 0 Z", labelX: -55, labelY: 35, offset: isDisassembled ? { x: -10, y: 12 } : { x: 0, y: 0 } },
                  { d: "M 0 0 L -85 0 A 85 85 0 0 1 -26.2 -80.8 Z", labelX: -50, labelY: -35, offset: isDisassembled ? { x: -12, y: -10 } : { x: 0, y: 0 } },
                  { d: "M 0 0 L -26.2 -80.8 A 85 85 0 0 1 85 0 Z", labelX: 30, labelY: -45, offset: isDisassembled ? { x: 10, y: -12 } : { x: 0, y: 0 } },
                ];

                const cfg = sliceConfigs[slotIndex >= 0 ? slotIndex : 0];

                return (
                  <g
                    key={part.id}
                    transform={`translate(${offset.x}, ${offset.y})`}
                    className="cursor-pointer transition-transform duration-300"
                    onClick={() => onSelectPart?.(part)}
                  >
                    <path
                      d={path}
                      fill={part.color}
                      fillOpacity={selectedPartId === part.id || (workspaceStage === "demonstration" && pIdx === demoStepIndex) ? 0.95 : 0.8}
                      stroke={selectedPartId === part.id || (workspaceStage === "demonstration" && pIdx === demoStepIndex) ? "#FFFFFF" : "#0F172A"}
                      strokeWidth={selectedPartId === part.id || (workspaceStage === "demonstration" && pIdx === demoStepIndex) ? "2.5" : "1.5"}
                    />
                    {showLabels && (
                      <text x={label.x} y={label.y} fill="#FFFFFF" fontSize="9" fontWeight="bold" textAnchor="middle">
                        {part.name.length > 14 ? part.name.slice(0, 12) + "…" : part.name}
                      </text>
                    )}
                  </g>
                );
              })}

              <circle cx="0" cy="0" r="4" fill="#FFFFFF" />

              {/* Right side Key / Legend */}
              <g transform="translate(140, -60)">
                <text x="0" y="0" fill="#94A3B8" fontSize="10" fontWeight="bold" letterSpacing="1">
                  SECTOR BREAKDOWN:
                </text>
                {currentParts.map((p, idx) => {
                  if (workspaceStage === "demonstration" && idx > demoStepIndex) return null;
                  return (
                    <g key={p.id} transform={`translate(0, ${18 + idx * 24})`}>
                      <rect width="12" height="12" rx="3" fill={p.color} />
                      <text x="18" y="10" fill="#F1F5F9" fontSize="10" fontWeight="600">
                        {p.name}
                      </text>
                      <text x="18" y="21" fill="#94A3B8" fontSize="8">
                        {p.value} ({p.angle}°) {p.currentSlotId || workspaceStage === "demonstration" ? "✓ Positioned" : "⚠ In Tray"}
                      </text>
                    </g>
                  );
                })}
              </g>
            </g>
          )}

          {/* 2. BEARING & VECTOR PRACTICAL */}
          {solution.taskType === "bearing" && (() => {
            const bearingAngle = solution.interactiveState?.bearing || 54;
            const backBearing = (bearingAngle + 180) % 360;
            const rad = (bearingAngle * Math.PI) / 180;
            const targetX = 220 + 95 * Math.sin(rad);
            const targetY = 160 - 95 * Math.cos(rad);
            const isTargetPlaced = currentParts.find((p) => p.id === "part-target-waypoint")?.currentSlotId !== null || workspaceStage === "demonstration";
            const showAngle = workspaceStage !== "demonstration" || demoStepIndex >= 1;
            const showVector = workspaceStage !== "demonstration" || demoStepIndex >= 2;
            const showTarget = workspaceStage !== "demonstration" || demoStepIndex >= 3;

            return (
              <g>
                {/* 360° Compass Dial Ring */}
                <circle cx="220" cy="160" r="100" fill="none" stroke="#1E293B" strokeWidth="2" />
                <circle cx="220" cy="160" r="100" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="2 4" />

                {/* Cardinal Points */}
                <text x="220" y="52" fill="#38BDF8" fontSize="11" fontWeight="bold" textAnchor="middle">N 000°</text>
                <text x="328" y="164" fill="#94A3B8" fontSize="9" fontWeight="bold">E 090°</text>
                <text x="220" y="272" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="middle">S 180°</text>
                <text x="110" y="164" fill="#94A3B8" fontSize="9" fontWeight="bold">W 270°</text>

                {/* True North Reference Axis */}
                <line x1="220" y1="160" x2="220" y2="60" stroke="#38BDF8" strokeWidth="2" strokeDasharray="4 2" />
                <polygon points="220,55 216,65 224,65" fill="#38BDF8" />

                {/* Station A (Origin) */}
                <circle cx="220" cy="160" r="5" fill="#F59E0B" />
                <text x="205" y="178" fill="#F59E0B" fontSize="10" fontWeight="bold">Station A (0,0)</text>

                {/* Departure & Latitude Orthogonal Legs */}
                {showTarget && (
                  <>
                    <line x1="220" y1="160" x2={targetX} y2="160" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="3 3" />
                    <line x1={targetX} y1="160" x2={targetX} y2={targetY} stroke="#A855F7" strokeWidth="1.5" strokeDasharray="3 3" />
                    {showLabels && (
                      <>
                        <text x={(220 + targetX) / 2} y="172" fill="#38BDF8" fontSize="8" textAnchor="middle">ΔX Departure</text>
                        <text x={targetX + 6} y={(160 + targetY) / 2} fill="#A855F7" fontSize="8">ΔY Latitude</text>
                      </>
                    )}
                  </>
                )}

                {/* Azimuth Clockwise Arc */}
                {showAngle && (
                  <>
                    <path
                      d={`M 220 110 A 50 50 0 0 1 ${220 + 50 * Math.sin(rad)} ${160 - 50 * Math.cos(rad)}`}
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="2"
                    />
                    <text x="235" y="105" fill="#F59E0B" fontSize="9" fontWeight="bold">θ = {bearingAngle}°</text>
                  </>
                )}

                {/* Main Vector Ray & Target Station B */}
                {showVector && (
                  isTargetPlaced || showTarget ? (
                    <g>
                      <line x1="220" y1="160" x2={targetX} y2={targetY} stroke="#10B981" strokeWidth="3" />
                      <circle cx={targetX} cy={targetY} r="6" fill="#10B981" />
                      <polygon
                        points={`${targetX},${targetY} ${targetX - 7 * Math.sin(rad - 0.4)},${targetY + 7 * Math.cos(rad - 0.4)} ${targetX - 7 * Math.sin(rad + 0.4)},${targetY + 7 * Math.cos(rad + 0.4)}`}
                        fill="#10B981"
                      />
                      <text x={targetX + 10} y={targetY - 5} fill="#10B981" fontSize="10" fontWeight="bold">
                        Station B (Target)
                      </text>
                      <text x={targetX + 10} y={targetY + 8} fill="#94A3B8" fontSize="8">
                        Back Bearing: {backBearing}°
                      </text>
                    </g>
                  ) : (
                    <g
                      className="cursor-pointer"
                      onClick={() => handleSlotPart("part-target-waypoint", "slot-waypoint")}
                    >
                      <circle cx={targetX} cy={targetY} r="10" fill="#EF4444" fillOpacity="0.3" stroke="#EF4444" strokeWidth="2" strokeDasharray="3 3" />
                      <text x={targetX + 12} y={targetY} fill="#EF4444" fontSize="9" fontWeight="bold">
                        Click to Place Station B at {bearingAngle}°
                      </text>
                    </g>
                  )
                )}

                {/* Right side Formula Card */}
                <g transform="translate(370, 70)">
                  <rect width="115" height="120" rx="8" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
                  <text x="10" y="18" fill="#38BDF8" fontSize="9" fontWeight="bold">COORDINATE SPECS</text>
                  <text x="10" y="38" fill="#94A3B8" fontSize="8">Forward: <tspan fill="#F1F5F9" fontWeight="bold">{bearingAngle}°</tspan></text>
                  <text x="10" y="55" fill="#94A3B8" fontSize="8">Back: <tspan fill="#F59E0B" fontWeight="bold">{backBearing}°</tspan></text>
                  <text x="10" y="72" fill="#94A3B8" fontSize="8">ΔX: <tspan fill="#38BDF8">{solution.labeledVisual.keyParameters[2]?.value}</tspan></text>
                  <text x="10" y="89" fill="#94A3B8" fontSize="8">ΔY: <tspan fill="#A855F7">{solution.labeledVisual.keyParameters[3]?.value}</tspan></text>
                  <text x="10" y="106" fill="#10B981" fontSize="8">Quadrant: North-East</text>
                </g>
              </g>
            );
          })()}

          {/* 3. LINEAR EQUATION & ALGEBRA */}
          {solution.taskType === "linear_equation" && (
            <g transform="translate(40, 25)">
              {/* Algebraic Steps Box */}
              <rect width="240" height="190" rx="10" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
              <text x="15" y="24" fill="#38BDF8" fontSize="10" fontWeight="bold" letterSpacing="0.5">
                ALGEBRAIC DERIVATION:
              </text>
              <g transform="translate(15, 45)" className="space-y-3 font-mono text-[11px]">
                <text y="0" fill="#E2E8F0" fontSize="11" fontWeight="bold">Original: 3x + 12 = 27</text>
                <text y="24" fill="#94A3B8" fontSize="10">Subtract 12: 3x = 27 - 12</text>
                <text y="48" fill="#94A3B8" fontSize="10">Simplify: 3x = 15</text>
                <text y="72" fill="#94A3B8" fontSize="10">Divide by 3: x = 15 / 3</text>
                <text y="98" fill="#10B981" fontSize="12" fontWeight="bold">Root Solution: x = 5</text>
                <text y="122" fill="#F59E0B" fontSize="9">Proof: 3(5) + 12 = 27 ✓</text>
              </g>

              {/* Right Coordinate Graph f(x) = 3x - 15 */}
              <g transform="translate(260, 0)">
                <rect width="180" height="190" rx="10" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
                <text x="15" y="22" fill="#A855F7" fontSize="9" fontWeight="bold">CARTESIAN PLOT: f(x) = 3x - 15</text>

                {/* Axes */}
                <line x1="25" y1="140" x2="165" y2="140" stroke="#475569" strokeWidth="1.5" />
                <line x1="60" y1="35" x2="60" y2="175" stroke="#475569" strokeWidth="1.5" />
                <text x="165" y="137" fill="#64748B" fontSize="8">x</text>
                <text x="65" y="42" fill="#64748B" fontSize="8">y</text>

                {/* Linear Function Line */}
                <line x1="30" y1="175" x2="155" y2="45" stroke="#38BDF8" strokeWidth="2.5" />

                {/* Root Intercept at (5, 0) */}
                <circle cx="120" cy="140" r="5" fill="#10B981" />
                <text x="120" y="155" fill="#10B981" fontSize="9" fontWeight="bold" textAnchor="middle">x = 5</text>
                <text x="120" y="167" fill="#64748B" fontSize="7" textAnchor="middle">Root Intercept (5, 0)</text>
              </g>
            </g>
          )}

          {/* 4. CHEMISTRY TITRATION APPARATUS */}
          {solution.taskType === "chemistry_titration" && (
            <g transform="translate(130, 20)">
              {/* Retort Stand */}
              <rect x="50" y="195" width="140" height="12" rx="3" fill="#475569" />
              <rect x="70" y="25" width="8" height="175" fill="#64748B" />
              {/* Stand Clamp */}
              <rect x="75" y="70" width="45" height="6" fill="#94A3B8" />

              {/* Burette Tube (50mL graduated) */}
              <rect x="115" y="20" width="16" height="120" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
              {/* Fluid level inside burette */}
              <rect
                x="117"
                y={22 + (50 - titrationDrops) * 1.5}
                width="12"
                height={Math.max(4, titrationDrops * 1.5)}
                fill="#38BDF8"
                fillOpacity="0.75"
              />
              {/* Graduation markings */}
              {[30, 50, 70, 90, 110].map((y, idx) => (
                <line key={idx} x1="125" y1={y} x2="131" y2={y} stroke="#FFFFFF" strokeWidth="1" />
              ))}

              {/* Stopcock Valve */}
              <g
                className="cursor-pointer"
                onClick={() => {
                  setValveOpen(!valveOpen);
                  if (!valveOpen) {
                    setTitrationDrops((prev) => Math.min(prev + 1, 50));
                    toast.info("Dispensed 1.0 mL titrant dropwise.");
                  }
                }}
              >
                <polygon points="120,140 126,145 120,150" fill={valveOpen ? "#10B981" : "#EF4444"} />
                <circle cx="123" cy="145" r="4" fill="#FFFFFF" />
              </g>

              {/* Dripping drops if valve open */}
              {valveOpen && (
                <circle cx="123" cy="160" r="2.5" fill="#38BDF8" className="animate-ping" />
              )}

              {/* Conical Flask */}
              <path
                d="M 116 165 L 130 165 L 155 200 L 91 200 Z"
                fill={titrationDrops >= 25 ? "#F472B6" : "#E2E8F0"}
                fillOpacity={titrationDrops >= 25 ? 0.85 : 0.4}
                stroke="#94A3B8"
                strokeWidth="2"
              />
              <text x="123" y="195" fill="#FFFFFF" fontSize="8" fontWeight="bold" textAnchor="middle">
                {titrationDrops >= 25 ? "Endpoint Pink (pH 7.0)" : "Clear Acidic"}
              </text>

              {/* Right Side Digital Telemetry Readout */}
              <g transform="translate(190, 30)">
                <rect width="160" height="150" rx="8" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
                <text x="12" y="20" fill="#38BDF8" fontSize="9" fontWeight="bold">TITRATION TELEMETRY</text>
                <text x="12" y="42" fill="#94A3B8" fontSize="8">Burette Volume: <tspan fill="#F1F5F9" fontWeight="bold">{titrationDrops}.0 mL</tspan></text>
                <text x="12" y="60" fill="#94A3B8" fontSize="8">Current pH: <tspan fill={titrationDrops >= 25 ? "#10B981" : "#F59E0B"} fontWeight="bold">{(2.0 + (titrationDrops / 25) * 5.0).toFixed(1)}</tspan></text>
                <text x="12" y="78" fill="#94A3B8" fontSize="8">Indicator: Phenolphthalein</text>
                <text x="12" y="96" fill="#94A3B8" fontSize="8">Valve: <tspan fill={valveOpen ? "#10B981" : "#EF4444"}>{valveOpen ? "OPEN (Flowing)" : "CLOSED"}</tspan></text>

                {/* Valve Click Button in SVG */}
                <g
                  className="cursor-pointer"
                  onClick={() => {
                    const next = !valveOpen;
                    setValveOpen(next);
                    if (next) setTitrationDrops((prev) => Math.min(prev + 1, 50));
                  }}
                >
                  <rect x="12" y="110" width="136" height="26" rx="6" fill="#1E293B" stroke="#38BDF8" strokeWidth="1" />
                  <text x="80" y="126" fill="#38BDF8" fontSize="9" fontWeight="bold" textAnchor="middle">
                    {valveOpen ? "STOP VALVE" : "DISPENSE DROP (+1mL)"}
                  </text>
                </g>
              </g>
            </g>
          )}

          {/* 5. GEOGRAPHY DIAGRAM & CONTOUR ELEVATION */}
          {solution.taskType === "geography_diagram" && (
            <g transform="translate(50, 20)">
              {/* Concentric Contour Rings */}
              <g transform="translate(140, 100)">
                <ellipse rx="110" ry="75" fill="#0F172A" stroke="#10B981" strokeWidth="2" />
                <text x="0" y="72" fill="#10B981" fontSize="8" textAnchor="middle">100m Contour Base</text>

                <ellipse rx="80" ry="52" fill="#0B132B" stroke="#F59E0B" strokeWidth="2" />
                <text x="0" y="50" fill="#F59E0B" fontSize="8" textAnchor="middle">200m Slope</text>

                <ellipse rx="50" ry="32" fill="#1C1917" stroke="#EF4444" strokeWidth="2" />
                <text x="0" y="30" fill="#EF4444" fontSize="8" textAnchor="middle">300m Ridge</text>

                <circle cx="0" cy="0" r="14" fill="#8B5CF6" fillOpacity="0.4" stroke="#8B5CF6" strokeWidth="2" />
                <text x="0" y="4" fill="#FFFFFF" fontSize="9" fontWeight="bold" textAnchor="middle">▲ 412m</text>
              </g>

              {/* Right Side Elevation Profile */}
              <g transform="translate(270, 10)">
                <rect width="160" height="180" rx="8" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
                <text x="12" y="20" fill="#38BDF8" fontSize="9" fontWeight="bold">TRANSECT PROFILE X - Y</text>
                {/* Elevation profile curve */}
                <path
                  d="M 20 140 Q 50 140, 70 95 Q 90 50, 110 50 Q 130 95, 150 140"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2.5"
                />
                <circle cx="110" cy="50" r="4" fill="#8B5CF6" />
                <text x="110" y="42" fill="#8B5CF6" fontSize="8" fontWeight="bold" textAnchor="middle">Summit 412m</text>
                <text x="20" y="155" fill="#64748B" fontSize="7">X (West 100m)</text>
                <text x="140" y="155" fill="#64748B" fontSize="7">Y (East 100m)</text>
              </g>
            </g>
          )}

          {/* 6. ARCHITECTURAL BUILDING SITE PLAN */}
          {solution.taskType === "building_site_plan" && (
            <g transform="translate(60, 20)">
              {/* Cadastral Plot Boundary (30m x 20m) */}
              <rect x="40" y="20" width="280" height="160" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
              <text x="180" y="15" fill="#38BDF8" fontSize="9" fontWeight="bold" textAnchor="middle">
                30.0m FRONTAGE BOUNDARY
              </text>
              <text x="35" y="100" fill="#38BDF8" fontSize="8" textAnchor="end">20.0m</text>

              {/* Mandatory 3.0m Statutory Setback Line */}
              <rect x="65" y="45" width="230" height="110" fill="none" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="4 3" />
              <text x="70" y="58" fill="#F59E0B" fontSize="7">Training setback envelope (3.0m)</text>

              {/* Main Residential Building Footprint (15m x 10m) */}
              <g
                transform={`translate(${buildingPos.x - 70}, ${buildingPos.y - 35})`}
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(event) => {
                  event.stopPropagation();
                  const svg = event.currentTarget.ownerSVGElement;
                  if (!svg) return;
                  const rect = svg.getBoundingClientRect();
                  const pointX = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 500 - 60;
                  const pointY = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 240 - 20;
                  buildingDragRef.current = {
                    pointerId: event.pointerId,
                    offsetX: buildingPos.x - pointX,
                    offsetY: buildingPos.y - pointY,
                  };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  const drag = buildingDragRef.current;
                  if (!drag || drag.pointerId !== event.pointerId) return;
                  const svg = event.currentTarget.ownerSVGElement;
                  if (!svg) return;
                  const rect = svg.getBoundingClientRect();
                  const pointX = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 500 - 60;
                  const pointY = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 240 - 20;
                  setBuildingPos({
                    x: Math.max(110, Math.min(250, pointX + drag.offsetX)),
                    y: Math.max(55, Math.min(145, pointY + drag.offsetY)),
                  });
                }}
                onPointerUp={(event) => {
                  if (buildingDragRef.current?.pointerId !== event.pointerId) return;
                  buildingDragRef.current = null;
                  event.currentTarget.releasePointerCapture(event.pointerId);
                }}
                onPointerCancel={() => { buildingDragRef.current = null; }}
              >
                <rect width="140" height="70" rx="4" fill="#10B981" fillOpacity="0.8" stroke="#FFFFFF" strokeWidth="2" />
                <text x="70" y="32" fill="#FFFFFF" fontSize="9" fontWeight="bold" textAnchor="middle">
                  DRAG TO POSITION
                </text>
                <text x="70" y="46" fill="#F1F5F9" fontSize="8" textAnchor="middle">
                  15.0m × 10.0m (150 m²)
                </text>
              </g>

              {/* True North Arrow */}
              <g transform="translate(345, 45)">
                <line x1="0" y1="30" x2="0" y2="0" stroke="#EF4444" strokeWidth="2" />
                <polygon points="0,0 -4,10 4,10" fill="#EF4444" />
                <text x="0" y="-4" fill="#EF4444" fontSize="9" fontWeight="bold" textAnchor="middle">N</text>
              </g>

              {/* Driveway Access Road */}
              <rect x="40" y="185" width="280" height="15" fill="#334155" />
              <text x="180" y="196" fill="#CBD5E1" fontSize="8" textAnchor="middle">PUBLIC ACCESS ROAD</text>
            </g>
          )}

          {/* 7. ARCHAEOLOGICAL STRATIGRAPHY COMPARISON */}
          {solution.taskType === "archaeology_comparison" && (
            <g transform="translate(40, 20)">
              {/* 4 Stratum Layers */}
              <g transform="translate(0, 0)">
                {/* Stratum A */}
                <rect x="20" y="15" width="340" height="38" rx="4" fill="#3E2C1E" stroke="#854D0E" strokeWidth="1.5" />
                <text x="35" y="32" fill="#FDE68A" fontSize="9" fontWeight="bold">STRATUM A (Topsoil c. 1300+ CE): Desert Sand & Post-Abandonment Rubble</text>
                <text x="35" y="45" fill="#D97706" fontSize="8">Artifacts: Windblown glass trade beads</text>

                {/* Stratum B */}
                <rect x="20" y="58" width="340" height="42" rx="4" fill="#452C1E" stroke="#B45309" strokeWidth="1.5" />
                <text x="35" y="76" fill="#FCD34D" fontSize="9" fontWeight="bold">STRATUM B (Imperial Peak c. 950 - 1200 CE): Stone Architecture & Andalusian Ceramics</text>
                <text x="35" y="89" fill="#F59E0B" fontSize="8">Artifacts: Glazed trade pottery, Arabic epigraphy, brass gold weights</text>

                {/* Stratum C */}
                <rect x="20" y="105" width="340" height="42" rx="4" fill="#2E1C14" stroke="#DC2626" strokeWidth="1.5" />
                <text x="35" y="123" fill="#FCA5A5" fontSize="9" fontWeight="bold">STRATUM C (Indigenous Iron Age c. 700 - 950 CE): Bloomery Slag & Forged Weapons</text>
                <text x="35" y="136" fill="#EF4444" fontSize="8">Artifacts: High-density iron tuyères, forged iron spearheads</text>

                {/* Stratum D */}
                <rect x="20" y="152" width="340" height="38" rx="4" fill="#1C1917" stroke="#57534E" strokeWidth="1.5" />
                <text x="35" y="170" fill="#D6D3D1" fontSize="9" fontWeight="bold">STRATUM D (Bedrock c. 400 CE): Geological Granite Base & Pre-Urban Settlement</text>
              </g>

              {/* Depth Scale Marker */}
              <g transform="translate(375, 15)">
                <line x1="0" y1="0" x2="0" y2="175" stroke="#94A3B8" strokeWidth="2" />
                <text x="8" y="15" fill="#94A3B8" fontSize="7">0.0m</text>
                <text x="8" y="60" fill="#94A3B8" fontSize="7">1.0m</text>
                <text x="8" y="110" fill="#94A3B8" fontSize="7">2.0m</text>
                <text x="8" y="160" fill="#94A3B8" fontSize="7">3.5m Depth</text>
              </g>
            </g>
          )}

          {/* 9. CAR ENGINE ASSEMBLY & 4-STROKE OTTO CYCLE */}
          {solution.taskType === "engine_assembly" && (() => {
            const blockPlaced = currentParts.find((p) => p.id === "part-eng-block")?.currentSlotId !== null;
            const crankPlaced = currentParts.find((p) => p.id === "part-eng-crank")?.currentSlotId !== null;
            const rodPlaced = currentParts.find((p) => p.id === "part-eng-rod")?.currentSlotId !== null;
            const pistonPlaced = currentParts.find((p) => p.id === "part-eng-piston")?.currentSlotId !== null;
            const camPlaced = currentParts.find((p) => p.id === "part-eng-cam")?.currentSlotId !== null;
            const valvesPlaced = currentParts.find((p) => p.id === "part-eng-valves")?.currentSlotId !== null;
            const sparkPlaced = currentParts.find((p) => p.id === "part-eng-spark")?.currentSlotId !== null;

            const pistonOffsets = [115, 75, 115, 75];
            const pistonY = pistonOffsets[engineCycleIndex];
            const isPowerStroke = engineCycleIndex === 2;
            const isIntakeStroke = engineCycleIndex === 0;
            const isExhaustStroke = engineCycleIndex === 3;

            return (
              <g transform="translate(60, 10)">
                {/* Engine Cylinder Block Casting */}
                {blockPlaced ? (
                  <g className="cursor-pointer" onClick={() => onSelectPart?.(currentParts.find(p => p.id === "part-eng-block") || null)}>
                    <path
                      d="M 120 40 L 260 40 L 260 170 L 280 170 L 280 210 L 100 210 L 100 170 L 120 170 Z"
                      fill="#1E293B"
                      stroke="#475569"
                      strokeWidth="2.5"
                    />
                    <rect x="150" y="55" width="80" height="110" fill="#0B0D13" stroke="#334155" strokeWidth="1.5" />
                    <text x="110" y="52" fill="#64748B" fontSize="8" fontWeight="bold">CYLINDER BORE (85mm)</text>
                  </g>
                ) : (
                  <g
                    className="cursor-pointer"
                    onClick={() => selectedPartId && handleSlotPart(selectedPartId, "slot-eng-block")}
                  >
                    <rect x="100" y="40" width="180" height="170" rx="6" fill="#1E293B" fillOpacity="0.2" stroke="#64748B" strokeWidth="1.5" strokeDasharray="4 4" />
                    <text x="190" y="125" fill="#94A3B8" fontSize="10" fontWeight="bold" textAnchor="middle">
                      Slot 1: Click to Mount Cylinder Block
                    </text>
                  </g>
                )}

                {/* Crankshaft Main Journal at bottom */}
                {crankPlaced ? (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectPart?.(currentParts.find(p => p.id === "part-eng-crank") || null)}
                    transform="translate(190, 185)"
                  >
                    <circle cx="0" cy="0" r="22" fill="#0284C7" fillOpacity="0.8" stroke="#38BDF8" strokeWidth="2" />
                    <circle cx="0" cy="0" r="8" fill="#F8FAFC" />
                    <path
                      d={`M 0 0 L ${16 * Math.cos(engineCycleIndex * Math.PI / 2)} ${16 * Math.sin(engineCycleIndex * Math.PI / 2)}`}
                      stroke="#FBBF24"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    {showLabels && <text x="26" y="4" fill="#38BDF8" fontSize="8" fontWeight="bold">Crankshaft (75 Nm)</text>}
                  </g>
                ) : (
                  <g
                    className="cursor-pointer"
                    onClick={() => selectedPartId && handleSlotPart(selectedPartId, "slot-eng-crank")}
                  >
                    <circle cx="190" cy="185" r="22" fill="#0284C7" fillOpacity="0.15" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="3 3" />
                    <text x="190" y="189" fill="#38BDF8" fontSize="8" textAnchor="middle">Slot Crankshaft</text>
                  </g>
                )}

                {/* Connecting Rod */}
                {rodPlaced ? (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectPart?.(currentParts.find(p => p.id === "part-eng-rod") || null)}
                  >
                    <line
                      x1="190"
                      y1={pistonY + 20}
                      x2="190"
                      y2="185"
                      stroke="#F59E0B"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    <circle cx="190" cy={pistonY + 20} r="4" fill="#FEF08A" />
                    {showLabels && <text x="200" y={(pistonY + 205) / 2} fill="#F59E0B" fontSize="8">Connecting Rod</text>}
                  </g>
                ) : (
                  <g
                    className="cursor-pointer"
                    onClick={() => selectedPartId && handleSlotPart(selectedPartId, "slot-eng-rod")}
                  >
                    <line x1="190" y1="110" x2="190" y2="180" stroke="#F59E0B" strokeWidth="2" strokeDasharray="3 3" />
                    <text x="205" y="150" fill="#F59E0B" fontSize="8">Slot Rod</text>
                  </g>
                )}

                {/* Piston & Compression Rings */}
                {pistonPlaced ? (
                  <g
                    className="cursor-pointer transition-transform duration-300"
                    onClick={() => onSelectPart?.(currentParts.find(p => p.id === "part-eng-piston") || null)}
                    transform={`translate(155, ${pistonY})`}
                  >
                    <rect width="70" height="35" rx="3" fill="#10B981" fillOpacity="0.85" stroke="#34D399" strokeWidth="2" />
                    <line x1="2" y1="8" x2="68" y2="8" stroke="#047857" strokeWidth="1.5" />
                    <line x1="2" y1="14" x2="68" y2="14" stroke="#047857" strokeWidth="1.5" />
                    <line x1="2" y1="20" x2="68" y2="20" stroke="#047857" strokeWidth="1.5" />
                    <text x="35" y="24" fill="#FFFFFF" fontSize="9" fontWeight="bold" textAnchor="middle">
                      PISTON (85mm)
                    </text>
                  </g>
                ) : (
                  <g
                    className="cursor-pointer"
                    onClick={() => selectedPartId && handleSlotPart(selectedPartId, "slot-eng-piston")}
                  >
                    <rect x="155" y="90" width="70" height="35" rx="3" fill="#10B981" fillOpacity="0.15" stroke="#10B981" strokeWidth="1.5" strokeDasharray="3 3" />
                    <text x="190" y="112" fill="#10B981" fontSize="8" fontWeight="bold" textAnchor="middle">Slot Piston</text>
                  </g>
                )}

                {/* Overhead Camshaft & Valves in Cylinder Head */}
                {camPlaced ? (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectPart?.(currentParts.find(p => p.id === "part-eng-cam") || null)}
                    transform="translate(190, 30)"
                  >
                    <circle cx="0" cy="0" r="14" fill="#A855F7" fillOpacity="0.8" stroke="#D8B4FE" strokeWidth="2" />
                    <polygon points="0,-12 8,6 -8,6" fill="#F3E8FF" />
                    {showLabels && <text x="18" y="4" fill="#A855F7" fontSize="8" fontWeight="bold">DOHC Camshaft</text>}
                  </g>
                ) : (
                  <g
                    className="cursor-pointer"
                    onClick={() => selectedPartId && handleSlotPart(selectedPartId, "slot-eng-cam")}
                  >
                    <circle cx="190" cy="30" r="14" fill="#A855F7" fillOpacity="0.15" stroke="#A855F7" strokeWidth="1.5" strokeDasharray="3 3" />
                    <text x="190" y="34" fill="#A855F7" fontSize="7" textAnchor="middle">Camshaft</text>
                  </g>
                )}

                {/* Intake & Exhaust Valves */}
                {valvesPlaced ? (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectPart?.(currentParts.find(p => p.id === "part-eng-valves") || null)}
                  >
                    <line x1="162" y1={isIntakeStroke ? "42" : "36"} x2="162" y2={isIntakeStroke ? "58" : "52"} stroke="#EC4899" strokeWidth="3" />
                    <polygon points={isIntakeStroke ? "154,58 170,58 162,54" : "154,52 170,52 162,48"} fill="#EC4899" />

                    <line x1="218" y1={isExhaustStroke ? "42" : "36"} x2="218" y2={isExhaustStroke ? "58" : "52"} stroke="#EC4899" strokeWidth="3" />
                    <polygon points={isExhaustStroke ? "210,58 226,58 218,54" : "210,52 226,52 218,48"} fill="#EC4899" />
                  </g>
                ) : (
                  <g
                    className="cursor-pointer"
                    onClick={() => selectedPartId && handleSlotPart(selectedPartId, "slot-eng-valves")}
                  >
                    <circle cx="162" cy="48" r="6" fill="#EC4899" fillOpacity="0.2" stroke="#EC4899" strokeWidth="1" strokeDasharray="2 2" />
                    <circle cx="218" cy="48" r="6" fill="#EC4899" fillOpacity="0.2" stroke="#EC4899" strokeWidth="1" strokeDasharray="2 2" />
                  </g>
                )}

                {/* High-Voltage Spark Plug at Top Center */}
                {sparkPlaced ? (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectPart?.(currentParts.find(p => p.id === "part-eng-spark") || null)}
                    transform="translate(190, 20)"
                  >
                    <rect x="-4" y="-12" width="8" height="24" rx="2" fill="#FBBF24" stroke="#FDE68A" strokeWidth="1.5" />
                    <line x1="0" y1="12" x2="0" y2="18" stroke="#F8FAFC" strokeWidth="1.5" />
                    {isPowerStroke && (
                      <g>
                        <circle cx="0" cy="22" r="10" fill="#EF4444" fillOpacity="0.5" className="animate-ping" />
                        <circle cx="0" cy="22" r="5" fill="#FEF08A" />
                        <text x="12" y="25" fill="#EF4444" fontSize="8" fontWeight="bold">⚡ 25kV SPARK</text>
                      </g>
                    )}
                    {showLabels && <text x="-8" y="-16" fill="#FBBF24" fontSize="8" fontWeight="bold" textAnchor="end">Spark Plug</text>}
                  </g>
                ) : (
                  <g
                    className="cursor-pointer"
                    onClick={() => selectedPartId && handleSlotPart(selectedPartId, "slot-eng-spark")}
                  >
                    <rect x="186" y="8" width="8" height="24" rx="2" fill="#FBBF24" fillOpacity="0.15" stroke="#FBBF24" strokeWidth="1.5" strokeDasharray="2 2" />
                  </g>
                )}

                {/* Right Side: Four-Stroke Cycle Controls & Engine Telemetry */}
                <g transform="translate(300, 20)">
                  <rect width="145" height="185" rx="8" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
                  <text x="12" y="18" fill="#38BDF8" fontSize="9" fontWeight="bold">OTTO CYCLE CONTROLLER</text>
                  <text x="12" y="34" fill="#94A3B8" fontSize="8">Current Phase:</text>
                  <text x="12" y="48" fill={isPowerStroke ? "#EF4444" : "#10B981"} fontSize="10" fontWeight="bold">
                    {strokeNames[engineCycleIndex]}
                  </text>

                  {/* Advance Stroke Button */}
                  <g
                    className="cursor-pointer"
                    onClick={() => {
                      setEngineCycleIndex((prev) => (prev + 1) % 4);
                      toast.info(`Engine advanced to ${strokeNames[(engineCycleIndex + 1) % 4]}`);
                    }}
                  >
                    <rect x="12" y="60" width="121" height="24" rx="5" fill="#1E293B" stroke="#38BDF8" strokeWidth="1" />
                    <text x="72" y="75" fill="#38BDF8" fontSize="8" fontWeight="bold" textAnchor="middle">
                      STEP NEXT STROKE ↻
                    </text>
                  </g>

                  <line x1="12" y1="95" x2="133" y2="95" stroke="#1E293B" strokeWidth="1" />
                  <text x="12" y="110" fill="#94A3B8" fontSize="8">Displacement: <tspan fill="#F1F5F9" fontWeight="bold">1,997 cc</tspan></text>
                  <text x="12" y="125" fill="#94A3B8" fontSize="8">Bore × Stroke: <tspan fill="#F1F5F9">85 × 88 mm</tspan></text>
                  <text x="12" y="140" fill="#94A3B8" fontSize="8">Compression: <tspan fill="#F59E0B" fontWeight="bold">10.5 : 1</tspan></text>
                  <text x="12" y="155" fill="#94A3B8" fontSize="8">Crank Spec: <tspan fill="#38BDF8">75 Nm</tspan></text>
                  <text x="12" y="170" fill="#94A3B8" fontSize="8">Rod Spec: <tspan fill="#38BDF8">50 Nm</tspan></text>
                </g>
              </g>
            );
          })()}

          {/* 10. OPEN-ENDED MATHEMATICAL FUNCTION PLOT */}
          {solution.taskType === "math_expression" && (() => {
            const a = coeffA;
            const b = coeffB;
            const c = coeffC;
            const disc = b * b - 4 * a * c;
            const vertexX = a !== 0 ? -b / (2 * a) : 0;
            const vertexY = a !== 0 ? a * vertexX * vertexX + b * vertexX + c : c;

            const originX = 200;
            const originY = 110;
            const scaleX = 16;
            const scaleY = 7;

            let pathD = "";
            for (let x = -8; x <= 8; x += 0.5) {
              const y = a * x * x + b * x + c;
              const px = originX + x * scaleX;
              const py = originY - y * scaleY;
              const clampedPy = Math.max(10, Math.min(210, py));
              if (pathD === "") {
                pathD = `M ${px} ${clampedPy}`;
              } else {
                pathD += ` L ${px} ${clampedPy}`;
              }
            }

            const r1 = disc >= 0 && a !== 0 ? (-b + Math.sqrt(disc)) / (2 * a) : null;
            const r2 = disc >= 0 && a !== 0 ? (-b - Math.sqrt(disc)) / (2 * a) : null;

            return (
              <g>
                {/* 2D Cartesian Grid */}
                <line x1="50" y1={originY} x2="350" y2={originY} stroke="#475569" strokeWidth="1.5" />
                <polygon points="350,110 342,106 342,114" fill="#475569" />
                <text x="352" y="113" fill="#94A3B8" fontSize="9">x</text>

                <line x1={originX} y1="20" x2={originX} y2="200" stroke="#475569" strokeWidth="1.5" />
                <polygon points="200,20 196,28 204,28" fill="#475569" />
                <text x="204" y="24" fill="#94A3B8" fontSize="9">y</text>

                {[-6, -4, -2, 2, 4, 6].map((tx) => (
                  <g key={tx} transform={`translate(${originX + tx * scaleX}, ${originY})`}>
                    <line y1="-3" y2="3" stroke="#64748B" strokeWidth="1" />
                    <text y="14" fill="#64748B" fontSize="7" textAnchor="middle">{tx}</text>
                  </g>
                ))}

                {/* Parabolic Curve */}
                <path d={pathD} fill="none" stroke="#38BDF8" strokeWidth="2.5" />

                {/* Vertex Point */}
                <circle
                  cx={originX + vertexX * scaleX}
                  cy={Math.max(15, Math.min(205, originY - vertexY * scaleY))}
                  r="5"
                  fill="#A855F7"
                />
                <text
                  x={originX + vertexX * scaleX}
                  y={Math.max(25, Math.min(195, originY - vertexY * scaleY - 8))}
                  fill="#A855F7"
                  fontSize="8"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  Vertex ({vertexX.toFixed(1)}, {vertexY.toFixed(1)})
                </text>

                {/* Real Roots markers */}
                {r1 !== null && (
                  <g>
                    <circle cx={originX + r1 * scaleX} cy={originY} r="4" fill="#10B981" />
                    <text x={originX + r1 * scaleX} y={originY + 12} fill="#10B981" fontSize="8" fontWeight="bold" textAnchor="middle">
                      x₁={r1.toFixed(1)}
                    </text>
                  </g>
                )}
                {r2 !== null && Math.abs(r2 - (r1 ?? 0)) > 0.3 && (
                  <g>
                    <circle cx={originX + r2 * scaleX} cy={originY} r="4" fill="#10B981" />
                    <text x={originX + r2 * scaleX} y={originY + 12} fill="#10B981" fontSize="8" fontWeight="bold" textAnchor="middle">
                      x₂={r2.toFixed(1)}
                    </text>
                  </g>
                )}

                {/* Y-intercept */}
                <circle cx={originX} cy={Math.max(15, Math.min(205, originY - c * scaleY))} r="4" fill="#F59E0B" />
                <text x={originX + 8} y={Math.max(20, Math.min(200, originY - c * scaleY + 3))} fill="#F59E0B" fontSize="8">
                  (0, {c})
                </text>

                {/* Right side Dynamic Coefficients Telemetry Card */}
                <g transform="translate(365, 20)">
                  <rect width="125" height="185" rx="8" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
                  <text x="8" y="16" fill="#38BDF8" fontSize="8" fontWeight="bold">EQUATION PARAMS</text>
                  <text x="8" y="32" fill="#E2E8F0" fontSize="8" fontWeight="bold">
                    f(x) = {a}x² {b >= 0 ? "+ " + b : b}x {c >= 0 ? "+ " + c : c}
                  </text>
                  <text x="8" y="52" fill="#94A3B8" fontSize="8">Δ = {disc}</text>
                  <text x="8" y="66" fill={disc >= 0 ? "#10B981" : "#F59E0B"} fontSize="7" fontWeight="bold">
                    {disc >= 0 ? "2 Real Roots" : "Complex Roots"}
                  </text>
                  <line x1="8" y1="76" x2="117" y2="76" stroke="#1E293B" strokeWidth="1" />
                  <text x="8" y="90" fill="#94A3B8" fontSize="7">Vertex: ({vertexX.toFixed(1)}, {vertexY.toFixed(1)})</text>
                  <text x="8" y="104" fill="#94A3B8" fontSize="7">Y-Int: (0, {c})</text>
                  <text x="8" y="125" fill="#38BDF8" fontSize="7" fontWeight="bold">DYNAMIC SLIDERS</text>
                  <text x="8" y="140" fill="#94A3B8" fontSize="7">Adjust coefficients below to re-plot graph</text>
                </g>
              </g>
            );
          })()}

          {/* 11. PHOTOGRAPHIC TECHNICAL DIAGNOSIS & COMPONENT OVERLAY */}
          {solution.taskType === "photo_diagnosis" && (() => {
            const hasImage = Boolean(solution.attachedImageUrl);

            return (
              <g transform="translate(40, 15)">
                {hasImage ? (
                  <image
                    href={solution.attachedImageUrl}
                    x="20"
                    y="10"
                    width="310"
                    height="190"
                    preserveAspectRatio="xMidYMid meet"
                  />
                ) : (
                  <g>
                    <rect x="20" y="10" width="310" height="190" rx="8" fill="#0A1A14" stroke="#10B981" strokeWidth="1.5" />
                    <path d="M 40 40 L 140 70 L 220 70 L 280 85" fill="none" stroke="#059669" strokeWidth="2" />
                    <path d="M 40 160 L 190 155 L 260 155 L 310 145" fill="none" stroke="#047857" strokeWidth="1.5" />
                    <rect x="60" y="60" width="60" height="80" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1" />
                    <text x="90" y="105" fill="#94A3B8" fontSize="8" fontWeight="bold" textAnchor="middle">MAIN MCU</text>
                    <rect x="270" y="75" width="20" height="20" rx="2" fill="#EF4444" fillOpacity="0.4" stroke="#EF4444" strokeWidth="1.5" />
                    <rect x="300" y="135" width="20" height="15" rx="2" fill="#F59E0B" fillOpacity="0.4" stroke="#F59E0B" strokeWidth="1.5" />
                  </g>
                )}

                {/* 4 Diagnostic Test Pins */}
                <g
                  className="cursor-pointer"
                  onClick={() => {
                    setActivePinId("slot-pin-1");
                    toast.info("Pin 1 Selected: DC Input Rail (12.0V Nominal)");
                  }}
                  transform="translate(140, 70)"
                >
                  <circle cx="0" cy="0" r="10" fill={activePinId === "slot-pin-1" ? "#EF4444" : "#1E293B"} stroke="#EF4444" strokeWidth="2" />
                  <circle cx="0" cy="0" r="3" fill="#FFFFFF" />
                  <text x="14" y="4" fill="#EF4444" fontSize="8" fontWeight="bold">Pin 1: V_IN</text>
                </g>

                <g
                  className="cursor-pointer"
                  onClick={() => {
                    setActivePinId("slot-pin-2");
                    toast.info("Pin 2 Selected: Chassis Ground Plane (0.0V)");
                  }}
                  transform="translate(190, 155)"
                >
                  <circle cx="0" cy="0" r="10" fill={activePinId === "slot-pin-2" ? "#38BDF8" : "#1E293B"} stroke="#38BDF8" strokeWidth="2" />
                  <circle cx="0" cy="0" r="3" fill="#FFFFFF" />
                  <text x="14" y="4" fill="#38BDF8" fontSize="8" fontWeight="bold">Pin 2: GND</text>
                </g>

                <g
                  className="cursor-pointer"
                  onClick={() => {
                    setActivePinId("slot-pin-3");
                    toast.warning("Pin 3 Selected: suspect component zone. Compare the sample reading with the reference rail.");
                  }}
                  transform="translate(280, 85)"
                >
                  <circle cx="0" cy="0" r="12" fill="#EF4444" fillOpacity="0.3" stroke="#EF4444" strokeWidth="2" className="animate-pulse" />
                  <circle cx="0" cy="0" r="4" fill="#EF4444" />
                  <text x="16" y="4" fill="#EF4444" fontSize="8" fontWeight="bold">Pin 3: Suspect Zone</text>
                </g>

                <g
                  className="cursor-pointer"
                  onClick={() => {
                    setActivePinId("slot-pin-4");
                    toast.warning("Pin 4 Selected: solder-joint inspection point. Confirm the condition with a real continuity test.");
                  }}
                  transform="translate(310, 145)"
                >
                  <circle cx="0" cy="0" r="12" fill="#F59E0B" fillOpacity="0.3" stroke="#F59E0B" strokeWidth="2" className="animate-pulse" />
                  <circle cx="0" cy="0" r="4" fill="#F59E0B" />
                  <text x="-12" y="22" fill="#F59E0B" fontSize="8" fontWeight="bold">Pin 4: Joint Check</text>
                </g>

                {/* Right Side Multimeter Telemetry HUD */}
                <g transform="translate(355, 15)">
                  <rect width="115" height="185" rx="8" fill="#0B0D13" stroke="#1E293B" strokeWidth="1" />
                  <text x="8" y="16" fill="#38BDF8" fontSize="8" fontWeight="bold">SIMULATED METER</text>
                  <rect x="8" y="24" width="99" height="28" rx="4" fill="#022C22" stroke="#059669" strokeWidth="1" />
                  <text x="57" y="42" fill="#34D399" fontSize="12" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                    {activePinId === "slot-pin-1" ? "12.04 V" : activePinId === "slot-pin-2" ? "0.00 V" : activePinId === "slot-pin-3" ? "0.42 V ⚠" : "0.08 Ω ⚠"}
                  </text>
                  <text x="8" y="66" fill="#94A3B8" fontSize="7">Sample status: <tspan fill={activePinId.includes("3") || activePinId.includes("4") ? "#F59E0B" : "#10B981"}>{activePinId.includes("3") || activePinId.includes("4") ? "SUSPECT" : "REFERENCE"}</tspan></text>
                  <text x="8" y="80" fill="#94A3B8" fontSize="7">Rail: 12.0V DC Bus</text>
                  <text x="8" y="94" fill="#94A3B8" fontSize="7">Probe COM: Chassis GND</text>
                  <line x1="8" y1="104" x2="107" y2="104" stroke="#1E293B" strokeWidth="1" />
                  <text x="8" y="118" fill="#F59E0B" fontSize="7" fontWeight="bold">REPAIR PROTOCOL:</text>
                  <text x="8" y="132" fill="#94A3B8" fontSize="6.5">1. De-solder C104</text>
                  <text x="8" y="144" fill="#94A3B8" fontSize="6.5">2. Wick excess solder</text>
                  <text x="8" y="156" fill="#94A3B8" fontSize="6.5">3. Verify &gt;500Ω to GND</text>
                  <text x="8" y="168" fill="#94A3B8" fontSize="6.5">4. Reflow 1000uF 25V</text>
                </g>
              </g>
            );
          })()}

          {/* 12. HISTORICAL EVIDENCE TRIANGULATION MATRIX */}
          {solution.taskType === "history_investigation" && (() => {
            const chroniclePlaced = currentParts.find((p) => p.id === "hist-evidence-text")?.currentSlotId !== null;
            const oralPlaced = currentParts.find((p) => p.id === "hist-evidence-oral")?.currentSlotId !== null;
            const materialPlaced = currentParts.find((p) => p.id === "hist-evidence-material")?.currentSlotId !== null;

            return (
              <g transform="translate(40, 20)">
                <line x1="100" y1="50" x2="250" y2="160" stroke="#8B5CF6" strokeWidth="2" strokeDasharray="4 3" />
                <line x1="250" y1="160" x2="380" y2="50" stroke="#8B5CF6" strokeWidth="2" strokeDasharray="4 3" />
                <line x1="380" y1="50" x2="100" y2="50" stroke="#8B5CF6" strokeWidth="2" strokeDasharray="4 3" />

                <polygon points="250,75 270,95 250,115 230,95" fill="#1E1B4B" stroke="#A855F7" strokeWidth="2" />
                <circle cx="250" cy="95" r="4" fill="#F472B6" />
                <text x="250" y="130" fill="#E9D5FF" fontSize="9" fontWeight="bold" textAnchor="middle">
                  HISTORICAL SYNTHESIS
                </text>
                <text x="250" y="142" fill="#10B981" fontSize="8" fontWeight="bold" textAnchor="middle">
                  Evidence review required
                </text>

                {/* Node 1: External Textual Chronicle */}
                {chroniclePlaced ? (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectPart?.(currentParts.find((p) => p.id === "hist-evidence-text") || null)}
                    transform="translate(40, 25)"
                  >
                    <rect width="120" height="50" rx="6" fill="#1E293B" stroke="#F59E0B" strokeWidth="2" />
                    <text x="60" y="20" fill="#F59E0B" fontSize="8" fontWeight="bold" textAnchor="middle">EXTERNAL CHRONICLES</text>
                    <text x="60" y="34" fill="#CBD5E1" fontSize="7" textAnchor="middle">Al-Bakri (1068 CE)</text>
                    <text x="60" y="44" fill="#94A3B8" fontSize="6.5" textAnchor="middle">Royal court & taxation</text>
                  </g>
                ) : (
                  <g
                    className="cursor-pointer"
                    onClick={() => selectedPartId && handleSlotPart(selectedPartId, "slot-hist-chronicle")}
                    transform="translate(40, 25)"
                  >
                    <rect width="120" height="50" rx="6" fill="#1E293B" fillOpacity="0.2" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="3 3" />
                    <text x="60" y="30" fill="#F59E0B" fontSize="8" textAnchor="middle">Slot Text Evidence</text>
                  </g>
                )}

                {/* Node 2: Indigenous Oral Tradition */}
                {oralPlaced ? (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectPart?.(currentParts.find((p) => p.id === "hist-evidence-oral") || null)}
                    transform="translate(320, 25)"
                  >
                    <rect width="120" height="50" rx="6" fill="#1E293B" stroke="#10B981" strokeWidth="2" />
                    <text x="60" y="20" fill="#10B981" fontSize="8" fontWeight="bold" textAnchor="middle">ORAL TRADITIONS</text>
                    <text x="60" y="34" fill="#CBD5E1" fontSize="7" textAnchor="middle">Soninke Dausi Epic</text>
                    <text x="60" y="44" fill="#94A3B8" fontSize="6.5" textAnchor="middle">Lineage & blacksmiths</text>
                  </g>
                ) : (
                  <g
                    className="cursor-pointer"
                    onClick={() => selectedPartId && handleSlotPart(selectedPartId, "slot-hist-oral")}
                    transform="translate(320, 25)"
                  >
                    <rect width="120" height="50" rx="6" fill="#1E293B" fillOpacity="0.2" stroke="#10B981" strokeWidth="1.5" strokeDasharray="3 3" />
                    <text x="60" y="30" fill="#10B981" fontSize="8" textAnchor="middle">Slot Oral Evidence</text>
                  </g>
                )}

                {/* Node 3: Archaeological Material Culture */}
                {materialPlaced ? (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectPart?.(currentParts.find((p) => p.id === "hist-evidence-material") || null)}
                    transform="translate(190, 145)"
                  >
                    <rect width="120" height="50" rx="6" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
                    <text x="60" y="20" fill="#38BDF8" fontSize="8" fontWeight="bold" textAnchor="middle">MATERIAL CULTURE</text>
                    <text x="60" y="34" fill="#CBD5E1" fontSize="7" textAnchor="middle">Excavation Findings</text>
                    <text x="60" y="44" fill="#94A3B8" fontSize="6.5" textAnchor="middle">Bloomery slag & lintels</text>
                  </g>
                ) : (
                  <g
                    className="cursor-pointer"
                    onClick={() => selectedPartId && handleSlotPart(selectedPartId, "slot-hist-material")}
                    transform="translate(190, 145)"
                  >
                    <rect width="120" height="50" rx="6" fill="#1E293B" fillOpacity="0.2" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="3 3" />
                    <text x="60" y="30" fill="#38BDF8" fontSize="8" textAnchor="middle">Slot Material Artifacts</text>
                  </g>
                )}
              </g>
            );
          })()}
        </svg>

        {/* Dynamic Coefficients Slider Bar for math_expression */}
        {solution.taskType === "math_expression" && (
          <div className="absolute bottom-2 left-4 right-4 bg-[#090C12]/95 border border-stone-800 rounded-xl p-2 backdrop-blur-md flex items-center justify-between gap-4 text-xs font-mono shadow-xl flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-teal-400 font-bold">f(x) =</span>
              <span className="text-stone-200 font-semibold">{coeffA}x² {coeffB >= 0 ? "+ " + coeffB : coeffB}x {coeffC >= 0 ? "+ " + coeffC : coeffC}</span>
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              <label className="flex items-center gap-1 text-[11px] text-stone-300">
                <span className="text-stone-400">a:</span>
                <input
                  type="range"
                  min="-5"
                  max="5"
                  step="0.5"
                  value={coeffA}
                  onChange={(e) => setCoeffA(parseFloat(e.target.value) || 1)}
                  className="w-16 accent-teal-400 cursor-pointer"
                />
                <span className="w-5 text-right font-bold text-teal-400">{coeffA}</span>
              </label>
              <label className="flex items-center gap-1 text-[11px] text-stone-300">
                <span className="text-stone-400">b:</span>
                <input
                  type="range"
                  min="-10"
                  max="10"
                  step="1"
                  value={coeffB}
                  onChange={(e) => setCoeffB(parseInt(e.target.value, 10))}
                  className="w-16 accent-teal-400 cursor-pointer"
                />
                <span className="w-5 text-right font-bold text-teal-400">{coeffB}</span>
              </label>
              <label className="flex items-center gap-1 text-[11px] text-stone-300">
                <span className="text-stone-400">c:</span>
                <input
                  type="range"
                  min="-10"
                  max="10"
                  step="1"
                  value={coeffC}
                  onChange={(e) => setCoeffC(parseInt(e.target.value, 10))}
                  className="w-16 accent-teal-400 cursor-pointer"
                />
                <span className="w-5 text-right font-bold text-teal-400">{coeffC}</span>
              </label>
            </div>
          </div>
        )}

        {/* Floating Validation Feedback Pill inside Canvas */}
        {validationResult && (
          <div
            className={`absolute top-4 left-4 right-4 sm:right-auto sm:max-w-md p-3 rounded-xl border backdrop-blur-md shadow-2xl flex items-start gap-2.5 z-20 transition-all ${
              validationResult.success
                ? "bg-emerald-950/85 border-emerald-500/60 text-emerald-200"
                : "bg-amber-950/85 border-amber-500/60 text-amber-200"
            }`}
          >
            {validationResult.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <span className="font-bold block">
                {validationResult.success ? "Practical Step Verified" : "Verification Notice"}
              </span>
              <p className="mt-0.5 leading-relaxed text-[11px] opacity-95">{validationResult.message}</p>
            </div>
            <button
              onClick={() => setValidationResult(null)}
              className="ml-auto text-stone-400 hover:text-white text-xs px-1"
            >
              ×
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`flex flex-col h-full rounded-2xl border transition-colors relative overflow-hidden ${
        isLightMode
          ? "bg-white border-slate-200 shadow-sm text-slate-900"
          : "bg-[#090B10] border-white/5 text-stone-100 shadow-2xl"
      }`}
    >
      {/* Top Stage & Demonstration Control Bar */}
      <div
        className={`px-3 py-2 border-b flex items-center justify-between gap-3 text-xs shrink-0 flex-wrap transition-colors z-20 ${
          isLightMode
            ? "bg-slate-50 border-slate-200 text-slate-800"
            : "bg-[#0A0D15] border-stone-800/80 text-stone-200"
        }`}
      >
        {/* Left: Stage Switcher Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/40 border border-stone-800/80">
          <button
            type="button"
            onClick={() => {
              setWorkspaceStage("demonstration");
              toast.info("Switched to Guided Progressive Demonstration.");
            }}
            className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              workspaceStage === "demonstration"
                ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                : "text-stone-400 hover:text-stone-200"
            }`}
          >
            <Play className="w-3 h-3 text-purple-300" />
            <span>Demonstration</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWorkspaceStage("practice");
              toast.info("Switched to Learner Practice mode. Construct and verify components yourself.");
            }}
            className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              workspaceStage === "practice"
                ? "bg-teal-600 text-white shadow-md shadow-teal-600/30"
                : "text-stone-400 hover:text-stone-200"
            }`}
          >
            <Wrench className="w-3 h-3 text-teal-300" />
            <span>Learner Practice</span>
          </button>
        </div>

        {/* Center: In Demonstration Mode, render playback controls */}
        {workspaceStage === "demonstration" && demoSteps.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 bg-stone-900/80 border border-stone-800 rounded-lg p-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={handlePrevStep}
                disabled={demoStepIndex <= 0}
                title="Previous Demonstration Step"
                className="h-6 w-6 p-0 text-stone-300 hover:text-white"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={handleTogglePlay}
                title={isAutoPlaying ? "Pause Demonstration" : "Play Progressive Demonstration"}
                className="h-6 px-2 text-[11px] font-semibold text-purple-300 hover:text-purple-100 bg-purple-500/10 hover:bg-purple-500/20"
              >
                {isAutoPlaying ? <Pause className="w-3.5 h-3.5 mr-1" /> : <Play className="w-3.5 h-3.5 mr-1" />}
                <span>{isAutoPlaying ? "Pause" : "Play"}</span>
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={handleNextStep}
                disabled={demoStepIndex >= demoSteps.length - 1}
                title="Next Demonstration Step"
                className="h-6 w-6 p-0 text-stone-300 hover:text-white"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={handleRestartDemo}
                title="Restart Demonstration from Step 1"
                className="h-6 w-6 p-0 text-stone-400 hover:text-white"
              >
                <RotateCcw className="w-3 h-3" />
              </Button>
            </div>

            {/* Step Pills Scrubber */}
            <div className="hidden md:flex items-center gap-1">
              {demoSteps.map((step, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    narration.stop();
                    setDemoStepIndex(idx);
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono transition-all ${
                    demoStepIndex === idx
                      ? "bg-purple-500 text-white font-bold ring-2 ring-purple-400/50"
                      : idx < demoStepIndex
                      ? "bg-purple-950/60 text-purple-300 hover:bg-purple-900/60"
                      : "bg-stone-900/60 text-stone-400 hover:bg-stone-800"
                  }`}
                  title={`${step.title}: ${step.operation}`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            {/* Speed Selector */}
            <div className="flex items-center gap-1">
              <select
                value={playbackSpeed}
                onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                aria-label="Demonstration playback speed"
                className="h-6 px-1.5 text-[10px] font-mono rounded bg-stone-900 border border-stone-800 text-stone-300 focus:outline-none"
              >
                <option value="0.75">0.75x</option>
                <option value="1">1.0x</option>
                <option value="1.25">1.25x</option>
                <option value="1.5">1.5x</option>
              </select>

              {/* Spoken Narration Toggle */}
              <Button
                size="sm"
                variant="ghost"
                onClick={narration.toggleMute}
                title={narration.isMuted ? "Unmute spoken narration" : "Mute spoken narration"}
                className={`h-6 w-6 p-0 ${
                  narration.isMuted ? "text-stone-500 hover:text-stone-300" : "text-teal-400 hover:text-teal-300"
                }`}
              >
                {narration.isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </Button>
            </div>
          </div>
        )}

        {/* Right: Ask Practical Help */}
        <div className="flex items-center gap-2 ml-auto">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsAssistantOpen(!isAssistantOpen)}
            className={`h-7 px-2.5 text-[11px] font-semibold rounded-lg flex items-center gap-1.5 border transition-all ${
              isAssistantOpen
                ? "bg-purple-500 text-white border-purple-400 shadow-md shadow-purple-500/20"
                : "bg-purple-500/10 text-purple-300 border-purple-500/30 hover:bg-purple-500/20"
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 text-purple-400" />
            <span>Ask Practical Help</span>
            {solution.practicalPrinciples && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </Button>
        </div>
      </div>

      {/* Central Practical Workspace Body */}
      <div className="flex-1 relative overflow-auto custom-scrollbar flex flex-col justify-center">
        {renderPracticalCanvas()}

        {/* Progressive Demonstration Captions / Narration HUD */}
        {workspaceStage === "demonstration" && demoSteps[demoStepIndex] && (
          <div className="absolute bottom-3 left-4 right-4 bg-[#0B0F1A]/95 border border-purple-500/30 rounded-xl p-3 backdrop-blur-md shadow-2xl flex items-center justify-between gap-3 text-xs z-20">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                  narration.isPlaying
                    ? "bg-purple-500 text-white animate-pulse"
                    : "bg-purple-950/80 text-purple-300 border border-purple-500/30"
                }`}
                title={narration.isPlaying ? "Speaking explanation" : "Audio narration idle"}
              >
                <Volume2 className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-white text-[11px]">
                    Step {demoStepIndex + 1}: {demoSteps[demoStepIndex].title}
                  </span>
                  {demoSteps[demoStepIndex].measurement && (
                    <Badge variant="outline" className="text-[10px] font-mono bg-purple-950/50 text-purple-300 border-purple-500/40">
                      {demoSteps[demoStepIndex].measurement}
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-stone-300 truncate mt-0.5">
                  {demoSteps[demoStepIndex].narration || demoSteps[demoStepIndex].operation}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => narration.speak(demoSteps[demoStepIndex].narration || demoSteps[demoStepIndex].operation)}
                className="h-6 px-2 text-[10px] text-purple-300 hover:text-white hover:bg-purple-500/20 rounded"
                title="Replay Spoken Audio"
              >
                Replay Audio
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Contextual Practical Assistance Drawer */}
      {isAssistantOpen && (
        <div className="absolute top-12 bottom-12 right-0 w-full sm:w-96 bg-[#0E131F]/98 border-l border-purple-500/30 backdrop-blur-lg shadow-2xl z-30 flex flex-col">
          <div className="p-3 border-b border-stone-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Practical Assistant</h4>
                <p className="text-[10px] text-stone-400">Contextual scientific & procedure guidance</p>
              </div>
            </div>
            <button
              onClick={() => setIsAssistantOpen(false)}
              className="text-stone-400 hover:text-white p-1 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Prompts */}
          <div className="p-2.5 border-b border-stone-800/80 bg-black/20 flex flex-wrap gap-1.5">
            {[
              "Why is this step necessary?",
              "What scientific principle applies here?",
              "What happens if tolerance is exceeded?",
              "How do I verify the final measurement?",
            ].map((suggested, idx) => (
              <button
                key={idx}
                onClick={() => handleAskAssistant(suggested)}
                className="text-[10px] px-2 py-1 rounded bg-stone-900 border border-stone-800 text-stone-300 hover:text-white hover:border-purple-500/50 transition-all text-left"
              >
                {suggested}
              </button>
            ))}
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar text-xs">
            {assistantHistory.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`p-2.5 rounded-xl max-w-[90%] leading-relaxed ${
                    msg.role === "user"
                      ? "bg-purple-600 text-white rounded-br-xs"
                      : "bg-stone-900/90 border border-stone-800 text-stone-200 rounded-bl-xs"
                  }`}
                >
                  <p className="whitespace-pre-line text-[11px]">{msg.text}</p>
                </div>
                <span className="text-[9px] text-stone-500 mt-1 px-1">{msg.time}</span>
              </div>
            ))}
            {isAskingAssistant && (
              <div className="text-[11px] text-purple-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
                <span>Consulting practical principles...</span>
              </div>
            )}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskAssistant();
            }}
            className="p-3 border-t border-stone-800 flex items-center gap-2 bg-stone-950/80"
          >
            <input
              type="text"
              value={assistantInput}
              onChange={(e) => setAssistantInput(e.target.value)}
              placeholder="Ask about this practical step, formula or safety..."
              className="flex-1 bg-stone-900 border border-stone-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-purple-500"
            />
            <Button
              type="submit"
              size="sm"
              disabled={!assistantInput.trim() || isAskingAssistant}
              className="h-8 px-2.5 bg-purple-600 hover:bg-purple-700 text-white"
            >
              <Send className="w-3.5 h-3.5" />
            </Button>
          </form>
        </div>
      )}

      {/* Aerial Control Bottom Toolbar Strip */}
      <div
        className={`h-12 border-t px-4 flex items-center justify-between text-xs transition-colors shrink-0 ${
          isLightMode
            ? "bg-slate-100/90 border-slate-200 text-slate-700"
            : "bg-[#0B0E14] border-stone-800/80 text-stone-300"
        }`}
      >
        {/* Left Action Controls (Disassemble, Reassemble, Reset, Verify, Toggle Labels) */}
        <div className="flex items-center gap-2 flex-wrap">
          {solution.canDisassemble && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleToggleDisassemble}
              disabled={isDisassembled}
              title={isDisassembled ? "Manually reassemble components in the workbench" : "Dismantle components into individual reconstructible parts"}
              className={`h-7 px-2.5 text-[11px] font-semibold rounded-lg flex items-center gap-1.5 border transition-all ${
                isDisassembled
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/50 hover:bg-amber-500/30"
                  : isLightMode
                  ? "bg-white border-slate-300 text-slate-800 hover:bg-slate-200"
                  : "bg-stone-900 border-stone-700 text-stone-200 hover:bg-stone-800"
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span>{isDisassembled ? "Reassemble manually" : "Disassemble"}</span>
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={handleVerify}
            title="Check and verify the completed practical result"
            className="h-7 px-2.5 text-[11px] font-semibold rounded-lg flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Verify Result</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleReset}
            title="Reset practical state"
            className={`h-7 px-2 text-[11px] rounded-lg border ${
              isLightMode ? "bg-white border-slate-300 text-slate-700" : "bg-stone-900 border-stone-700 text-stone-400"
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowLabels(!showLabels)}
            title={showLabels ? "Hide component labels" : "Show component labels"}
            className={`h-7 px-2 text-[11px] rounded-lg border hidden sm:flex items-center gap-1 ${
              isLightMode ? "bg-white border-slate-300 text-slate-700" : "bg-stone-900 border-stone-700 text-stone-400"
            }`}
          >
            {showLabels ? <Eye className="w-3.5 h-3.5 text-cyan-400" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="text-[10px]">{showLabels ? "Labels ON" : "Labels OFF"}</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const q = solution.formulaWorking?.split("\n")[0] || solution.query;
              navigate(`/dashboard/formulas?query=${encodeURIComponent(q)}`);
            }}
            title="Open governing equation and variables in Adesua Formula Explainer"
            className="h-7 px-2.5 text-[11px] font-semibold rounded-lg flex items-center gap-1.5 bg-purple-500/20 text-purple-300 border border-purple-500/40 hover:bg-purple-500/30"
          >
            <Calculator className="w-3.5 h-3.5 text-purple-400" />
            <span>Formula Explainer</span>
          </Button>
        </div>

        {/* Center: Workspace Mode Switcher (Schematic vs Freeform Drag & Drop Workbench) */}
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <div className="flex items-center rounded-lg border border-stone-800 bg-stone-900/90 p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setViewMode("schematic")}
              className={`px-2.5 py-0.5 rounded-md font-semibold transition-all ${
                viewMode === "schematic"
                  ? "bg-teal-500/20 text-teal-300 border border-teal-500/40"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              Schematic
            </button>
            <button
              type="button"
              onClick={() => setViewMode("workbench")}
              className={`px-2.5 py-0.5 rounded-md font-semibold transition-all flex items-center gap-1 ${
                viewMode === "workbench"
                  ? "bg-teal-500/20 text-teal-300 border border-teal-500/40"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              <Move className="w-2.5 h-2.5 text-teal-400" />
              <span>Interactive Workbench</span>
            </button>
          </div>

          <span className="text-stone-600 hidden lg:inline">|</span>
          <span className="text-stone-400 text-[10px] uppercase hidden lg:inline">
            {viewMode === "workbench" ? "FREEFORM DRAG & DROP" : "VECTOR CALIBRATED"}
          </span>
        </div>

        {/* Right Action Tools: Consolidated Export Dropdown */}
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                title="Export practical examination report or image"
                className={`h-7 px-2.5 text-[11px] font-semibold rounded-lg flex items-center gap-1.5 border ${
                  isLightMode
                    ? "bg-white border-slate-300 text-slate-800 hover:bg-slate-200"
                    : "bg-stone-900 border-stone-700 text-stone-200 hover:bg-stone-800"
                }`}
              >
                <Download className="w-3.5 h-3.5 text-teal-400" />
                <span>Export</span>
                <ChevronDown className="w-3 h-3 text-stone-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className={
                isLightMode
                  ? "bg-white text-slate-800 border-slate-200 shadow-xl"
                  : "bg-[#0E131F] text-stone-200 border-stone-800 shadow-2xl"
              }
            >
              <DropdownMenuItem
                onClick={handleExportPdf}
                className="flex items-center gap-2 text-xs cursor-pointer hover:bg-purple-500/10 focus:bg-purple-500/10"
              >
                <Printer className="w-3.5 h-3.5 text-purple-400" />
                <span>Export as PDF</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleExportPng}
                className="flex items-center gap-2 text-xs cursor-pointer hover:bg-teal-500/10 focus:bg-teal-500/10"
              >
                <Download className="w-3.5 h-3.5 text-teal-400" />
                <span>Export as Image</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
};

export default UniversalPracticalWorkspace;
