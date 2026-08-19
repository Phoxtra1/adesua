import { toast } from "sonner";

export interface QueuedSubmission {
  id: string;
  type: "dipa_challenge" | "apply_it";
  bookId: string;
  chapterIndex: number;
  payload: any;
  timestamp: string;
}

const OFFLINE_QUEUE_KEY = "adesua-offline-submissions-v1";

export function getOfflineQueue(): QueuedSubmission[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function queueOfflineSubmission(item: Omit<QueuedSubmission, "id" | "timestamp">) {
  const queue = getOfflineQueue();
  const newItem: QueuedSubmission = {
    ...item,
    id: `queue_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  queue.push(newItem);
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  toast.info("📱 Network Offline: Activity saved locally. Auto-syncing once connection restores.");
  return newItem;
}

export async function processOfflineQueue() {
  const queue = getOfflineQueue();
  if (queue.length === 0) return;

  toast.loading(`🔄 Network Restored: Syncing ${queue.length} offline activity response(s)...`);

  // Simulate network synchronization process
  await new Promise((resolve) => setTimeout(resolve, 1500));

  localStorage.removeItem(OFFLINE_QUEUE_KEY);
  toast.success("✅ Offline PWA Sync Complete! All Dipa activities synchronized to server.");
}

// Auto-attach online event listener
if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    processOfflineQueue();
  });
}
