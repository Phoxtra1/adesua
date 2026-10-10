import { create } from "zustand";
import {
  detectVoiceCategory,
  getModeVoiceConfig,
  parseContentIntoChunks,
  hashContent,
  getCachedChunks,
  cacheChunks,
  type VoiceCategory,
  type SpeechChunk,
} from "./dipaVoiceEngine";

export interface ActiveVoiceContent {
  id: string;
  title: string;
  subtitle?: string;
  category?: string;
  text: string;
  mode: VoiceCategory;
  hash: string;
  sourceType: "tts" | "audio_file";
  audioUrl?: string;
  audioFileName?: string;
  duration?: number;
  currentTime?: number;
}

interface DipaVoiceState {
  activeContent: ActiveVoiceContent | null;
  chunks: SpeechChunk[];
  currentIndex: number;
  isPlaying: boolean;
  isPaused: boolean;
  rate: number;
  hasIntroducedSession: boolean;
  audioCurrentTime: number;
  audioDuration: number;

  // Actions
  startListening: (payload: {
    id: string;
    title: string;
    subtitle?: string;
    category?: string;
    text: string;
    mode?: VoiceCategory;
  }) => void;
  playLocalAudioFile: (file: File) => void;
  playAudioUrl: (payload: {
    id: string;
    title: string;
    subtitle?: string;
    category?: string;
    url: string;
  }) => void;
  play: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  seekForward: () => void;
  seekBackward: () => void;
  seekToChunk: (index: number) => void;
  seekAudioToTime: (timeSeconds: number) => void;
  setRate: (rate: number) => void;
  togglePlayPause: () => void;
}

// Global utterance reference & SpeechSynthesis controller
let currentUtterance: SpeechSynthesisUtterance | null = null;
let speechTimeout: ReturnType<typeof setTimeout> | null = null;
const activeUtterances = new Set<SpeechSynthesisUtterance>();

// Global HTMLAudioElement for local machine music & offline audiobooks
let audioElement: HTMLAudioElement | null = null;

function stopAudioElement() {
  if (audioElement) {
    try {
      audioElement.pause();
      audioElement.currentTime = 0;
      audioElement.onended = null;
      audioElement.ontimeupdate = null;
      audioElement.onerror = null;
    } catch {}
    audioElement = null;
  }
}

