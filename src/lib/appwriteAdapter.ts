import { Client, Account, Databases, Storage, Functions } from 'appwrite';

const PRIMARY_ENDPOINT = import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
const PRIMARY_PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID || 'adesua';

const BACKUP_ENDPOINT = import.meta.env.VITE_APPWRITE_BACKUP_ENDPOINT || 'https://fra.cloud.appwrite.io/v1';
const BACKUP_PROJECT_ID = import.meta.env.VITE_APPWRITE_BACKUP_PROJECT_ID || 'adesua';

const HOST_MODE = import.meta.env.VITE_APPWRITE_HOST_MODE || 'primary';

// Primary Client (Self-Hosted)
export const primaryClient = new Client()
  .setEndpoint(PRIMARY_ENDPOINT)
  .setProject(PRIMARY_PROJECT_ID);

// Standby Backup Client (Appwrite Cloud)
export const backupClient = new Client()
  .setEndpoint(BACKUP_ENDPOINT)
  .setProject(BACKUP_PROJECT_ID);

let activeHost: 'primary' | 'backup' = HOST_MODE === 'backup' ? 'backup' : 'primary';

export function getActiveClient(): Client {
  return activeHost === 'backup' ? backupClient : primaryClient;
}

export function getActiveDatabases(): Databases {
  return new Databases(getActiveClient());
}

export function getActiveAccount(): Account {
  return new Account(getActiveClient());
}

export function getActiveStorage(): Storage {
  return new Storage(getActiveClient());
}

export function getActiveFunctions(): Functions {
  return new Functions(getActiveClient());
}

export function switchToBackupHost(reason: string) {
  if (activeHost !== 'backup') {
    console.warn(`[Appwrite Adapter] Switching to Backup Host (${BACKUP_ENDPOINT}) due to: ${reason}`);
    activeHost = 'backup';
  }
}

export function getActiveHostInfo() {
  return {
    mode: activeHost,
    endpoint: activeHost === 'backup' ? BACKUP_ENDPOINT : PRIMARY_ENDPOINT,
    projectId: activeHost === 'backup' ? BACKUP_PROJECT_ID : PRIMARY_PROJECT_ID,
  };
}
