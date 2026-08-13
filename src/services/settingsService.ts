import { useApp } from "@/lib/store";
import type { PlatformSettings } from "@/lib/store";

export const settingsService = {
  getSettings(): PlatformSettings {
    const store = useApp.getState();
    return store.settings;
  },

  async updateSettings(patch: Partial<PlatformSettings>): Promise<void> {
    const store = useApp.getState();
    await store.setSettings(patch);
  }
};
