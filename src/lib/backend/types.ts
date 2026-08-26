import type { User, UserStatus, Book, Career, Institution, Scholarship, ContentStatus } from "../types";

export type BackendDriver = "supabase" | "appwrite" | "mock";

export interface BackendActionResult<T = any> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface IBackendAdapter {
  /** Identity name of the active backend provider */
  readonly driverName: BackendDriver;

  // Authentication & Session
  signInWithAdesuaId(adesuaId: string, pin: string): Promise<BackendActionResult<{ user: User }>>;
  signOut(reason?: string): Promise<BackendActionResult<void>>;
  getCurrentUser(): Promise<User | null>;
  resetPin(recoveryCode: string, newPin: string): Promise<BackendActionResult<void>>;

  // User Management
  fetchUsers(): Promise<User[]>;
  updateUserStatus(userId: string, status: UserStatus, notes?: string): Promise<BackendActionResult<User>>;

  // Learning Materials (Books)
  fetchBooks(): Promise<Book[]>;
  saveBook(book: Partial<Book>): Promise<BackendActionResult<Book>>;
  updateBookStatus(id: string, status: ContentStatus, notes?: string): Promise<BackendActionResult<void>>;

  // Career Pathways
  fetchCareers(): Promise<Career[]>;
  saveCareer(career: Partial<Career>): Promise<BackendActionResult<Career>>;

  // Institutions & Scholarships
  fetchInstitutions(): Promise<Institution[]>;
  fetchScholarships(): Promise<Scholarship[]>;

  // System Telemetry & Metrics
  fetchMetrics(): Promise<Record<string, number>>;
}
