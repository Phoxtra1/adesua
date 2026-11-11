import { toast } from "sonner";

export interface QueuedSubmission {
  id: string;
  type: "dipa_challenge" | "apply_it" | "user_registration" | "user_progress" | "portfolio_item" | "assessment_submission";
  bookId?: string;
  chapterIndex?: number;
  payload: any;
  timestamp: string;
  retryCount?: number;
  lastError?: string;
}

const OFFLINE_QUEUE_KEY = "adesua-offline-submissions-v1";
const REQUEST_TIMEOUT_MS = 10000;
let processingQueue = false;

function readQueueStorage(): QueuedSubmission[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    // Keep every parsed queue entry, including malformed/unknown records.
    // The processor will retain entries it cannot safely handle instead of
    // silently deleting learner work during a read/upgrade.
    return Array.isArray(parsed) ? parsed as QueuedSubmission[] : [];
  } catch (error) {
    console.error("Could not read Adesua offline queue:", error);
    return [];
  }
}

function persistQueue(queue: QueuedSubmission[]): boolean {
  if (typeof localStorage === "undefined") return false;
  try {
    if (queue.length > 0) {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
    } else {
      localStorage.removeItem(OFFLINE_QUEUE_KEY);
    }
    return true;
  } catch (error) {
    console.error("Could not persist Adesua offline queue:", error);
    if (typeof window !== "undefined") {
      toast.error("Your offline action could not be saved on this device. Free up browser storage and try again.");
    }
    return false;
  }
}

function notifyQueueChanged(queue: QueuedSubmission[]) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("adesua_sync_queue_changed", { detail: queue }));
  }
}

export function getOfflineQueue(): QueuedSubmission[] {
  return readQueueStorage();
}

