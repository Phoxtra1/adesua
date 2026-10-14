import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Sparkles,
  Search,
  ArrowRight,
  Loader2,
  Compass,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import { EducationLevel, DisciplineId } from "@/lib/adesua-studio/adesuaStudioData";

interface UniversalCommandBarProps {
  onExecutePractical: (query: string) => Promise<void>;
  isLoading: boolean;
  currentLevel: EducationLevel;
  currentDisciplineId: DisciplineId;
  isLightMode?: boolean;
}

const QUICK_PRACTICAL_IDEAS = [
  { label: "📐 Bearing 054° & Back Bearing", query: "Draw and calculate a bearing of 054°, including the back bearing." },
  { label: "📊 Economic Data Pie Chart", query: "Draw and label a pie chart using supplied data." },
  { label: "➗ Solve Linear Equation", query: "Solve a linear equation and explain the steps." },
  { label: "🧪 Chemistry Titration Bench", query: "Construct a labelled chemistry titration apparatus." },
  { label: "🖥️ Desktop PC Assembly", query: "Assemble a desktop computer from individual components." },
  { label: "🗺️ Geography Contour Map", query: "Draw and label a geography diagram." },
  { label: "🏗️ Building Site Plan", query: "Create a building site plan." },
  { label: "🏺 Archaeological Strata", query: "Compare historical archaeological findings and identify their differences." },
];

export const UniversalCommandBar: React.FC<UniversalCommandBarProps> = ({
  onExecutePractical,
  isLoading,
  currentLevel,
  currentDisciplineId,
  isLightMode = false,
}) => {
  const [queryInput, setQueryInput] = useState("");

  const handleSubmit = async (customQuery?: string) => {
    const q = (customQuery || queryInput).trim();
    if (!q) {
      toast.warning("Please enter a practical task description.");
      return;
    }
    if (customQuery) {
      setQueryInput(customQuery);
    }
    await onExecutePractical(q);
  };

  return (
    <div
      className={`border-b transition-colors px-4 py-2.5 flex flex-col gap-2 ${
        isLightMode
          ? "bg-slate-50/90 border-slate-200 text-slate-900"
          : "bg-[#090B10] border-stone-800/80 text-stone-200"
      }`}
    >
      {/* Top Input Row */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className={`absolute left-3 top-2.5 h-3.5 w-3.5 ${
              isLightMode ? "text-slate-400" : "text-stone-500"
            }`}
          />
          <Input
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSubmit();
              }
            }}
            placeholder="Describe any practical task... (e.g. Draw and calculate bearing of 054°, assemble a desktop PC, chemistry titration, pie chart, site plan, historical findings)"
            className={`h-9 pl-9 pr-4 text-xs rounded-xl font-normal transition ${
              isLightMode
                ? "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-indigo-500"
                : "bg-[#0E121A] border-stone-800 text-stone-100 placeholder:text-stone-500 focus-visible:ring-teal-500"
            }`}
          />
        </div>

        {/* Generate / Run Control */}
        <Button
          disabled={isLoading || !queryInput.trim()}
          onClick={() => handleSubmit()}
          className="h-9 px-4 text-xs font-semibold rounded-xl shrink-0 bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 text-white shadow-md transition-all flex items-center gap-1.5"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-teal-300" />
              <span>Generate</span>
            </>
          )}
        </Button>
      </div>

      {/* Quick Practical Suggestions Row */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px] pt-0.5">
        <span
          className={`text-[10px] font-mono uppercase font-bold tracking-wider shrink-0 mr-1 ${
            isLightMode ? "text-slate-500" : "text-stone-500"
          }`}
        >
          Describe a practical:
        </span>
        {QUICK_PRACTICAL_IDEAS.map((idea) => (
          <button
            key={idea.label}
            onClick={() => handleSubmit(idea.query)}
            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium shrink-0 transition-all border ${
              isLightMode
                ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
                : "bg-stone-900/70 hover:bg-stone-800 text-stone-300 border-stone-800/80 hover:text-white"
            }`}
          >
            {idea.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default UniversalCommandBar;
