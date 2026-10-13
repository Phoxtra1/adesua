import React, { useState } from "react";
import { UserLayout } from "./UserLayout";
import { useDipaVoice } from "@/lib/useDipaVoice";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Radio, Play, Pause, ExternalLink, Globe, Volume2, Sparkles, RefreshCw } from "lucide-react";
import dipaIcon from "@/assets/dipa-icon.png";
import { toast } from "sonner";

export interface RadioStation {
  id: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  streamUrl: string;
  embedUrl: string;
  logo: string;
  cover: string;
}

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: "amnews-radio",
    name: "AMNews Radio",
    category: "News & Current Affairs",
    tagline: "Your trusted source for news and current affairs 📻",
    description:
      "AMNews Radio offers continuous news reporting, live documentaries, expert interviews, and in-depth updates on politics, economics, social issues, and global affairs.",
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
    description:
      "AMN Radio centers on top music hits, lifestyle broadcasts, cultural entertainment, and live interactive shows across genres.",
    streamUrl: "https://stream.zeno.fm/eq22f2mwpqzuv",
    embedUrl: "https://zeno.fm/player/amn-radio-",
    logo: "https://www.amnewsworld.com/wp-content/uploads/2025/10/amnradio.png",
    cover: "https://www.amnewsworld.com/wp-content/uploads/2025/10/email_sig.png",
  },
];

