import { appwriteClient, databases, account, storage, functions, APPWRITE_DATABASE_ID } from '@/lib/appwrite';

export const appwrite = {
  client: appwriteClient,
  databases,
  account,
  storage,
  functions,
  databaseId: APPWRITE_DATABASE_ID,
};

export default appwrite;
