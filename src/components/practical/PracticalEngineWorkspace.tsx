import { useState } from "react";
import { PracticalActivity, PracticalTask } from "@/lib/practicalActivitiesData";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  Zap,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RotateCcw,
  ArrowRight,
  Bookmark,
  Sparkles,
  Calculator,
  Layers,
  Activity,
  Cpu,
  Globe,
  Compass,
  Sprout,
  BookOpen,
  User,
  ShieldCheck,
  Check,
  Plus
} from "lucide-react";

export function PracticalEngineWorkspace({
  activity,
  onComplete,
  onBack,
}: {
  activity: PracticalActivity;
  onComplete?: () => void;
  onBack?: () => void;
}) {
  const currentUser = useApp((s) => s.currentUser());
  const addSavedItem = useApp((s) => s.addSavedItem);
  const recordUserActivity = useApp((s) => s.recordUserActivity);

  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
  const activeTask = activity.tasks[currentTaskIndex];

  // Dynamic task state per task ID
  const [taskStates, setTaskStates] = useState<Record<string, any>>(() => {
    const initial: Record<string, any> = {};
    activity.tasks.forEach((t) => {
      initial[t.id] = { ...t.initialState };
    });
    return initial;
  });

  const [taskFeedback, setTaskFeedback] = useState<Record<string, { success: boolean; feedback: string; nextSuggestedStep?: string } | null>>({});
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([]);

  const currentTaskState = taskStates[activeTask.id];

  const updateCurrentTaskState = (patch: any) => {
    setTaskStates((prev) => ({
      ...prev,
      [activeTask.id]: typeof patch === "function" ? patch(prev[activeTask.id]) : { ...prev[activeTask.id], ...patch },
    }));
  };

  const handleValidateTask = () => {
    const result = activeTask.validation(currentTaskState);
    setTaskFeedback((prev) => ({
      ...prev,
      [activeTask.id]: result,
    }));

    if (result.success) {
      toast.success("Task completed successfully!");
      if (!completedTaskIds.includes(activeTask.id)) {
        setCompletedTaskIds((prev) => [...prev, activeTask.id]);
      }
    } else {
      toast.error("Action incomplete or incorrect. Review feedback.");
    }
  };

  const handleResetTask = () => {
    updateCurrentTaskState(activeTask.initialState);
    setTaskFeedback((prev) => ({ ...prev, [activeTask.id]: null }));
    toast.info("Task reset to initial state.");
  };

  const handleSaveToPortfolio = async () => {
    const portfolioTitle = `Practical Output: ${activity.title}`;
    try {
      addSavedItem({
        id: `practical-portfolio-${Date.now()}`,
        userId: currentUser?.id || "guest",
        title: portfolioTitle,
        category: "Portfolio Evidence",
        data: {
          activityId: activity.id,
          title: activity.title,
          discipline: activity.discipline,
          completedTasks: completedTaskIds,
          timestamp: new Date().toISOString(),
          summary: `Completed ${completedTaskIds.length} of ${activity.tasks.length} chained practical tasks under ${activity.discipline} discipline.`,
        },
      });

      recordUserActivity({
        userId: currentUser?.id || "guest",
        userName: currentUser?.name || "Learner",
        userLevel: currentUser?.level || "SHS",
        type: "career_activity",
        action: "Saved Practical Space Output to Portfolio",
        details: portfolioTitle,
      });

      toast.success("Practical Space evidence preserved in Portfolio successfully!");
    } catch {
      toast.error("Failed to save output to Portfolio.");
    }
  };

  const overallProgress = Math.round((completedTaskIds.length / activity.tasks.length) * 100);

  return (
    <div className="space-y-6">
      {/* Top Header & Instructor Guide Banner */}
      <div className="bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#5B3E96] rounded-2xl p-6 text-white shadow-lg border border-purple-900/30">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-amber-500/20 text-amber-300 border-amber-400/30 uppercase font-mono text-[10px] tracking-wider">
                Practical Space Engine
              </Badge>
              <Badge className="bg-white/10 text-white uppercase text-[10px] tracking-wider">
                {activity.discipline}
              </Badge>
              <Badge variant="outline" className="text-purple-200 border-purple-400/40 text-[10px]">
                {activity.difficulty}
              </Badge>
            </div>
            <h1 className="text-2xl font-serif font-bold text-white tracking-tight">{activity.title}</h1>
            <p className="text-xs text-purple-200/90 max-w-2xl mt-1 leading-relaxed">{activity.description}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onBack && (
              <Button variant="outline" size="sm" onClick={onBack} className="bg-white/10 border-white/20 text-white hover:bg-white/20 text-xs">
                Back to Lab Selection
              </Button>
            )}
            <Button size="sm" onClick={handleSaveToPortfolio} className="bg-[#E87A24] hover:bg-amber-600 text-white text-xs font-bold gap-1.5 shadow-md">
              <Bookmark className="h-3.5 w-3.5" /> Save Output to Portfolio
            </Button>
          </div>
        </div>

        {/* Human Demonstration & Diversity Guide Section */}
        {activity.instructorGuide && (
          <div className="mt-5 pt-4 border-t border-white/10 flex items-center gap-3.5 bg-white/5 rounded-xl p-3">
            <div className="h-10 w-10 rounded-full bg-[#E87A24] text-white font-serif font-bold flex items-center justify-center text-sm shadow-md shrink-0 border border-white/20">
              {activity.instructorGuide.instructorName.split(" ").map((n) => n[0]).join("")}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white truncate">{activity.instructorGuide.instructorName}</span>
                <span className="text-[10px] text-purple-200 font-medium">({activity.instructorGuide.role})</span>
                <Badge className="bg-purple-900/60 text-purple-200 border-purple-500/30 text-[9px] px-1.5 py-0">
                  {activity.instructorGuide.ethnicityBackground}
                </Badge>
              </div>
              <p className="text-xs text-purple-100/90 italic truncate mt-0.5">"{activity.instructorGuide.introMessage}"</p>
            </div>
          </div>
        )}
      </div>

      {/* Dynamic Task Sequence Chain Stepper */}
      <div className="bg-card border rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Activity className="h-4 w-4 text-[#5B3E96]" /> Dynamic Task Sequence Chain
          </span>
          <span className="text-xs font-semibold text-muted-foreground">{completedTaskIds.length} of {activity.tasks.length} Completed ({overallProgress}%)</span>
        </div>
        <Progress value={overallProgress} className="h-2 mb-4 bg-muted" />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {activity.tasks.map((task, idx) => {
            const isDone = completedTaskIds.includes(task.id);
            const isCurrent = idx === currentTaskIndex;
            return (
              <button
                key={task.id}
                onClick={() => setCurrentTaskIndex(idx)}
                className={`p-2.5 rounded-lg border text-left transition-all text-xs flex flex-col justify-between ${
                  isCurrent
                    ? "border-[#5B3E96] bg-purple-50/50 dark:bg-purple-950/30 ring-1 ring-[#5B3E96]"
                    : isDone
                    ? "border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20"
                    : "border-border bg-card hover:bg-muted/50"
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className="font-bold text-[10px] uppercase text-muted-foreground">Step {idx + 1}</span>
                  {isDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="text-[9px] font-mono capitalize px-1 py-0.2 rounded bg-muted text-muted-foreground">{task.stage}</span>
                  )}
                </div>
                <span className="font-bold text-foreground truncate block">{task.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Practical Working Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Interactive Interface & Controls (8 cols) */}
        <Card className="lg:col-span-8 shadow-md border-purple-100 dark:border-purple-900/30">
          <CardHeader className="bg-muted/30 pb-3 border-b">
            <div className="flex items-center justify-between">
              <div>
                <Badge variant="outline" className="text-[10px] uppercase font-bold text-[#5B3E96] mb-1">
                  Stage: {activeTask.stage}
                </Badge>
                <CardTitle className="text-base font-serif font-bold text-foreground">{activeTask.title}</CardTitle>
              </div>
              <Button variant="ghost" size="sm" onClick={handleResetTask} className="text-xs text-muted-foreground hover:text-foreground gap-1">
                <RotateCcw className="h-3.5 w-3.5" /> Reset Step
              </Button>
            </div>
            <CardDescription className="text-xs text-muted-foreground mt-1 font-medium">{activeTask.instruction}</CardDescription>
          </CardHeader>

          <CardContent className="p-6 space-y-6">
            {/* SCIENCE & ICT ASSEMBLY INTERFACE */}
            {activeTask.type === "assemble" && (
              <div className="space-y-4">
                <div className="border-2 border-dashed border-purple-200 dark:border-purple-800 rounded-xl p-6 bg-purple-50/20 dark:bg-purple-950/10 min-h-[180px] flex flex-col items-center justify-center text-center">
                  <h4 className="text-xs font-bold text-purple-900 dark:text-purple-300 uppercase tracking-wider mb-2">Virtual Circuit &amp; Hardware Assembly Workspace</h4>

                  {/* Connected Components Display */}
                  <div className="flex flex-wrap items-center justify-center gap-3 my-3">
                    {activity.discipline === "science" ? (
                      <>
                        {["battery", "resistor", "lamp"].map((comp) => {
                          const connected = currentTaskState.componentsConnected?.includes(comp);
                          return (
                            <Button
                              key={comp}
                              variant={connected ? "default" : "outline"}
                              size="sm"
                              onClick={() => {
                                const list = currentTaskState.componentsConnected || [];
                                const updated = list.includes(comp) ? list.filter((c: string) => c !== comp) : [...list, comp];
                                updateCurrentTaskState({ componentsConnected: updated });
                              }}
                              className={`text-xs gap-1.5 font-bold capitalize ${connected ? "bg-[#5B3E96] text-white" : ""}`}
                            >
                              {connected ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />} {comp}
                            </Button>
                          );
                        })}
                      </>
                    ) : (
                      <>
                        <Button
                          variant={currentTaskState.pcConnected ? "default" : "outline"}
                          size="sm"
                          onClick={() => updateCurrentTaskState({ pcConnected: !currentTaskState.pcConnected })}
                          className={`text-xs gap-1.5 font-bold ${currentTaskState.pcConnected ? "bg-[#5B3E96] text-white" : ""}`}
                        >
                          PC-01 to Switch-01 Ethernet Cable
                        </Button>
                        <Button
                          variant={currentTaskState.routerConnected ? "default" : "outline"}
                          size="sm"
                          onClick={() => updateCurrentTaskState({ routerConnected: !currentTaskState.routerConnected })}
                          className={`text-xs gap-1.5 font-bold ${currentTaskState.routerConnected ? "bg-[#5B3E96] text-white" : ""}`}
                        >
                          Switch-01 to Gateway Router Ethernet Cable
                        </Button>
                      </>
                    )}
                  </div>

                  {activity.discipline === "science" && (
                    <div className="flex items-center gap-3 mt-2 pt-2 border-t border-purple-200/50">
                      <Label className="text-xs font-bold text-foreground">Main Power Switch:</Label>
                      <Button
                        size="sm"
                        variant={currentTaskState.switchClosed ? "default" : "destructive"}
                        onClick={() => updateCurrentTaskState({ switchClosed: !currentTaskState.switchClosed })}
                        className="text-xs font-bold h-7"
                      >
                        {currentTaskState.switchClosed ? "CLOSED (ON)" : "OPEN (OFF)"}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MATHEMATICS, GEOGRAPHY & AGRICULTURE CALCULATION INTERFACE */}
            {activeTask.type === "calculate" && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl border bg-slate-900 text-white font-mono text-xs space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-amber-400">
                    <span className="font-bold flex items-center gap-1.5"><Calculator className="h-4 w-4" /> Operational Calculation Telemetry</span>
                    <span>DISCIPLINE: {activity.discipline.toUpperCase()}</span>
                  </div>

                  {activity.id === "science-circuit-lab" && (
                    <div className="grid grid-cols-2 gap-2 pt-1 text-slate-300">
                      <div>DC Supply Voltage: <span className="text-emerald-400 font-bold">{currentTaskState.voltage}V</span></div>
                      <div>Variable Resistor: <span className="text-emerald-400 font-bold">{currentTaskState.resistance}Ω</span></div>
                    </div>
                  )}

                  {activity.id === "math-surveying-geometry" && (
                    <div className="grid grid-cols-2 gap-2 pt-1 text-slate-300">
                      <div>Parcel Bounds: <span className="text-emerald-400 font-bold">40m x 30m Rectangular Grid</span></div>
                      <div>Acre Conversion Factor: <span className="text-emerald-400 font-bold">1 Acre = 4,046.86 m²</span></div>
                    </div>
                  )}

                  {activity.id === "agriculture-soil-irrigation" && (
                    <div className="grid grid-cols-2 gap-2 pt-1 text-slate-300">
                      <div>Target Planting Density: <span className="text-emerald-400 font-bold">53,333 plants / ha</span></div>
                      <div>Daily Crop ETc Requirement: <span className="text-emerald-400 font-bold">5 Liters / plant</span></div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activity.id === "science-circuit-lab" && (
                    <div>
                      <Label className="text-xs font-bold">Calculated Ammeter Reading (Amperes)</Label>
                      <Input
                        type="number"
                        placeholder="e.g. 0.5"
                        value={currentTaskState.userCurrentInput || ""}
                        onChange={(e) => updateCurrentTaskState({ userCurrentInput: e.target.value })}
                        className="mt-1 font-mono text-xs"
                      />
                    </div>
                  )}

                  {activity.id === "math-surveying-geometry" && (
                    <>
                      <div>
                        <Label className="text-xs font-bold">Plot Area in Square Meters (m²)</Label>
                        <Input
                          type="number"
                          placeholder="e.g. 1200"
                          value={currentTaskState.areaSqm || ""}
                          onChange={(e) => updateCurrentTaskState({ areaSqm: e.target.value })}
                          className="mt-1 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">Converted Area in Acres</Label>
                        <Input
                          type="number"
                          placeholder="e.g. 0.2966"
                          value={currentTaskState.areaAcres || ""}
                          onChange={(e) => updateCurrentTaskState({ areaAcres: e.target.value })}
                          className="mt-1 font-mono text-xs"
                        />
                      </div>
                      {activeTask.id === "math-task-3" && (
                        <div className="col-span-2">
                          <Label className="text-xs font-bold">Diagonal Boundary Length (Meters)</Label>
                          <Input
                            type="number"
                            placeholder="e.g. 50"
                            value={currentTaskState.diagonalInput || ""}
                            onChange={(e) => updateCurrentTaskState({ diagonalInput: e.target.value })}
                            className="mt-1 font-mono text-xs"
                          />
                        </div>
                      )}
                    </>
                  )}

                  {activity.id === "agriculture-soil-irrigation" && (
                    <div>
                      <Label className="text-xs font-bold">Total Daily Water Required (m³)</Label>
                      <Input
                        type="number"
                        placeholder="e.g. 266.7"
                        value={currentTaskState.waterInputM3 || ""}
                        onChange={(e) => updateCurrentTaskState({ waterInputM3: e.target.value })}
                        className="mt-1 font-mono text-xs"
                      />
                    </div>
                  )}

                  {activity.id === "geo-contour-mapping" && (
                    <div>
                      <Label className="text-xs font-bold">
                        {activeTask.id === "geo-task-1" ? "Elevation Gain / Rise (Meters)" : "Slope Gradient (%)"}
                      </Label>
                      <Input
                        type="number"
                        placeholder="e.g. 140"
                        value={activeTask.id === "geo-task-1" ? currentTaskState.riseInput || "" : currentTaskState.gradientInput || ""}
                        onChange={(e) =>
                          updateCurrentTaskState(
                            activeTask.id === "geo-task-1" ? { riseInput: e.target.value } : { gradientInput: e.target.value }
                          )
                        }
                        className="mt-1 font-mono text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* DRAG & DROP / OBJECT MANIPULATION INTERFACE */}
            {activeTask.type === "drag_drop" && (
              <div className="space-y-4">
                {activity.discipline === "mathematics" && (
                  <div className="border rounded-xl p-4 bg-muted/20">
                    <Label className="text-xs font-bold mb-2 block">Survey Boundary Post Coordinates (Drag/Set Grid Points)</Label>
                    <div className="grid grid-cols-2 gap-3">
                      {(["A", "B", "C", "D"] as const).map((corner) => (
                        <div key={corner} className="flex items-center gap-2 p-2 rounded bg-card border">
                          <span className="font-bold text-xs text-[#5B3E96]">Corner {corner}:</span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const targets: Record<string, [number, number]> = { A: [0,0], B: [40,0], C: [40,30], D: [0,30] };
                              updateCurrentTaskState({
                                coords: { ...currentTaskState.coords, [corner]: targets[corner] }
                              });
                            }}
                            className="text-[11px] h-7 font-mono"
                          >
                            Set to Target {corner}({corner === "A" ? "0,0" : corner === "B" ? "40,0" : corner === "C" ? "40,30" : "0,30"})
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activity.discipline === "agriculture" && (
                  <div className="p-4 border rounded-xl bg-emerald-50/30 dark:bg-emerald-950/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold">Row Spacing: {currentTaskState.rowSpacingCm} cm</Label>
                      <Button size="sm" variant="outline" onClick={() => updateCurrentTaskState({ rowSpacingCm: 75 })} className="h-7 text-xs">
                        Set Optimal (75 cm)
                      </Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold">Plant Spacing: {currentTaskState.plantSpacingCm} cm</Label>
                      <Button size="sm" variant="outline" onClick={() => updateCurrentTaskState({ plantSpacingCm: 25 })} className="h-7 text-xs">
                        Set Optimal (25 cm)
                      </Button>
                    </div>
                  </div>
                )}

                {activity.discipline === "history" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-3 border rounded-xl bg-card">
                      <h5 className="font-bold text-xs mb-1">Document A (Royal Decree 1844)</h5>
                      <div className="flex gap-2 mt-2">
                        <Button
                          size="sm"
                          variant={currentTaskState.docAClassification === "primary" ? "default" : "outline"}
                          onClick={() => updateCurrentTaskState({ docAClassification: "primary" })}
                          className={`text-xs h-7 ${currentTaskState.docAClassification === "primary" ? "bg-[#5B3E96]" : ""}`}
                        >
                          Primary Source
                        </Button>
                        <Button
                          size="sm"
                          variant={currentTaskState.docAClassification === "secondary" ? "default" : "outline"}
                          onClick={() => updateCurrentTaskState({ docAClassification: "secondary" })}
                          className="text-xs h-7"
                        >
                          Secondary Source
                        </Button>
                      </div>
                    </div>

                    <div className="p-3 border rounded-xl bg-card">
                      <h5 className="font-bold text-xs mb-1">Document B (Textbook 1998)</h5>
                      <div className="flex gap-2 mt-2">
                        <Button
                          size="sm"
                          variant={currentTaskState.docBClassification === "primary" ? "default" : "outline"}
                          onClick={() => updateCurrentTaskState({ docBClassification: "primary" })}
                          className="text-xs h-7"
                        >
                          Primary Source
                        </Button>
                        <Button
                          size="sm"
                          variant={currentTaskState.docBClassification === "secondary" ? "default" : "outline"}
                          onClick={() => updateCurrentTaskState({ docBClassification: "secondary" })}
                          className={`text-xs h-7 ${currentTaskState.docBClassification === "secondary" ? "bg-[#5B3E96]" : ""}`}
                        >
                          Secondary Source
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* INVESTIGATE & FAULT DIAGNOSTICS INTERFACE */}
            {activeTask.type === "investigate" && (
              <div className="space-y-4">
                {activity.discipline === "science" && (
                  <div className="p-4 border rounded-xl bg-amber-50/40 dark:bg-amber-950/10 space-y-3">
                    <Label className="text-xs font-bold">Diagnosed Circuit Fault</Label>
                    <div className="flex gap-3">
                      <Button
                        size="sm"
                        variant={currentTaskState.diagnosedFault === "blown_fuse" ? "default" : "outline"}
                        onClick={() => updateCurrentTaskState({ diagnosedFault: "blown_fuse" })}
                        className={`text-xs ${currentTaskState.diagnosedFault === "blown_fuse" ? "bg-[#5B3E96]" : ""}`}
                      >
                        Blown Protective Fuse
                      </Button>
                      <Button
                        size="sm"
                        variant={currentTaskState.diagnosedFault === "open_resistor" ? "default" : "outline"}
                        onClick={() => updateCurrentTaskState({ diagnosedFault: "open_resistor" })}
                        className="text-xs"
                      >
                        Open Resistor Fault
                      </Button>
                    </div>

                    <div className="pt-2">
                      <Button
                        size="sm"
                        onClick={() => updateCurrentTaskState({ replacementDone: true })}
                        className="bg-emerald-700 text-white hover:bg-emerald-800 text-xs gap-1.5 font-bold"
                      >
                        Replace Faulty Component
                      </Button>
                    </div>
                  </div>
                )}

                {activity.discipline === "history" && (
                  <div className="space-y-3">
                    <Label className="text-xs font-bold">Select Corroborating Evidence Document</Label>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant={currentTaskState.selectedReliableDoc === "merchant_logs" ? "default" : "outline"}
                        onClick={() => updateCurrentTaskState({ selectedReliableDoc: "merchant_logs" })}
                        className={`text-xs ${currentTaskState.selectedReliableDoc === "merchant_logs" ? "bg-[#5B3E96]" : ""}`}
                      >
                        First-Hand Merchant Shipment Logbooks (1852)
                      </Button>
                    </div>
                    <div>
                      <Label className="text-xs font-bold">Historical Justification &amp; Reliability Reasoning</Label>
                      <Textarea
                        placeholder="Explain why merchant financial logbooks provide stronger corroborating evidence..."
                        value={currentTaskState.reasoning || ""}
                        onChange={(e) => updateCurrentTaskState({ reasoning: e.target.value })}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                )}

                {activity.discipline === "ict" && (
                  <div className="p-4 border rounded-xl bg-slate-900 text-slate-200 font-mono text-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span>Gateway Interface GigabitEthernet0/0:</span>
                      <Button
                        size="sm"
                        variant={currentTaskState.interfaceUp ? "default" : "destructive"}
                        onClick={() => updateCurrentTaskState({ interfaceUp: !currentTaskState.interfaceUp })}
                        className="h-7 text-xs font-bold"
                      >
                        {currentTaskState.interfaceUp ? "STATUS: UP" : "STATUS: DOWN"}
                      </Button>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => updateCurrentTaskState({ pingSuccess: true })}
                      className="w-full bg-[#5B3E96] hover:bg-purple-800 text-white text-xs font-bold"
                    >
                      Execute ICMP Ping Diagnostics (ping 192.168.1.1)
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* ANNOTATE & REFLECTION INTERFACE */}
            {activeTask.type === "annotate" && (
              <div className="space-y-4">
                {activity.discipline === "science" && (
                  <div>
                    <Label className="text-xs font-bold">Engineering Reflection Response</Label>
                    <Textarea
                      placeholder="Detail why parallel conductances decrease total equivalent circuit resistance..."
                      value={currentTaskState.responseText || ""}
                      onChange={(e) => updateCurrentTaskState({ responseText: e.target.value })}
                      className="mt-1 text-xs h-28"
                    />
                  </div>
                )}

                {activity.discipline === "history" && (
                  <div className="space-y-3">
                    <Label className="text-xs font-bold">Arrange Timeline Sequence (Click in Chronological Order)</Label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: "bond1844", label: "Bond of 1844 Signed" },
                        { id: "cocoa1879", label: "Tetteh Quarshie Cocoa (1879)" },
                        { id: "ind1957", label: "Independence Declared (1957)" },
                      ].map((evt) => (
                        <Button
                          key={evt.id}
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const seq = currentTaskState.sequence || [];
                            if (!seq.includes(evt.id)) {
                              updateCurrentTaskState({ sequence: [...seq, evt.id] });
                            }
                          }}
                          className="text-xs"
                        >
                          {evt.label}
                        </Button>
                      ))}
                    </div>
                    <p className="text-[11px] text-muted-foreground">Current Sequence: {(currentTaskState.sequence || []).join(" → ")}</p>
                    <Button size="sm" variant="ghost" onClick={() => updateCurrentTaskState({ sequence: [] })} className="text-xs h-6">
                      Clear Timeline
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* CONFIGURE INTERFACE */}
            {activeTask.type === "configure" && (
              <div className="space-y-4">
                {activity.discipline === "agriculture" && (
                  <div className="p-4 border rounded-xl bg-card space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold">Current Soil pH: {(5.2 + (currentTaskState.limeKgAdded || 0) * 0.003).toFixed(2)}</Label>
                      <Badge variant="outline" className="text-[10px]">Optimal Range: 6.2 - 6.8</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateCurrentTaskState({ limeKgAdded: (currentTaskState.limeKgAdded || 0) + 100 })}
                        className="text-xs"
                      >
                        + Add 100 kg Lime (CaCO₃)
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateCurrentTaskState({ limeKgAdded: 400 })}
                        className="text-xs font-bold text-[#5B3E96]"
                      >
                        Set 400 kg Lime (Target pH ~6.4)
                      </Button>
                    </div>
                  </div>
                )}

                {activity.discipline === "ict" && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 border rounded-xl bg-card">
                    <div>
                      <Label className="text-xs font-bold">IP Address</Label>
                      <Input
                        placeholder="192.168.1.50"
                        value={currentTaskState.ip || ""}
                        onChange={(e) => updateCurrentTaskState({ ip: e.target.value })}
                        className="mt-1 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-bold">Subnet Mask</Label>
                      <Input
                        placeholder="255.255.255.0"
                        value={currentTaskState.subnet || ""}
                        onChange={(e) => updateCurrentTaskState({ subnet: e.target.value })}
                        className="mt-1 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-bold">Default Gateway</Label>
                      <Input
                        placeholder="192.168.1.1"
                        value={currentTaskState.gateway || ""}
                        onChange={(e) => updateCurrentTaskState({ gateway: e.target.value })}
                        className="mt-1 text-xs font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Action & Feedback Footer */}
            <div className="pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4">
              <Button
                onClick={handleValidateTask}
                className="w-full sm:w-auto bg-[#5B3E96] hover:bg-[#4A327A] text-white px-8 text-xs font-bold shadow-sm"
              >
                Validate &amp; Test Outcome
              </Button>

              <div className="flex items-center gap-2">
                {currentTaskIndex > 0 && (
                  <Button variant="outline" size="sm" onClick={() => setCurrentTaskIndex(currentTaskIndex - 1)} className="text-xs">
                    Previous Step
                  </Button>
                )}
                {currentTaskIndex < activity.tasks.length - 1 && (
                  <Button
                    size="sm"
                    onClick={() => setCurrentTaskIndex(currentTaskIndex + 1)}
                    disabled={!completedTaskIds.includes(activeTask.id)}
                    className="bg-[#E87A24] hover:bg-amber-600 text-white text-xs font-bold gap-1"
                  >
                    Next Chained Step <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>

            {/* Contextual Feedback & Explanation Display */}
            {taskFeedback[activeTask.id] && (
              <div
                className={`p-4 rounded-xl border text-xs leading-relaxed transition-all ${
                  taskFeedback[activeTask.id]?.success
                    ? "bg-emerald-50 text-emerald-950 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-200"
                    : "bg-amber-50 text-amber-950 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {taskFeedback[activeTask.id]?.success ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <span className="font-bold">{taskFeedback[activeTask.id]?.success ? "Step Validated" : "Action Required"}</span>
                    <p>{taskFeedback[activeTask.id]?.feedback}</p>
                    {taskFeedback[activeTask.id]?.nextSuggestedStep && (
                      <p className="font-bold text-purple-900 dark:text-purple-300 mt-2">
                        Next: {taskFeedback[activeTask.id]?.nextSuggestedStep}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Learning Objectives & Progression (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#5B3E96]" /> Learning Objectives &amp; Principles
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <ul className="space-y-2">
                {activity.learningObjectives.map((obj, i) => (
                  <li key={i} className="flex items-start gap-2 text-muted-foreground leading-snug">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#5B3E96] shrink-0 mt-1.5" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="shadow-xs bg-purple-50/30 dark:bg-purple-950/20 border-purple-100 dark:border-purple-900/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-[#5B3E96] dark:text-purple-300 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" /> Progression Architecture
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground">
              <p>
                This activity enforces the <strong>Knowledge → Understanding → Application → Reflection</strong> framework.
              </p>
              <p>
                Outcomes are evaluated dynamically based on rule calculations, structural dependencies, and empirical evidence.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
