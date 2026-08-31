import { supabase } from "@/integrations/supabase/client";
import type { IBackendAdapter, BackendActionResult, BackendDriver } from "./types";
import type { User, UserStatus, Book, Career, Institution, Scholarship, ContentStatus } from "../types";

export class SupabaseAdapter implements IBackendAdapter {
  readonly driverName: BackendDriver = "supabase";

  async signInWithAdesuaId(adesuaId: string, pin: string): Promise<BackendActionResult<{ user: User }>> {
    try {
      const cleanId = adesuaId.toLowerCase().replace(/[^a-z0-9]/g, "");
      const candidateEmails = [
        `inst_${cleanId}@adesua.internal`,
        `adesua_${cleanId}@adesua.internal`,
        `${cleanId}@adesua.internal`,
      ];
      const candidatePasswords = [`PIN_${pin}`, pin];

      let authenticatedUser: any = null;
      let lastErr: any = null;

      for (const email of candidateEmails) {
        for (const password of candidatePasswords) {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (!error && data.user) {
            authenticatedUser = data.user;
            break;
          } else {
            lastErr = error;
          }
        }
        if (authenticatedUser) break;
      }

      if (!authenticatedUser) {
        return { ok: false, error: lastErr?.message ?? "Authentication failed." };
      }

      const { data: profile } = await supabase.from("profiles").select("*").eq("id", authenticatedUser.id).single();
      return { ok: true, data: { user: profile as any } };
    } catch (err: any) {
      return { ok: false, error: err?.message ?? "Sign-in exception." };
    }
  }

  async signOut(reason?: string): Promise<BackendActionResult<void>> {
    try {
      if (reason) localStorage.setItem("adesua_logout_reason", reason);
      const { data } = await supabase.auth.getSession();
      if (data.session?.user.id) {
        await supabase.from("profiles").update({ online: false }).eq("id", data.session.user.id);
      }
      await supabase.auth.signOut();
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message };
    }
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session?.user.id) return null;
      const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.session.user.id).single();
      return profile as any ?? null;
    } catch {
      return null;
    }
  }

  async resetPin(recoveryCode: string, newPin: string): Promise<BackendActionResult<void>> {
    try {
      const { data, error } = await supabase.functions.invoke("reset-pin", {
        body: { recoveryCode, newPin },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message };
    }
  }

  async fetchUsers(): Promise<User[]> {
    try {
      const { data, error } = await supabase.from("profiles").select("*");
      if (error || !data) return [];
      return data as any[];
    } catch {
      return [];
    }
  }

  async updateUserStatus(userId: string, status: UserStatus, notes?: string): Promise<BackendActionResult<User>> {
    try {
      const { data, error } = await supabase.functions.invoke("approve-user", {
        body: { userId, status, notes },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true, data: data as User };
    } catch (err: any) {
      return { ok: false, error: err?.message };
    }
  }

  async fetchBooks(): Promise<Book[]> {
    try {
      const { data } = await supabase.from("books").select("*");
      return (data as any[]) ?? [];
    } catch {
      return [];
    }
  }

  async saveBook(book: Partial<Book>): Promise<BackendActionResult<Book>> {
    try {
      const { data, error } = await supabase.from("books").upsert(book as any).select().single();
      if (error) return { ok: false, error: error.message };
      return { ok: true, data: data as unknown as Book };
    } catch (err: any) {
      return { ok: false, error: err?.message };
    }
  }

  async updateBookStatus(id: string, status: ContentStatus, notes?: string): Promise<BackendActionResult<void>> {
    try {
      const { error } = await supabase.from("books").update({ status, dipa_notes: notes }).eq("id", id);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message };
    }
  }

  async fetchCareers(): Promise<Career[]> {
    try {
      const { data } = await supabase.from("careers").select("*");
      return (data as any[]) ?? [];
    } catch {
      return [];
    }
  }

  async saveCareer(career: Partial<Career>): Promise<BackendActionResult<Career>> {
    try {
      const { data, error } = await supabase.from("careers").upsert(career as any).select().single();
      if (error) return { ok: false, error: error.message };
      return { ok: true, data: data as unknown as Career };
    } catch (err: any) {
      return { ok: false, error: err?.message };
    }
  }

  async fetchInstitutions(): Promise<Institution[]> {
    try {
      const { data } = await supabase.from("institutions").select("*");
      return (data as any[]) ?? [];
    } catch {
      return [];
    }
  }

  async fetchScholarships(): Promise<Scholarship[]> {
    try {
      const { data } = await supabase.from("scholarships").select("*");
      return (data as any[]) ?? [];
    } catch {
      return [];
    }
  }

  async fetchMetrics(): Promise<Record<string, number>> {
    try {
      const users = await this.fetchUsers();
      const books = await this.fetchBooks();
      return {
        total_users: users.length,
        pending_users: users.filter((u) => u.status === "pending").length,
        online_users: users.filter((u) => u.online).length,
        books_total: books.length,
      };
    } catch {
      return {};
    }
  }
}
