import { account, ID } from "@/lib/appwrite";
import { supabase } from "@/integrations/supabase/client";

export type AdminStorageBucket = "materials" | "covers";

export interface AdminStorageUpload {
  $id: string;
  bucketId: string;
  name: string;
  url: string;
}

/**
 * Upload through the privileged edge bridge rather than the browser's Appwrite
 * Storage permissions. Appwrite JWT proves the caller's identity; the edge
 * function verifies that identity is an admin before using its server key.
 *
 * The file itself stays multipart/binary (not base64), and the edge bridge
 * uploads large files to Appwrite in <= 5 MiB chunks.
 */
export async function uploadAdminStorageFile(
  bucket: AdminStorageBucket,
  file: File,
): Promise<AdminStorageUpload> {
  if (!file || file.size <= 0) {
    throw new Error("Choose a non-empty file to upload.");
  }

  let jwt: string;
  try {
    const session = await account.createJWT();
    jwt = session.jwt;
  } catch {
    throw new Error(
      "Your Appwrite sign-in session is missing or expired. Sign out and sign in again while online, then retry the upload.",
    );
  }

  const body = new FormData();
  body.append("action", "upload_appwrite");
  body.append("bucket", bucket);
  body.append("fileId", ID.unique());
  body.append("appwriteJwt", jwt);
  body.append("file", file, file.name);

  const { data, error } = await supabase.functions.invoke<AdminStorageUpload>(
    "admin-storage",
    { body },
  );

  if (error) {
    let message = error.message || "The storage service rejected the upload.";
    try {
      const response = (error as { context?: Response }).context;
      if (response && typeof response.json === "function") {
        const payload = await response.json();
        message = payload?.error || payload?.message || message;
      }
    } catch {
      // Keep the function client's error when the response is not JSON.
    }
    throw new Error(message);
  }

  if (!data?.$id || !data?.url) {
    throw new Error("Storage did not return a usable file ID and reading URL.");
  }

  return data;
}
