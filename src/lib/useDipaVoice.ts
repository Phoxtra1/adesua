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

export type RepeatMode = "off" | "all" | "one";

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

export interface RadioStationPreset {
  id: string;
  name: string;
  category: string;
  tagline: string;
  streamUrl: string;
  embedUrl: string;
  logo: string;
  cover: string;
}

export const DIPA_RADIO_STATIONS: RadioStationPreset[] = [
  {
    id: "amnews-radio",
    name: "AMNews Radio",
    category: "News & Current Affairs",
    tagline: "Your trusted source for news and current affairs 📻",
    streamUrl: "https://stream.zeno.fm/7rpup2cnyrhvv",
    embedUrl: "https://zeno.fm/player/amnews-radio",
    logo: "https://www.amnewsworld.com/wp-content/uploads/2025/10/amnews_radio.png",
    cover: "https://www.amnewsworld.com/wp-content/uploads/2025/10/email_sig.png",
  },
  {
    id: "amn-radio",
    name: "AMN Radio",
    category: "Entertainment & Music",
    tagline: "Home of Pure Entertainment, Music, and Lifestyle Vibes 🎶",
    streamUrl: "https://stream.zeno.fm/eq22f2mwpqzuv",
    embedUrl: "https://zeno.fm/player/amn-radio-",
    logo: "https://www.amnewsworld.com/wp-content/uploads/2025/10/amnradio.png",
    cover: "https://www.amnewsworld.com/wp-content/uploads/2025/10/email_sig.png",
  },
];

interface DipaVoiceState {
  activeContent: ActiveVoiceContent | null;
  audioPlaylist: ActiveVoiceContent[];
  playlistIndex: number;
  chunks: SpeechChunk[];
  currentIndex: number;
  isPlaying: boolean;
  isPaused: boolean;
  rate: number;
  repeatMode: RepeatMode;
  isEchoic: boolean;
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
  playLocalAudioFiles: (files: FileList | File[]) => void;
  playAudioUrl: (payload: {
    id: string;
    title: string;
    subtitle?: string;
    category?: string;
    url: string;
  }) => void;
  playRadioStation: (stationId: string) => void;
  playTrackAtIndex: (index: number) => void;
  play: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  seekForward: () => void;
  seekBackward: () => void;
  seekToChunk: (index: number) => void;
  seekAudioToTime: (timeSeconds: number) => void;
  setRate: (rate: number) => void;
  setRepeatMode: (mode: RepeatMode) => void;
  toggleRepeatMode: () => void;
  setEchoic: (enabled: boolean) => void;
  toggleEchoic: () => void;
  togglePlayPause: () => void;
}

// Global utterance reference & SpeechSynthesis controller
let currentUtterance: SpeechSynthesisUtterance | null = null;
let speechTimeout: ReturnType<typeof setTimeout> | null = null;
const activeUtterances = new Set<SpeechSynthesisUtterance>();

// Global HTMLAudioElement for local machine music & offline audiobooks
let audioElement: HTMLAudioElement | null = null;

// Web Audio API Echo / Spatial Resonance Nodes
let audioCtx: AudioContext | null = null;
let audioSourceNode: MediaElementAudioSourceNode | null = null;
let echoDelayNode: DelayNode | null = null;
let echoFeedbackNode: GainNode | null = null;
let echoMixNode: GainNode | null = null;