function stopBrowserSpeech() {
  if (speechTimeout) {
    clearTimeout(speechTimeout);
    speechTimeout = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  activeUtterances.clear();
  currentUtterance = null;
}

let sessionVoice: SpeechSynthesisVoice | null = null;

function applyVoice(utterance: SpeechSynthesisUtterance) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  if (sessionVoice) {
    utterance.voice = sessionVoice;
    return;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return;
  const en = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const male = /\b(male|david|guy|mark|daniel|james|george|ryan|christopher|eric|brian|andrew|alex|fred|thomas|oliver)\b/i;
  const preferredVoice =
    en.find((v) => male.test(v.name) && /natural|neural|online|google/i.test(v.name)) ||
    en.find((v) => male.test(v.name)) ||
    en.find((v) => !/female|zira|jenny|aria|samantha|susan|hazel|karen|moira|tessa|victoria/i.test(v.name)) ||
    en[0] ||
    voices[0];
  if (preferredVoice) {
    // Lock one voice for the whole session so the reader never switches voices mid-reading.
    sessionVoice = preferredVoice;
    utterance.voice = preferredVoice;
    utterance.lang = preferredVoice.lang;
  }
}

/** Waits (up to 1.5s) for the browser's voice list so the very first sentence uses the locked voice. */
function whenVoicesReady(cb: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return cb();
  if (sessionVoice || window.speechSynthesis.getVoices().length > 0) return cb();
  let done = false;
  const finish = () => { if (done) return; done = true; window.speechSynthesis.removeEventListener?.("voiceschanged", finish); cb(); };
  window.speechSynthesis.addEventListener?.("voiceschanged", finish);
  setTimeout(finish, 1500);
}

export const useDipaVoice = create<DipaVoiceState>((set, get) => ({
  activeContent: null,
  chunks: [],
  currentIndex: 0,
  isPlaying: false,
  isPaused: false,
  rate: 1.0,
  hasIntroducedSession: false,
  audioCurrentTime: 0,
  audioDuration: 0,

  startListening: ({ id, title, subtitle, category, text, mode: explicitMode }) => {
    stopBrowserSpeech();
    stopAudioElement();

    if (!text || !text.trim()) return;

    const mode = explicitMode || detectVoiceCategory(category || title, text);
    const contentHash = hashContent(text);

    // Retrieve from cache or parse
    let parsedChunks = getCachedChunks(id, contentHash);
    if (!parsedChunks) {
      parsedChunks = parseContentIntoChunks(text, mode);
      cacheChunks(id, contentHash, parsedChunks, mode);
    }

    const state = get();
    const hasIntro = state.hasIntroducedSession;

    set({
      activeContent: {
        id,
        title,
        subtitle,
        category,
        text,
        mode,
        hash: contentHash,
        sourceType: "tts",
      },
      chunks: parsedChunks,
      currentIndex: 0,
      isPlaying: true,
      isPaused: false,
      audioCurrentTime: 0,
      audioDuration: 0,
    });

    // Start playback sequence (with intro if first time in session)
    speakSequence({
      intro: !hasIntro,
      startIndex: 0,
    });
  },

  playLocalAudioFile: (file: File) => {
    stopBrowserSpeech();
    stopAudioElement();

    if (!file) return;

    const fileUrl = URL.createObjectURL(file);
    const cleanFileName = file.name.replace(/\.[^/.]+$/, "");

    const newAudio = new Audio(fileUrl);
    newAudio.playbackRate = get().rate;
    audioElement = newAudio;

    set({
      activeContent: {
        id: `local_audio_${Date.now()}`,
        title: cleanFileName,
        subtitle: "Local Machine Audio",
        category: "music",
        text: file.name,
        mode: "narrative",
        hash: `local_${file.name}_${file.size}`,
        sourceType: "audio_file",
        audioUrl: fileUrl,
        audioFileName: file.name,
      },
      chunks: [],
      currentIndex: 0,
      isPlaying: true,
      isPaused: false,
      audioCurrentTime: 0,
      audioDuration: 0,
    });

    newAudio.ontimeupdate = () => {
      set({
        audioCurrentTime: newAudio.currentTime || 0,
        audioDuration: newAudio.duration || 0,
      });
    };

    newAudio.onended = () => {
      set({ isPlaying: false, isPaused: false, audioCurrentTime: 0 });
    };

    newAudio.onerror = (e) => {
      console.warn("Local audio playback error:", e);
      set({ isPlaying: false, isPaused: false });
    };

    newAudio.play().catch((err) => {
      console.warn("Failed to play audio file:", err);
      set({ isPlaying: false, isPaused: true });
    });
  },

  playAudioUrl: ({ id, title, subtitle, category, url }) => {
    stopBrowserSpeech();
    stopAudioElement();

    if (!url) return;

    const newAudio = new Audio(url);
    newAudio.playbackRate = get().rate;
    audioElement = newAudio;

    set({
      activeContent: {
        id,
        title,
        subtitle: subtitle || "Offline Audiobook Audio",
        category: category || "audiobook",
        text: title,
        mode: "narrative",
        hash: `url_${id}`,
        sourceType: "audio_file",
        audioUrl: url,
      },
      chunks: [],
      currentIndex: 0,
      isPlaying: true,
      isPaused: false,
      audioCurrentTime: 0,
      audioDuration: 0,
    });

    newAudio.ontimeupdate = () => {
      set({
        audioCurrentTime: newAudio.currentTime || 0,
        audioDuration: newAudio.duration || 0,
      });
    };

    newAudio.onended = () => {
      set({ isPlaying: false, isPaused: false, audioCurrentTime: 0 });
    };

    newAudio.onerror = (e) => {
      console.warn("Audio URL playback error:", e);
      set({ isPlaying: false, isPaused: false });
    };

    newAudio.play().catch((err) => {
      console.warn("Failed to play audio url:", err);
      set({ isPlaying: false, isPaused: true });
    });
  },

  play: () => {
    const { isPaused, activeContent, chunks, currentIndex } = get();
    if (activeContent?.sourceType === "audio_file" && audioElement) {
      audioElement.playbackRate = get().rate;
      audioElement.play().then(() => {
        set({ isPlaying: true, isPaused: false });
      }).catch(console.warn);
      return;
    }

    if (isPaused) {
      get().resume();
      return;
    }
    if (activeContent && chunks.length > 0) {
      set({ isPlaying: true, isPaused: false });
      speakSequence({ intro: false, startIndex: currentIndex });
    }
  },

  pause: () => {
    const { activeContent } = get();
    if (activeContent?.sourceType === "audio_file" && audioElement) {
      audioElement.pause();
      set({ isPlaying: false, isPaused: true });
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.pause();
    }
    if (speechTimeout) {
      clearTimeout(speechTimeout);
      speechTimeout = null;
    }
    set({ isPlaying: false, isPaused: true });
  },

  resume: () => {
    const { activeContent } = get();
    if (activeContent?.sourceType === "audio_file" && audioElement) {
      audioElement.playbackRate = get().rate;
      audioElement.play().then(() => {
        set({ isPlaying: true, isPaused: false });
      }).catch(console.warn);
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        set({ isPlaying: true, isPaused: false });
        return;
      }
    }
    // Fallback if browser cancelled speech during pause
    const { currentIndex } = get();
    set({ isPlaying: true, isPaused: false });
    speakSequence({ intro: false, startIndex: currentIndex });
  },

  stop: () => {
    stopBrowserSpeech();
    stopAudioElement();
    set({
      isPlaying: false,
      isPaused: false,
      currentIndex: 0,
      activeContent: null,
      chunks: [],
      audioCurrentTime: 0,
      audioDuration: 0,
    });
  },

  seekForward: () => {
    const { activeContent, chunks, currentIndex } = get();
    if (activeContent?.sourceType === "audio_file" && audioElement) {
      const targetTime = Math.min(audioElement.duration || 0, audioElement.currentTime + 10);
      audioElement.currentTime = targetTime;
      set({ audioCurrentTime: targetTime });
      return;
    }

    if (chunks.length === 0) return;
    const nextIndex = Math.min(chunks.length - 1, currentIndex + 1);
    get().seekToChunk(nextIndex);
  },

  seekBackward: () => {
    const { activeContent, chunks, currentIndex } = get();
    if (activeContent?.sourceType === "audio_file" && audioElement) {
      const targetTime = Math.max(0, audioElement.currentTime - 10);
      audioElement.currentTime = targetTime;
      set({ audioCurrentTime: targetTime });
      return;
    }

    if (chunks.length === 0) return;
    const prevIndex = Math.max(0, currentIndex - 1);
    get().seekToChunk(prevIndex);
  },

  seekToChunk: (index: number) => {
    const { chunks, isPlaying } = get();
    if (index < 0 || index >= chunks.length) return;

    stopBrowserSpeech();
    set({ currentIndex: index });

    if (isPlaying) {
      speakSequence({ intro: false, startIndex: index });
    }
  },

  seekAudioToTime: (timeSeconds: number) => {
    if (audioElement) {
      audioElement.currentTime = timeSeconds;
      set({ audioCurrentTime: timeSeconds });
    }
  },

  setRate: (rate: number) => {
    set({ rate });
    const { activeContent, isPlaying, currentIndex } = get();
    if (activeContent?.sourceType === "audio_file" && audioElement) {
      audioElement.playbackRate = rate;
      return;
    }

    if (isPlaying) {
      stopBrowserSpeech();
      speakSequence({ intro: false, startIndex: currentIndex });
    }
  },

  togglePlayPause: () => {
    const { isPlaying, isPaused } = get();
    if (isPlaying) {
      get().pause();
    } else if (isPaused) {
      get().resume();
    } else {
      get().play();
    }
  },
}));

