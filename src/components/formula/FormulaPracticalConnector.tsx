import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Compass,
  ArrowRight,
  Sparkles,
  ExternalLink,
  Layers,
  Cpu,
  FlaskConical,
  Calculator,
  Activity,
  CheckCircle2,
} from "lucide-react";
import type { FormulaItem } from "@/lib/formulaData";

interface FormulaPracticalConnectorProps {
  formula: FormulaItem;
  currentInputs: Record<string, number>;
  calculatedResult?: { result: number; unit?: string } | null;
}

export const FormulaPracticalConnector: React.FC<FormulaPracticalConnectorProps> = ({
  formula,
  currentInputs,
  calculatedResult,
}) => {
  const navigate = useNavigate();

  const practicalLink = formula.practicalIntelligenceLink;
  if (!practicalLink) return null;

  const handleLaunchInPracticalIntelligence = () => {
    // This is a one-way launch handoff. The practical receives the current values
    // as starting context; the two workspaces do not live-sync after navigation.
    const launchInputs = { ...(practicalLink.sharedVariables || {}), ...currentInputs };
    const varSummary = Object.entries(launchInputs)
      .map(([k, v]) => `${k} = ${v}`)
      .join(", ");

    const promptText = `${practicalLink.prompt}${
      varSummary ? ` (Parameters: ${varSummary}${calculatedResult ? `, Result: ${calculatedResult.result} ${calculatedResult.unit || ""}` : ""})` : ""
    }`;

    const searchParams = new URLSearchParams({
      prompt: promptText,
      module: practicalLink.suggestedModule || "universal",
    });

    navigate(`/dashboard/adesua-studio?${searchParams.toString()}`);
  };

  return (
    <Card className="border border-purple-200 dark:border-purple-800 bg-gradient-to-r from-purple-50/40 via-background to-blue-50/20 dark:from-purple-950/20 dark:via-background dark:to-blue-950/10 shadow-xs">
      <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[#5B3E96] dark:text-purple-300" />
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
            Adesua Practical Intelligence Integration
            <Badge variant="outline" className="text-[10px]">Launch linked</Badge>
          </CardTitle>
        </div>
        <Badge variant="outline" className="text-[10px] capitalize">
          Discipline: {practicalLink.matchedDiscipline}
        </Badge>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-foreground">
              Interactive Practical Simulation & Laboratory Representation
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
              Open the practical with this task and the current formula values as starting context. The Practical Studio runs its own interactive model; changes made there do not live-update this Formula System.
            </p>
          </div>

          <Button
            onClick={handleLaunchInPracticalIntelligence}
            className="bg-[#5B3E96] hover:bg-[#4A327A] text-white text-xs font-bold shadow-xs gap-1.5 shrink-0"
          >
            <span>Launch in Practical Studio</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Shared Parameters Display */}
        <div className="p-3 rounded-xl bg-card border border-border space-y-2">
          <div className="text-[11px] font-bold text-muted-foreground flex items-center justify-between">
            <span>Values included in the launch request:</span>
            {calculatedResult && (
              <span className="text-[#5B3E96] dark:text-purple-300 font-mono font-bold">
                Computed Output: {calculatedResult.result} {calculatedResult.unit || ""}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-mono">
            {Object.entries({ ...(practicalLink.sharedVariables || {}), ...currentInputs }).map(([sym, val]) => (
              <Badge key={sym} variant="secondary" className="px-2.5 py-1 text-xs">
                {sym} = <span className="font-bold ml-1 text-foreground">{val}</span>
              </Badge>
            ))}
          </div>
        </div>

        {/* Visual Workbench Diagram Preview */}
        <div className="p-3.5 rounded-xl bg-slate-950 text-white space-y-2 text-xs">
          <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800 pb-2">
            <span className="flex items-center gap-1.5 font-bold text-amber-400">
              <Activity className="h-3.5 w-3.5" /> Practical Intelligence Telemetry
            </span>
            <span>Target Studio Module: {practicalLink.suggestedModule || "Universal"}</span>
          </div>

          <div className="font-mono text-[11px] text-slate-300 leading-relaxed">
            • Practical Task: {practicalLink.prompt}
            <br />
            • Governing Model: {formula.formulaDisplay}
            <br />
            • Launch handoff: starting values are included where the practical model recognises them.
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
