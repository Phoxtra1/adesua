import { describe, it, expect, vi, beforeEach } from "vitest";
import { RADIO_STATIONS } from "../pages/dashboard/Radio";
import { useDipaVoice } from "../lib/useDipaVoice";

describe("Radio & Dipa Player Integration Test Suite", () => {
  beforeEach(() => {
    const mockAudioInstance = {
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      currentTime: 0,
      duration: 0,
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

  it("exports configured station metadata for AMNews Radio and AMN Radio", () => {
    expect(RADIO_STATIONS).toHaveLength(2);

    const amnews = RADIO_STATIONS.find((s) => s.id === "amnews-radio");
    expect(amnews).toBeDefined();
    expect(amnews?.name).toBe("AMNews Radio");
    expect(amnews?.category).toBe("News & Current Affairs");
    expect(amnews?.streamUrl).toBe("https://stream.zeno.fm/7rpup2cnyrhvv");
    expect(amnews?.embedUrl).toBe("https://zeno.fm/player/amnews-radio");

    const amn = RADIO_STATIONS.find((s) => s.id === "amn-radio");
    expect(amn).toBeDefined();
    expect(amn?.name).toBe("AMN Radio");
    expect(amn?.category).toBe("Entertainment & Music");
    expect(amn?.streamUrl).toBe("https://stream.zeno.fm/eq22f2mwpqzuv");
    expect(amn?.embedUrl).toBe("https://zeno.fm/player/amn-radio-");
  });

  it("dispatches live radio playback to Dipa Player via playAudioUrl", () => {
    const station = RADIO_STATIONS[0];
    useDipaVoice.getState().playAudioUrl({
      id: station.id,
      title: station.name,
      subtitle: `${station.category} • Live Radio`,
      category: "radio",
      url: station.streamUrl,
    });

    const state = useDipaVoice.getState();
    expect(state.activeContent).not.toBeNull();
    expect(state.activeContent?.id).toBe("amnews-radio");
    expect(state.activeContent?.title).toBe("AMNews Radio");
    expect(state.activeContent?.category).toBe("radio");
    expect(state.activeContent?.sourceType).toBe("audio_file");
    expect(state.activeContent?.audioUrl).toBe("https://stream.zeno.fm/7rpup2cnyrhvv");
    expect(state.isPlaying).toBe(true);
  });

  it("stops radio audio stream and resets active content on stop()", () => {
    const station = RADIO_STATIONS[1];
    useDipaVoice.getState().playAudioUrl({
      id: station.id,
      title: station.name,
      subtitle: `${station.category} • Live Radio`,
      category: "radio",
      url: station.streamUrl,
    });

    expect(useDipaVoice.getState().isPlaying).toBe(true);

    useDipaVoice.getState().stop();

    const state = useDipaVoice.getState();
    expect(state.activeContent).toBeNull();
    expect(state.isPlaying).toBe(false);
  });
});