export function queueOfflineSubmission(
  item: Omit<QueuedSubmission, "id" | "timestamp"> & { id?: string; timestamp?: string },
): QueuedSubmission {
  const queue = readQueueStorage();

  // Preserve a caller-supplied stable ID when available; it is also the
  // idempotency key used by the destination during retries.
  if (item.id) {
    const existingById = queue.find((queued) => queued.id === item.id);
    if (existingById) return existingById;
  }

  if (item.type === "user_registration" && item.payload?.docId) {
    const existing = queue.find(
      (queued) => queued.type === "user_registration" && queued.payload?.docId === item.payload.docId,
    );
    if (existing) return existing;
  }

  const newItem: QueuedSubmission = {
    ...item,
    id: item.id || `queue_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    timestamp: item.timestamp || new Date().toISOString(),
    retryCount: item.retryCount ?? 0,
  };

  queue.push(newItem);
  if (persistQueue(queue)) {
    if (typeof window !== "undefined") {
      toast.info("Offline: your action is saved on this device and will sync when the connection returns.");
    }
    notifyQueueChanged(queue);
  }
  return newItem;
}

export function clearOfflineQueueItem(id: string) {
  const queue = readQueueStorage().filter((item) => item.id !== id);
  if (persistQueue(queue)) notifyQueueChanged(queue);
}

function withTimeout<T>(promise: Promise<T>, ms = REQUEST_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Sync request timed out; the action has been retained for retry.")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function isAlreadyExists(error: any): boolean {
  return error?.code === 409 ||
    error?.type === "document_already_exists" ||
    /already exists|already registered|duplicate/i.test(String(error?.message || ""));
}

async function syncRegistration(item: QueuedSubmission) {
  const p = item.payload;
  if (!p?.docId || !p?.syntheticEmail || !p?.authPassword || !p?.adesuaId) {
    throw new Error("Registration queue item is missing required account details.");
  }

  const { appwrite, account } = await import("@/lib/appwrite");

  try {
    await withTimeout(account.create(p.docId, p.syntheticEmail, p.authPassword, p.name));
  } catch (error) {
    if (!isAlreadyExists(error)) throw error;
  }

  // A successful login confirms that an existing account with these
  // credentials is usable; do not silently ignore a failed session attempt.
  try {
    await withTimeout(account.createEmailPasswordSession(p.syntheticEmail, p.authPassword));
  } catch (error) {
    const currentUser = await withTimeout(appwrite.getCurrentUser()).catch(() => null);
    if (!currentUser || currentUser.$id !== p.docId) throw error;
  }

  const profile = {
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
    created_at: item.timestamp,
    updated_at: new Date().toISOString(),
  };

  try {
    await withTimeout(appwrite.createDocument("profiles", profile, p.docId));
  } catch (error) {
    if (!isAlreadyExists(error)) throw error;
    const existing = await withTimeout(appwrite.getDocument("profiles", p.docId));
    if (!existing || existing.adesua_id !== p.adesuaId) {
      throw new Error("A profile with this document ID exists but could not be verified as this learner's profile.");
    }
  }
}

async function syncProgress(item: QueuedSubmission) {
  const { appwrite, Query, ID } = await import("@/lib/appwrite");
  const payload = item.payload;
  if (!payload?.user_id) throw new Error("Progress queue item is missing its user ID.");

  const result: any = await withTimeout(
    appwrite.listDocuments("progress", [Query.equal("user_id", payload.user_id)]),
  );
  if (result?.error) throw result.error;

  if (result.documents?.length) {
    await withTimeout(appwrite.updateDocument("progress", result.documents[0].$id, payload));
  } else {
    await withTimeout(appwrite.createDocument("progress", payload, ID.unique()));
  }
}

async function syncAssessment(item: QueuedSubmission) {
  const { appwrite } = await import("@/lib/appwrite");
  // The queue ID is reused as the document ID, making a retry idempotent.
  try {
    await withTimeout(appwrite.createDocument("assessments", item.payload, item.id));
  } catch (error) {
    if (!isAlreadyExists(error)) throw error;
    const existing = await withTimeout(appwrite.getDocument("assessments", item.id));
    if (!existing) throw error;
  }
}

async function syncQueueItem(item: QueuedSubmission) {
  switch (item.type) {
    case "user_registration":
      return syncRegistration(item);
    case "user_progress":
      return syncProgress(item);
    case "assessment_submission":
      return syncAssessment(item);
    default:
      // These queue types currently have no verified destination handler.
      // Retain them rather than incorrectly marking them as synchronised.
      throw new Error(`No verified sync handler is configured for "${item.type}". The action remains safely queued.`);
  }
}

export async function processOfflineQueue() {
  if (processingQueue || typeof navigator !== "undefined" && !navigator.onLine) return;

  const queue = readQueueStorage();
  if (queue.length === 0) return;

  processingQueue = true;
  if (typeof window !== "undefined") {
    toast.loading(`Synchronising ${queue.length} saved offline action(s)...`, { id: "adesua-offline-sync" });
  }

  const remainingQueue: QueuedSubmission[] = [];
  let syncedCount = 0;

  try {
    for (const originalItem of queue) {
      const item = { ...originalItem };
      try {
        await syncQueueItem(item);
        syncedCount += 1;
      } catch (error: any) {
        item.retryCount = (item.retryCount || 0) + 1;
        item.lastError = String(error?.message || error || "Unknown synchronisation error");
        remainingQueue.push(item);
        console.warn(`[Adesua offline sync] Retaining ${item.id} for retry:`, item.lastError);
      }
    }

    // Persist only after processing. If the browser closes after the server
    // accepts an operation but before this write, stable IDs make retry safe.
    if (!persistQueue(remainingQueue)) {
      // Do not announce completion when the updated queue could not be saved.
      toast.error("Sync status could not be saved locally. Your queue has been left unchanged.", {
        id: "adesua-offline-sync",
      });
      return;
    }

    notifyQueueChanged(remainingQueue);

    if (remainingQueue.length === 0) {
      toast.success(
        syncedCount > 0 ? `All ${syncedCount} offline action(s) were synchronised.` : "Offline queue is clear.",
        { id: "adesua-offline-sync" },
      );
    } else {
      toast.warning(
        `${syncedCount} action(s) synchronised; ${remainingQueue.length} remain safely queued for retry.`,
        { id: "adesua-offline-sync", duration: 6000 },
      );
    }
  } finally {
    processingQueue = false;
  }
}

// Resume queued work when the browser reports that connectivity has returned.
if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    void processOfflineQueue();
  });
}
