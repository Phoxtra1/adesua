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
  const CHUNK_SIZE = 5 * 1024 * 1024;
  const MAX_FILE_SIZE = 200 * 1024 * 1024;
  if (!file || file.size <= 0) {
    throw new Error("Choose a non-empty file to upload.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Learning materials must be 200 MB or smaller.");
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

  const chunkCount = Math.ceil(file.size / CHUNK_SIZE);
  let uploaded: AdminStorageUpload | null = null;
  for (let chunkNumber = 0; chunkNumber < chunkCount; chunkNumber += 1) {
    const start = chunkNumber * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, file.size);
    const chunk = file.slice(start, end, file.type || "application/octet-stream");
    const body = new FormData();
    body.append("action", "upload_appwrite");
    body.append("bucket", bucket);
    body.append("fileId", chunkNumber === 0 ? ID.unique() : (uploaded as any)?.$id || "");
    // Use one stable ID across every chunk.
    if (chunkNumber === 0) {
      body.set("fileId", ID.unique());
    }
    body.append("appwriteJwt", jwt);
    body.append("totalSize", String(file.size));
    body.append("start", String(start));
    body.append("chunkNumber", String(chunkNumber));
    body.append("file", chunk, file.name);

    const { data, error } = await supabase.functions.invoke<any>("admin-storage", { body });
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
    if (data?.error) throw new Error(String(data.error));
    if (chunkNumber < chunkCount - 1) {
      if (!data?.ok) throw new Error("Storage did not confirm the uploaded file chunk.");
      uploaded = { $id: data.$id, bucketId: bucket, name: file.name, url: "" };
    } else {
      if (!data?.$id || !data?.url) {
        throw new Error("Storage did not return a usable file ID and reading URL.");
      }
      return data as AdminStorageUpload;
    }
  }
  throw new Error("Upload ended without a completed file response.");
}
