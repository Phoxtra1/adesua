/**
 * Dipa Voice Synthesis Engine
 * Provides content-aware text processing, mode classification, session intro,
 * Web Speech API orchestration, and audio chunking with cache management.
 */

export type VoiceCategory = "educational" | "narrative" | "poetry" | "career";

export interface SpeechChunk {
  id: number;
  text: string;
  isHeading: boolean;
  isDialogue: boolean;
  isStanzaBreak: boolean;
  estimatedDurationMs: number;
}

export interface VoiceConfig {
  mode: VoiceCategory;
  rate: number;
  pitch: number;
  pauseMs: number;
}

/**
 * Automatically classifies content into one of the 4 Dipa Voice Modes
 */
export function detectVoiceCategory(categoryOrTitle: string = "", text: string = ""): VoiceCategory {
  const combined = (categoryOrTitle + " " + text.slice(0, 500)).toLowerCase();

  // Poetry Detection
  if (
    combined.includes("poem") ||
    combined.includes("poetry") ||
    combined.includes("stanza") ||
    combined.includes("rhyme") ||
    combined.includes("verse")
  ) {
    return "poetry";
  }

  // Narrative / Fiction / Drama Detection
  if (
    combined.includes("novel") ||
    combined.includes("story") ||
    combined.includes("drama") ||
    combined.includes("fiction") ||
    combined.includes("literature") ||
    combined.includes("play") ||
    combined.includes("act 1") ||
    combined.includes("scene 1")
  ) {
    return "narrative";
  }

  // Career Guidance Detection
  if (
    combined.includes("career") ||
    combined.includes("pathway") ||
    combined.includes("income") ||
    combined.includes("opportunity") ||
    combined.includes("jurisdiction") ||
    combined.includes("apprenticeship")
  ) {
    return "career";
  }

  // Default: Educational and Practical (ICT, Law, Ethics, Leadership, Science, etc.)
  return "educational";
}

/**
 * Calculates audio parameters per mode
 */
export function getModeVoiceConfig(mode: VoiceCategory, customRate: number = 1.0): VoiceConfig {
  switch (mode) {
    case "educational":
      return {
        mode,
        rate: Math.max(0.7, Math.min(2.0, 0.92 * customRate)),
        pitch: 1.0,
        pauseMs: 400,
      };
    case "narrative":
      return {
        mode,
        rate: Math.max(0.7, Math.min(2.0, 1.02 * customRate)),
        pitch: 1.04,
        pauseMs: 300,
      };
    case "poetry":
      return {
        mode,
        rate: Math.max(0.7, Math.min(2.0, 0.84 * customRate)),
        pitch: 0.98,
        pauseMs: 500,
      };
    case "career":
      return {
        mode,
        rate: Math.max(0.7, Math.min(2.0, 0.96 * customRate)),
        pitch: 1.0,
        pauseMs: 350,
      };
  }
}

/**
 * Splits raw content into speech-optimized chunks based on Voice Mode
 */
export function parseContentIntoChunks(rawText: string, mode: VoiceCategory): SpeechChunk[] {
  if (!rawText || !rawText.trim()) return [];

  // Strip markdown image links / heavy formatting tags but preserve structure
  const clean = rawText
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/```[\s\S]*?```/g, "Code block omitted for listening clarity.")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*+/g, "");

  const lines = clean.split("\n");
  const chunks: SpeechChunk[] = [];
  let chunkId = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      if (mode === "poetry" && chunks.length > 0) {
        chunks[chunks.length - 1].isStanzaBreak = true;
      }
      continue;
    }

    const isHeading = /^#{1,4}\s+|^(Chapter|Lesson|Section|Module|Part|Overview|Requirements|Opportunities|Benefits|Risks)\b/i.test(line);

    if (mode === "poetry") {
      // Respect line breaks in poetry explicitly
      const cleanLine = line.replace(/^#+\s*/, "");
      chunks.push({
        id: chunkId++,
        text: cleanLine,
        isHeading,
        isDialogue: false,
        isStanzaBreak: false,
        estimatedDurationMs: Math.max(1200, cleanLine.length * 70),
      });
      continue;
    }

    // Split paragraphs into sentences for fine-grained seeking and synchronization
    const sentenceRegex = /[^.!?]+[.!?]+["']?|[^.!?]+$/g;
    const matches = line.match(sentenceRegex) || [line];

    for (const match of matches) {
      const sentence = match.trim();
      if (!sentence) continue;

      const isDialogue = /^["“'].*["”']$/.test(sentence) || (sentence.includes(":") && mode === "narrative");

      chunks.push({
        id: chunkId++,
        text: sentence,
        isHeading,
        isDialogue,
        isStanzaBreak: false,
        estimatedDurationMs: Math.max(1500, sentence.length * 60),
      });
    }
  }

  return chunks;
}

/**
 * Simple hash helper to determine if content audio needs cache invalidation
 */
export function hashContent(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `dipa_voice_${Math.abs(hash).toString(36)}`;
}

/**
 * Audio Cache in LocalStorage / Memory to avoid re-calculating or re-processing identical content
 */
const MEMORY_AUDIO_CACHE = new Map<string, { chunks: SpeechChunk[]; mode: VoiceCategory; timestamp: number }>();

export function getCachedChunks(contentId: string, contentHash: string): SpeechChunk[] | null {
  const key = `${contentId}_${contentHash}`;
  const hit = MEMORY_AUDIO_CACHE.get(key);
  if (hit) return hit.chunks;

  try {
    const raw = localStorage.getItem(`dipa_cache_${key}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      MEMORY_AUDIO_CACHE.set(key, parsed);
      return parsed.chunks;
    }
  } catch (e) {
    // Ignore storage issues
  }
  return null;
}

export function cacheChunks(contentId: string, contentHash: string, chunks: SpeechChunk[], mode: VoiceCategory): void {
  const key = `${contentId}_${contentHash}`;
  const payload = { chunks, mode, timestamp: Date.now() };
  MEMORY_AUDIO_CACHE.set(key, payload);

  try {
    localStorage.setItem(`dipa_cache_${key}`, JSON.stringify(payload));
  } catch (e) {
    // LocalStorage quota fallback
  }
}