function setupAudioEchoEffect(element: HTMLAudioElement, enableEcho: boolean) {
  if (typeof window === "undefined") return;
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    if (!audioSourceNode && element) {
      try {
        audioSourceNode = audioCtx.createMediaElementSource(element);
      } catch (err) {
        // Cross-origin live radio streams may restrict Web Audio node capture; fallback to direct element playback
        console.warn("Web Audio source node fallback for stream:", err);
        return;
      }
    }

    if (audioSourceNode) {
      try {
        audioSourceNode.disconnect();
      } catch {}

      if (enableEcho) {
        if (!echoDelayNode) echoDelayNode = audioCtx.createDelay();
        if (!echoFeedbackNode) echoFeedbackNode = audioCtx.createGain();
        if (!echoMixNode) echoMixNode = audioCtx.createGain();

        echoDelayNode.delayTime.value = 0.18; // 180ms subtle echoic delay
        echoFeedbackNode.gain.value = 0.32; // Feedback attenuation
        echoMixNode.gain.value = 0.38; // Echo wet mix level

        audioSourceNode.connect(echoDelayNode);
        echoDelayNode.connect(echoFeedbackNode);
        echoFeedbackNode.connect(echoDelayNode);
        echoDelayNode.connect(echoMixNode);

        audioSourceNode.connect(audioCtx.destination);
        echoMixNode.connect(audioCtx.destination);
      } else {
        audioSourceNode.connect(audioCtx.destination);
      }
    }
  } catch (e) {
    console.warn("Web Audio Echo Effect initialization notice:", e);
  }
}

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
    audioSourceNode = null;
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
  const natural = /\b(natural|neural|online|google|david|guy|mark|daniel|james|samantha|alex|aaron|fred)\b/i;
  const preferredVoice =
    en.find((v) => natural.test(v.name)) ||
    en.find((v) => !/zira|hazel|karen/i.test(v.name)) ||
    en[0] ||
    voices[0];

  if (preferredVoice) {
    sessionVoice = preferredVoice;
    utterance.voice = preferredVoice;
    utterance.lang = preferredVoice.lang;
  }
}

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
  audioPlaylist: [],
  playlistIndex: 0,
  chunks: [],
  currentIndex: 0,
  isPlaying: false,
  isPaused: false,
  rate: 1.0,
  repeatMode: "off",
  isEchoic: true,
  hasIntroducedSession: false,
  audioCurrentTime: 0,
  audioDuration: 0,

  startListening: ({ id, title, subtitle, category, text, mode: explicitMode }) => {
    stopBrowserSpeech();
    stopAudioElement();

    if (!text || !text.trim()) return;

    const mode = explicitMode || detectVoiceCategory(category || title, text);
    const contentHash = hashContent(text);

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
      audioPlaylist: [],
      playlistIndex: 0,
      chunks: parsedChunks,
      currentIndex: 0,
      isPlaying: true,
      isPaused: false,
      audioCurrentTime: 0,
      audioDuration: 0,
    });

    speakSequence({
      intro: !hasIntro,
      startIndex: 0,
    });
  },

  playLocalAudioFile: (file: File) => {
    get().playLocalAudioFiles([file]);
  },

  playLocalAudioFiles: (filesInput: FileList | File[]) => {
    stopBrowserSpeech();
    stopAudioElement();

    const filesArr = Array.from(filesInput).filter(Boolean);
    if (filesArr.length === 0) return;

    const playlist: ActiveVoiceContent[] = filesArr.map((file, idx) => {
      const fileUrl = URL.createObjectURL(file);
      const cleanFileName = file.name.replace(/\.[^/.]+$/, "");
      return {
        id: `local_audio_${Date.now()}_${idx}`,
        title: cleanFileName,
        subtitle: `Local Audio • Track ${idx + 1} of ${filesArr.length}`,
        category: "music",
        text: file.name,
        mode: "narrative",
        hash: `local_${file.name}_${file.size}`,
        sourceType: "audio_file",
        audioUrl: fileUrl,
        audioFileName: file.name,
      };
    });

    set({
      audioPlaylist: playlist,
      playlistIndex: 0,
    });

    playAudioTrackFromPlaylist(0, set, get);
  },

  playAudioUrl: ({ id, title, subtitle, category, url }) => {
    stopBrowserSpeech();
    stopAudioElement();

    if (!url) return;

    const singleTrack: ActiveVoiceContent = {
      id,
      title,
      subtitle: subtitle || "Offline Audiobook Audio",
      category: category || "audiobook",
      text: title,
      mode: "narrative",
      hash: `url_${id}`,
      sourceType: "audio_file",
      audioUrl: url,
    };

    set({
      audioPlaylist: [singleTrack],
      playlistIndex: 0,
    });

    playAudioTrackFromPlaylist(0, set, get);
  },

  playRadioStation: (stationId: string) => {
    const station = DIPA_RADIO_STATIONS.find((s) => s.id === stationId) || DIPA_RADIO_STATIONS[0];
    get().playAudioUrl({
      id: station.id,
      title: station.name,
      subtitle: `${station.category} • Live Radio`,
      category: "radio",
      url: station.streamUrl,
    });
  },

  playTrackAtIndex: (index: number) => {
    const { audioPlaylist } = get();
    if (index >= 0 && index < audioPlaylist.length) {
      playAudioTrackFromPlaylist(index, set, get);
    }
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
      playlistIndex: 0,
      activeContent: null,
      audioPlaylist: [],
      chunks: [],
      audioCurrentTime: 0,
      audioDuration: 0,
    });
  },

  seekForward: () => {
    const { activeContent, chunks, currentIndex, audioPlaylist, playlistIndex } = get();
    if (activeContent?.sourceType === "audio_file") {
      if (audioPlaylist.length > 1 && playlistIndex < audioPlaylist.length - 1) {
        // Skip to next track in playlist
        get().playTrackAtIndex(playlistIndex + 1);
        return;
      }

      if (audioElement) {
        const targetTime = Math.min(audioElement.duration || 0, audioElement.currentTime + 10);
        audioElement.currentTime = targetTime;
        set({ audioCurrentTime: targetTime });
        return;
      }
    }

    if (chunks.length === 0) return;
    const nextIndex = Math.min(chunks.length - 1, currentIndex + 1);
    get().seekToChunk(nextIndex);
  },

  seekBackward: () => {
    const { activeContent, chunks, currentIndex, audioPlaylist, playlistIndex } = get();
    if (activeContent?.sourceType === "audio_file") {
      if (audioPlaylist.length > 1 && playlistIndex > 0) {
        // Skip to previous track in playlist
        get().playTrackAtIndex(playlistIndex - 1);
        return;
      }

      if (audioElement) {
        const targetTime = Math.max(0, audioElement.currentTime - 10);
        audioElement.currentTime = targetTime;
        set({ audioCurrentTime: targetTime });
        return;
      }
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

  setRepeatMode: (mode: RepeatMode) => {
    set({ repeatMode: mode });
  },

  toggleRepeatMode: () => {
    const current = get().repeatMode;
    const next: RepeatMode = current === "off" ? "all" : current === "all" ? "one" : "off";
    set({ repeatMode: next });
  },

  setEchoic: (enabled: boolean) => {
    set({ isEchoic: enabled });
    if (audioElement) {
      setupAudioEchoEffect(audioElement, enabled);
    }
  },

  toggleEchoic: () => {
    const next = !get().isEchoic;
    get().setEchoic(next);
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

function playAudioTrackFromPlaylist(
  index: number,
  set: (state: Partial<DipaVoiceState>) => void,
  get: () => DipaVoiceState
) {
  stopBrowserSpeech();
  stopAudioElement();

  const { audioPlaylist, rate, isEchoic } = get();
  if (!audioPlaylist || audioPlaylist.length === 0 || index < 0 || index >= audioPlaylist.length) return;

  const track = audioPlaylist[index];
  if (!track.audioUrl) return;

  const newAudio = new Audio(track.audioUrl);
  newAudio.playbackRate = rate;
  audioElement = newAudio;

  setupAudioEchoEffect(newAudio, isEchoic);

  set({
    activeContent: track,
    playlistIndex: index,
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
    const { repeatMode, audioPlaylist: currentList, playlistIndex: currIdx } = get();
    if (repeatMode === "one") {
      newAudio.currentTime = 0;
      newAudio.play().catch(console.warn);
    } else if (currIdx < currentList.length - 1) {
      // Advance to next track
      playAudioTrackFromPlaylist(currIdx + 1, set, get);
    } else if (repeatMode === "all" && currentList.length > 0) {
      // Loop back to first track
      playAudioTrackFromPlaylist(0, set, get);
    } else {
      set({ isPlaying: false, isPaused: false, audioCurrentTime: 0 });
    }
  };

  newAudio.onerror = (e) => {
    console.warn("Audio track playback error:", e);
    set({ isPlaying: false, isPaused: false });
  };

  const playPromise = newAudio.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch((err) => {
      console.warn("Failed to play audio track:", err);
      set({ isPlaying: false, isPaused: true });
    });
  }
}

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

  if (intro) {
    useDipaVoice.setState({ hasIntroducedSession: true });

    const introUtterance = new SpeechSynthesisUtterance("Hi, DIPA here. Let’s begin reading.");
    introUtterance.rate = config.rate;
    introUtterance.pitch = config.pitch;
    applyVoice(introUtterance);
    activeUtterances.add(introUtterance);

    introUtterance.onend = () => {
      activeUtterances.delete(introUtterance);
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

function speakChunkAtIndex(index: number, config: ReturnType<typeof getModeVoiceConfig>) {
  const { activeContent, chunks, repeatMode } = useDipaVoice.getState();

  if (!activeContent || chunks.length === 0) {
    useDipaVoice.setState({ isPlaying: false, isPaused: false, currentIndex: 0 });
    return;
  }

  if (index < 0 || index >= chunks.length) {
    if (repeatMode === "one") {
      speakChunkAtIndex(chunks.length - 1, config);
      return;
    } else if (repeatMode === "all") {
      useDipaVoice.setState({ currentIndex: 0 });
      speakChunkAtIndex(0, config);
      return;
    } else {
      useDipaVoice.setState({ isPlaying: false, isPaused: false, currentIndex: 0 });
      return;
    }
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

    if (currentState.repeatMode === "one") {
      speechTimeout = setTimeout(() => {
        speakChunkAtIndex(index, config);
      }, 300);
      return;
    }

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
