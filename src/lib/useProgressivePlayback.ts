import { useEffect, useState } from "react";
import { usePracticalNarration } from "./usePracticalNarration";

/** One stage clock: speech completion when audible, reading time otherwise. */
export function useProgressivePlayback(stages: Array<{ title: string; explanation: string }>, identity: string) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [audio, setAudio] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [complete, setComplete] = useState(false);
  const voice = usePracticalNarration();
  const speak = voice.speak;
  const stop = voice.stop;
  const stage = stages[index];
  useEffect(() => { setIndex(0); setPlaying(false); setComplete(false); stop(); }, [identity, stop]);
  useEffect(() => {
    if (!stage || !playing) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const advance = () => {
      if (cancelled) return;
      timer = setTimeout(() => {
        if (index < stages.length - 1) setIndex(index + 1);
        else { setPlaying(false); setComplete(true); }
      }, 700 / speed);
    };
    if (audio) speak(`${stage.title}. ${stage.explanation}`, { rate: speed, onEnd: advance, onError: advance });
    else timer = setTimeout(advance, Math.max(2500, stage.explanation.split(/\s+/).length * 400) / speed);
    return () => { cancelled = true; if (timer) clearTimeout(timer); stop(); };
  }, [index, playing, audio, speed, stage?.title, stage?.explanation, stages.length, speak, stop]);
  const moveTo = (next: number) => { stop(); setPlaying(false); setComplete(false); setIndex(Math.max(0, Math.min(stages.length - 1, next))); };
  const restart = () => { moveTo(0); setPlaying(true); };
  return { index, setIndex, playing, setPlaying, audio, setAudio, speed, setSpeed, complete, setComplete, stage, moveTo, restart, stop: () => { setPlaying(false); stop(); } };
}