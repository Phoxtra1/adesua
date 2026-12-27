import { ID, Permission, Role } from "appwrite";
import { appwrite } from "@/lib/appwrite";

export type AdminStorageBucket = "materials" | "covers";

export interface AdminStorageUpload {
  $id: string;
  bucketId: string;
  name: string;
  size: number;
  url: string;
}

/**
 * All learning material bytes are uploaded through the existing storage adapter
 * to the independent Supabase Storage buckets. Appwrite's SDK handles
 * chunked uploads; no second backend or storage proxy is involved.
 *
 * The admin route guards access to this helper. Bucket permissions are still
 * enforced by Appwrite, and every new book file is explicitly readable by
 * learners because the reader opens the canonical Appwrite file-view URL.
 */
export async function uploadAdminStorageFile(
  bucket: AdminStorageBucket,
  file: File,
): Promise<AdminStorageUpload> {
  const MAX_FILE_SIZE = bucket === "covers" ? 10 * 1024 * 1024 : 50 * 1024 * 1024;
  if (!file || file.size <= 0) {
    throw new Error("Choose a non-empty file to upload.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(bucket === "covers" ? "Cover images must be 10 MB or smaller." : "Learning materials must be 50 MB or smaller.");
  }

  let uploaded;
  try {
    uploaded = await appwrite.uploadFile(
      bucket,
      file,
      ID.unique(),
      [Permission.read(Role.any())],
    );
  } catch (error: any) {
    const message = error?.message || error?.response?.message;
    if (error?.code === 401 || error?.code === 403) {
      throw new Error("Supabase denied this upload. Sign in with the Adesua administrator account and confirm it has the admin role.");
    }
    throw new Error(message || "Supabase Storage could not save this file.");
  }

  const url = appwrite.getFileViewUrl(bucket, uploaded.$id);
  if (!url) {
    throw new Error("Supabase stored the file but did not return a readable file URL.");
  }
  return {
    $id: uploaded.$id,
    bucketId: bucket,
    name: uploaded.name || file.name,
    size: uploaded.sizeOriginal ?? file.size,
    url,
  };
}