/**
 * Orchestrates Web Speech API Utterance Queuing and Sequential Chunk Playback
 */
function speakSequence(opts: { intro: boolean; startIndex: number }) {
  stopBrowserSpeech();
  whenVoicesReady(() => {
    const st = useDipaVoice.getState();
    if (st.isPlaying && !st.isPaused) speakSequenceNow(opts);
  });
}

function speakSequenceNow({ intro, startIndex }: { intro: boolean; startIndex: number }) {

  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    console.warn("Speech Synthesis not available in this browser.");
    return;
  }

  const { activeContent, chunks, rate } = useDipaVoice.getState();
  if (!activeContent || chunks.length === 0) return;

  const config = getModeVoiceConfig(activeContent.mode, rate);

  // If intro is required, play introduction utterance first
  if (intro) {
    useDipaVoice.setState({ hasIntroducedSession: true });

    const introUtterance = new SpeechSynthesisUtterance("Hi, DIPA here. I can read this for you. Let’s begin.");
    introUtterance.rate = config.rate;
    introUtterance.pitch = config.pitch;
    applyVoice(introUtterance);
    activeUtterances.add(introUtterance);

    introUtterance.onend = () => {
      activeUtterances.delete(introUtterance);
      // Async wrapper required by Chromium engine so subsequent speak() calls aren't dropped
      setTimeout(() => {
        const currentState = useDipaVoice.getState();
        if (currentState.isPlaying && !currentState.isPaused) {
          speakChunkAtIndex(startIndex, config);
        }
      }, 100);
    };

    introUtterance.onerror = (e) => {
      activeUtterances.delete(introUtterance);
      console.warn("Intro utterance warning, proceeding to main content:", e);
      setTimeout(() => {
        speakChunkAtIndex(startIndex, config);
      }, 100);
    };

    currentUtterance = introUtterance;
    try {
      window.speechSynthesis.cancel();
    } catch {}
    window.speechSynthesis.speak(introUtterance);
  } else {
    speakChunkAtIndex(startIndex, config);
  }
}