export default function UserRadio() {
  const { activeContent, isPlaying, playAudioUrl, pause, resume, stop } = useDipaVoice();
  const [activeTab, setActiveTab] = useState<string>("stations");
  const [selectedEmbedStation, setSelectedEmbedStation] = useState<RadioStation>(RADIO_STATIONS[0]);

  const handlePlayStation = (station: RadioStation) => {
    if (activeContent?.id === station.id && isPlaying) {
      pause();
      toast.info(`Paused ${station.name}`);
      return;
    }

    if (activeContent?.id === station.id && !isPlaying) {
      resume();
      toast.success(`Resumed ${station.name} on Dipa Player`);
      return;
    }

    playAudioUrl({
      id: station.id,
      title: station.name,
      subtitle: `${station.category} • Live Radio`,
      category: "radio",
      url: station.streamUrl,
    });
    toast.success(`Playing ${station.name} live on Dipa Player 🎙️`);
  };

  return (
    <UserLayout activeKey="radio">
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        {/* Header Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-[#1e1438] to-slate-900 p-6 md:p-8 text-white shadow-xl border border-purple-900/40">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2">
                <Badge className="bg-[#E87A24] text-white hover:bg-[#d46d1c] font-semibold text-xs px-2.5 py-0.5">
                  <Radio className="h-3 w-3 mr-1 animate-pulse" /> Live Broadcast
                </Badge>
                <Badge variant="outline" className="text-purple-200 border-purple-700/60 text-xs">
                  AMN / News Radio Studio
                </Badge>
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight font-serif text-white">
                AMN / News Radio Studio
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Stream live news, current affairs, music, and cultural broadcasts directly through{" "}
                <span className="font-semibold text-amber-300">Dipa Player</span> or view the interactive studio.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <a
                href="https://radio.amnewsworld.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-xs transition-all border border-white/10"
              >
                <Globe className="h-4 w-4 text-sky-400" />
                Visit Radio Portal
                <ExternalLink className="h-3.5 w-3.5 opacity-70" />
              </a>
            </div>
          </div>

          {/* Decorative Background Elements */}
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 -mb-10 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        </div>

        {/* View Selection Tabs */}
        <Tabs defaultValue="stations" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex items-center justify-between border-b pb-3 mb-6">
            <TabsList className="bg-muted p-1 rounded-xl">
              <TabsTrigger value="stations" className="text-xs font-semibold px-4 py-2 rounded-lg">
                <Radio className="h-3.5 w-3.5 mr-1.5" /> Radio Stations
              </TabsTrigger>
              <TabsTrigger value="embed" className="text-xs font-semibold px-4 py-2 rounded-lg">
                <Volume2 className="h-3.5 w-3.5 mr-1.5" /> Interactive Studio View
              </TabsTrigger>
            </TabsList>

            <span className="text-xs text-muted-foreground hidden sm:inline-flex items-center gap-1.5 font-medium">
              <img src={dipaIcon} alt="Dipa Player" className="h-4 w-4 rounded-full" />
              Powered by <strong className="text-foreground font-semibold">Dipa Player</strong>
            </span>
          </div>

          {/* Tab 1: Radio Stations Grid with Direct Dipa Player Controls */}
          <TabsContent value="stations" className="space-y-6 mt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {RADIO_STATIONS.map((station) => {
                const isCurrent = activeContent?.id === station.id;
                const isStationPlaying = isCurrent && isPlaying;

                return (
                  <Card
                    key={station.id}
                    className={`overflow-hidden transition-all duration-300 border hover:shadow-lg ${
                      isCurrent ? "border-[#5B3E96] ring-2 ring-[#5B3E96]/20 bg-purple-50/20 dark:bg-purple-950/10" : "border-border"
                    }`}
                  >
                    <div className="relative h-40 w-full bg-slate-900 overflow-hidden">
                      <img
                        src={station.cover}
                        alt={station.name}
                        className="w-full h-full object-cover opacity-80"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

                      <div className="absolute top-3 left-3">
                        <Badge className="bg-slate-900/80 backdrop-blur-md text-amber-400 border border-amber-500/30 text-[10px] font-semibold px-2 py-0.5">
                          {station.category}
                        </Badge>
                      </div>

                      <div className="absolute bottom-3 left-4 flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-white p-1 shadow-md shrink-0 border border-slate-200 overflow-hidden">
                          <img
                            src={station.logo}
                            alt={station.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div>
                          <h3 className="font-bold text-white text-lg font-serif">{station.name}</h3>
                          <p className="text-xs text-slate-300 truncate max-w-xs">{station.tagline}</p>
                        </div>
                      </div>
                    </div>

                    <CardContent className="p-5 space-y-4">
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {station.description}
                      </p>

                      <div className="pt-2 flex items-center justify-between gap-3 border-t">
                        <Button
                          onClick={() => handlePlayStation(station)}
                          className={`flex-1 text-xs font-bold py-2.5 rounded-xl shadow-md transition-transform active:scale-95 flex items-center justify-center gap-2 ${
                            isStationPlaying
                              ? "bg-amber-600 hover:bg-amber-700 text-white"
                              : "bg-[#5B3E96] hover:bg-[#4a327d] text-white"
                          }`}
                        >
                          {isStationPlaying ? (
                            <>
                              <Pause className="h-4 w-4" /> Pause Dipa Player
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4 fill-white" /> Play on Dipa Player
                            </>
                          )}
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedEmbedStation(station);
                            setActiveTab("embed");
                          }}
                          className="text-xs font-medium rounded-xl border-slate-200 dark:border-slate-800"
                        >
                          Studio View
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Tab 2: Embedded Interactive Studio View */}
          <TabsContent value="embed" className="space-y-6 mt-0">
            <Card className="border border-border overflow-hidden">
              <CardHeader className="bg-muted/40 pb-4 border-b">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-base font-serif font-bold text-foreground flex items-center gap-2">
                      <Radio className="h-4 w-4 text-[#5B3E96]" />
                      AMN Radio Studio & Live Player
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground">
                      Switch between official AMNews Radio and AMN Radio live stream frames or view the complete station portal.
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-2">
                    {RADIO_STATIONS.map((st) => (
                      <Button
                        key={st.id}
                        variant={selectedEmbedStation.id === st.id ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedEmbedStation(st)}
                        className={`text-xs font-bold rounded-xl ${
                          selectedEmbedStation.id === st.id ? "bg-[#5B3E96] text-white" : ""
                        }`}
                      >
                        {st.name}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between bg-slate-900 text-white p-3 rounded-xl">
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedEmbedStation.logo}
                      alt={selectedEmbedStation.name}
                      className="w-8 h-8 rounded-full bg-white p-0.5 object-contain"
                    />
                    <div>
                      <h4 className="text-xs font-bold">{selectedEmbedStation.name}</h4>
                      <p className="text-[10px] text-slate-400">{selectedEmbedStation.category}</p>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => handlePlayStation(selectedEmbedStation)}
                    className="bg-[#E87A24] hover:bg-[#d46d1c] text-white text-xs font-bold rounded-lg px-3"
                  >
                    <Play className="h-3.5 w-3.5 mr-1 fill-white" /> Listen on Dipa Player
                  </Button>
                </div>

                {/* Live Station Iframe Embed */}
                <div className="relative w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex flex-col items-center justify-center min-h-[300px]">
                  <iframe
                    src={selectedEmbedStation.embedUrl}
                    title={`${selectedEmbedStation.name} Live Player`}
                    className="w-full min-h-[280px] sm:min-h-[320px] border-0 rounded-xl"
                    allow="autoplay"
                  />
                </div>

                <div className="pt-2 text-center">
                  <a
                    href="https://radio.amnewsworld.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-[#5B3E96] hover:underline font-medium inline-flex items-center gap-1"
                  >
                    Open full AMN Studio Portal (https://radio.amnewsworld.com/)
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </UserLayout>
  );
}
