import { describe, it, expect, vi, beforeEach } from "vitest";
import { useDipaVoice, DIPA_RADIO_STATIONS } from "../lib/useDipaVoice";

describe("Dipa Player Radio & Multi-Track Playlist Test Suite", () => {
  beforeEach(() => {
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
    useDipaVoice.getState().stop();
  });

  it("exports radio station presets for AMNews Radio and AMN Radio", () => {
    expect(DIPA_RADIO_STATIONS).toHaveLength(2);

    const amnews = DIPA_RADIO_STATIONS.find((s) => s.id === "amnews-radio");
    expect(amnews).toBeDefined();
    expect(amnews?.name).toBe("AMNews Radio");
    expect(amnews?.category).toBe("News & Current Affairs");
    expect(amnews?.streamUrl).toBe("https://stream.zeno.fm/7rpup2cnyrhvv");

    const amn = DIPA_RADIO_STATIONS.find((s) => s.id === "amn-radio");
    expect(amn).toBeDefined();
    expect(amn?.name).toBe("AMN Radio");
    expect(amn?.category).toBe("Entertainment & Music");
    expect(amn?.streamUrl).toBe("https://stream.zeno.fm/eq22f2mwpqzuv");
  });

  it("plays selected radio station via playRadioStation", () => {
    useDipaVoice.getState().playRadioStation("amnews-radio");

    const state = useDipaVoice.getState();
    expect(state.activeContent).not.toBeNull();
    expect(state.activeContent?.id).toBe("amnews-radio");
    expect(state.activeContent?.title).toBe("AMNews Radio");
    expect(state.activeContent?.category).toBe("radio");
    expect(state.isPlaying).toBe(true);
  });

  it("accepts multiple local audio files into playlist for offline playback", () => {
    global.URL.createObjectURL = vi.fn().mockImplementation((file: File) => `blob:http://localhost/${file.name}`);

    const file1 = new File(["bytes1"], "track1.mp3", { type: "audio/mp3" });
    const file2 = new File(["bytes2"], "track2.mp3", { type: "audio/mp3" });
    const file3 = new File(["bytes3"], "track3.mp3", { type: "audio/mp3" });

    useDipaVoice.getState().playLocalAudioFiles([file1, file2, file3]);

    const state = useDipaVoice.getState();
    expect(state.audioPlaylist).toHaveLength(3);
    expect(state.playlistIndex).toBe(0);
    expect(state.activeContent?.title).toBe("track1");
    expect(state.isPlaying).toBe(true);

    // Skip to next track in playlist
    useDipaVoice.getState().seekForward();
    const nextState = useDipaVoice.getState();
    expect(nextState.playlistIndex).toBe(1);
    expect(nextState.activeContent?.title).toBe("track2");

    // Skip back to track 0
    useDipaVoice.getState().seekBackward();
    const prevState = useDipaVoice.getState();
    expect(prevState.playlistIndex).toBe(0);
    expect(prevState.activeContent?.title).toBe("track1");
  });
});
