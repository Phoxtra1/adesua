// @ts-nocheck -- test fixtures use partial user/opportunity shapes
import { describe, it, expect, beforeEach } from "vitest";
import { useApp, getPersistentUserPhoto, savePersistentUserPhoto } from "../lib/store";

describe("User Profile & Avatar Persistence Tests", () => {
  beforeEach(() => {
    if (typeof global.localStorage === "undefined") {
      const store: Record<string, string> = {};
      (global as any).localStorage = {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => { store[k] = String(v); },
        removeItem: (k: string) => { delete store[k]; },
        clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
      };
    } else {
      localStorage.clear();
    }
  });

  it("does not leak photos across different user accounts via global fallback key", () => {
    savePersistentUserPhoto("usr-1", "data:image/png;base64,user1photo", "AS-USER-1", "user1@example.com");

    const photoUser1 = getPersistentUserPhoto("usr-1", "AS-USER-1", "user1@example.com");
    const photoUser2 = getPersistentUserPhoto("usr-2", "AS-USER-2", "user2@example.com");

    expect(photoUser1).toBe("data:image/png;base64,user1photo");
    expect(photoUser2).toBeUndefined();
  });

  it("mergeUsers preserves custom name and institution over default 'Learner' or empty strings", async () => {
    const existingUser = {
      id: "usr-100",
      adesuaId: "AS-100",
      email: "kwaku@example.com",
      name: "Kwaku Mensah",
      institution: "Prempeh College",
      level: "SHS" as const,
      accountType: "individual" as const,
      status: "approved" as const,
      createdAt: new Date().toISOString(),
      lastSeen: new Date().toISOString(),
      plan: "free" as const,
      skills: [],
      goals: [],
      careerInterests: [],
      documents: [],
      verificationHistory: [],
    };

    useApp.setState({ users: [existingUser] });

    await useApp.getState().refresh();

    const currentUser = useApp.getState().users.find((u) => u.id === "usr-100");
    expect(currentUser?.name).toBe("Kwaku Mensah");
    expect(currentUser?.institution).toBe("Prempeh College");
  });

  it("updateUser updates store state, persistent photo, and local storage user snapshot", async () => {
    const user = {
      id: "usr-200",
      adesuaId: "AS-200",
      email: "ama@example.com",
      name: "Ama Serwaa",
      institution: "Wesley Girls",
      level: "SHS" as const,
      accountType: "individual" as const,
      status: "approved" as const,
      createdAt: new Date().toISOString(),
      lastSeen: new Date().toISOString(),
      plan: "free" as const,
      skills: [],
      goals: [],
      careerInterests: [],
      documents: [],
      verificationHistory: [],
    };

    useApp.setState({ users: [user] });

    await useApp.getState().updateUser("usr-200", {
      name: "Ama Serwaa Osei",
      institution: "KNUST",
      photo: "data:image/png;base64,amaphoto",
    });

    const updatedStoreUser = useApp.getState().users.find((u) => u.id === "usr-200");
    expect(updatedStoreUser?.name).toBe("Ama Serwaa Osei");
    expect(updatedStoreUser?.institution).toBe("KNUST");
    expect(updatedStoreUser?.photo).toBe("data:image/png;base64,amaphoto");

    const savedPhoto = getPersistentUserPhoto("usr-200", "AS-200", "ama@example.com");
    expect(savedPhoto).toBe("data:image/png;base64,amaphoto");

    const localSnap = localStorage.getItem("adesua_user_usr-200");
    expect(localSnap).not.toBeNull();
    const parsed = JSON.parse(localSnap!);
    expect(parsed.name).toBe("Ama Serwaa Osei");
    expect(parsed.institution).toBe("KNUST");
  });
});
