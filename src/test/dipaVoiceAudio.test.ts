import { describe, it, expect, vi, beforeEach } from "vitest";
import { useDipaVoice } from "../lib/useDipaVoice";
import { parseContentIntoChunks, cleanTextForSpeech } from "../lib/dipaVoiceEngine";

describe("Dipa Voice Engine & Machine Audio Fetch", () => {
  beforeEach(() => {
    useDipaVoice.getState().stop();
  });

  it("initializes with null activeContent and default state", () => {
    const state = useDipaVoice.getState();
    expect(state.activeContent).toBeNull();
    expect(state.isPlaying).toBe(false);
    expect(state.isPaused).toBe(false);
    expect(state.rate).toBe(1.0);
    expect(state.repeatMode).toBe("off");
    expect(state.isEchoic).toBe(true);
  });

  it("plays local audio file fetched from machine", () => {
    const dummyFile = new File(["dummy audio bytes"], "my_song.mp3", { type: "audio/mp3" });

    // Mock URL.createObjectURL and Audio
    global.URL.createObjectURL = vi.fn().mockReturnValue("blob:http://localhost/dummy-uuid");
    const mockAudioInstance = {
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      currentTime: 0,
      duration: 180,
      playbackRate: 1.0,
      ontimeupdate: null,
      onended: null,
      onerror: null,
    };
    vi.stubGlobal(
      "Audio",
      vi.fn().mockImplementation(function () {
        return mockAudioInstance;
      })
    );

    useDipaVoice.getState().playLocalAudioFile(dummyFile);

    const state = useDipaVoice.getState();
    expect(state.activeContent).not.toBeNull();
    expect(state.activeContent?.sourceType).toBe("audio_file");
    expect(state.activeContent?.title).toBe("my_song");
    expect(state.activeContent?.audioFileName).toBe("my_song.mp3");
    expect(state.isPlaying).toBe(true);
    expect(mockAudioInstance.play).toHaveBeenCalled();
  });

  it("handles audio URL playback for offline audiobooks", () => {
    const mockAudioInstance = {
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      currentTime: 0,
      duration: 300,
      playbackRate: 1.0,
      ontimeupdate: null,
      onended: null,
      onerror: null,
    };
    vi.stubGlobal(
      "Audio",
      vi.fn().mockImplementation(function () {
        return mockAudioInstance;
      })
    );

    useDipaVoice.getState().playAudioUrl({
      id: "audiobook_101",
      title: "The African Brain Audiobook",
      subtitle: "Chapter 1",
      category: "audiobook",
      url: "https://example.com/audiobook.mp3",
    });

    const state = useDipaVoice.getState();
    expect(state.activeContent?.id).toBe("audiobook_101");
    expect(state.activeContent?.sourceType).toBe("audio_file");
    expect(state.activeContent?.audioUrl).toBe("https://example.com/audiobook.mp3");
    expect(state.isPlaying).toBe(true);
  });

  it("supports rate adjustments on active audio files", () => {
    const dummyFile = new File(["dummy audio"], "beat.wav", { type: "audio/wav" });
    const mockAudioInstance = {
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      currentTime: 0,
      duration: 120,
      playbackRate: 1.0,
    };
    vi.stubGlobal(
      "Audio",
      vi.fn().mockImplementation(function () {
        return mockAudioInstance;
      })
    );

    useDipaVoice.getState().playLocalAudioFile(dummyFile);
    useDipaVoice.getState().setRate(1.5);

    expect(useDipaVoice.getState().rate).toBe(1.5);
    expect(mockAudioInstance.playbackRate).toBe(1.5);
  });

  it("supports repeat mode toggles and echoic sound toggle", () => {
    expect(useDipaVoice.getState().repeatMode).toBe("off");
    useDipaVoice.getState().toggleRepeatMode();
    expect(useDipaVoice.getState().repeatMode).toBe("all");
    useDipaVoice.getState().toggleRepeatMode();
    expect(useDipaVoice.getState().repeatMode).toBe("one");
    useDipaVoice.getState().toggleRepeatMode();
    expect(useDipaVoice.getState().repeatMode).toBe("off");

    expect(useDipaVoice.getState().isEchoic).toBe(true);
    useDipaVoice.getState().toggleEchoic();
    expect(useDipaVoice.getState().isEchoic).toBe(false);
  });

  it("stops and resets audio session when stop() is called", () => {
    const dummyFile = new File(["dummy audio"], "track.mp3", { type: "audio/mp3" });
    const mockAudioInstance = {
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      currentTime: 10,
      duration: 120,
    };
    vi.stubGlobal(
      "Audio",
      vi.fn().mockImplementation(function () {
        return mockAudioInstance;
      })
    );

    useDipaVoice.getState().playLocalAudioFile(dummyFile);
    useDipaVoice.getState().stop();

    const state = useDipaVoice.getState();
    expect(state.activeContent).toBeNull();
    expect(state.isPlaying).toBe(false);
    expect(state.audioCurrentTime).toBe(0);
    expect(mockAudioInstance.pause).toHaveBeenCalled();
  });
});
