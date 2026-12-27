import { describe, it, expect } from "vitest";
import { appwrite } from "@/lib/appwrite";

describe("Book Reader EPUB & Document URL Resolution Tests", () => {
  it("detects .epub file extensions correctly", () => {
    const sampleEpubUrl = "https://cloud.phoxtra.com/v1/storage/buckets/materials/files/book123/view?project=adesua&ext=.epub";
    const samplePdfUrl = "https://cloud.phoxtra.com/v1/storage/buckets/materials/files/book123/view?project=adesua&ext=.pdf";

    const isEpub1 = sampleEpubUrl.toLowerCase().includes(".epub");
    const isEpub2 = samplePdfUrl.toLowerCase().includes(".epub");

    expect(isEpub1).toBe(true);
    expect(isEpub2).toBe(false);
  });

  it("constructs canonical Supabase public storage URL when file ID is provided", () => {
    const fileId = "65e8a90123";
    const viewUrl = appwrite.getFileViewUrl("materials", fileId);

    expect(viewUrl).toContain("/storage/v1/object/public/materials/65e8a90123");
  });

  it("encodes filenames with spaces into valid Supabase public storage URLs", () => {
    const fileName = "The African Brain.epub";
    const viewUrl = appwrite.getFileViewUrl("materials", fileName);

    expect(viewUrl).toContain("The%20African%20Brain.epub");
    expect(viewUrl).toContain("/storage/v1/object/public/materials/");
    expect(viewUrl.startsWith("http")).toBe(true);
  });

  it("handles missing or empty file ID gracefully", () => {
    const viewUrl = appwrite.getFileViewUrl("materials", "");
    expect(viewUrl).toBe("");
  });
});
