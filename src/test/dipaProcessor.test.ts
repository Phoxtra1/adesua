import { describe, it, expect } from "vitest";
import {
  splitSourceIntoSections,
  processSourceSections,
  retryFailedSection,
  validatePublishReadiness,
  calculateManifest,
} from "../lib/dipaProcessor";
import type { Book } from "../lib/types";

describe("Dipa Lesson Processing and Publishing Validation Engine", () => {
  const sampleSourceText = `# Chapter 1: Introduction to Adesua Governance
Welcome to Adesua. This source material contains foundational governance principles for educational leadership across West Africa.
Learners must analyze real-life administrative decisions, inspect candidate files, and enforce constitutional equity.

# Chapter 2: Operational Case Studies and Digital Compliance
Operational integrity requires transparent record keeping and manager-approved financial workflows.
When handling institutional resources, all records must be traceable and audited before execution.

# Chapter 3: Leadership Scenario Decision Making
School leaders face complex scenarios involving team conflict, budget allocation, and community engagement.
Dipa provides intelligent guidance to help students solve real-world problems.`;

  it("Step 1 & 2: Preserves exact original source material and splits into identifiable sections", () => {
    const sourceId = "src_test_123";
    const sections = splitSourceIntoSections(sampleSourceText, sourceId);

    expect(sections.length).toBeGreaterThanOrEqual(3);
    expect(sections[0].chapterNumber).toBe(1);
    expect(sections[0].sourceContent).toContain("Introduction to Adesua Governance");
    expect(sections[0].processingStatus).toBe("pending");
  });

  it("Step 3, 4, 5 & 6: Processes sections, links lessons, and allows publishing when character count is lower than source", async () => {
    const bookId = "book_123";
    const title = "Adesua Leadership Guide";

    // 3. Process with Dipa
    const result = await processSourceSections(
      bookId,
      title,
      sampleSourceText,
      "SHS",
      "Governance"
    );

    // 4. Every section receives a processing status
    expect(result.sections.every((s) => s.processingStatus === "completed")).toBe(true);

    // 5. Every completed section links to exactly one generated lesson
    expect(result.lessons.length).toBe(result.sections.length);
    result.sections.forEach((s) => {
      expect(s.generatedLessonId).toBeDefined();
      const linkedLesson = result.lessons.find((l) => l.sourceSectionId === s.id || l.id === s.generatedLessonId);
      expect(linkedLesson).toBeDefined();
    });

    // 6. Confirm generated character count may be lower than source character count without blocking publishing
    const book: Book = {
      id: bookId,
      title,
      author: "Test Author",
      kind: "adesua",
      category: "Governance",
      level: "SHS",
      description: "Leadership guide",
      raw: sampleSourceText,
      lessons: result.lessons,
      status: "published",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      versions: [],
      access: "free",
      lessonSource: result.lessonSource,
      sourceSections: result.sections,
      manifest: result.manifest,
    };

    const validation = validatePublishReadiness(book);
    expect(validation.canPublish).toBe(true);
    expect(validation.message).toContain("Ready to publish");
    expect(result.manifest.completedSections).toBe(result.sections.length);
  });

  it("Step 7: Blocks publishing if a section fails Dipa processing", async () => {
    const bookId = "book_failed_test";
    const title = "Failed Section Test";

    // Simulate failure on section 0 (index 0)
    const result = await processSourceSections(
      bookId,
      title,
      sampleSourceText,
      "SHS",
      "Governance",
      undefined,
      0 // fail section 0
    );

    expect(result.manifest.failedSections).toBe(1);
    expect(result.sections[0].processingStatus).toBe("failed");

    const book: Book = {
      id: bookId,
      title,
      author: "Test Author",
      kind: "adesua",
      category: "Governance",
      level: "SHS",
      description: "Failed test book",
      raw: sampleSourceText,
      lessons: result.lessons,
      status: "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      versions: [],
      access: "free",
      lessonSource: result.lessonSource,
      sourceSections: result.sections,
      manifest: result.manifest,
    };

    const validation = validatePublishReadiness(book);
    expect(validation.canPublish).toBe(false);
    expect(validation.message).toContain("Processing incomplete");
  });

  it("Step 8, 9 & 10: Retries failed section, reaches 100% coverage, and allows publishing", async () => {
    const bookId = "book_retry_test";
    const title = "Retry Test";

    const result = await processSourceSections(
      bookId,
      title,
      sampleSourceText,
      "SHS",
      "Governance",
      undefined,
      0 // fail section 0 initially
    );

    let book: Book = {
      id: bookId,
      title,
      author: "Test Author",
      kind: "adesua",
      category: "Governance",
      level: "SHS",
      description: "Retry test book",
      raw: sampleSourceText,
      lessons: result.lessons,
      status: "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      versions: [],
      access: "free",
      lessonSource: result.lessonSource,
      sourceSections: result.sections,
      manifest: result.manifest,
    };

    // 8. Retry the failed section
    const failedSectionId = result.sections[0].id;
    const retryRes = await retryFailedSection(book, failedSectionId);

    expect(retryRes.success).toBe(true);
    book = retryRes.updatedBook;

    // 9. Confirm processing reaches 100%
    const validation = validatePublishReadiness(book);
    expect(book.manifest?.failedSections).toBe(0);
    expect(book.manifest?.completedSections).toBe(book.sourceSections?.length);

    // 10. Confirm publishing succeeds
    expect(validation.canPublish).toBe(true);
    expect(validation.message).toContain("All");
  });

  it("Step 11: Process with Dipa is idempotent and does NOT create duplicate lessons", async () => {
    const bookId = "book_idempotent_test";
    const title = "Idempotency Test";

    // First run
    const run1 = await processSourceSections(
      bookId,
      title,
      sampleSourceText,
      "SHS",
      "Governance"
    );

    const initialLessonCount = run1.lessons.length;

    const existingBook: Book = {
      id: bookId,
      title,
      author: "Test Author",
      kind: "adesua",
      category: "Governance",
      level: "SHS",
      description: "Idempotency test book",
      raw: sampleSourceText,
      lessons: run1.lessons,
      status: "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      versions: [],
      access: "free",
      lessonSource: run1.lessonSource,
      sourceSections: run1.sections,
      manifest: run1.manifest,
    };

    // Second run (Re-running "Process with Dipa")
    const run2 = await processSourceSections(
      bookId,
      title,
      sampleSourceText,
      "SHS",
      "Governance",
      existingBook
    );

    // Confirm lesson count did not double (no duplicate lessons created!)
    expect(run2.lessons.length).toBe(initialLessonCount);
  });

  it("Step 12: Blocks publishing when structural lessons do not preserve the full source content", async () => {
    const bookId = "book_truncated_test";
    const title = "Truncated Lesson Test";

    const result = await processSourceSections(
      bookId,
      title,
      sampleSourceText,
      "SHS",
      "Governance"
    );

    // Corrupt one section by truncating its sourceContent
    const corruptedSections = result.sections.map((sec, idx) =>
      idx === 0 ? { ...sec, sourceContent: "Truncated" } : sec
    );

    const truncatedBook: Book = {
      id: bookId,
      title,
      author: "Test Author",
      kind: "adesua",
      category: "Governance",
      level: "SHS",
      description: "Truncated test book",
      raw: sampleSourceText,
      lessons: result.lessons,
      status: "published",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      versions: [],
      access: "free",
      lessonSource: result.lessonSource,
      sourceSections: corruptedSections,
      manifest: result.manifest,
    };

    const validation = validatePublishReadiness(truncatedBook);
    expect(validation.canPublish).toBe(false);
    expect(validation.message).toBe("Publishing stopped because structural lessons do not preserve the full content.");
  });
});
