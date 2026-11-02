import React, { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Sparkles,
  BookOpen,
  Info,
  CheckCircle2,
  Layers,
  ArrowRight,
} from "lucide-react";
import type { FormulaItem } from "@/lib/formulaData";
import { usePracticalNarration } from "@/lib/usePracticalNarration";

interface FormulaProgressiveWalkthroughProps {
  formula: FormulaItem;
  currentInputs?: Record<string, number>;
}

export interface DerivationStep {
  stepNumber: number;
  title: string;
  expression: string;
  explanation: string;
  narration: string;
}

/**
 * Extracts or generates structured progressive derivation steps from a formula.
 */
function extractDerivationSteps(formula: FormulaItem): DerivationStep[] {
  const steps: DerivationStep[] = [];

  if (formula.derivation && formula.derivation.includes("\n")) {
    const rawLines = formula.derivation
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 5);

    rawLines.forEach((line, idx) => {
      const cleanLine = line.replace(/^\d+[\.\)]\s*/, "").replace(/^[-*•]\s*/, "");
      steps.push({
        stepNumber: idx + 1,
        title: `Stage ${idx + 1}: ${cleanLine.split(":")[0]?.slice(0, 35) || "Analytical Derivation"}`,
        expression: formula.formulaDisplay || formula.title,
        explanation: cleanLine,
        narration: cleanLine.replace(/[\$\{\}\\]/g, ""),
      });
    });
  }

  if (steps.length >= 2) {
    return steps;
  }

  // Fallback structured derivation based on formula properties
  return [
    {
      stepNumber: 1,
      title: "Identify Foundational Conservation Law & Definitions",
      expression: `Premise: ${formula.title}`,
      explanation: `We begin from the foundational physical or mathematical definitions established in ${formula.subject}: ${formula.summary}`,
      narration: `First, we establish our foundational definitions and conservation principles for ${formula.title}.`,
    },
    {
      stepNumber: 2,
      title: "State Variables & Mathematical Relationships",
      expression: formula.formulaDisplay,
      explanation: `Identify independent parameters and proportionality relationships: ${formula.description}`,
      narration: `Next, we define our independent variables and express the direct mathematical proportionality.`,
    },
    {
      stepNumber: 3,
      title: "Analytical Transformation & Substitution",
      expression: formula.derivation || formula.formulaDisplay,
      explanation: formula.derivation || `Apply algebraic substitution according to standard ${formula.subject} principles.`,
      narration: `We perform the analytical derivation to rearrange the governing expression into standard form.`,
    },
    {
      stepNumber: 4,
      title: "Final Symbolic Formulation & Domain Verification",
      expression: formula.formulaDisplay,
      explanation: `The resulting governing equation is ${formula.formulaDisplay}. Applicable under conditions: ${(formula.conditions || formula.appropriateApplications || ["standard physical constraints"]).slice(0, 2).join("; ")}.`,
      narration: `Finally, we obtain the validated formula ${formula.formulaDisplay}, which applies under standard curriculum conditions.`,
    },
  ];
}

/**
 * Renders domain-appropriate conceptual SVG illustration for formulas.
 */
