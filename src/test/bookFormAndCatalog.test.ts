import { describe, it, expect } from "vitest";
import { resolveCategory } from "@/lib/libraryCategories";
import { useApp } from "@/lib/store";
import type { Book } from "@/lib/types";

describe("Book Form & Learner Catalog Integration Tests", () => {
  it("resolves book categories correctly across standard and custom names", () => {
    const generalBook: Pick<Book, "category" | "kind" | "subjectTag"> = {
      category: "General Book",
      kind: "third_party",
    };
    expect(resolveCategory(generalBook)).toBe("general");

    const novelBook: Pick<Book, "category" | "kind" | "subjectTag"> = {
      category: "Novels",
      kind: "third_party",
    };
    expect(resolveCategory(novelBook)).toBe("novels");

    const externalBook: Pick<Book, "category" | "kind" | "subjectTag"> = {
      category: "External Book",
      kind: "external",
    };
    expect(resolveCategory(externalBook)).toBe("external");

    const ictBook: Pick<Book, "category" | "kind" | "subjectTag"> = {
      category: "ICT",
      kind: "adesua",
    };
    expect(resolveCategory(ictBook)).toBe("ict");
  });

  it("constructs book payload with clean fileName and externalUrl on publish", async () => {
    const originalFileUrl = "https://cloud.phoxtra.com/v1/storage/buckets/materials/files/doc123/view?project=adesua&name=The%2048%20Laws%20of%20Power.pdf";
    const cleanFileName = "The 48 Laws of Power.pdf";

    const bookPayload: Book = {
      id: "test_book_48laws",
      title: "The 48 Laws of Power",
      author: "Robert Greene",
      category: "General Book",
      description: "Amoral, cunning, ruthless, and instructive book.",
      cover: "https://cloud.phoxtra.com/v1/storage/buckets/covers/files/cover123/view?project=adesua",
      fileName: cleanFileName,
      externalUrl: originalFileUrl,
      kind: "third_party",
      level: "General",
      status: "published",
      price: 0,
      access: "one_time",
      lessons: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      versions: [{ at: new Date().toISOString(), note: "initial publication" }],
    };

    await useApp.getState().saveBook(bookPayload);

    const savedInStore = useApp.getState().books.find((b) => b.id === "test_book_48laws");
    expect(savedInStore).toBeDefined();
    expect(savedInStore?.title).toBe("The 48 Laws of Power");
    expect(savedInStore?.fileName).toBe("The 48 Laws of Power.pdf");
    expect(savedInStore?.externalUrl).toBe(originalFileUrl);
    expect(savedInStore?.status).toBe("published");
    expect(savedInStore?.category).toBe("General Book");

    // Clean up test book
    await useApp.getState().removeBook("test_book_48laws");
  });
});
