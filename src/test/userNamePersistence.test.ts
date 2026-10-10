import { describe, it, expect, beforeEach } from "bun:test";
import { useApp } from "../lib/store";

// Mock localStorage for node/bun test runtime if undefined
if (typeof globalThis.localStorage === "undefined") {
  const store = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, String(value)); },
    removeItem: (key: string) => { store.delete(key); },
    clear: () => { store.clear(); },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() { return store.size; },
  };
}

describe("User Name Persistence on Refresh / Session Init", () => {
  beforeEach(() => {
    localStorage.clear();
    useApp.setState({
      users: [],
      currentUserId: null,
      ready: true,
    });
  });

  it("persists user name when signing up with PIN and reloads it via readLastUserId / currentUser", async () => {
    const regResult = await useApp.getState().signUpWithPin({
      name: "Kwame Nkrumah",
      institution: "Prempeh College",
      level: "SHS",
      pin: "123456",
    });

    expect(regResult.ok).toBe(true);
    if (!regResult.ok) return;

    const adesuaId = regResult.adesuaId!;

    // Verify initial current user in store
    const user = useApp.getState().currentUser();
    expect(user).toBeDefined();
    expect(user?.name).toBe("Kwame Nkrumah");

    // Verify last active user ID was saved to LAST_USER_KEY
    const lastActive = localStorage.getItem("adesua-last-active-user-id");
    expect(lastActive).toBeTruthy();

    // Simulate browser refresh: reset store users & currentUserId to simulate cold start reading last active ID
    useApp.setState({
      users: [],
      currentUserId: lastActive,
    });

    // Calling currentUser() should recover the user snapshot from localStorage with the correct name
    const refreshedUser = useApp.getState().currentUser();
    expect(refreshedUser).toBeDefined();
    expect(refreshedUser?.name).toBe("Kwame Nkrumah");
  });

  it("persists user name when signing in with Adesua ID and reloads it after refresh", async () => {
    const regResult = await useApp.getState().signUpWithPin({
      name: "Ama Serwaa",
      institution: "Wesley Girls",
      level: "SHS",
      pin: "567890",
    });

    expect(regResult.ok).toBe(true);
    if (!regResult.ok) return;

    const adesuaId = regResult.adesuaId!;

    // Reset current active user
    useApp.setState({ currentUserId: null });

    // Sign in with Adesua ID
    const loginResult = await useApp.getState().signInWithAdesuaId(adesuaId, "567890");
    expect(loginResult.ok).toBe(true);

    const user = useApp.getState().currentUser();
    expect(user?.name).toBe("Ama Serwaa");

    // Simulate page reload
    const lastActive = localStorage.getItem("adesua-last-active-user-id");
    expect(lastActive).toBeTruthy();

    useApp.setState({
      users: [],
      currentUserId: lastActive,
    });

    const refreshedUser = useApp.getState().currentUser();
    expect(refreshedUser?.name).toBe("Ama Serwaa");
  });
});
