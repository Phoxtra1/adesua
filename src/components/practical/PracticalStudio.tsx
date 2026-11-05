import { addSavedItem } from "@/lib/savedItems";
import { useState, useMemo, useEffect } from "react";
import { PRACTICAL_ACTIVITIES, Discipline, PracticalActivity, PracticalTask } from "@/lib/practicalActivitiesData";
import { PracticalEnvironment } from "@/components/practical/PracticalEnvironment";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Sparkles,
  FlaskConical,
  Calculator,
  Sprout,
  Compass,
  BookOpen,
  Cpu,
  Search,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Bookmark,
  Activity,
  LineChart,
  Eye,
  FileText,
  Wrench,
  ChevronDown,
  ChevronRight,
  Check
} from "lucide-react";

const DISCIPLINE_ICONS: Record<Discipline, any> = {
  science: FlaskConical,
  mathematics: Calculator,
  agriculture: Sprout,
  geography: Compass,
  history: BookOpen,
  ict: Cpu,
};

const DISCIPLINE_COLORS: Record<Discipline, string> = {
  science: "text-blue-400 bg-blue-950/60 border-blue-800/50",
  mathematics: "text-amber-400 bg-amber-950/60 border-amber-800/50",
  agriculture: "text-emerald-400 bg-emerald-950/60 border-emerald-800/50",
  geography: "text-indigo-400 bg-indigo-950/60 border-indigo-800/50",
  history: "text-rose-400 bg-rose-950/60 border-rose-800/50",
  ict: "text-cyan-400 bg-cyan-950/60 border-cyan-800/50",
};

