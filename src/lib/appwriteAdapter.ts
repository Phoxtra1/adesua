import { Client, Account, Databases, Storage, Functions } from 'appwrite';

// Appwrite is intentionally parked while the hosted service is unavailable.
// Keep its SDK and deployment configuration intact so it can be re-enabled later.
export const APPWRITE_NETWORK_ENABLED = false;
const PRIMARY_ENDPOINT = APPWRITE_NETWORK_ENABLED
  ? (import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1')
  : 'http://127.0.0.1:1/v1';
const PRIMARY_PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID || 'adesua';

// Primary Client (Self-Hosted Appwrite)
export const primaryClient = new Client()
  .setEndpoint(PRIMARY_ENDPOINT)
  .setProject(PRIMARY_PROJECT_ID);

export function getActiveClient(): Client {
  return primaryClient;
}

export function getActiveDatabases(): Databases {
  return new Databases(primaryClient);
}

export function getActiveAccount(): Account {
  return new Account(primaryClient);
}

export function getActiveStorage(): Storage {
  return new Storage(primaryClient);
}

export function getActiveFunctions(): Functions {
  return new Functions(primaryClient);
}

export function switchToBackupHost(reason: string) {
  // Disallowed in 100% self-hosted Appwrite architecture
  console.warn(`[Appwrite Adapter] Host switch attempt ignored: ${reason}`);
}

export function getActiveHostInfo() {
  return {
    mode: 'primary' as const,
    endpoint: PRIMARY_ENDPOINT,
    projectId: PRIMARY_PROJECT_ID,
  };
}

