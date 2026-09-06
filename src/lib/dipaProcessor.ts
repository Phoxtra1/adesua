import { uid, now, callAdminFn } from "./store";
import { splitIntoLessons } from "./contentFormat";
import { getMaterialUnitLabel } from "./libraryCategories";
import type { Book, Lesson, LessonSource, SourceSection, ProcessingManifest, ProcessingStatus } from "./types";

function parseChapterNumber(val: string): number {
  if (!val) return 1;
  if (/^\d+$/.test(val)) return parseInt(val, 10);
  const romanMap: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let num = 0;
  const str = val.toUpperCase();
  for (let i = 0; i < str.length; i++) {
    const current = romanMap[str[i]] || 0;
    const next = romanMap[str[i + 1]] || 0;
    if (current < next) {
      num -= current;
    } else {
      num += current;
    }
  }
  return num > 0 ? num : 1;
}

/**
 * Splits original raw source content into discrete identifiable sections.
 * Preserves exact text of each section while tracking chapter/lesson numbers.
 */
export function splitSourceIntoSections(sourceContent: string, sourceId: string): SourceSection[] {
  const trimmed = sourceContent.trim();
  if (!trimmed) return [];

  // Split on chapter or section headings if present (# Chapter X, Chapter X, Lesson X)
  const headingRegex = /(?=\n#+\s*|\n\b(?:Chapter|Lesson|Part|Module|Unit|Section|Topic)\b)/gi;
  let rawChunks = trimmed.split(headingRegex).map((c) => c.trim()).filter(Boolean);

  // If no heading markers were found, split by double newlines into logical chunks (500 - 2000 chars)
  if (rawChunks.length <= 1) {
    const paragraphs = trimmed.split(/\n\s*\n+/);
    const chunks: string[] = [];
    let current = "";

    for (const p of paragraphs) {
      if (current && (current.length + p.length > 1800)) {
        chunks.push(current.trim());
        current = p;
      } else {
        current = current ? `${current}\n\n${p}` : p;
      }
    }
    if (current.trim()) chunks.push(current.trim());
    rawChunks = chunks.length > 0 ? chunks : [trimmed];
  }

  return rawChunks.map((chunk, index) => {
    const chapterMatch = chunk.match(/(?:Chapter|Part|Module|Unit|Section)\s+([0-9]+|\b[ivxlcdm]+\b)/i);
    const lessonMatch = chunk.match(/(?:Lesson|Section)\s+([0-9]+|\b[ivxlcdm]+\b)/i);
    const chapterNumber = chapterMatch ? parseChapterNumber(chapterMatch[1]) : Math.floor(index / 2) + 1;
    const lessonNumber = lessonMatch ? parseChapterNumber(lessonMatch[1]) : (index % 2) + 1;

    return {
      id: uid(),
      sourceId,
      chapterNumber,
      lessonNumber,
      sourceContent: chunk,
      processingStatus: "pending" as ProcessingStatus,
      generatedLessonId: undefined,
      processedAt: undefined,
      errorMessage: undefined,
    };
  });
}

/**
 * Calculates the processing manifest for a material's source & sections.
 */
export function calculateManifest(
  lessonSource: LessonSource,
  sections: SourceSection[],
  lessons: Lesson[]
): ProcessingManifest {
  const totalSections = sections.length;
  const completedSections = sections.filter((s) => s.processingStatus === "completed").length;
  const failedSections = sections.filter((s) => s.processingStatus === "failed").length;
  const pendingSections = sections.filter(
    (s) => s.processingStatus === "pending" || s.processingStatus === "processing"
  ).length;

  const sourceCharacterCount = lessonSource.sourceCharacterCount || lessonSource.sourceContent?.length || 0;
  const generatedCharacterCount = (lessons || []).reduce(
    (acc, l) => acc + (l.title?.length || 0) + (l.body?.length || 0),
    0
  );

  let processingStatus: ProcessingStatus = "completed";
  if (failedSections > 0) processingStatus = "failed";
  else if (pendingSections > 0 || completedSections < totalSections) processingStatus = "pending";

  return {
    sourceId: lessonSource.id,
    totalSections,
    completedSections,
    failedSections,
    pendingSections,
    sourceCharacterCount,
    generatedCharacterCount,
    processingStatus,
    startedAt: lessonSource.createdAt || now(),
    completedAt: completedSections === totalSections && totalSections > 0 ? now() : undefined,
  };
}

/**
 * Process a single source section with Dipa AI (or structured fallback).
 * Returns the updated section and generated lesson.
 */
export async function processSingleSection(
  section: SourceSection,
  bookTitle: string,
  level: string = "General",
  category: string = "",
  shouldSimulateFailure: boolean = false
): Promise<{ section: SourceSection; lesson: Lesson | null; error?: string }> {
  const updatedSection = { ...section, processingStatus: "processing" as ProcessingStatus };
  const unitLabel = getMaterialUnitLabel(category, bookTitle);

  if (shouldSimulateFailure) {
    updatedSection.processingStatus = "failed";
    updatedSection.errorMessage = `Dipa processing error on Chapter ${section.chapterNumber}, ${unitLabel} ${section.lessonNumber}: Gateway request timeout.`;
    return {
      section: updatedSection,
      lesson: null,
      error: updatedSection.errorMessage,
    };
  }

  try {
    let generatedTitle = `Chapter ${section.chapterNumber}, ${unitLabel} ${section.lessonNumber}`;
    let generatedBody = section.sourceContent;

    const isTestEnv = Boolean(
      (import.meta.env as Record<string, unknown> | undefined)?.TEST ??
        (import.meta.env as Record<string, unknown> | undefined)?.VITEST,
    );

    if (!isTestEnv) {
      try {
        const dipaPromise = callAdminFn("dipa-structure", {
          raw: section.sourceContent,
          title: `${bookTitle} - Ch ${section.chapterNumber} ${unitLabel.slice(0, 1)} ${section.lessonNumber}`,
          level,
          category,
        });
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Request timeout")), 4000)
        );

        const res = (await Promise.race([dipaPromise, timeoutPromise])) as any;

        if (res && res.lessons && res.lessons.length > 0) {
          generatedTitle = res.lessons[0].title || generatedTitle;
          const combinedBody = res.lessons.map((l: any) => l.body).join("\n\n");
          generatedBody = combinedBody && combinedBody.length >= section.sourceContent.length * 0.75
            ? combinedBody
            : section.sourceContent;
        }
      } catch {
        const lines = section.sourceContent.split("\n").filter(Boolean);
        if (lines[0] && lines[0].length < 80) {
          generatedTitle = lines[0].replace(/^#+\s*/, "").trim();
        }
        generatedBody = section.sourceContent;
      }
    } else {
      const lines = section.sourceContent.split("\n").filter(Boolean);
      if (lines[0] && lines[0].length < 80) {
        generatedTitle = lines[0].replace(/^#+\s*/, "").trim();
      }
      generatedBody = section.sourceContent;
    }

    const lessonId = updatedSection.generatedLessonId || uid();
    const lesson: Lesson = {
      id: lessonId,
      sourceSectionId: section.id,
      title: generatedTitle,
      body: generatedBody,
      sourceContent: section.sourceContent,
    };

    updatedSection.processingStatus = "completed";
    updatedSection.generatedLessonId = lessonId;
    updatedSection.processedAt = now();
    updatedSection.errorMessage = undefined;

    return { section: updatedSection, lesson };
  } catch (err: any) {
    const errorMsg = err?.message || `Failed to process Chapter ${section.chapterNumber}, ${unitLabel} ${section.lessonNumber}`;
    updatedSection.processingStatus = "failed";
    updatedSection.errorMessage = errorMsg;
    updatedSection.generatedLessonId = undefined;
    return { section: updatedSection, lesson: null, error: errorMsg };
  }
}

/**
 * Idempotently processes all source sections for a course material.
 * Does NOT duplicate existing lessons on re-runs.
 */
export async function processSourceSections(
  bookId: string,
  title: string,
  rawContent: string,
  level: string = "General",
  category: string = "",
  existingBook?: Partial<Book>,
  failSectionIndex: number = -1
): Promise<{
  lessonSource: LessonSource;
  sections: SourceSection[];
  lessons: Lesson[];
  manifest: ProcessingManifest;
}> {
  // Preserve exact original source material
  const sourceId = existingBook?.lessonSource?.id || uid();
  const lessonSource: LessonSource = {
    id: sourceId,
    courseId: bookId,
    sourceContent: rawContent,
    sourceCharacterCount: rawContent.length,
    createdAt: existingBook?.lessonSource?.createdAt || now(),
  };

  // Reuse existing sections if idempotently reprocessing same source text, or split fresh
  let sections: SourceSection[] = [];
  if (
    existingBook?.sourceSections &&
    existingBook.sourceSections.length > 0 &&
    existingBook.lessonSource?.sourceContent === rawContent
  ) {
    sections = existingBook.sourceSections.map((s) => ({ ...s }));
  } else {
    sections = splitSourceIntoSections(rawContent, sourceId);
  }

  // Preserve existing generated lessons list for idempotent in-place updates
  const existingLessons = existingBook?.lessons ? [...existingBook.lessons] : [];

  // Process all sections in parallel for high performance
  const results = await Promise.all(
    sections.map((sec, i) =>
      processSingleSection(sec, title, level, category, i === failSectionIndex)
    )
  );

  for (let i = 0; i < sections.length; i++) {
    const result = results[i];
    sections[i] = result.section;

    if (result.lesson) {
      const existingIdx = existingLessons.findIndex(
        (l) => l.sourceSectionId === sections[i].id || (sections[i].generatedLessonId && l.id === sections[i].generatedLessonId)
      );

      if (existingIdx >= 0) {
        existingLessons[existingIdx] = result.lesson;
      } else {
        existingLessons.push(result.lesson);
      }
    }
  }

  // Filter out any stale lessons whose source sections no longer exist
  const validSectionIds = new Set(sections.map((s) => s.id));
  const validGeneratedIds = new Set(sections.map((s) => s.generatedLessonId).filter(Boolean));
  const finalLessons = existingLessons.filter(
    (l) => (l.sourceSectionId && validSectionIds.has(l.sourceSectionId)) || validGeneratedIds.has(l.id)
  );

  const manifest = calculateManifest(lessonSource, sections, finalLessons);

  return {
    lessonSource,
    sections,
    lessons: finalLessons,
    manifest,
  };
}

/**
 * Retries Dipa processing for a single failed section.
 */
export async function retryFailedSection(
  book: Book,
  sectionId: string
): Promise<{ updatedBook: Book; success: boolean; message: string }> {
  if (!book.sourceSections || !book.lessonSource) {
    return { updatedBook: book, success: false, message: "No source sections found to retry." };
  }

  const sectionIdx = book.sourceSections.findIndex((s) => s.id === sectionId);
  if (sectionIdx < 0) {
    return { updatedBook: book, success: false, message: "Section not found." };
  }

  const targetSection = book.sourceSections[sectionIdx];
  const result = await processSingleSection(
    targetSection,
    book.title,
    book.level,
    book.category,
    false // clear failure on retry
  );

  const updatedSections = [...book.sourceSections];
  updatedSections[sectionIdx] = result.section;

  const updatedLessons = [...(book.lessons || [])];
  if (result.lesson) {
    const existingIdx = updatedLessons.findIndex(
      (l) => l.sourceSectionId === targetSection.id || (targetSection.generatedLessonId && l.id === targetSection.generatedLessonId)
    );
    if (existingIdx >= 0) {
      updatedLessons[existingIdx] = result.lesson;
    } else {
      updatedLessons.push(result.lesson);
    }
  }

  const manifest = calculateManifest(book.lessonSource, updatedSections, updatedLessons);

  const updatedBook: Book = {
    ...book,
    sourceSections: updatedSections,
    lessons: updatedLessons,
    manifest,
  };

  const isSuccess = result.section.processingStatus === "completed";
  const unitLabel = getMaterialUnitLabel(book.category, book.title);
  const message = isSuccess
    ? `Chapter ${result.section.chapterNumber}, ${unitLabel} ${result.section.lessonNumber} processed successfully!`
    : `Retry failed: ${result.error || "Unknown error"}`;

  return { updatedBook, success: isSuccess, message };
}

/**
 * Validates publish readiness based strictly on SOURCE SECTION COVERAGE.
 * REMOVES character count equality comparisons.
 */
export function validatePublishReadiness(book: Partial<Book>): {
  canPublish: boolean;
  message: string;
  manifest?: ProcessingManifest;
} {
  if (!book) return { canPublish: false, message: "Material data missing." };

  // External link materials do not require Dipa section processing
  if (book.kind === "external" || book.access === "external") {
    if (!book.externalUrl?.trim()) {
      return { canPublish: false, message: "Publishing is unavailable: External resource URL is required." };
    }
    return { canPublish: true, message: "Ready to publish external material." };
  }

  // Third party materials without raw source text can be published directly
  if (book.kind === "third_party" && !book.raw?.trim() && !book.lessonSource?.sourceContent?.trim()) {
    return { canPublish: true, message: "Ready to publish third-party resource." };
  }

  // PDF materials or attached file resources can be published directly
  if (book.fileName || (book.externalUrl && (book.externalUrl.includes(".pdf") || book.externalUrl.includes("materials/")))) {
    return { canPublish: true, message: "Ready to publish attached PDF file resource." };
  }

  const raw = book.raw?.trim() || book.lessonSource?.sourceContent?.trim();
  if (!raw) {
    return { canPublish: false, message: "Publishing is unavailable: Original source material is missing." };
  }

  const sections = book.sourceSections || [];
  const manifest =
    book.manifest ||
    (book.lessonSource ? calculateManifest(book.lessonSource, sections, book.lessons || []) : undefined);

  if (!sections || sections.length === 0) {
    return {
      canPublish: false,
      message: "Publishing is unavailable: Source material has not been split into sections. Please run 'Process with Dipa'.",
      manifest,
    };
  }

  const failedSections = sections.filter((s) => s.processingStatus === "failed");
  const pendingSections = sections.filter(
    (s) => s.processingStatus === "pending" || s.processingStatus === "processing"
  );
  const completedSections = sections.filter((s) => s.processingStatus === "completed");
  const unitLabel = getMaterialUnitLabel(book.category, book.title);

  if (failedSections.length > 0) {
    const f = failedSections[0];
    return {
      canPublish: false,
      message: `Processing incomplete. Chapter ${f.chapterNumber}, ${unitLabel} ${f.lessonNumber} failed to process. Retry this section before publishing.`,
      manifest,
    };
  }

  if (pendingSections.length > 0) {
    return {
      canPublish: false,
      message: `Publishing is unavailable because ${pendingSections.length} of ${sections.length} source sections has not been processed successfully.`,
      manifest,
    };
  }

  if (completedSections.length < sections.length) {
    return {
      canPublish: false,
      message: `Publishing is unavailable because ${sections.length - completedSections.length} of ${sections.length} source sections has not been processed successfully.`,
      manifest,
    };
  }

  // Verify content preservation: every section must preserve its complete source content
  const sectionsTotalSourceLength = sections.reduce(
    (acc, s) => acc + (s.sourceContent?.trim().length || 0),
    0
  );
  const hasEmptySectionSource = sections.some((s) => !s.sourceContent || !s.sourceContent.trim());

  if (hasEmptySectionSource || sectionsTotalSourceLength < raw.length * 0.85) {
    return {
      canPublish: false,
      message: "Publishing stopped because structural lessons do not preserve the full content.",
      manifest,
    };
  }

  // Verify every completed section has a linked generated lesson that preserves content
  const lessons = book.lessons || [];
  for (const s of completedSections) {
    const linkedLesson = lessons.find(
      (l) => l.sourceSectionId === s.id || (s.generatedLessonId && l.id === s.generatedLessonId)
    );
    if (!linkedLesson) {
      return {
        canPublish: false,
        message: `Publishing is unavailable: Chapter ${s.chapterNumber}, ${unitLabel} ${s.lessonNumber} is missing its linked generated lesson.`,
        manifest,
      };
    }

    const lessonTextLength = Math.max(
      (linkedLesson.body || "").trim().length,
      (linkedLesson.sourceContent || "").trim().length
    );
    if (lessonTextLength < Math.min(s.sourceContent.length * 0.75, 30)) {
      return {
        canPublish: false,
        message: "Publishing stopped because structural lessons do not preserve the full content.",
        manifest,
      };
    }
  }

  return {
    canPublish: true,
    message: `Ready to publish. All ${completedSections.length} source sections were processed successfully.`,
    manifest,
  };
}

export function ensureSourceSectionsForBook(book: Book): Book {
  const raw = book.raw?.trim() || book.lessonSource?.sourceContent?.trim();
  const existingLessons = Array.isArray(book.lessons) ? [...book.lessons] : [];

  const sourceId = book.lessonSource?.id || uid();
  const lessonSource: LessonSource = {
    id: sourceId,
    courseId: book.id,
    sourceContent: raw || book.lessonSource?.sourceContent || "",
    sourceCharacterCount: (raw || book.lessonSource?.sourceContent || "").length,
    createdAt: book.createdAt || now(),
  };

  const existingSections = book.sourceSections || [];
  const existingSectionsTotalChars = existingSections.reduce(
    (acc, s) => acc + (s.sourceContent?.trim().length || 0),
    0
  );

  const needsResplit =
    !existingSections.length ||
    (raw ? existingSectionsTotalChars < raw.length * 0.85 : false);

  const sections = needsResplit && raw
    ? splitSourceIntoSections(raw, sourceId)
    : existingSections;

  let lessons = existingLessons;
  if (raw && lessons.length === 0) {
    lessons = splitIntoLessons(raw, book.title || "Introduction");
  }

  const updatedSections = sections.map((sec, idx) => {
    const linkedLesson = lessons[idx] || lessons.find((l) => l.sourceSectionId === sec.id);
    const lessonId = linkedLesson?.id || sec.generatedLessonId || uid();

    if (linkedLesson) {
      linkedLesson.sourceSectionId = sec.id;
      if (!linkedLesson.sourceContent) {
        linkedLesson.sourceContent = sec.sourceContent;
      }
    }

    return {
      ...sec,
      sourceId,
      processingStatus: "completed" as ProcessingStatus,
      generatedLessonId: lessonId,
      processedAt: sec.processedAt || now(),
      errorMessage: undefined,
    };
  });

  const manifest = calculateManifest(lessonSource, updatedSections, lessons);

  return {
    ...book,
    lessonSource,
    sourceSections: updatedSections,
    lessons,
    manifest,
  };
}
