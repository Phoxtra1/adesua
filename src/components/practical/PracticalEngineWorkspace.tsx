import { addSavedItem } from "@/lib/savedItems";
import { useState } from "react";
import type { PracticalActivity } from "@/lib/practicalActivitiesData";
import { PracticalEnvironment } from "@/components/practical/PracticalEnvironment";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  ArrowRight,
  Bookmark,
  Sparkles,
  Activity,
  ShieldCheck
} from "lucide-react";

export function PracticalEngineWorkspace({
  activity,
  onBack,
}: {
  activity: PracticalActivity;
  onBack?: () => void;
}) {
  const currentUser = useApp((s) => s.currentUser());
  // saved items persist locally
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
    setTaskFeedback((prev) => ({ ...prev, [activeTask.id]: null }));
    if (completedTaskIds.includes(activeTask.id)) {
      const invalidatedIds = new Set(activity.tasks.slice(currentTaskIndex).map((task) => task.id));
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
      toast.success("Task completed successfully!");
      if (!completedTaskIds.includes(activeTask.id)) {
        setCompletedTaskIds((prev) => [...prev, activeTask.id]);
      }
    } else {
      toast.error("Action incomplete or incorrect. Review feedback.");
    }
  };

  const handleResetTask = () => {
    const invalidatedIds = new Set(activity.tasks.slice(currentTaskIndex).map((task) => task.id));
    setTaskStates((prev) => ({ ...prev, [activeTask.id]: { ...activeTask.initialState } }));
    setTaskFeedback((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !invalidatedIds.has(id))));
    setCompletedTaskIds((prev) => prev.filter((id) => !invalidatedIds.has(id)));
    toast.info("This step and dependent steps have been reset.");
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
          taskStates,
          taskFeedback,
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
                disabled={idx > 0 && !completedTaskIds.includes(activity.tasks[idx - 1].id)}
                className={`p-2.5 rounded-lg border text-left transition-all text-xs flex flex-col justify-between disabled:cursor-not-allowed disabled:opacity-40 ${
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

      {/* Discipline-specific practical environment and task controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <PracticalEnvironment
            activity={activity}
            task={activeTask}
            state={currentTaskState}
            allTaskStates={taskStates}
            onChange={updateCurrentTaskState}
          />

          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <Badge variant="outline" className="mb-2 text-[10px] uppercase font-bold text-[#5B3E96]">
                  Stage: {activeTask.stage}
                </Badge>
                <h2 className="text-base font-bold text-foreground">{activeTask.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{activeTask.instruction}</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleResetTask} className="shrink-0 gap-1.5 text-xs">
                <RotateCcw className="h-3.5 w-3.5" /> Reset Step
              </Button>
            </div>

            <div className="mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <Button onClick={handleValidateTask} className="w-full bg-[#5B3E96] text-xs font-bold text-white hover:bg-[#4A327A] sm:w-auto">
                Validate &amp; Test Outcome
              </Button>
              <div className="flex items-center justify-between gap-2 sm:justify-end">
                {currentTaskIndex > 0 && (
                  <Button variant="outline" size="sm" onClick={() => setCurrentTaskIndex((index) => index - 1)} className="text-xs">
                    Previous Step
                  </Button>
                )}
                {currentTaskIndex < activity.tasks.length - 1 && (
                  <Button
                    size="sm"
                    onClick={() => setCurrentTaskIndex((index) => index + 1)}
                    disabled={!completedTaskIds.includes(activeTask.id)}
                    className="gap-1 bg-[#E87A24] text-xs font-bold text-white hover:bg-amber-600"
                  >
                    Next Chained Step <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>

            {taskFeedback[activeTask.id] && (
              <div className={`mt-4 rounded-xl border p-4 text-sm leading-relaxed ${taskFeedback[activeTask.id]?.success
                ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200"
                : "border-amber-300 bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-200"}`}>
                <div className="flex items-start gap-2.5">
                  {taskFeedback[activeTask.id]?.success
                    ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />}
                  <div>
                    <div className="font-bold">{taskFeedback[activeTask.id]?.success ? "Step Validated" : "Action Required"}</div>
                    <p className="mt-1">{taskFeedback[activeTask.id]?.feedback}</p>
                    {taskFeedback[activeTask.id]?.nextSuggestedStep && (
                      <p className="mt-2 font-semibold">{taskFeedback[activeTask.id]?.nextSuggestedStep}</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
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