export function PracticalStudio({
  initialActivityId,
}: {
  initialActivityId?: string;
}) {
  const currentUser = useApp((s) => s.currentUser());
  // saved items persist locally
  const recordUserActivity = useApp((s) => s.recordUserActivity);

  // Active activity selection
  const [activeActivity, setActiveActivity] = useState<PracticalActivity>(() => {
    if (initialActivityId) {
      const found = PRACTICAL_ACTIVITIES.find((a) => a.id === initialActivityId);
      if (found) return found;
    }
    return PRACTICAL_ACTIVITIES[0];
  });

  // Search & Selector state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDisciplineFilter, setSelectedDisciplineFilter] = useState<Discipline | "all">("all");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Task navigation and state tracking
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);

  // Dynamic state per task ID across the current activity
  const [taskStates, setTaskStates] = useState<Record<string, any>>(() => {
    const initial: Record<string, any> = {};
    activeActivity.tasks.forEach((t) => {
      initial[t.id] = { ...t.initialState };
    });
    return initial;
  });

  const [taskFeedback, setTaskFeedback] = useState<
    Record<string, { success: boolean; feedback: string; nextSuggestedStep?: string } | null>
  >({});
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([]);

  // Studio UI Overlay Toggles (inspired by ps.jpg console interface)
  const [showGraphOverlay, setShowGraphOverlay] = useState(false);
  const [showLogbookOverlay, setShowLogbookOverlay] = useState(false);
  const [activeTool, setActiveTool] = useState<string>("inspect");

  // Reset task states when active activity changes
  useEffect(() => {
    setCurrentTaskIndex(0);
    const initial: Record<string, any> = {};
    activeActivity.tasks.forEach((t) => {
      initial[t.id] = { ...t.initialState };
    });
    setTaskStates(initial);
    setTaskFeedback({});
    setCompletedTaskIds([]);
  }, [activeActivity.id]);

  const activeTask: PracticalTask = activeActivity.tasks[currentTaskIndex] || activeActivity.tasks[0];
  const currentTaskState = taskStates[activeTask.id] || activeTask.initialState;

  // Filtered activities for search dropdown
  const filteredActivities = useMemo(() => {
    return PRACTICAL_ACTIVITIES.filter((act) => {
      const matchesDisc = selectedDisciplineFilter === "all" || act.discipline === selectedDisciplineFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        act.title.toLowerCase().includes(q) ||
        act.description.toLowerCase().includes(q) ||
        act.discipline.toLowerCase().includes(q) ||
        act.learningObjectives.some((o) => o.toLowerCase().includes(q));
      return matchesDisc && matchesQuery;
    });
  }, [selectedDisciplineFilter, searchQuery]);

  const updateCurrentTaskState = (patch: any) => {
    setTaskStates((prev) => ({
      ...prev,
      [activeTask.id]:
        typeof patch === "function" ? patch(prev[activeTask.id]) : { ...prev[activeTask.id], ...patch },
    }));
    setTaskFeedback((prev) => ({ ...prev, [activeTask.id]: null }));
    if (completedTaskIds.includes(activeTask.id)) {
      const invalidatedIds = new Set(activeActivity.tasks.slice(currentTaskIndex).map((t) => t.id));
      setCompletedTaskIds((prev) => prev.filter((id) => !invalidatedIds.has(id)));
      setTaskFeedback((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !invalidatedIds.has(id))));
    }
  };

  const handleValidateTask = () => {
    const result = activeTask.validation(currentTaskState);
    setTaskFeedback((prev) => ({
      ...prev,
      [activeTask.id]: result,
    }));

    if (result.success) {
      toast.success("Step validated successfully!");
      if (!completedTaskIds.includes(activeTask.id)) {
        setCompletedTaskIds((prev) => [...prev, activeTask.id]);
      }
    } else {
      toast.error("Action incomplete or incorrect. Review telemetry feedback.");
    }
  };

  const handleResetTask = () => {
    const invalidatedIds = new Set(activeActivity.tasks.slice(currentTaskIndex).map((t) => t.id));
    setTaskStates((prev) => ({ ...prev, [activeTask.id]: { ...activeTask.initialState } }));
    setTaskFeedback((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !invalidatedIds.has(id))));
    setCompletedTaskIds((prev) => prev.filter((id) => !invalidatedIds.has(id)));
    toast.info("Step state and dependent steps reset.");
  };

  const handleSaveToPortfolio = async () => {
    const portfolioTitle = `Practical Studio Evidence: ${activeActivity.title}`;
    try {
      addSavedItem({
        id: `practical-portfolio-${Date.now()}`,
        userId: currentUser?.id || "guest",
        title: portfolioTitle,
        category: "Portfolio Evidence",
        data: {
          activityId: activeActivity.id,
          title: activeActivity.title,
          discipline: activeActivity.discipline,
          completedTasks: completedTaskIds,
          taskStates,
          taskFeedback,
          timestamp: new Date().toISOString(),
          summary: `Completed ${completedTaskIds.length} of ${activeActivity.tasks.length} practical tasks under ${activeActivity.discipline} discipline in Adesua Studio.`,
        },
      });

      recordUserActivity({
        userId: currentUser?.id || "guest",
        userName: currentUser?.name || "Learner",
        userLevel: currentUser?.level || "SHS",
        type: "career_activity",
        action: "Saved Practical Studio Evidence to Portfolio",
        details: portfolioTitle,
      });

      toast.success("Practical evidence preserved in Portfolio successfully!");
    } catch {
      toast.error("Failed to save output to Portfolio.");
    }
  };

  const overallProgress = Math.round((completedTaskIds.length / activeActivity.tasks.length) * 100);
  const ActiveIcon = DISCIPLINE_ICONS[activeActivity.discipline] || FlaskConical;

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] min-h-[680px] bg-[#070D14] text-slate-100 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden select-none font-sans">
      {/* 1. TOP CONTROL BAR */}
      <header className="shrink-0 h-14 bg-[#0B1520] border-b border-slate-800/80 px-4 flex items-center justify-between gap-3 z-30">
        {/* Left: Studio Branding & Searchable Dropdown */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-[#122232] border border-cyan-500/30 px-3 py-1.5 rounded-xl shadow-xs">
            <Sparkles className="h-4 w-4 text-cyan-400 animate-pulse shrink-0" />
            <span className="text-xs font-serif font-extrabold tracking-wider text-cyan-200 uppercase">
              Practical Studio
            </span>
          </div>

          {/* Searchable Activity Selector Combo */}
          <div className="relative">
            <div
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 bg-[#0E1A27] border border-slate-700/80 hover:border-cyan-500/50 px-3 py-1.5 rounded-xl cursor-pointer text-xs transition-all max-w-xs sm:max-w-md truncate"
            >
              <ActiveIcon className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
              <span className="font-semibold text-slate-100 truncate">{activeActivity.title}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0 ml-1" />
            </div>

            {/* Dropdown Menu */}
            {dropdownOpen && (
              <div className="absolute left-0 top-full mt-2 w-80 sm:w-96 bg-[#0E1A27] border border-slate-700 rounded-xl shadow-2xl z-50 p-3 space-y-2">
                {/* Search Input */}
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <Input
                    placeholder="Search activity, tool, or concept..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 text-xs bg-[#070D14] border-slate-800 text-slate-100 placeholder:text-slate-500 h-8"
                  />
                </div>

                {/* Discipline Filter Chips */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1 custom-scrollbar">
                  <button
                    onClick={() => setSelectedDisciplineFilter("all")}
                    className={`text-[10px] font-bold px-2 py-1 rounded-lg border shrink-0 transition-all ${
                      selectedDisciplineFilter === "all"
                        ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
                        : "bg-slate-900/50 text-slate-400 border-slate-800"
                    }`}
                  >
                    All
                  </button>
                  {(Object.keys(DISCIPLINE_ICONS) as Discipline[]).map((disc) => (
                    <button
                      key={disc}
                      onClick={() => setSelectedDisciplineFilter(disc)}
                      className={`text-[10px] font-bold px-2 py-1 rounded-lg border shrink-0 capitalize transition-all ${
                        selectedDisciplineFilter === disc
                          ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
                          : "bg-slate-900/50 text-slate-400 border-slate-800"
                      }`}
                    >
                      {disc}
                    </button>
                  ))}
                </div>

                {/* Activity Options List */}
                <div className="max-h-60 overflow-y-auto space-y-1 custom-scrollbar pt-1">
                  {filteredActivities.length === 0 ? (
                    <div className="p-3 text-center text-xs text-slate-500">No matching studio activities found.</div>
                  ) : (
                    filteredActivities.map((act) => {
                      const DiscIcon = DISCIPLINE_ICONS[act.discipline] || FlaskConical;
                      const isSelected = act.id === activeActivity.id;
                      return (
                        <div
                          key={act.id}
                          onClick={() => {
                            setActiveActivity(act);
                            setDropdownOpen(false);
                          }}
                          className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all flex items-start justify-between gap-2 ${
                            isSelected
                              ? "bg-cyan-950/60 border-cyan-500/50 text-cyan-200"
                              : "bg-slate-900/40 border-slate-800/80 hover:bg-slate-800/60 text-slate-300"
                          }`}
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <DiscIcon className="h-3 w-3 text-cyan-400 shrink-0" />
                              <span className="font-bold text-xs truncate">{act.title}</span>
                            </div>
                            <p className="text-[10px] text-slate-400 line-clamp-1">{act.description}</p>
                          </div>
                          {isSelected && <Check className="h-3.5 w-3.5 text-cyan-400 shrink-0 mt-0.5" />}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Discipline & Task Badge */}
        <div className="hidden md:flex items-center gap-2">
          <Badge className={`text-[10px] uppercase font-mono font-extrabold tracking-wider border ${DISCIPLINE_COLORS[activeActivity.discipline]}`}>
            <ActiveIcon className="h-3 w-3 mr-1" /> {activeActivity.discipline}
          </Badge>
          <span className="text-xs text-slate-400 font-mono">
            Task {currentTaskIndex + 1}/{activeActivity.tasks.length}: {activeTask.stage}
          </span>
        </div>

        {/* Right: Quick Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            onClick={handleSaveToPortfolio}
            className="bg-[#E87A24] hover:bg-amber-600 text-white text-xs font-bold gap-1.5 shadow-md h-8"
          >
            <Bookmark className="h-3.5 w-3.5" /> Save to Portfolio
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetTask}
            title="Reset step state"
            className="border-slate-700 bg-slate-900/60 text-slate-300 hover:bg-slate-800 text-xs h-8 px-2.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </header>

      {/* MAIN STUDIO BODY (Left Toolbox + Center Canvas + Right Controls) */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* 2. LEFT SIDE TOOLBOX BAR */}
        <aside className="shrink-0 w-12 sm:w-14 bg-[#0B1520] border-r border-slate-800/80 flex flex-col items-center py-3 gap-3 z-20">
          <button
            onClick={() => setActiveTool("inspect")}
            title="Inspect / Cursor Mode"
            className={`p-2.5 rounded-xl border transition-all ${
              activeTool === "inspect"
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-xs"
                : "bg-slate-900/40 text-slate-400 border-slate-800 hover:text-slate-200"
            }`}
          >
            <Eye className="h-4 w-4" />
          </button>

          <button
            onClick={() => setActiveTool("tools")}
            title="Discipline Tools"
            className={`p-2.5 rounded-xl border transition-all ${
              activeTool === "tools"
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-xs"
                : "bg-slate-900/40 text-slate-400 border-slate-800 hover:text-slate-200"
            }`}
          >
            <Wrench className="h-4 w-4" />
          </button>

          <button
            onClick={() => setShowGraphOverlay(!showGraphOverlay)}
            title="Toggle Live Telemetry Graph"
            className={`p-2.5 rounded-xl border transition-all ${
              showGraphOverlay
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-xs"
                : "bg-slate-900/40 text-slate-400 border-slate-800 hover:text-slate-200"
            }`}
          >
            <LineChart className="h-4 w-4" />
          </button>

          <button
            onClick={() => setShowLogbookOverlay(!showLogbookOverlay)}
            title="Toggle Instructor Logbook & Objectives"
            className={`p-2.5 rounded-xl border transition-all ${
              showLogbookOverlay
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-xs"
                : "bg-slate-900/40 text-slate-400 border-slate-800 hover:text-slate-200"
            }`}
          >
            <FileText className="h-4 w-4" />
          </button>

          <div className="mt-auto flex flex-col items-center gap-2 pt-2 border-t border-slate-800/80 w-full px-1">
            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest text-center">
              Adesua
            </span>
          </div>
        </aside>

        {/* 3. CENTRAL PRACTICAL ENVIRONMENT CANVAS */}
        <main className="flex-1 min-w-0 relative bg-[#060B11] p-3 sm:p-4 overflow-y-auto custom-scrollbar flex flex-col">
          {/* Main Working Environment */}
          <div className="flex-1 min-h-[380px] relative">
            <PracticalEnvironment
              activity={activeActivity}
              task={activeTask}
              state={currentTaskState}
              allTaskStates={taskStates}
              onChange={updateCurrentTaskState}
            />

            {/* Live Telemetry Graph Overlay */}
            {showGraphOverlay && (
              <div className="absolute top-4 left-4 w-64 sm:w-72 bg-[#09131D]/90 backdrop-blur-md border border-cyan-500/30 rounded-xl p-3 shadow-2xl z-10 space-y-2 pointer-events-auto">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1">
                    <LineChart className="h-3 w-3" /> Live Telemetry Readout
                  </span>
                  <button
                    onClick={() => setShowGraphOverlay(false)}
                    className="text-slate-500 hover:text-slate-300 text-xs font-mono"
                  >
                    ×
                  </button>
                </div>
                <div className="h-28 w-full bg-[#050A0F] rounded-lg border border-slate-800/80 p-2 flex flex-col justify-between font-mono text-[10px]">
                  <div className="flex justify-between text-slate-400">
                    <span>Target Range</span>
                    <span className="text-cyan-400 font-bold">100% Nominal</span>
                  </div>
                  {/* Dynamic mini SVG graph response */}
                  <svg viewBox="0 0 100 40" className="w-full h-14 block">
                    <path
                      d="M 0 35 Q 25 10, 50 25 T 100 5"
                      fill="none"
                      stroke="#35D6C0"
                      strokeWidth="2"
                    />
                    <circle cx="100" cy="5" r="3" fill="#35D6C0" className="animate-ping" />
                  </svg>
                  <div className="flex justify-between text-slate-500 text-[9px]">
                    <span>0s</span>
                    <span>5s</span>
                    <span>10s</span>
                  </div>
                </div>
              </div>
            )}

            {/* Instructor & Logbook Overlay */}
            {showLogbookOverlay && (
              <div className="absolute top-4 right-4 w-72 sm:w-80 bg-[#0E1A27]/95 backdrop-blur-md border border-slate-700 rounded-xl p-4 shadow-2xl z-20 space-y-3 pointer-events-auto">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-cyan-400" /> Instructor Guide &amp; Objectives
                  </span>
                  <button
                    onClick={() => setShowLogbookOverlay(false)}
                    className="text-slate-500 hover:text-slate-300 text-xs font-mono"
                  >
                    ×
                  </button>
                </div>

                {activeActivity.instructorGuide && (
                  <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[#E87A24] text-white font-serif font-bold flex items-center justify-center text-xs shrink-0">
                      {activeActivity.instructorGuide.instructorName.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-100 truncate">
                        {activeActivity.instructorGuide.instructorName}
                      </div>
                      <p className="text-[10px] text-slate-400 italic line-clamp-1">
                        "{activeActivity.instructorGuide.introMessage}"
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Learning Objectives:
                  </span>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {activeActivity.learningObjectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-[11px]">
                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shrink-0 mt-1.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* 4. RIGHT SIDE CONTEXT CONTROL PANEL */}
        <aside className="shrink-0 w-80 sm:w-96 bg-[#0B1520] border-l border-slate-800/80 p-4 flex flex-col justify-between space-y-4 overflow-y-auto custom-scrollbar z-20">
          <div className="space-y-4">
            {/* Step Stage Header */}
            <div className="border-b border-slate-800/80 pb-3">
              <div className="flex items-center justify-between mb-1">
                <Badge variant="outline" className="text-[10px] uppercase font-mono font-bold text-cyan-400 border-cyan-500/30 bg-cyan-950/40">
                  Stage: {activeTask.stage}
                </Badge>
                <span className="text-[10px] font-mono text-slate-400">
                  Step {currentTaskIndex + 1} of {activeActivity.tasks.length}
                </span>
              </div>
              <h2 className="text-sm font-bold text-slate-100">{activeTask.title}</h2>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">{activeTask.instruction}</p>
            </div>

            {/* Discipline-specific Side Action Controls */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                Interactive Controls &amp; Actions:
              </span>

              {/* Dynamic Action Controls per Discipline & Task ID */}
              {activeActivity.discipline === "science" && activeTask.id === "task-1-assemble" && (
                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={() => {
                      const list: string[] = currentTaskState.componentsConnected || [];
                      const updated = list.includes("battery") ? list : [...list, "battery"];
                      updateCurrentTaskState({ componentsConnected: updated });
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl bg-cyan-950/60 border border-cyan-500/40 hover:border-cyan-400 text-cyan-200 text-xs font-semibold flex items-center justify-between shadow-xs transition-all"
                  >
                    <span>Connect Power Supply (12V DC)</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                  </button>

                  <button
                    onClick={() => {
                      const list: string[] = currentTaskState.componentsConnected || [];
                      const updated = list.includes("resistor") ? list : [...list, "resistor"];
                      updateCurrentTaskState({ componentsConnected: updated });
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl bg-cyan-950/60 border border-cyan-500/40 hover:border-cyan-400 text-cyan-200 text-xs font-semibold flex items-center justify-between shadow-xs transition-all"
                  >
                    <span>Connect 10 Ω Resistor</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                  </button>

                  <button
                    onClick={() => {
                      const list: string[] = currentTaskState.componentsConnected || [];
                      const updated = list.includes("lamp") ? list : [...list, "lamp"];
                      updateCurrentTaskState({ componentsConnected: updated });
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl bg-cyan-950/60 border border-cyan-500/40 hover:border-cyan-400 text-cyan-200 text-xs font-semibold flex items-center justify-between shadow-xs transition-all"
                  >
                    <span>Place LED Illumination Lamp</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                  </button>

                  <button
                    onClick={() => updateCurrentTaskState({ switchClosed: !currentTaskState.switchClosed })}
                    className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between shadow-xs transition-all ${
                      currentTaskState.switchClosed
                        ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-200"
                        : "bg-slate-900/60 border-slate-700 text-slate-300"
                    }`}
                  >
                    <span>Main Circuit Switch</span>
                    <span className="font-mono text-[10px] uppercase font-bold">
                      {currentTaskState.switchClosed ? "CLOSED (ON)" : "OPEN (OFF)"}
                    </span>
                  </button>
                </div>
              )}

              {activeActivity.discipline === "agriculture" && activeTask.id === "agri-task-1" && (
                <div className="space-y-2">
                  <button
                    onClick={() => updateCurrentTaskState({ rowSpacingCm: 75, plantSpacingCm: 25 })}
                    className="w-full text-left px-3 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center justify-between shadow-xs transition-all"
                  >
                    <span>Set Target Spacing (75 cm × 25 cm)</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  </button>
                </div>
              )}

              {/* Task validation feedback box */}
              {taskFeedback[activeTask.id] && (
                <div
                  className={`p-3 rounded-xl border text-xs leading-relaxed space-y-1 ${
                    taskFeedback[activeTask.id]?.success
                      ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
                      : "bg-amber-950/60 border-amber-500/40 text-amber-200"
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    {taskFeedback[activeTask.id]?.success ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
                    )}
                    <span>{taskFeedback[activeTask.id]?.success ? "Step Validated" : "Action Required"}</span>
                  </div>
                  <p>{taskFeedback[activeTask.id]?.feedback}</p>
                </div>
              )}
            </div>
          </div>

          {/* Validation & Stepper Control Footer */}
          <div className="border-t border-slate-800/80 pt-3 space-y-3 shrink-0">
            <Button
              onClick={handleValidateTask}
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs shadow-lg h-9"
            >
              Validate &amp; Test Outcome
            </Button>

            <div className="flex items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentTaskIndex((i) => Math.max(0, i - 1))}
                disabled={currentTaskIndex === 0}
                className="border-slate-700 bg-slate-900/60 text-slate-300 hover:bg-slate-800 text-xs h-8 flex-1"
              >
                Previous
              </Button>
              <Button
                size="sm"
                onClick={() => setCurrentTaskIndex((i) => Math.min(activeActivity.tasks.length - 1, i + 1))}
                disabled={
                  currentTaskIndex === activeActivity.tasks.length - 1 ||
                  !completedTaskIds.includes(activeTask.id)
                }
                className="bg-[#E87A24] hover:bg-amber-600 text-white font-bold text-xs h-8 flex-1 gap-1"
              >
                Next Step <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </aside>
      </div>

      {/* 5. BOTTOM TELEMETRY & PROGRESS STATUS BAR */}
      <footer className="shrink-0 h-12 bg-[#0B1520] border-t border-slate-800/80 px-4 flex items-center justify-between text-xs text-slate-400 font-mono z-30">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
            <span className="text-slate-300 font-semibold text-[11px]">STUDIO ENGINE:</span>
            <span className="text-emerald-400 font-bold text-[10px] uppercase">
              {completedTaskIds.includes(activeTask.id) ? "Validated" : "Active Simulation"}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 border-l border-slate-800 pl-4 text-[11px]">
            <span>Model State:</span>
            <span className="text-slate-200 font-semibold">{activeActivity.id}</span>
          </div>
        </div>

        {/* Task Sequence Stepper Bar */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase hidden md:inline">
            Progress: {completedTaskIds.length}/{activeActivity.tasks.length} ({overallProgress}%)
          </span>
          <div className="w-24 sm:w-36 bg-slate-900 rounded-full h-2 border border-slate-800 overflow-hidden">
            <div
              className="bg-cyan-400 h-full transition-all duration-300"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>
      </footer>
    </div>
  );
}