function renderFormulaIllustration(formula: FormulaItem) {
  const s = (formula.subject + " " + formula.title + " " + formula.topic).toLowerCase();

  // 1. Economics / Business: Demand Curve & Elasticity
  if (s.includes("elasticity") || s.includes("demand") || s.includes("economics") || s.includes("profit") || s.includes("revenue")) {
    return (
      <svg className="w-full max-w-md h-48 mx-auto" viewBox="0 0 320 180">
        <rect width="100%" height="100%" rx="8" fill="#0B0F19" stroke="#1E293B" />
        {/* Axes */}
        <line x1="45" y1="20" x2="45" y2="150" stroke="#64748B" strokeWidth="1.5" />
        <line x1="45" y1="150" x2="295" y2="150" stroke="#64748B" strokeWidth="1.5" />
        <text x="35" y="25" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="end">Price (P)</text>
        <text x="290" y="165" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="end">Quantity (Q)</text>

        {/* Downward sloping demand curve D */}
        <line x1="65" y1="40" x2="265" y2="135" stroke="#38BDF8" strokeWidth="2.5" />
        <text x="270" y="132" fill="#38BDF8" fontSize="10" fontWeight="bold">Demand (D)</text>

        {/* Price 1 -> Quantity 1 */}
        <line x1="45" y1="65" x2="118" y2="65" stroke="#F59E0B" strokeWidth="1" strokeDasharray="3 2" />
        <line x1="118" y1="65" x2="118" y2="150" stroke="#F59E0B" strokeWidth="1" strokeDasharray="3 2" />
        <circle cx="118" cy="65" r="3.5" fill="#F59E0B" />
        <text x="38" y="68" fill="#F59E0B" fontSize="8" textAnchor="end">P₁</text>
        <text x="118" y="162" fill="#F59E0B" fontSize="8" textAnchor="middle">Q₁</text>

        {/* Price 2 -> Quantity 2 */}
        <line x1="45" y1="105" x2="202" y2="105" stroke="#10B981" strokeWidth="1" strokeDasharray="3 2" />
        <line x1="202" y1="105" x2="202" y2="150" stroke="#10B981" strokeWidth="1" strokeDasharray="3 2" />
        <circle cx="202" cy="105" r="3.5" fill="#10B981" />
        <text x="38" y="108" fill="#10B981" fontSize="8" textAnchor="end">P₂</text>
        <text x="202" y="162" fill="#10B981" fontSize="8" textAnchor="middle">Q₂</text>

        {/* Elasticity callout */}
        <rect x="155" y="25" width="135" height="32" rx="4" fill="#1E293B" stroke="#38BDF8" strokeWidth="1" />
        <text x="162" y="38" fill="#38BDF8" fontSize="8" fontWeight="bold">PED = (%ΔQ) / (%ΔP)</text>
        <text x="162" y="50" fill="#CBD5E1" fontSize="7">Inverse Price-Quantity Response</text>
      </svg>
    );
  }

  // 2. Chemistry: Gas Cylinder or Molecular Volume
  if (s.includes("gas") || s.includes("mole") || s.includes("pv = nrt") || s.includes("pressure") || s.includes("chemistry")) {
    return (
      <svg className="w-full max-w-md h-48 mx-auto" viewBox="0 0 320 180">
        <rect width="100%" height="100%" rx="8" fill="#0B0F19" stroke="#1E293B" />
        {/* Cylinder Chamber */}
        <rect x="70" y="30" width="100" height="120" rx="4" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
        {/* Movable Piston */}
        <rect x="72" y="65" width="96" height="14" rx="2" fill="#64748B" stroke="#E2E8F0" strokeWidth="1.5" />
        <line x1="120" y1="20" x2="120" y2="65" stroke="#E2E8F0" strokeWidth="4" />
        {/* Gas molecules */}
        {[
          { x: 85, y: 95 }, { x: 105, y: 110 }, { x: 140, y: 90 }, { x: 125, y: 135 },
          { x: 90, y: 130 }, { x: 150, y: 120 }, { x: 110, y: 85 }
        ].map((m, idx) => (
          <circle key={idx} cx={m.x} cy={m.y} r="3" fill="#38BDF8" className="animate-pulse" />
        ))}
        <text x="120" y="115" fill="#38BDF8" fontSize="8" fontWeight="bold" textAnchor="middle">Gas Moles (n)</text>
        <text x="120" y="15" fill="#EF4444" fontSize="8" fontWeight="bold" textAnchor="middle">Downward Force (F = P·A)</text>

        {/* Right Gauge and Formula */}
        <g transform="translate(195, 35)">
          <circle cx="50" cy="35" r="28" fill="#1E293B" stroke="#F59E0B" strokeWidth="1.5" />
          <line x1="50" y1="35" x2="65" y2="25" stroke="#EF4444" strokeWidth="2" />
          <circle cx="50" cy="35" r="3" fill="#FFFFFF" />
          <text x="50" y="55" fill="#F59E0B" fontSize="7" textAnchor="middle" fontWeight="bold">PRESSURE (P)</text>

          <rect x="0" y="75" width="110" height="40" rx="6" fill="#1E293B" stroke="#38BDF8" strokeWidth="1" />
          <text x="10" y="92" fill="#38BDF8" fontSize="9" fontWeight="bold">PV = nRT</text>
          <text x="10" y="106" fill="#94A3B8" fontSize="7.5">T in Kelvin (K)</text>
        </g>
      </svg>
    );
  }

  // 3. Physics: Kinematics / Velocity & Acceleration Vector
  if (s.includes("velocity") || s.includes("acceleration") || s.includes("motion") || s.includes("kinetic")) {
    return (
      <svg className="w-full max-w-md h-48 mx-auto" viewBox="0 0 320 180">
        <rect width="100%" height="100%" rx="8" fill="#0B0F19" stroke="#1E293B" />
        {/* Coordinate Axes */}
        <line x1="45" y1="20" x2="45" y2="150" stroke="#64748B" strokeWidth="1.5" />
        <line x1="45" y1="150" x2="295" y2="150" stroke="#64748B" strokeWidth="1.5" />
        <text x="35" y="25" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="end">Velocity (v)</text>
        <text x="290" y="165" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="end">Time (t)</text>

        {/* Trapezoid area under v-t graph */}
        <polygon points="45,100 45,150 250,150 250,35" fill="#38BDF8" fillOpacity="0.15" />
        {/* Motion Line */}
        <line x1="45" y1="100" x2="250" y2="35" stroke="#10B981" strokeWidth="2.5" />
        <circle cx="45" cy="100" r="4" fill="#F59E0B" />
        <text x="35" y="103" fill="#F59E0B" fontSize="9" fontWeight="bold" textAnchor="end">u</text>

        <circle cx="250" cy="35" r="4" fill="#10B981" />
        <text x="258" y="38" fill="#10B981" fontSize="9" fontWeight="bold">v = u + at</text>

        {/* Shaded displacement note */}
        <text x="145" y="130" fill="#38BDF8" fontSize="9" fontWeight="bold" textAnchor="middle">
          Displacement s = Area
        </text>
        <text x="145" y="142" fill="#94A3B8" fontSize="7.5" textAnchor="middle">
          s = ut + ½at²
        </text>
      </svg>
    );
  }

  // 4. Biology / Life Sciences / Population Genetics
  if (s.includes("hardy") || s.includes("biology") || s.includes("allele") || s.includes("population")) {
    return (
      <svg className="w-full max-w-md h-48 mx-auto" viewBox="0 0 320 180">
        <rect width="100%" height="100%" rx="8" fill="#0B0F19" stroke="#1E293B" />
        {/* Punnett Square Area Model */}
        <g transform="translate(60, 25)">
          <rect x="30" y="30" width="70" height="70" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.5" />
          <text x="65" y="70" fill="#38BDF8" fontSize="12" fontWeight="bold" textAnchor="middle">p² (AA)</text>

          <rect x="100" y="30" width="70" height="70" fill="#1E293B" stroke="#A855F7" strokeWidth="1.5" />
          <text x="135" y="70" fill="#A855F7" fontSize="12" fontWeight="bold" textAnchor="middle">pq (Aa)</text>

          <rect x="30" y="100" width="70" height="50" fill="#1E293B" stroke="#A855F7" strokeWidth="1.5" />
          <text x="65" y="130" fill="#A855F7" fontSize="12" fontWeight="bold" textAnchor="middle">pq (Aa)</text>

          <rect x="100" y="100" width="70" height="50" fill="#1E293B" stroke="#F59E0B" strokeWidth="1.5" />
          <text x="135" y="130" fill="#F59E0B" fontSize="12" fontWeight="bold" textAnchor="middle">q² (aa)</text>

          <text x="65" y="20" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="middle">p (A)</text>
          <text x="135" y="20" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="middle">q (a)</text>
          <text x="15" y="70" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="middle">p (A)</text>
          <text x="15" y="130" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="middle">q (a)</text>
        </g>
        <text x="250" y="80" fill="#10B981" fontSize="10" fontWeight="bold" textAnchor="middle">p + q = 1</text>
        <text x="250" y="105" fill="#38BDF8" fontSize="10" fontWeight="bold" textAnchor="middle">p² + 2pq + q² = 1</text>
      </svg>
    );
  }

  // 5. Default General Formula / Function Graph
  return (
    <svg className="w-full max-w-md h-48 mx-auto" viewBox="0 0 320 180">
      <rect width="100%" height="100%" rx="8" fill="#0B0F19" stroke="#1E293B" />
      <line x1="45" y1="20" x2="45" y2="150" stroke="#64748B" strokeWidth="1.5" />
      <line x1="45" y1="150" x2="295" y2="150" stroke="#64748B" strokeWidth="1.5" />
      <text x="35" y="25" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="end">f(x)</text>
      <text x="290" y="165" fill="#94A3B8" fontSize="9" fontWeight="bold" textAnchor="end">x</text>

      {/* Smooth curve */}
      <path d="M 45 140 Q 140 130 180 80 T 290 35" fill="none" stroke="#A855F7" strokeWidth="2.5" />
      <circle cx="180" cy="80" r="4" fill="#38BDF8" />
      <text x="188" y="75" fill="#38BDF8" fontSize="9" fontWeight="bold">{formula.title}</text>
      <text x="180" y="125" fill="#F1F5F9" fontSize="9" fontStyle="italic" textAnchor="middle">
        {formula.formulaDisplay}
      </text>
    </svg>
  );
}

