import type { Lesson } from "@/lib/types";

/**
 * Content utilities for the reader.
 *
 * Golden rule: the learner-facing content is the product. Nothing here may
 * shorten, summarise or drop text — we only clean formatting noise and split
 * long material into readable lessons.
 */

/** Removes markdown emphasis noise (asterisks/underscores) without touching words. */
export function cleanInline(text: string): string {
  return text
    .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|\s)\*(?!\s)(.+?)\*(?=\s|$|[.,;:!?])/g, "$1$2")
    .replace(/__(.+?)__/g, "$1")
    .replace(/`{1,3}/g, "");
}

const HEADING_RE =
  /^\s*(?:#{1,4}\s*|\*{0,2})(chapter|lesson|module|unit|section|part|topic)(?:\s+(?:([0-9]+)|\b([ivxlcdm]+)\b))?\s*[:.\-–]?\s*(.*)$/i;

const HASH_RE = /^\s*#{1,4}\s+(.+?)\s*#*\s*$/;

/** Clean and fix common misspellings or redundancies in chapter titles. */
export function cleanChapterTitle(rawTitle: string): string {
  if (!rawTitle) return "Chapter";
  let t = rawTitle.trim();

  // Fix misspellings of "Chapter Challenge"
  t = t.replace(/\bchapter\s+c\s+hall?enge\b/i, "Chapter Challenge");
  t = t.replace(/\bchapter\s+c\s+all?enge\b/i, "Chapter Challenge");
  t = t.replace(/\bchapter\s+c\b(?!\s*:\s*\w)/i, "Chapter Challenge");
  t = t.replace(/\bchall?an?g[ee]?\b/i, "Challenge");
  t = t.replace(/\bcomplet?i?t?i?o?n\b/i, "Completion");

  // Fix redundant "Chapter 1: Chapter Introduction" -> "Chapter 1: Introduction"
  t = t.replace(/^(Chapter\s+\d+)\s*:\s*Chapter\s+(.*)$/i, "$1: $2");

  // Capitalize properly
  t = t.replace(/\bchapter\b/gi, "Chapter");
  t = t.replace(/\bchallenge\b/gi, "Challenge");
  t = t.replace(/\bcompletion\b/gi, "Completion");

  return t;
}

function isHeading(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 120) return null;

  const hash = trimmed.match(HASH_RE);
  if (hash) return cleanChapterTitle(cleanInline(hash[1]).trim());

  const m = trimmed.match(HEADING_RE);
  if (m) {
    const keyword = m[1];
    const num = m[2] || m[3];
    const label = [keyword, num].filter(Boolean).join(" ");
    const rest = cleanInline(m[4] || "").replace(/^[:.\-–\s]+/, "").trim();
    const title = rest ? `${capitalise(label)}: ${rest}` : capitalise(label);
    return cleanChapterTitle(title);
  }

  // Bold-only line used as a heading: **Networking Basics**
  const bold = trimmed.match(/^\*\*(.+?)\*\*:?$/);
  if (bold) return cleanChapterTitle(cleanInline(bold[1]).trim());

  return null;
}

function capitalise(s: string) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Chunk size (characters) used when material has no explicit headings. */
const CHUNK_TARGET = 4500;

import { getMaterialUnitLabel } from "./libraryCategories";

/**
 * Splits raw material into lessons/sections while preserving 100% of the text.
 * Prefers author headings; falls back to paragraph-boundary chunking.
 */
export function splitIntoLessons(raw: string, fallbackTitle = "Introduction", category = ""): Lesson[] {
  const text = (raw ?? "").replace(/\r\n/g, "\n").trim();
  if (!text) return [];

  const lines = text.split("\n");
  const sections: Lesson[] = [];
  let currentTitle: string | null = null;
  let buffer: string[] = [];

  const flush = () => {
    const body = buffer.join("\n").trim();
    if (!body && !currentTitle) return;
    sections.push({
      title: currentTitle || fallbackTitle,
      body,
    } as Lesson);
    buffer = [];
  };

  for (const line of lines) {
    const heading = isHeading(line);
    if (heading) {
      flush();
      currentTitle = heading;
      buffer.push(line);
    } else {
      buffer.push(line);
    }
  }
  flush();

  const usable = sections.filter((s) => (s.body || "").trim().length > 0 || s.title);

  if (usable.length > 1) return usable;

  // No headings found — chunk by paragraphs, never cutting mid-paragraph.
  return chunkByParagraph(text, fallbackTitle, category);
}

function chunkByParagraph(text: string, fallbackTitle: string, category = ""): Lesson[] {
  const paragraphs = text.split(/\n{2,}/).filter((p) => p.trim().length);
  if (text.length <= CHUNK_TARGET || paragraphs.length <= 1) {
    return [{ title: fallbackTitle, body: text } as Lesson];
  }

  const out: Lesson[] = [];
  let buf: string[] = [];
  let size = 0;
  const unitLabel = getMaterialUnitLabel(category, fallbackTitle);

  const push = () => {
    if (!buf.length) return;
    const body = buf.join("\n\n");
    out.push({
      title: `${unitLabel} ${out.length + 1}: ${previewTitle(buf[0])}`,
      body,
    } as Lesson);
    buf = [];
    size = 0;
  };

  for (const p of paragraphs) {
    if (size + p.length > CHUNK_TARGET && buf.length) push();
    buf.push(p);
    size += p.length;
  }
  push();

  return out.length ? out : [{ title: fallbackTitle, body: text } as Lesson];
}

function previewTitle(paragraph: string) {
  const clean = cleanInline(paragraph).replace(/\s+/g, " ").trim();
  const match = clean.match(/^[^.!?]+[.!?]/);
  const sentence = match ? match[0] : clean;
  return sentence.length > 64 ? `${sentence.slice(0, 61)}…` : sentence;
}

/** Total characters across lessons — used to verify no content was lost. */
export function lessonsLength(lessons: Lesson[]) {
  return lessons.reduce((n, l) => n + (l.body?.length ?? 0), 0);
}
