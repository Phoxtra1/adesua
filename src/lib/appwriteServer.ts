import { appwrite, APPWRITE_DATABASE_ID } from "./appwrite";

const APPWRITE_ENDPOINT = import.meta.env.VITE_APPWRITE_ENDPOINT || "https://fra.cloud.appwrite.io/v1";
const APPWRITE_PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID || "adesua";
const APPWRITE_API_KEY = import.meta.env.VITE_APPWRITE_API_KEY || "";

function getAdminHeaders() {
  return {
    "Content-Type": "application/json",
    "X-Appwrite-Project": APPWRITE_PROJECT_ID,
    "X-Appwrite-Key": APPWRITE_API_KEY,
  };
}

/**
 * Server-level API: Deletes a user account from Appwrite Auth using secret API Key.
 */
export async function deleteAppwriteUserAccount(userId: string): Promise<boolean> {
  if (!APPWRITE_API_KEY) {
    console.warn("Appwrite API Key missing in environment for user account deletion.");
    return false;
  }
  try {
    const res = await fetch(`${APPWRITE_ENDPOINT}/users/${userId}`, {
      method: "DELETE",
      headers: getAdminHeaders(),
    });
    return res.ok || res.status === 404;
  } catch (err) {
    console.error("Appwrite admin user deletion error:", err);
    return false;
  }
}

/**
 * Server-level API: Updates user password/PIN in Appwrite Auth using secret API Key.
 */
export async function updateAppwriteUserPassword(userId: string, newPassword: string): Promise<boolean> {
  if (!APPWRITE_API_KEY) {
    console.warn("Appwrite API Key missing in environment for password update.");
    return false;
  }
  try {
    const res = await fetch(`${APPWRITE_ENDPOINT}/users/${userId}/password`, {
      method: "PATCH",
      headers: getAdminHeaders(),
      body: JSON.stringify({ password: newPassword }),
    });
    return res.ok;
  } catch (err) {
    console.error("Appwrite admin password update error:", err);
    return false;
  }
}

/**
 * Server-level API: Resets PIN for a user using their recovery ID.
 */
export async function resetPinWithRecoveryCodeServer(
  recoveryCode: string,
  newPin: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanRec = recoveryCode.trim().toUpperCase();
  if (!cleanRec) return { ok: false, error: "Please enter your Recovery ID." };
  if (!/^\d{6}$/.test(newPin)) return { ok: false, error: "New PIN must be 6 numeric digits." };

  try {
    // 1. Search profiles collection for document with recovery_code
    const profileDocs = await appwrite.listDocuments("profiles");
    const matchedDoc = profileDocs.documents.find(
      (doc: any) =>
        (doc.recovery_code && String(doc.recovery_code).trim().toUpperCase() === cleanRec) ||
        (doc.recovery_id && String(doc.recovery_id).trim().toUpperCase() === cleanRec)
    );

    if (!matchedDoc) {
      return { ok: false, error: "Recovery ID did not match any registered account." };
    }

    const userId = matchedDoc.$id;
    const authPassword = `PIN_${newPin}`;

    // 2. Update password via Appwrite Server API
    if (APPWRITE_API_KEY) {
      const updated = await updateAppwriteUserPassword(userId, authPassword);
      if (!updated) {
        // Retry with user account list search
        try {
          const userRes = await fetch(`${APPWRITE_ENDPOINT}/users?search=${encodeURIComponent(matchedDoc.email)}`, {
            headers: getAdminHeaders(),
          });
          if (userRes.ok) {
            const usersData = await userRes.json();
            const foundUser = usersData.users?.[0];
            if (foundUser) {
              await updateAppwriteUserPassword(foundUser.$id, authPassword);
            }
          }
        } catch {}
      }
    }

    // 3. Update profile record in Appwrite Database
    try {
      await appwrite.updateDocument("profiles", userId, {
        pin_updated_at: new Date().toISOString(),
      });
    } catch {}

    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || "Failed to reset PIN." };
  }
}
