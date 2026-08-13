import { useApp } from "@/lib/store";
import type { Career } from "@/lib/types";

export const careerService = {
  getCareers(): Career[] {
    const store = useApp.getState();
    return store.careers;
  },

  async createCareer(c: Career): Promise<void> {
    const store = useApp.getState();
    await store.saveCareer(c);
  },

  async updateCareer(c: Career): Promise<void> {
    const store = useApp.getState();
    await store.saveCareer(c);
  },

  async publishCareer(id: string): Promise<void> {
    const store = useApp.getState();
    const career = store.careers.find((x) => x.id === id);
    if (career) {
      await store.saveCareer({ ...career, published: true });
    }
  },

  async unpublishCareer(id: string): Promise<void> {
    const store = useApp.getState();
    const career = store.careers.find((x) => x.id === id);
    if (career) {
      await store.saveCareer({ ...career, published: false });
    }
  },

  async deleteCareer(id: string): Promise<void> {
    const store = useApp.getState();
    await store.removeCareer(id);
  }
};
