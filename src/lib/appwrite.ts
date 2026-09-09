import { Client, Account, Databases, Storage, Functions, ID, Query } from 'appwrite';
import {
  primaryClient,
  getActiveClient,
  getActiveDatabases,
  getActiveAccount,
  getActiveStorage,
  getActiveFunctions,
  switchToBackupHost,
  getActiveHostInfo,
} from './appwriteAdapter';

export const APPWRITE_DATABASE_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID || 'adesua-db';

export const appwriteClient: Client = primaryClient;
export const account: Account = new Account(appwriteClient);
export const databases: Databases = new Databases(appwriteClient);
export const storage: Storage = new Storage(appwriteClient);
export const functions: Functions = new Functions(appwriteClient);

// Standard Bucket IDs
export const BUCKET_COVERS = 'covers';
export const BUCKET_MATERIALS = 'materials';
export const BUCKET_VERIFICATION = 'verification';

const READ_TIMEOUT_MS = 4000;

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

// Unified Dual-Host Appwrite Helper Wrapper
export const appwrite = {
  client: appwriteClient,
  account,
  databases,
  storage,
  functions,
  databaseId: APPWRITE_DATABASE_ID,
  getHostInfo: getActiveHostInfo,

  async listDocuments(collectionId: string, queries: string[] = []) {
    if (import.meta.env.MODE === 'test') {
      return { documents: [] as any[], total: 0 };
    }
    const currentDb = getActiveDatabases();
    try {
      const res: any = await withTimeout(
        currentDb.listDocuments(APPWRITE_DATABASE_ID, collectionId, queries),
        `Reading ${collectionId}`,
      );
      return { documents: res.documents ?? [], total: res.total ?? 0, error: null };
    } catch (error: any) {
      if (import.meta.env.VITE_APPWRITE_HOST_MODE === 'auto') {
        switchToBackupHost(error?.message || 'Primary listDocuments failed');
        try {
          const backupDb = getActiveDatabases();
          const res: any = await withTimeout(
            backupDb.listDocuments(APPWRITE_DATABASE_ID, collectionId, queries),
            `Backup Reading ${collectionId}`,
          );
          return { documents: res.documents ?? [], total: res.total ?? 0, error: null };
        } catch (backupError) {
          return { documents: [] as any[], total: 0, error: backupError };
        }
      }
      return { documents: [] as any[], total: 0, error };
    }
  },

  async getDocument(collectionId: string, documentId: string) {
    if (import.meta.env.MODE === 'test') {
      return null;
    }
    const currentDb = getActiveDatabases();
    try {
      return await withTimeout(
        currentDb.getDocument(APPWRITE_DATABASE_ID, collectionId, documentId),
        `Reading ${collectionId}/${documentId}`,
      );
    } catch {
      return null;
    }
  },

  async createDocument(collectionId: string, data: Record<string, any>, documentId: string = ID.unique()) {
    const currentDb = getActiveDatabases();
    return await currentDb.createDocument(APPWRITE_DATABASE_ID, collectionId, documentId, data);
  },

  async updateDocument(collectionId: string, documentId: string, data: Record<string, any>) {
    const currentDb = getActiveDatabases();
    return await currentDb.updateDocument(APPWRITE_DATABASE_ID, collectionId, documentId, data);
  },

  async deleteDocument(collectionId: string, documentId: string) {
    const currentDb = getActiveDatabases();
    return await currentDb.deleteDocument(APPWRITE_DATABASE_ID, collectionId, documentId);
  },

  // Auth Helpers
  async getCurrentUser() {
    const currentAccount = getActiveAccount();
    try {
      return await currentAccount.get();
    } catch {
      return null;
    }
  },

  async logout() {
    const currentAccount = getActiveAccount();
    try {
      return await currentAccount.deleteSession('current');
    } catch {
      return null;
    }
  },

  // Storage Helpers
  getFileViewUrl(bucketId: string, fileId: string) {
    const currentStorage = getActiveStorage();
    try {
      return String(currentStorage.getFileView(bucketId, fileId));
    } catch {
      return '';
    }
  },

  async uploadFile(bucketId: string, file: File, fileId: string = ID.unique()) {
    const currentStorage = getActiveStorage();
    return await currentStorage.createFile(bucketId, fileId, file);
  }
};

export { ID, Query };
