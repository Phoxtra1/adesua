import { useApp } from "@/lib/store";
import type { Notification } from "@/lib/types";

export const notificationService = {
  getNotifications(): Notification[] {
    const store = useApp.getState();
    const currentUser = store.currentUser();
    if (!currentUser) return [];
    return store.notifications.filter(
      (n) => n.audience === "all" || n.audience === currentUser.id,
    );
  },

  async markAsRead(id: string): Promise<void> {
    const store = useApp.getState();
    await store.markRead(id);
  },

  async respondToVerification(notificationId: string, message: string, files: File[]) {
    const store = useApp.getState();
    await store.respondToRequest(notificationId, message, files);
  }
};
