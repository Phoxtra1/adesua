import { useApp } from "@/lib/store";
import type { Book } from "@/lib/types";

export const contentService = {
  getBooks(): Book[] {
    const store = useApp.getState();
    return store.books;
  },

  async createBook(b: Book): Promise<void> {
    const store = useApp.getState();
    await store.saveBook(b);
  },

  async updateBook(b: Book): Promise<void> {
    const store = useApp.getState();
    await store.saveBook(b);
  },

  async publishBook(id: string): Promise<void> {
    const store = useApp.getState();
    const book = store.books.find((x) => x.id === id);
    if (book) {
      await store.saveBook({ ...book, status: "published" });
    }
  },

  async unpublishBook(id: string): Promise<void> {
    const store = useApp.getState();
    const book = store.books.find((x) => x.id === id);
    if (book) {
      await store.saveBook({ ...book, status: "draft" });
    }
  },

  async deleteBook(id: string): Promise<void> {
    const store = useApp.getState();
    await store.removeBook(id);
  }
};
