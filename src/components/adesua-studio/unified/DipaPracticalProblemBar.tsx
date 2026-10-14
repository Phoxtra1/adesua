import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Sparkles,
  Search,
  BookOpen,
  ArrowRight,
  Printer,
  CheckCircle2,
  HelpCircle,
  Layers,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  GraduationCap,
  Scale,
  Compass,
} from "lucide-react";
import {
  solvePracticalTaskWithDipa,
  DipaPracticalSolution,
} from "@/lib/adesua-studio/dipaPracticalEngine";
import { EducationLevel, DisciplineId } from "@/lib/adesua-studio/adesuaStudioData";

interface DipaPracticalProblemBarProps {
  currentStage: EducationLevel;
  onAutoSwitchMode: (
    disciplineId: DisciplineId,
    mode: "canvas" | "hardware" | "coding" | "agriculture" | "science" | "electrician" | "geography" | "history" | "universal"
  ) => void;
  isLightMode?: boolean;
}

const EXAMPLE_PROMPTS = [
  { label: "📐 Bearing 045° Vector", query: "Draw and calculate bearing 045 degrees with back bearing" },
  { label: "🖥️ Core i7 PC Assembly", query: "Assemble Intel Core i7 with dual DDR5 RAM and RTX 4070" },
  { label: "🏺 Koumbi Saleh Strata", query: "Analyze Koumbi Saleh archaeological excavation stratigraphy findings" },
  { label: "√ Quadratic Roots", query: "Solve quadratic roots and graph parabola for 2x^2 + 5x - 3 = 0" },
  { label: "🧪 Titrate Acid to pH 7", query: "Titrate neutralizing alkaline solution into acid until pH 7.0 is reached" },
  { label: "⚡ 2-Way Staircase Wire", query: "Wire two-way staircase corridor switch circuit with MCB breaker" },
];

