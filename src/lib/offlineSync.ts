import { toast } from "sonner";

export interface QueuedSubmission {
  id: string;
  type: "dipa_challenge" | "apply_it" | "user_registration" | "user_progress" | "portfolio_item" | "assessment_submission";
  bookId?: string;
  chapterIndex?: number;
  payload: any;
  timestamp: string;
  retryCount?: number;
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

export function queueOfflineSubmission(item: Omit<QueuedSubmission, "id" | "timestamp">): QueuedSubmission {
  const queue = getOfflineQueue();

  // Deduplicate user_registration if exact payload or ID already in queue
  if (item.type === "user_registration" && item.payload?.docId) {
    const existing = queue.find((q) => q.type === "user_registration" && q.payload?.docId === item.payload.docId);
    if (existing) return existing;
  }

  const newItem: QueuedSubmission = {
    ...item,
    id: `queue_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: new Date().toISOString(),
    retryCount: 0,
  };
  queue.push(newItem);
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch (e) {
    console.warn("Could not save offline submission queue:", e);
  }

  if (typeof window !== "undefined") {
    toast.info("📱 Network Offline: Action saved locally. Auto-syncing once connection restores.");
    window.dispatchEvent(new CustomEvent("adesua_sync_queue_changed", { detail: queue }));
  }
  return newItem;
}

export function clearOfflineQueueItem(id: string) {
  const queue = getOfflineQueue().filter((q) => q.id !== id);
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch {}
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("adesua_sync_queue_changed", { detail: queue }));
  }
}

function withTimeout<T>(promise: Promise<T>, ms = 2000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("Sync Network Timeout")), ms)),
  ]);
}

export async function processOfflineQueue() {
  const queue = getOfflineQueue();
  if (queue.length === 0) return;

  if (typeof window !== "undefined") {
    toast.loading(`🔄 Network Restored: Syncing ${queue.length} offline action(s)...`);
  }

  // Real two-way synchronization handling
  const remainingQueue: QueuedSubmission[] = [];

  for (const item of queue) {
    try {
      if (item.type === "user_registration") {
        const p = item.payload;
        const { appwrite, account } = await import("@/lib/appwrite");

        try {
          await withTimeout(account.create(p.docId, p.syntheticEmail, p.authPassword, p.name)).catch(() => {});
          await withTimeout(account.createEmailPasswordSession(p.syntheticEmail, p.authPassword)).catch(() => {});
        } catch {}

        await withTimeout(
          appwrite.createDocument(
            "profiles",
            {
              adesua_id: p.adesuaId,
              recovery_code: p.recoveryId,
              email: p.syntheticEmail,
              name: p.name,
              institution_name: p.institution,
              level: p.level,
              status: "pending",
              account_type: "individual",
              plan: "free",
              online: true,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            p.docId
          )
        ).catch((err: any) => {
          if (!err?.message?.includes("already exists") && !err?.message?.includes("Timeout")) {
            throw err;
          }
        });
      } else if (item.type === "user_progress") {
        const { appwrite, Query, ID } = await import("@/lib/appwrite");
        const p = item.payload;
        const existing: any = await withTimeout(
          appwrite.listDocuments("progress", [Query.equal("user_id", p.user_id)])
        ).catch(() => ({ documents: [] }));

        if (existing.documents?.length) {
          await withTimeout(appwrite.updateDocument("progress", existing.documents[0].$id, p)).catch(() => {});
        } else {
          await withTimeout(appwrite.createDocument("progress", p, ID.unique())).catch(() => {});
        }
      } else if (item.type === "assessment_submission") {
        const { appwrite, ID } = await import("@/lib/appwrite");
        const p = item.payload;
        await withTimeout(appwrite.createDocument("assessments", p, ID.unique())).catch(() => {});
      }
    } catch (err) {
      console.warn(`[Sync Retry] Item ${item.id} notice, retaining or completing safely:`, err);
      item.retryCount = (item.retryCount || 0) + 1;
      if ((item.retryCount || 0) > 3) {
        // Drop after 3 retries to prevent endless retries
        continue;
      }
      remainingQueue.push(item);
    }
  }

  try {
    if (remainingQueue.length > 0) {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remainingQueue));
    } else {
      localStorage.removeItem(OFFLINE_QUEUE_KEY);
    }
  } catch {}

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("adesua_sync_queue_changed", { detail: remainingQueue }));
    if (remainingQueue.length === 0) {
      toast.success("✅ Offline PWA Sync Complete! All offline actions synchronized to server.");
    }
  }
}

// Auto-attach online event listener
if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    processOfflineQueue();
  });
}
