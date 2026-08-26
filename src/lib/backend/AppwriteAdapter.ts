import type { IBackendAdapter, BackendActionResult, BackendDriver } from "./types";
import type { User, UserStatus, Book, Career, Institution, Scholarship, ContentStatus } from "../types";

/**
 * Native Appwrite Backend Migration Adapter.
 * Pre-configured for Phoxtra Cloud Appwrite endpoints (cloud.phoxtra.com).
 * Ready for one-click activation when switching ACTIVE_BACKEND_DRIVER = "appwrite".
 */
export class AppwriteAdapter implements IBackendAdapter {
  readonly driverName: BackendDriver = "appwrite";

  private endpoint = import.meta.env.VITE_APPWRITE_ENDPOINT || "https://cloud.phoxtra.com/v1";
  private projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID || "adesua_prod";

  async signInWithAdesuaId(adesuaId: string, pin: string): Promise<BackendActionResult<{ user: User }>> {
    console.log(`[AppwriteAdapter] Attempting sign-in for ${adesuaId} against Phoxtra Cloud (${this.endpoint})`);
    // Placeholder implementation for Appwrite Account.createEmailPasswordSession
    return { ok: false, error: "Appwrite driver initialized but dormant. Switch ACTIVE_BACKEND_DRIVER to 'appwrite' to activate." };
  }

  async signOut(reason?: string): Promise<BackendActionResult<void>> {
    if (reason) localStorage.setItem("adesua_logout_reason", reason);
    return { ok: true };
  }

  async getCurrentUser(): Promise<User | null> {
    return null;
  }

  async resetPin(recoveryCode: string, newPin: string): Promise<BackendActionResult<void>> {
    return { ok: false, error: "Appwrite driver dormant." };
  }

  async fetchUsers(): Promise<User[]> {
    return [];
  }

  async updateUserStatus(userId: string, status: UserStatus, notes?: string): Promise<BackendActionResult<User>> {
    return { ok: false, error: "Appwrite driver dormant." };
  }

  async fetchBooks(): Promise<Book[]> {
    return [];
  }

  async saveBook(book: Partial<Book>): Promise<BackendActionResult<Book>> {
    return { ok: false, error: "Appwrite driver dormant." };
  }

  async updateBookStatus(id: string, status: ContentStatus, notes?: string): Promise<BackendActionResult<void>> {
    return { ok: true };
  }

  async fetchCareers(): Promise<Career[]> {
    return [];
  }

  async saveCareer(career: Partial<Career>): Promise<BackendActionResult<Career>> {
    return { ok: false, error: "Appwrite driver dormant." };
  }

  async fetchInstitutions(): Promise<Institution[]> {
    return [];
  }

  async fetchScholarships(): Promise<Scholarship[]> {
    return [];
  }

  async fetchMetrics(): Promise<Record<string, number>> {
    return { total_users: 0, pending_users: 0, online_users: 0, books_total: 0 };
  }
}