export const FormulaProgressiveWalkthrough: React.FC<FormulaProgressiveWalkthroughProps> = ({
  formula,
}) => {
  const steps = useMemo(() => extractDerivationSteps(formula), [formula]);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const currentStep = steps[activeStepIdx] || steps[0];

  const narration = usePracticalNarration();

  // Reset when formula changes
  useEffect(() => {
    setActiveStepIdx(0);
    setIsPlaying(false);
    narration.stop();
  }, [formula.id]);

  const handleGoToStep = (idx: number) => {
    const validIdx = Math.max(0, Math.min(steps.length - 1, idx));
    setActiveStepIdx(validIdx);
    const target = steps[validIdx];
    if (target) {
      narration.speak(target.narration, {
        onEnd: () => {
          if (isPlaying) {
            if (validIdx < steps.length - 1) {
              setTimeout(() => {
                handleGoToStep(validIdx + 1);
              }, 1200);
            } else {
              setIsPlaying(false);
            }
          }
        },
      });
    }
  };

  const handlePlay = () => {
    setIsPlaying(true);
    handleGoToStep(activeStepIdx);
  };

  const handlePause = () => {
    setIsPlaying(false);
    narration.pause();
  };

  const handleRestart = () => {
    setIsPlaying(false);
    narration.stop();
    handleGoToStep(0);
  };

  const handleNext = () => {
    setIsPlaying(false);
    if (activeStepIdx < steps.length - 1) {
      handleGoToStep(activeStepIdx + 1);
    }
  };

  const handlePrev = () => {
    setIsPlaying(false);
    if (activeStepIdx > 0) {
      handleGoToStep(activeStepIdx - 1);
    }
  };

  return (
    <Card className="border border-purple-200 dark:border-purple-800 bg-card shadow-sm overflow-hidden">
      <CardHeader className="pb-3 border-b bg-purple-50/40 dark:bg-purple-950/20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#5B3E96] dark:text-purple-300" />
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground">
              Progressive Derivation &amp; Conceptual Visualizer
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] font-mono">
              Stage {activeStepIdx + 1} of {steps.length}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* 1. Dynamic SVG Conceptual Diagram / Illustration */}
        <div className="rounded-xl p-3 bg-muted/20 border border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Layers className="w-3 h-3 text-[#5B3E96]" /> Dynamic Conceptual Illustration
            </span>
            <span className="text-[10px] font-mono text-[#5B3E96] dark:text-purple-300 font-semibold">
              {formula.subject}
            </span>
          </div>
          {renderFormulaIllustration(formula)}
        </div>

        {/* 2. Progressive Playback Control Strip */}
        <div className="p-2.5 rounded-xl border bg-muted/40 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={handleRestart}
              title="Restart derivation from Step 1"
              className="h-7 w-7 p-0 rounded-lg"
            >
              <RotateCcw className="w-3 h-3" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handlePrev}
              disabled={activeStepIdx <= 0}
              title="Previous step"
              className="h-7 w-7 p-0 rounded-lg disabled:opacity-40"
            >
              <SkipBack className="w-3 h-3" />
            </Button>

            {isPlaying ? (
              <Button
                size="sm"
                onClick={handlePause}
                className="h-7 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] gap-1"
              >
                <Pause className="w-3 h-3" />
                <span>Pause</span>
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={handlePlay}
                className="h-7 px-3 rounded-lg bg-[#5B3E96] hover:bg-[#473076] text-white font-bold text-[11px] gap-1"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{activeStepIdx > 0 && activeStepIdx < steps.length - 1 ? "Resume" : "Play Derivation"}</span>
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              onClick={handleNext}
              disabled={activeStepIdx >= steps.length - 1}
              title="Next step"
              className="h-7 w-7 p-0 rounded-lg disabled:opacity-40"
            >
              <SkipForward className="w-3 h-3" />
            </Button>

            {/* Speed Selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-[10px] rounded-lg font-mono"
                >
                  <span>{narration.rate}x</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {[0.75, 1.0, 1.25, 1.5].map((s) => (
                  <DropdownMenuItem
                    key={s}
                    onClick={() => narration.setRate(s)}
                    className="text-xs cursor-pointer font-mono"
                  >
                    {s}x Speed {narration.rate === s ? "✓" : ""}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Audio Mute & Replay */}
            <Button
              size="sm"
              variant="outline"
              onClick={narration.toggleMute}
              title={narration.isMuted ? "Enable spoken explanation" : "Mute audio"}
              className={`h-7 px-2 rounded-lg border ${
                narration.isMuted ? "text-muted-foreground" : "text-[#5B3E96] border-purple-300 dark:border-purple-700"
              }`}
            >
              {narration.isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={narration.replay}
              title="Replay spoken narration for this stage"
              className="h-7 px-2 text-[10px] rounded-lg hidden sm:inline-flex"
            >
              Replay Audio
            </Button>
          </div>

          {/* Step Pills Scrubber */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {steps.map((st, idx) => (
              <button
                key={st.stepNumber}
                type="button"
                onClick={() => handleGoToStep(idx)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider transition-all shrink-0 ${
                  idx === activeStepIdx
                    ? "bg-[#5B3E96] text-white shadow-xs"
                    : idx < activeStepIdx
                    ? "bg-purple-100 dark:bg-purple-950 text-[#5B3E96] dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                Step {st.stepNumber}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Active Derivation Card */}
        {currentStep && (
          <div className="p-4 rounded-xl border border-purple-200 dark:border-purple-800 bg-background space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#5B3E96] dark:text-purple-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> {currentStep.title}
              </span>
              <Badge variant="outline" className="text-[10px] font-mono">
                Formula Display
              </Badge>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 text-amber-300 font-mono text-center text-sm font-bold">
              {currentStep.expression}
            </div>

            <p className="text-xs text-foreground leading-relaxed font-medium">
              {currentStep.explanation}
            </p>
          </div>
        )}

        {/* 4. Captions Bar for Spoken Narration */}
        {currentStep && (
          <div className="p-2.5 rounded-lg border bg-muted/30 flex items-center gap-2 text-xs">
            <Volume2 className="w-3.5 h-3.5 text-[#5B3E96] shrink-0" />
            <div className="flex-1 text-[11px] text-muted-foreground leading-relaxed">
              <span className="font-semibold text-foreground mr-1">Spoken Explanation:</span>
              {currentStep.narration}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
