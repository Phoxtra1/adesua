import { useState, useEffect } from "react";
import { getOfflineQueue, processOfflineQueue, type QueuedSubmission } from "@/lib/offlineSync";
import { WifiOff, CheckCircle2, RefreshCw, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export function SyncStatusBadge() {
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== "undefined" ? navigator.onLine : true));
  const [queueCount, setQueueCount] = useState(() => getOfflineQueue().length);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void handleSync();
    };
    const handleOffline = () => setIsOnline(false);

    const handleQueueChange = (e: Event) => {
      const q = (e as CustomEvent).detail ?? getOfflineQueue();
      setQueueCount(q.length);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("adesua_sync_queue_changed", handleQueueChange);

    // Periodic check every 10 seconds
    const interval = setInterval(() => {
      if (typeof navigator !== "undefined") {
        setIsOnline(navigator.onLine);
      }
      setQueueCount(getOfflineQueue().length);
    }, 10000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("adesua_sync_queue_changed", handleQueueChange);
      clearInterval(interval);
    };
  }, []);

  const handleSync = async () => {
    if (!navigator.onLine) {
      toast.error("Device is offline. Connect to internet to sync queued data.");
      return;
    }
    if (getOfflineQueue().length === 0) {
      toast.success("Everything is fully synchronized!");
      return;
    }
    setIsSyncing(true);
    try {
      await processOfflineQueue();
    } finally {
      setIsSyncing(false);
      setQueueCount(getOfflineQueue().length);
    }
  };

  if (!isOnline) {
    return (
      <div
        data-testid="sync-status-offline"
        title={`${queueCount} action(s) saved locally, pending internet connection`}
        onClick={() => toast.info(`📱 Offline Mode: ${queueCount} item(s) saved locally and ready to sync when online.`)}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 font-mono text-[11px] font-semibold cursor-pointer hover:bg-amber-500/20 transition-all shadow-2xs"
      >
        <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        <span>Offline</span>
        {queueCount > 0 && (
          <span className="px-1.5 py-0.2 bg-amber-600 text-white rounded-full text-[10px] font-bold">
            {queueCount}
          </span>
        )}
      </div>
    );
  }

  if (queueCount > 0) {
    return (
      <div
        data-testid="sync-status-pending"
        title="Click to manually sync pending offline changes"
        onClick={handleSync}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-700 dark:text-sky-300 font-mono text-[11px] font-semibold cursor-pointer hover:bg-sky-500/20 transition-all shadow-2xs"
      >
        <RefreshCw className={`h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0 ${isSyncing ? "animate-spin" : ""}`} />
        <span>Pending Sync ({queueCount})</span>
      </div>
    );
  }

  return (
    <div
      data-testid="sync-status-synced"
      title="All offline changes synchronized to central server"
      onClick={handleSync}
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-mono text-[11px] font-semibold cursor-pointer hover:bg-emerald-500/20 transition-all shadow-2xs"
    >
      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
      <span>Synced</span>
    </div>
  );
}
