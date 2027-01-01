import { describe, it, expect, beforeEach, vi } from "vitest";
import { useApp } from "@/lib/store";
import { appwrite } from "@/lib/appwrite";
import { callAdminFn } from "@/lib/edgeFn";
import { supabase } from "@/integrations/supabase/client";
import { legacySupabase } from "@/integrations/supabase/legacyClient";

vi.mock("@/lib/edgeFn", () => ({
  callAdminFn: vi.fn().mockResolvedValue({ success: true }),
}));

describe("Published Content Stability & Test Mode Tests", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    vi.spyOn(legacySupabase, "from").mockReturnValue({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({ data: { id: true, test_mode: false }, error: null }),
      }),
    } as any);

    // Reset store state
    useApp.setState({
      books: [],
      careers: [],
      opportunities: [],
      scholarships: [],
      institutions: [],
      settings: {
        platformName: "Adesua",
        supportEmail: "support@amineva.com",
        testMode: false,
        dipaEnabled: true,
        paymentsEnabled: false,
        pwaPrompt: true,
        theme: "light",
        language: "en",
        notifications: true,
        demoVideoUrl: "",
        demoVideoEnabled: true,
        demoVideoProvider: "youtube",
        demoVideoTitle: "Overview",
      },
    });
  });

  it("does not revive local published items after an authoritative refresh", async () => {
    const sampleBook = {
      id: "book-101",
      title: "Ghanaian Literature Standard Edition",
      author: "Kofi Mensah",
      kind: "adesua" as const,
      category: "English",
      level: "SHS" as const,
      description: "Comprehensive SHS study guide",
      lessons: [],
      status: "published" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      versions: [],
      access: "free" as const,
    };

    useApp.setState({ books: [sampleBook] });

    // Appwrite returns an authoritative empty collection for this refresh.
    vi.spyOn(appwrite, "listDocuments").mockImplementation(async () => ({ documents: [] }) as any);
    await useApp.getState().refresh();

    // A successful Appwrite response is authoritative, even when it is empty.
    const currentBooks = useApp.getState().books;
    expect(currentBooks.some((b) => b.id === "book-101")).toBe(false);
  });

  it("does not request administrator access for an empty public book catalog", async () => {
    vi.mocked(callAdminFn).mockClear();
    vi.spyOn(appwrite, "listDocuments").mockResolvedValue({ documents: [], total: 0, error: null } as any);

    await useApp.getState().refresh();

    expect(callAdminFn).not.toHaveBeenCalledWith(
      "appwrite-admin",
      expect.objectContaining({ action: "list_documents", collection: "books" }),
    );
  });

  it("restores a published Cloud material despite an old device deletion", async () => {
    localStorage.setItem("adesua_deleted_ids_v1", JSON.stringify(["restored-book"]));
    vi.spyOn(appwrite, "listDocuments").mockImplementation(async (collection) => ({
      documents: collection === "books" ? [{ id: "restored-book", title: "ICT Masterclass", status: "published", lessons: [{ id: "lesson-1", title: "Hardware", body: "Original lesson" }] }] : [],
      error: null,
    }) as any);
    await useApp.getState().refresh();
    expect(useApp.getState().books).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "restored-book", status: "published", lessons: [expect.objectContaining({ body: "Original lesson" })] }),
    ]));
  });

  it("does not let an old device draft overwrite a published Cloud material", async () => {
    localStorage.setItem("adesua_published_books_v1", JSON.stringify([{ id: "restored-book", title: "Old draft", status: "draft", lessons: [] }]));
    vi.spyOn(appwrite, "listDocuments").mockImplementation(async (collection) => ({
      documents: collection === "books" ? [{ id: "restored-book", title: "ICT Masterclass", status: "published", lessons: [{ id: "original" }] }] : [],
      error: null,
    }) as any);
    await useApp.getState().refresh();
    expect(useApp.getState().books.find(b => b.id === "restored-book")).toMatchObject({ title: "ICT Masterclass", status: "published", lessons: [{ id: "original" }] });
  });

  it("restores published materials during administrator refresh too", async () => {
    localStorage.setItem("adesua_deleted_ids_v1", JSON.stringify(["restored-book"]));
    vi.mocked(callAdminFn).mockResolvedValue({ documents: [] });
    vi.spyOn(appwrite, "listDocuments").mockImplementation(async (collection) => ({
      documents: collection === "books" ? [{ id: "restored-book", title: "ICT Masterclass", status: "published" }] : [],
      error: null,
    }) as any);
    await useApp.getState().refreshAdmin();
    expect(useApp.getState().books).toEqual(expect.arrayContaining([expect.objectContaining({ id: "restored-book", status: "published" })]));
  });

  it("loads Test Mode from the legacy Supabase setting on refresh", async () => {
    vi.spyOn(legacySupabase, "from").mockReturnValue({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({ data: { id: true, test_mode: true }, error: null }),
      }),
    } as any);

    await useApp.getState().refresh();

    expect(useApp.getState().settings.testMode).toBe(true);
  });

  it("loads the user approval queue without requiring a Cloud session", async () => {
    vi.mocked(callAdminFn).mockClear();
    vi.mocked(callAdminFn).mockResolvedValue({ documents: [{
      $id: "pending-learner", name: "Pending Learner", status: "pending", account_type: "individual",
    }] });
    const session = vi.spyOn(supabase.auth, "getSession");
    const roleCheck = vi.spyOn(supabase, "rpc");
    vi.spyOn(appwrite, "listDocuments").mockResolvedValue({ documents: [] } as any);

    await useApp.getState().refreshAdmin();

    expect(callAdminFn).toHaveBeenCalledWith("appwrite-admin", { action: "list_users" });
    expect(session).not.toHaveBeenCalled();
    expect(roleCheck).not.toHaveBeenCalled();
    expect(useApp.getState().users).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "pending-learner", status: "pending" }),
    ]));
  });

  it("does not require a Supabase administrator role to refresh the approval queue", async () => {
    vi.mocked(callAdminFn).mockClear();
    vi.mocked(callAdminFn).mockResolvedValue({ documents: [] });
    vi.spyOn(supabase.auth, "getSession").mockResolvedValue({ data: { session: { user: { id: "learner" } } }, error: null } as any);
    vi.spyOn(supabase, "rpc").mockResolvedValue({ data: false, error: null } as any);
    vi.spyOn(appwrite, "listDocuments").mockResolvedValue({ documents: [] } as any);

    await expect(useApp.getState().refreshAdmin()).resolves.toBeUndefined();

    expect(callAdminFn).toHaveBeenCalledWith("appwrite-admin", { action: "list_users" });
  });

  it("loads private user records for a validated administrator session", async () => {
    vi.mocked(callAdminFn).mockClear();
    vi.spyOn(supabase.auth, "getSession").mockResolvedValue({ data: { session: { user: { id: "admin" } } }, error: null } as any);
    vi.spyOn(supabase, "rpc").mockResolvedValue({ data: true, error: null } as any);
    vi.mocked(callAdminFn).mockResolvedValue({ documents: [{
      $id: "pending-learner", name: "Pending Learner", status: "pending", account_type: "individual",
    }] });
    vi.spyOn(appwrite, "listDocuments").mockResolvedValue({ documents: [] } as any);
    await useApp.getState().refreshAdmin();
    expect(callAdminFn).toHaveBeenCalledWith("appwrite-admin", { action: "list_users" });
    expect(useApp.getState().users).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "pending-learner", status: "pending" }),
    ]));
  });

  it('coalesces simultaneous admin refreshes into one server request', async () => {
    localStorage.setItem('adesua-private-admin-session', JSON.stringify({ token: 'a'.repeat(64), expiresAt: new Date(Date.now() + 100000).toISOString() }));
    vi.mocked(callAdminFn).mockClear();
    vi.mocked(callAdminFn).mockResolvedValue({ documents: [{ $id: 'private-pending', name: 'Pending Learner', status: 'pending', account_type: 'individual' }] });
    vi.spyOn(appwrite, 'listDocuments').mockResolvedValue({ documents: [] } as any);

    await Promise.all([
      useApp.getState().refreshAdmin(),
      useApp.getState().refreshAdmin(),
    ]);

    expect(callAdminFn).toHaveBeenCalledTimes(1);
  });

  it('loads the pending queue with a private device session and no account sign-in', async () => {
    localStorage.setItem('adesua-private-admin-session', JSON.stringify({ token: 'a'.repeat(64), expiresAt: new Date(Date.now() + 100000).toISOString() }));
    vi.mocked(callAdminFn).mockClear();
    vi.mocked(callAdminFn).mockResolvedValue({ documents: [{ $id: 'private-pending', name: 'Pending Learner', status: 'pending', account_type: 'individual' }] });
    vi.spyOn(appwrite, 'listDocuments').mockResolvedValue({ documents: [] } as any);
    const session = vi.spyOn(supabase.auth, 'getSession');
    await useApp.getState().refreshAdmin();
    expect(session).not.toHaveBeenCalled();
    expect(callAdminFn).toHaveBeenCalledWith('appwrite-admin', { action: 'list_users' });
    expect(useApp.getState().users).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'private-pending', status: 'pending' })]));
  });

  it('approves learners through the private server action and confirms the saved status', async () => {
    localStorage.setItem('adesua-private-admin-session', JSON.stringify({ token: 'a'.repeat(64), expiresAt: new Date(Date.now() + 100000).toISOString() }));
    useApp.setState({ users: [{ id: 'private-pending', name: 'Pending Learner', status: 'pending' } as any] });
    vi.mocked(callAdminFn).mockResolvedValueOnce({ status: 'approved' }).mockResolvedValue({ documents: [{ $id: 'private-pending', status: 'approved' }] });
    vi.spyOn(appwrite, 'listDocuments').mockResolvedValue({ documents: [] } as any);
    const directWrite = vi.spyOn(appwrite, 'updateDocument');
    await useApp.getState().setUserStatus('private-pending', 'approved');
    expect(callAdminFn).toHaveBeenCalledWith('approve-user', { user_id: 'private-pending', status: 'approved', note: undefined });
    expect(directWrite).not.toHaveBeenCalled();
    expect(useApp.getState().users.find(user => user.id === 'private-pending')?.status).toBe('approved');
  });

  it('does not show approval when the private server action rejects the change', async () => {
    localStorage.setItem('adesua-private-admin-session', JSON.stringify({ token: 'a'.repeat(64), expiresAt: new Date(Date.now() + 100000).toISOString() }));
    useApp.setState({ users: [{ id: 'private-pending', status: 'pending' } as any] });
    vi.mocked(callAdminFn).mockRejectedValueOnce(new Error('Private access is unavailable'));
    await expect(useApp.getState().setUserStatus('private-pending', 'approved')).rejects.toThrow('Private access');
    expect(useApp.getState().users[0].status).toBe('pending');
  });

  it("keeps a Cloud-deleted material removed even if an old local copy remains", async () => {
    const sampleBook = {
      id: "book-to-delete-101",
      title: "Temporary Study Module",
      author: "Test Author",
      kind: "adesua" as const,
      category: "Science",
      level: "SHS" as const,
      description: "Will be deleted",
      lessons: [],
      status: "published" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      versions: [],
      access: "free" as const,
    };

    useApp.setState({ books: [sampleBook] });

    // Remove book via store
    await useApp.getState().removeBook("book-to-delete-101");
    expect(useApp.getState().books.some((b) => b.id === "book-to-delete-101")).toBe(false);

    // A confirmed Cloud deletion removes the server row; an older device copy
    // must not revive it. Still-published server rows are tested separately.
    localStorage.setItem("adesua_published_books_v1", JSON.stringify([sampleBook]));
    vi.spyOn(appwrite, "listDocuments").mockImplementation(async (collection: string) => ({
      documents: [],
    }) as any);

    // Refresh store
    await useApp.getState().refresh();

    // The local deletion marker still excludes this obsolete device copy.
    expect(useApp.getState().books.some((b) => b.id === "book-to-delete-101")).toBe(false);
  });

  it("preserves enabled Test Mode when the established settings request fails", async () => {
    vi.spyOn(legacySupabase, "from").mockReturnValue({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: new Error("offline") }),
      }),
    } as any);

    useApp.setState({ settings: { ...useApp.getState().settings, testMode: true } });
    await useApp.getState().refresh();

    expect(useApp.getState().settings.testMode).toBe(true);
  });

  it.each([null, { id: true }, { id: true, test_mode: "false" }])(
    "preserves Test Mode when the settings response is incomplete or invalid: %j",
    async (data) => {
      vi.spyOn(legacySupabase, "from").mockReturnValue({
        select: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({ data, error: null }),
        }),
      } as any);
      useApp.setState({ settings: { ...useApp.getState().settings, testMode: true } });

      await useApp.getState().refresh();

      expect(useApp.getState().settings.testMode).toBe(true);
    },
  );

  it("keeps Test Mode disabled when a settings refresh fails", async () => {
    vi.spyOn(legacySupabase, "from").mockReturnValue({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockRejectedValue(new Error("offline")),
      }),
    } as any);

    await useApp.getState().refresh();

    expect(useApp.getState().settings.testMode).toBe(false);
  });

  it("honours a confirmed remote disable instead of preserving an old enabled value", async () => {
    useApp.setState({ settings: { ...useApp.getState().settings, testMode: true } });

    await useApp.getState().refresh();

    expect(useApp.getState().settings.testMode).toBe(false);
  });

  it("does not change Test Mode when unrelated preferences are saved", async () => {
    useApp.setState({ settings: { ...useApp.getState().settings, testMode: true } });

    await useApp.getState().setSettings({ platformName: "Adesua" });

    expect(useApp.getState().settings.testMode).toBe(true);
  });

  it("verifies hasAccess grants full access when testMode is true", () => {
    useApp.setState({ settings: { ...useApp.getState().settings, testMode: true } });

    expect(useApp.getState().hasAccess("free")).toBe(true);
    expect(useApp.getState().hasAccess("basic")).toBe(true);
    expect(useApp.getState().hasAccess("growth")).toBe(true);
    expect(useApp.getState().hasAccess("pro")).toBe(true);
  });
});
