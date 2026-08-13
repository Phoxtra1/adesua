import { useApp } from "@/lib/store";
import type { User } from "@/lib/types";

export const profileService = {
  getProfile(): User | undefined {
    const store = useApp.getState();
    return store.currentUser();
  },

  async updateProfile(patch: Partial<User>): Promise<void> {
    const store = useApp.getState();
    const currentUser = store.currentUser();
    if (currentUser) {
      await store.updateUser(currentUser.id, patch);
    }
  }
};
