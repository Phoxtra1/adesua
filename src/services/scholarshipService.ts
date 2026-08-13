import { useApp } from "@/lib/store";
import type { Scholarship } from "@/lib/types";

export const scholarshipService = {
  getScholarships(): Scholarship[] {
    const store = useApp.getState();
    return store.scholarships;
  },

  async createScholarship(s: Scholarship): Promise<void> {
    const store = useApp.getState();
    await store.saveScholarship(s);
  },

  async updateScholarship(s: Scholarship): Promise<void> {
    const store = useApp.getState();
    await store.saveScholarship(s);
  },

  async publishScholarship(id: string): Promise<void> {
    const store = useApp.getState();
    const schol = store.scholarships.find((x) => x.id === id);
    if (schol) {
      await store.saveScholarship({ ...schol, published: true });
    }
  },

  async unpublishScholarship(id: string): Promise<void> {
    const store = useApp.getState();
    const schol = store.scholarships.find((x) => x.id === id);
    if (schol) {
      await store.saveScholarship({ ...schol, published: false });
    }
  },

  async deleteScholarship(id: string): Promise<void> {
    const store = useApp.getState();
    await store.removeScholarship(id);
  }
};
