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
 * All learning material bytes go straight to the configured self-hosted
 * Appwrite Storage bucket through the Appwrite SDK. Appwrite's SDK handles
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
  const MAX_FILE_SIZE = 200 * 1024 * 1024;
  if (!file || file.size <= 0) {
    throw new Error("Choose a non-empty file to upload.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Learning materials must be 200 MB or smaller.");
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
      throw new Error("Appwrite denied this upload. Sign in with an active account and confirm the materials bucket has authenticated create/update permissions.");
    }
    throw new Error(message || "Appwrite Storage could not save this file.");
  }

  const url = appwrite.getFileViewUrl(bucket, uploaded.$id);
  if (!url) {
    throw new Error("Appwrite stored the file but did not return a readable file URL.");
  }
  return {
    $id: uploaded.$id,
    bucketId: bucket,
    name: uploaded.name || file.name,
    size: uploaded.sizeOriginal ?? file.size,
    url,
  };
}
