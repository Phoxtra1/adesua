import { Client, Account, Databases, Storage, Functions, ID, Query } from 'appwrite';

const APPWRITE_ENDPOINT = import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://fra.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
export const APPWRITE_DATABASE_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID || 'adesua-db';

export const appwriteClient = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

export const account = new Account(appwriteClient);
export const databases = new Databases(appwriteClient);
export const storage = new Storage(appwriteClient);
export const functions = new Functions(appwriteClient);

// Standard Bucket IDs
export const BUCKET_COVERS = 'covers';
export const BUCKET_MATERIALS = 'materials';
export const BUCKET_VERIFICATION = 'verification';

/**
 * A slow or failed catalogue read must NEVER look like "there is no content".
 * The previous implementation raced every list against a 1s timer and resolved
 * with an empty array, which is exactly why published institutions and
 * materials appeared and then disappeared: the caller could not tell an empty
 * collection from a slow network. Reads now fail loudly so the store can keep
 * the last good snapshot instead of wiping it.
 */
const READ_TIMEOUT_MS = 3000;

function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out`)), READ_TIMEOUT_MS);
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

// Appwrite Collection Helper Wrapper
export const appwrite = {
  client: appwriteClient,
  account,
  databases,
  storage,
  functions,
  databaseId: APPWRITE_DATABASE_ID,

  /** Non-blocking execution — fails gracefully on slow connections. */
  async listDocuments(collectionId: string, queries: string[] = []) {
    if (import.meta.env.MODE === 'test') {
      return { documents: [] as any[], total: 0 };
    }
    try {
      const res: any = await withTimeout(
        databases.listDocuments(APPWRITE_DATABASE_ID, collectionId, queries),
        `Reading ${collectionId}`,
      );
      return { documents: res.documents ?? [], total: res.total ?? 0, error: null };
    } catch (error) {
      return { documents: [] as any[], total: 0, error };
    }
  },

  async getDocument(collectionId: string, documentId: string) {
    if (import.meta.env.MODE === 'test') {
      return null;
    }
    try {
      return await withTimeout(
        databases.getDocument(APPWRITE_DATABASE_ID, collectionId, documentId),
        `Reading ${collectionId}/${documentId}`,
      );
    } catch {
      return null;
    }
  },

  async createDocument(collectionId: string, data: Record<string, any>, documentId: string = ID.unique()) {
    return await databases.createDocument(APPWRITE_DATABASE_ID, collectionId, documentId, data);
  },

  async updateDocument(collectionId: string, documentId: string, data: Record<string, any>) {
    return await databases.updateDocument(APPWRITE_DATABASE_ID, collectionId, documentId, data);
  },

  async deleteDocument(collectionId: string, documentId: string) {
    return await databases.deleteDocument(APPWRITE_DATABASE_ID, collectionId, documentId);
  },

  // Auth Helpers
  async getCurrentUser() {
    try {
      return await account.get();
    } catch {
      return null;
    }
  },

  async logout() {
    try {
      return await account.deleteSession('current');
    } catch {
      return null;
    }
  },

  // Storage Helpers
  getFileViewUrl(bucketId: string, fileId: string) {
    try {
      return String(storage.getFileView(bucketId, fileId));
    } catch {
      return '';
    }
  },

  async uploadFile(bucketId: string, file: File, fileId: string = ID.unique()) {
    return await storage.createFile(bucketId, fileId, file);
  }
};

export { ID, Query };
