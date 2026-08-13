import { useApp } from "@/lib/store";
import type { User, UserStatus } from "@/lib/types";

export const userService = {
  getUsers(): User[] {
    const store = useApp.getState();
    return store.users;
  },

  getPendingUsers(): User[] {
    const store = useApp.getState();
    return store.users.filter((u) => u.status === "pending" || u.status === "info_requested");
  },

  async approveUser(id: string): Promise<void> {
    const store = useApp.getState();
    await store.setUserStatus(id, "approved");
  },

  async rejectUser(id: string): Promise<void> {
    const store = useApp.getState();
    await store.setUserStatus(id, "rejected");
  },

  async suspendUser(id: string): Promise<void> {
    const store = useApp.getState();
    await store.setUserStatus(id, "suspended");
  },

  async restoreUser(id: string): Promise<void> {
    const store = useApp.getState();
    await store.setUserStatus(id, "approved");
  },

  async deleteUser(id: string): Promise<void> {
    const store = useApp.getState();
    await store.deleteUser(id);
  },

  async requestUserInformation(id: string, message: string): Promise<void> {
    const store = useApp.getState();
    await store.requestInfo(id, message);
  }
};
