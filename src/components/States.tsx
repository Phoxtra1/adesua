import { Loader2 } from "lucide-react";

export function LoadingState({ message = "Loading content..." }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

export function EmptyState({
  title = "No items found",
  description = "There are no entries to show right now.",
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 border border-dashed rounded-2xl bg-slate-50/50">
      <div className="text-3xl mb-3">📂</div>
      <h3 className="text-base font-bold text-slate-800">{title}</h3>
      <p className="text-xs text-muted-foreground max-w-xs mt-1 mb-4">{description}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  message = "Something went wrong while loading this section.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-6 border border-rose-100 rounded-2xl bg-rose-50/30">
      <div className="text-2xl mb-2">⚠️</div>
      <p className="text-xs font-medium text-rose-800 mb-3">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="text-xs font-semibold px-3 py-1.5 bg-rose-100 text-rose-800 rounded-lg hover:bg-rose-200 transition-colors"
        >
          Try Again
        </button>
      )}
    </div>
  );
}