/**
 * Speaks a single SpeechChunk and auto-advances to the next chunk upon completion
 */
function speakChunkAtIndex(index: number, config: ReturnType<typeof getModeVoiceConfig>) {
  const { activeContent, chunks } = useDipaVoice.getState();
  if (!activeContent || index < 0 || index >= chunks.length) {
    // Finished reading entire content!
    useDipaVoice.setState({ isPlaying: false, isPaused: false, currentIndex: 0 });
    return;
  }

  const chunk = chunks[index];
  useDipaVoice.setState({ currentIndex: index, isPlaying: true, isPaused: false });

  const utterance = new SpeechSynthesisUtterance(chunk.text);
  utterance.rate = config.rate;
  utterance.pitch = config.pitch;
  applyVoice(utterance);
  activeUtterances.add(utterance);

  let advanceCalled = false;
  const advanceToNext = () => {
    if (advanceCalled) return;
    advanceCalled = true;
    activeUtterances.delete(utterance);
    if (speechTimeout) {
      clearTimeout(speechTimeout);
      speechTimeout = null;
    }

    const currentState = useDipaVoice.getState();
    if (!currentState.isPlaying || currentState.isPaused) return;

    const pauseTime = chunk.isHeading ? config.pauseMs * 1.4 : chunk.isStanzaBreak ? config.pauseMs * 1.8 : config.pauseMs;

    speechTimeout = setTimeout(() => {
      speakChunkAtIndex(index + 1, config);
    }, Math.max(50, pauseTime));
  };

  utterance.onend = () => {
    advanceToNext();
  };

  utterance.onerror = (e) => {
    console.warn("Speech Synthesis utterance error, skipping to next chunk:", e);
    advanceToNext();
  };

  // Safety fallback for Chromium browser engine bug where onend sometimes fails to fire
  const estimatedTimeMs = Math.max(3000, (chunk.text.length / 10) * 1000 + 3000);
  speechTimeout = setTimeout(() => {
    if (!advanceCalled) {
      console.warn("Fallback timeout triggered for chunk playback");
      advanceToNext();
    }
  }, estimatedTimeMs);

  currentUtterance = utterance;
  try {
    window.speechSynthesis.cancel();
  } catch {}
  window.speechSynthesis.speak(utterance);
}
