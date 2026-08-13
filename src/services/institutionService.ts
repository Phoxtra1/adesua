import { useApp } from "@/lib/store";
import type { Institution } from "@/lib/types";

export const institutionService = {
  getInstitutions(): Institution[] {
    const store = useApp.getState();
    return store.institutions;
  },

  async createInstitution(i: Institution): Promise<void> {
    const store = useApp.getState();
    await store.saveInstitution(i);
  },

  async updateInstitution(i: Institution): Promise<void> {
    const store = useApp.getState();
    await store.saveInstitution(i);
  },

  async publishInstitution(id: string): Promise<void> {
    const store = useApp.getState();
    const inst = store.institutions.find((x) => x.id === id);
    if (inst) {
      await store.saveInstitution({ ...inst, published: true });
    }
  },

  async unpublishInstitution(id: string): Promise<void> {
    const store = useApp.getState();
    const inst = store.institutions.find((x) => x.id === id);
    if (inst) {
      await store.saveInstitution({ ...inst, published: false });
    }
  },

  async deleteInstitution(id: string): Promise<void> {
    const store = useApp.getState();
    await store.removeInstitution(id);
  }
};
