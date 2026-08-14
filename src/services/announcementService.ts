import { useApp } from "@/lib/store";
import type { Announcement } from "@/lib/types";

export const announcementService = {
  getAnnouncements(): Announcement[] {
    const store = useApp.getState();
    return store.announcements;
  },

  async createAnnouncement(a: Announcement): Promise<void> {
    const store = useApp.getState();
    await store.saveAnnouncement(a);
  },

  async deleteAnnouncement(id: string): Promise<void> {
    const store = useApp.getState();
    await store.removeAnnouncement(id);
  }
};