export const DipaPracticalProblemBar: React.FC<DipaPracticalProblemBarProps> = ({
  currentStage,
  onAutoSwitchMode,
  isLightMode = false,
}) => {
  const [queryInput, setQueryInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [solution, setSolution] = useState<DipaPracticalSolution | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  const handleSolve = async (textToSolve?: string) => {
    const q = (textToSolve || queryInput).trim();
    if (!q) {
      toast.warning("Please enter an assignment, homework question, or practical task.");
      return;
    }

    setIsLoading(true);
    setQueryInput(q);
    try {
      const res = await solvePracticalTaskWithDipa(q, currentStage);
      setSolution(res);
      setIsExpanded(true);
      toast.success("Dipa AI synthesized practical visual diagram & solution!");

      // Automatically switch workstation and discipline
      onAutoSwitchMode(res.matchedDiscipline, res.targetMode);
    } catch {
      toast.error("Failed to process practical solution.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
    toast.success("Worksheet prepared for printing!");
  };

  return (
    <div
      className={`rounded-2xl transition-all shadow-xl p-4 space-y-3 ${
        isLightMode
          ? "bg-white border border-slate-200 text-slate-900 shadow-slate-100"
          : "bg-stone-900/90 border border-stone-800 text-stone-100 backdrop-blur-md"
      }`}
    >
      {/* Top Bar: Dipa AI Header & Stage Pill */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-900/30">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              Dipa AI Practical Assignment & Homework Input
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 font-mono border border-indigo-500/20">
                Interactive AI Engine
              </span>
            </h3>
            <p className={`text-[11px] ${isLightMode ? "text-slate-500" : "text-stone-400"}`}>
              Type your assignment, classwork, or real-life problem below. Dipa AI will render the labeled visual diagram, formulas, and calibrate the studio.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge
            variant="outline"
            className={`text-xs font-semibold ${
              isLightMode ? "border-slate-300 text-slate-700 bg-slate-50" : "border-stone-700 text-stone-300 bg-stone-950"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 mr-1 text-amber-400" />
            Stage: {currentStage}
          </Badge>

          {solution && (
            <Button
              size="sm"
              variant="outline"
              onClick={handlePrint}
              className={`text-xs h-8 ${isLightMode ? "border-slate-300 text-slate-700" : "border-stone-700 text-stone-300"}`}
            >
              <Printer className="w-3.5 h-3.5 mr-1" />
              Print Worksheet
            </Button>
          )}
        </div>
      </div>

      {/* Input Box & Action Button */}
      <div className="flex flex-col sm:flex-row items-center gap-2">
        <div className="relative flex-1 w-full">
          <Search
            className={`absolute left-3 top-3 h-4 w-4 ${
              isLightMode ? "text-slate-400" : "text-stone-500"
            }`}
          />
          <Input
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSolve()}
            placeholder="Type your homework assignment (e.g. Draw a triangle with bearing 045°, or Koumbi Saleh archaeological finding)..."
            className={`h-10 pl-9 pr-4 text-xs rounded-xl transition ${
              isLightMode
                ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-indigo-500"
                : "bg-stone-950 border-stone-800 text-stone-100 placeholder:text-stone-500 focus-visible:ring-indigo-500"
            }`}
          />
        </div>

        <Button
          disabled={isLoading || !queryInput.trim()}
          onClick={() => handleSolve()}
          className="h-10 px-5 text-xs font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl shadow-lg shadow-indigo-900/30 shrink-0 w-full sm:w-auto"
        >
          {isLoading ? (
            "Analyzing with Dipa AI..."
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Run with Dipa AI
            </>
          )}
        </Button>
      </div>

      {/* Instant Example Prompt Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 text-[11px]">
        <span className={`text-[10px] font-mono uppercase font-bold shrink-0 mr-1 ${isLightMode ? "text-slate-500" : "text-stone-500"}`}>
          Quick Homework Ideas:
        </span>
        {EXAMPLE_PROMPTS.map((ex) => (
          <button
            key={ex.label}
            onClick={() => handleSolve(ex.query)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 transition ${
              isLightMode
                ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                : "bg-stone-950/80 hover:bg-stone-800 text-stone-300 border border-stone-800/80"
            }`}
          >
            {ex.label}
          </button>
        ))}
      </div>

      {/* Dipa AI Synthesized Visual Solution Card */}
      {solution && (
        <div
          className={`mt-4 rounded-xl p-5 border transition-all space-y-5 ${
            isLightMode
              ? "bg-slate-50/80 border-indigo-200 shadow-sm"
              : "bg-stone-950/90 border-indigo-500/30 shadow-2xl"
          }`}
        >
          {/* Header of Solution */}
          <div className="flex items-center justify-between border-b pb-3 border-inherit">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <div>
                <h4 className="text-sm font-bold text-white dark:text-white">
                  {solution.summary}
                </h4>
                <p className="text-[11px] text-stone-400">{solution.educationalStageNote}</p>
              </div>
            </div>

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-stone-400 hover:text-white p-1 rounded"
              title="Toggle Solution Details"
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {isExpanded && (
            <div className="space-y-5">
              {/* Labeled Visual Object / Diagram Section */}
              <div
                className={`p-4 rounded-xl border relative overflow-hidden ${
                  isLightMode
                    ? "bg-white border-slate-200"
                    : "bg-[#0b0d13] border-stone-800"
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Compass className="w-4 h-4" />
                    {solution.labeledVisual.title}
                  </span>
                  <Badge variant="outline" className="text-[10px] text-stone-400">
                    Type: {solution.labeledVisual.type.toUpperCase()}
                  </Badge>
                </div>

                <p className="text-xs text-stone-300 mb-4 italic">
                  "{solution.labeledVisual.diagramDescription}"
                </p>

                {/* Interactive SVG Diagram with Clear Labeled Elements */}
                <div className="relative w-full h-48 bg-stone-950/90 rounded-lg border border-stone-800/80 flex items-center justify-center p-2">
                  <svg className="w-full h-full" viewBox="0 0 500 190">
                    {/* Background coordinate grid */}
                    <defs>
                      <pattern id="diagGrid" width="25" height="25" patternUnits="userSpaceOnUse">
                        <path d="M 25 0 L 0 0 0 25" fill="none" stroke="#1f2937" strokeWidth="0.8" />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#diagGrid)" />

                    {/* Dynamic Diagram Elements based on Type */}
                    {solution.labeledVisual.type === "geometry" && (
                      <g>
                        {/* True North Reference Axis */}
                        <line x1="200" y1="160" x2="200" y2="25" stroke="#38BDF8" strokeWidth="2.5" />
                        <polygon points="200,20 195,30 205,30" fill="#38BDF8" />
                        <text x="200" y="15" fill="#38BDF8" fontSize="10" fontWeight="bold" textAnchor="middle">
                          TRUE NORTH (000°)
                        </text>

                        {/* Origin A */}
                        <circle cx="200" cy="160" r="6" fill="#F59E0B" />
                        <text x="180" y="175" fill="#F59E0B" fontSize="10" fontWeight="bold">
                          Station A (0,0)
                        </text>

                        {/* Bearing Vector to Mast B at 45 deg */}
                        <line x1="200" y1="160" x2="310" y2="50" stroke="#10B981" strokeWidth="3" />
                        <circle cx="310" cy="50" r="7" fill="#10B981" />
                        <polygon points="310,50 298,58 305,65" fill="#10B981" />
                        <text x="325" y="55" fill="#10B981" fontSize="10" fontWeight="bold">
                          Mast B (Target)
                        </text>

                        {/* Bearing Angle Arc */}
                        <path d="M 200 110 A 50 50 0 0 1 235 125" fill="none" stroke="#FBBF24" strokeWidth="2" strokeDasharray="3 3" />
                        <text x="225" y="105" fill="#FBBF24" fontSize="10" fontWeight="bold">
                          θ = 045°
                        </text>

                        {/* Right-angled departure & latitude legs */}
                        <line x1="200" y1="50" x2="310" y2="50" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="4 4" />
                        <line x1="310" y1="160" x2="310" y2="50" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="4 4" />
                        <text x="255" y="42" fill="#CBD5E1" fontSize="9">Departure ΔX = d · sin(45°)</text>
                      </g>
                    )}

                    {solution.labeledVisual.type === "archaeology" && (
                      <g>
                        {/* 4 Excavation Stratum Layers */}
                        <rect x="40" y="20" width="420" height="35" fill="#3D3028" stroke="#78350F" strokeWidth="1.5" rx="4" />
                        <rect x="40" y="58" width="420" height="38" fill="#452C1E" stroke="#92400E" strokeWidth="1.5" rx="4" />
                        <rect x="40" y="99" width="420" height="38" fill="#2E1C14" stroke="#B45309" strokeWidth="1.5" rx="4" />
                        <rect x="40" y="140" width="420" height="35" fill="#1C1917" stroke="#57534E" strokeWidth="1.5" rx="4" />

                        {/* Strata Labels */}
                        <text x="55" y="42" fill="#FDE68A" fontSize="10" fontWeight="bold">
                          STRATUM A (Topsoil): Desert sand & post-1300 CE deposits
                        </text>
                        <text x="55" y="80" fill="#FCD34D" fontSize="10" fontWeight="bold">
                          STRATUM B (Imperial Peak c. 950-1200 CE): Stone architecture, glazed Andalusian pottery
                        </text>
                        <text x="55" y="122" fill="#F59E0B" fontSize="10" fontWeight="bold">
                          STRATUM C (Indigenous Iron Age c. 700-950 CE): Bloomery slag heaps, forged iron spears
                        </text>
                        <text x="55" y="162" fill="#D6D3D1" fontSize="10" fontWeight="bold">
                          STRATUM D (Bedrock): Undisturbed geological granite base
                        </text>
                      </g>
                    )}

                    {solution.labeledVisual.type !== "geometry" && solution.labeledVisual.type !== "archaeology" && (
                      <g>
                        <rect x="60" y="45" width="100" height="90" rx="10" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
                        <text x="110" y="95" fill="white" fontSize="11" fontWeight="bold" textAnchor="middle">INPUT</text>

                        <line x1="160" y1="90" x2="240" y2="90" stroke="#818CF8" strokeWidth="3" markerEnd="url(#arrow)" />

                        <rect x="240" y="35" width="120" height="110" rx="12" fill="#18181B" stroke="#10B981" strokeWidth="2.5" />
                        <text x="300" y="90" fill="white" fontSize="11" fontWeight="bold" textAnchor="middle">SPECIMEN</text>
                        <text x="300" y="110" fill="#A1A1AA" fontSize="9" textAnchor="middle">Active Trial</text>

                        <line x1="360" y1="90" x2="430" y2="90" stroke="#818CF8" strokeWidth="3" />
                        <circle cx="440" cy="90" r="22" fill="#1E293B" stroke="#F59E0B" strokeWidth="2" />
                        <text x="440" y="94" fill="#FBBF24" fontSize="9" fontWeight="bold" textAnchor="middle">OUT</text>
                      </g>
                    )}
                  </svg>
                </div>

                {/* Key Diagram Parameters Readout */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3">
                  {solution.labeledVisual.keyParameters.map((param, idx) => (
                    <div
                      key={idx}
                      className="bg-stone-900/80 p-2 rounded-lg border border-stone-800 text-center"
                    >
                      <span className="text-[10px] text-stone-400 font-semibold">{param.label}</span>
                      <p className="text-xs font-mono font-bold text-indigo-300 mt-0.5">
                        {param.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Step-by-Step Practical Solution Breakdown */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Practical Step-by-Step Procedure:
                </span>
                <div className="space-y-1.5 text-xs text-stone-300">
                  {solution.stepByStepSolution.map((step, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-stone-900/60 border border-stone-800/80 leading-relaxed flex items-start gap-2"
                    >
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mathematical Working / Formula Block */}
              {solution.formulaWorking && (
                <div className="bg-stone-900/80 border border-indigo-900/40 rounded-xl p-3 space-y-1">
                  <span className="text-[11px] font-mono font-bold text-indigo-400 uppercase">
                    Mathematical Formulation & Verification:
                  </span>
                  <pre className="text-xs font-mono text-emerald-400 whitespace-pre-wrap leading-relaxed">
                    {solution.formulaWorking}
                  </pre>
                </div>
              )}

              {/* Academic References & Curriculum Sources */}
              {solution.references.length > 0 && (
                <div className="pt-2 border-t border-stone-800/80">
                  <span className="text-xs font-bold text-stone-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                    <BookOpen className="w-3.5 h-3.5 text-amber-400" /> Suggested Academic References
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {solution.references.map((ref, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-stone-900/40 border border-stone-800 text-stone-300"
                      >
                        <div className="font-semibold text-white">{ref.title}</div>
                        <div className="text-[10px] text-stone-400 mt-0.5">{ref.source}</div>
                        <div className="text-[10px] text-indigo-300 mt-1 italic">{ref.relevance}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DipaPracticalProblemBar;
