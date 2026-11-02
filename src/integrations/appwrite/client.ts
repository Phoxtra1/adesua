import { appwriteClient, databases, account, storage, functions, APPWRITE_DATABASE_ID, ID, Query } from '@/lib/appwrite';
import { Permission, Role } from 'appwrite';

export const appwrite = {
  client: appwriteClient,
  databases,
  account,
  storage,
  functions,
  databaseId: APPWRITE_DATABASE_ID,
  ID,
  Query,
  Permission,
  Role,
};

// Explicit write-capable Appwrite client for features that persist and sync live data.
// This is the same self-hosted Appwrite client, not a separate backend.
export const writeClient = appwrite;

export default appwrite;
