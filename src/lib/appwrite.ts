import { Client, Account, Databases, Storage, Functions, ID, Query } from 'appwrite';
import { cloudCollections, cloudList, cloudGet, cloudWrite, cloudDelete } from './cloudDocuments';
import { supabase } from '@/integrations/supabase/client';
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

const READ_TIMEOUT_MS = 15000;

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
      return { documents: [] as any[], total: 0, error: null };
    }
    if (cloudCollections.has(collectionId)) return cloudList(collectionId, queries);
    const currentDb = getActiveDatabases();
    try {
      const res: any = await withTimeout(
        currentDb.listDocuments(APPWRITE_DATABASE_ID, collectionId, queries),
        `Listing ${collectionId}`
      );
      return { documents: res.documents ?? [], total: res.total ?? 0, error: null };
    } catch (error: any) {
      console.warn(`Appwrite listDocuments error for ${collectionId}:`, error?.message || error);
      return { documents: [] as any[], total: 0, error };
    }
  },

  async getDocument(collectionId: string, documentId: string) {
    if (import.meta.env.MODE === 'test') {
      return null;
    }
    if (cloudCollections.has(collectionId)) return cloudGet(collectionId, documentId);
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
    if (import.meta.env.MODE === 'test') {
      return { $id: documentId, ...data };
    }
    if (cloudCollections.has(collectionId)) {
      // Books use text IDs so existing publication identifiers remain unchanged.
      const cloudId = collectionId === 'books'
        ? documentId
        : documentId === 'unique()' || !/^[0-9a-f-]{36}$/i.test(documentId)
          ? crypto.randomUUID()
          : documentId;
      return cloudWrite(collectionId, cloudId, data, true);
    }
    const currentDb = getActiveDatabases();
    return await withTimeout(
      currentDb.createDocument(APPWRITE_DATABASE_ID, collectionId, documentId, data),
      `Creating ${collectionId}`
    );
  },

  async updateDocument(collectionId: string, documentId: string, data: Record<string, any>) {
    if (import.meta.env.MODE === 'test') {
      return { $id: documentId, ...data };
    }
    if (cloudCollections.has(collectionId)) return cloudWrite(collectionId, documentId, data);
    const currentDb = getActiveDatabases();
    return await withTimeout(
      currentDb.updateDocument(APPWRITE_DATABASE_ID, collectionId, documentId, data),
      `Updating ${collectionId}`
    );
  },

  async deleteDocument(collectionId: string, documentId: string) {
    if (import.meta.env.MODE === 'test') {
      return { $id: documentId };
    }
    if (cloudCollections.has(collectionId)) return cloudDelete(collectionId, documentId);
    const currentDb = getActiveDatabases();
    return await withTimeout(
      currentDb.deleteDocument(APPWRITE_DATABASE_ID, collectionId, documentId),
      `Deleting ${collectionId}`
    );
  },

  // Auth Helpers
  async getCurrentUser() {
    const { data } = await supabase.auth.getUser();
    return data.user ? { ...data.user, $id: data.user.id } : null;
  },

  async logout() {
    return supabase.auth.signOut();
  },

  // Storage Helpers
  getFileViewUrl(bucketId: string, fileId: string) {
    if (!fileId) return '';
    if (bucketId === BUCKET_MATERIALS || bucketId === BUCKET_COVERS) {
      return supabase.storage.from(bucketId).getPublicUrl(fileId).data.publicUrl;
    }
    try {
      const currentStorage = getActiveStorage();
      const res = currentStorage.getFileView(bucketId, fileId);
      if (res) return String(res);
    } catch {}
    const host = getActiveHostInfo();
    const encodedId = encodeURIComponent(fileId);
    return `${host.endpoint}/storage/buckets/${bucketId}/files/${encodedId}/view?project=${host.projectId}`;
  },

  async uploadFile(
    bucketId: string,
    file: File,
    fileId: string = ID.unique(),
    permissions?: string[],
  ) {
    if (bucketId === 'verification' || bucketId === 'avatars') {
      const { data: identity } = await supabase.auth.getUser();
      if (!identity.user) throw new Error('Sign in before uploading a document.');
      const path = `${identity.user.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error } = await supabase.storage.from(bucketId).upload(path, file);
      if (error) throw error;
      return { $id: path };
    }
    if (bucketId === BUCKET_MATERIALS || bucketId === BUCKET_COVERS) {
      const { data: identity, error: identityError } = await supabase.auth.getUser();
      if (identityError || !identity.user) {
        throw new Error('Sign in with the Adesua administrator account before uploading files.');
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${identity.user.id}/${crypto.randomUUID()}-${safeName}`;
      const { data, error } = await supabase.storage.from(bucketId).upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || undefined,
      });
      if (error) throw new Error(error.message || 'Supabase Storage could not save this file.');
      return { $id: data.path, name: file.name, sizeOriginal: file.size };
    }
    const currentStorage = getActiveStorage();
    return await currentStorage.createFile(bucketId, fileId, file, permissions);
  }
};

export { ID, Query };
