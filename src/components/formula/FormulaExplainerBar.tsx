import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  Search,
  ArrowRight,
  HelpCircle,
  Calculator,
  Compass,
  Cpu,
  FlaskConical,
  X,
  Lightbulb,
} from "lucide-react";

interface FormulaExplainerBarProps {
  onExplain: (query: string) => void;
  isLoading?: boolean;
}

const POPULAR_SUGGESTIONS = [
  { label: "v = u + at (Velocity & Acceleration)", query: "v = u + at" },
  { label: "KE = ½mv² (Kinetic Energy)", query: "KE = 0.5 * m * v^2" },
  { label: "PV = nRT (Ideal Gas Law)", query: "PV = nRT" },
  { label: "s = ut + ½at² (Displacement)", query: "s = ut + 0.5 * a * t^2" },
  { label: "E = mc² (Mass-Energy)", query: "E = mc^2" },
  { label: "F = G(m₁m₂)/r² (Gravitation)", query: "F = G * m1 * m2 / r^2" },
  { label: "De Morgan's Laws (Logic)", query: "De Morgan's laws" },
  { label: "Photosynthesis Equation", query: "Photosynthesis" },
  { label: "Essay writing structure", query: "Teach me how to plan and write a complete essay" },
  { label: "Ghana's independence", query: "Teach me the history of Ghana's independence with key dates and events" },
  { label: "Pythagoras' theorem", query: "Teach me Pythagoras' theorem with a labelled right-triangle practical" },
  { label: "Find resistance with 230V and 2.5A", query: "calculate resistance with voltage 230V and current 2.5A" },
];

export const FormulaExplainerBar: React.FC<FormulaExplainerBarProps> = ({
  onExplain,
  isLoading = false,
}) => {
  const [inputValue, setInputValue] = useState("");

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (inputValue.trim()) {
      onExplain(inputValue.trim());
    }
  };

  const handleSelectSuggestion = (query: string) => {
    setInputValue(query);
    onExplain(query);
  };

  return (
    <div className="rounded-2xl border border-purple-200 dark:border-purple-800 bg-gradient-to-br from-purple-50/70 via-background to-purple-50/30 dark:from-purple-950/30 dark:via-background dark:to-purple-950/10 p-5 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-[#5B3E96] text-white flex items-center justify-center shadow-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              Ask Adesua to teach you
              <Badge className="bg-[#5B3E96] text-white text-[10px] font-semibold">Open-Ended</Badge>
            </h3>
            <p className="text-xs text-muted-foreground">
              Ask about a formula, essay writing, history, science, a theory, or a worked problem. Adesua builds a lesson suited to the topic.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="e.g. teach me the quadratic formula, how to write an essay, Ghana's independence, photosynthesis, or contour lines..."
            className="pl-9 pr-8 text-xs h-10 bg-background font-medium focus-visible:ring-[#5B3E96]"
          />
          {inputValue && (
            <button
              type="button"
              onClick={() => setInputValue("")}
              className="absolute right-2.5 top-3 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <Button
          type="submit"
          disabled={!inputValue.trim() || isLoading}
          className="h-10 px-5 text-xs font-bold bg-[#5B3E96] hover:bg-[#4A327A] text-white shadow-xs gap-1.5 shrink-0"
        >
          {isLoading ? (
            <span>Preparing lesson...</span>
          ) : (
            <>
              <span>Start lesson</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </Button>
      </form>

      {/* Suggestion Chips */}
      <div className="flex items-center gap-1.5 flex-wrap pt-1">
        <span className="text-[11px] font-bold text-muted-foreground flex items-center gap-1 mr-1">
          <Lightbulb className="h-3 w-3 text-amber-500" /> Suggestions:
        </span>
        {POPULAR_SUGGESTIONS.map((s, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSelectSuggestion(s.query)}
            className="text-[11px] px-2.5 py-1 rounded-full bg-background hover:bg-purple-100 dark:hover:bg-purple-950/60 border border-border text-foreground hover:text-[#5B3E96] dark:hover:text-purple-300 transition-colors shadow-2xs"
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
};
