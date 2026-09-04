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

// Appwrite Collection Helper Wrapper
export const appwrite = {
  client: appwriteClient,
  account,
  databases,
  storage,
  functions,
  databaseId: APPWRITE_DATABASE_ID,

  // Database helper methods
  async listDocuments(collectionId: string, queries: string[] = []) {
    if (import.meta.env.MODE === 'test') {
      return { documents: [], total: 0 };
    }
    try {
      const timeoutPromise = new Promise<{ documents: []; total: 0 }>((resolve) =>
        setTimeout(() => resolve({ documents: [], total: 0 }), 1000)
      );
      const fetchPromise = databases.listDocuments(APPWRITE_DATABASE_ID, collectionId, queries);
      return await Promise.race([fetchPromise, timeoutPromise]);
    } catch (error) {
      return { documents: [], total: 0 };
    }
  },

  async getDocument(collectionId: string, documentId: string) {
    if (import.meta.env.MODE === 'test') {
      return null;
    }
    try {
      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), 1000)
      );
      const fetchPromise = databases.getDocument(APPWRITE_DATABASE_ID, collectionId, documentId);
      return await Promise.race([fetchPromise, timeoutPromise]);
    } catch (error) {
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
