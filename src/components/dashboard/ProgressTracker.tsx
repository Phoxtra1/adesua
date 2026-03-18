import { CheckCircle, Clock, Circle } from "lucide-react";

export type Stage = {
  id: string;
  title: string;
  status: "completed" | "current" | "pending";
  date?: string;
};

interface ProgressTrackerProps {
  stages: Stage[];
  title?: string;
}

export function ProgressTracker({ stages, title }: ProgressTrackerProps) {
  if (stages.length === 0) return null;
  return (
    <div>
      {title && <h4 className="text-sm font-semibold text-foreground mb-4">{title}</h4>}
      <div className="space-y-3">
        {stages.map((stage) => (
          <div key={stage.id} className="flex items-center gap-3">
            {stage.status === "completed" ? (
              <CheckCircle className="h-5 w-5 text-success shrink-0" />
            ) : stage.status === "current" ? (
              <Clock className="h-5 w-5 text-gold shrink-0" />
            ) : (
              <Circle className="h-5 w-5 text-muted-foreground shrink-0" />
            )}
            <span className={`text-sm ${stage.status === "completed" ? "text-muted-foreground line-through" : stage.status === "current" ? "text-foreground font-medium" : "text-muted-foreground"}`}>
              {stage.title}
            </span>
            {stage.date && <span className="text-xs text-muted-foreground ml-auto">{stage.date}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
