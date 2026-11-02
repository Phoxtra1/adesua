import { useState, useEffect, useRef, useCallback } from "react";

export interface NarrationOptions {
  rate?: number; // 0.75, 1.0, 1.25, 1.5
  pitch?: number;
  onEnd?: () => void;
  onError?: (err: any) => void;
}

export interface PracticalNarrationController {
  speak: (text: string, options?: NarrationOptions) => void;
  stop: () => void;
  pause: () => void;
  resume: () => void;
  replay: () => void;
  isSpeaking: boolean;
  isPaused: boolean;
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
  toggleMute: () => void;
  rate: number;
  setRate: (rate: number) => void;
  currentCaption: string;
  hasSpeechSupport: boolean;
}

/**
 * Shared Speech Narration and Captioning Hook for Practical Studio and Formula System.
 * Synchronizes progressive operations and visual stages with audio explanations.
 * Safe for browser execution and graceful in headless / testing environments.
 */
export function usePracticalNarration(): PracticalNarrationController {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [rate, setRateState] = useState(1.0);
  const [currentCaption, setCurrentCaption] = useState("");
  const lastSpokenTextRef = useRef<string>("");
  const onEndCallbackRef = useRef<(() => void) | undefined>(undefined);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestRef = useRef(0);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

  const hasSpeechSupport =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined";

  const stop = useCallback(() => {
    requestRef.current += 1;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    onEndCallbackRef.current = undefined;
    if (hasSpeechSupport) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        // Safe catch for browsers
      }
    }
    setIsSpeaking(false);
    setIsPaused(false);
  }, [hasSpeechSupport]);

  const speak = useCallback(
    (text: string, options?: NarrationOptions) => {
      stop();
      const request = requestRef.current;
      const cleanText = (text || "").trim();
      setCurrentCaption(cleanText);
      lastSpokenTextRef.current = cleanText;
      onEndCallbackRef.current = options?.onEnd;

      if (!cleanText) {
        stop();
        return;
      }

      if (isMuted || !hasSpeechSupport) {
        // If muted or in test environment without Web Speech, simulate completion after duration so progressive autoplay can advance if desired
        setIsSpeaking(false);
        setIsPaused(false);
        if (options?.onEnd) {
          timerRef.current = setTimeout(() => {
            if (request === requestRef.current) options.onEnd?.();
          }, Math.max(2000, cleanText.split(/\s+/).length * 400) / (options.rate ?? rate));
        }
        return;
      }

      try {
        window.speechSynthesis.cancel();

        const utterance = new window.SpeechSynthesisUtterance(cleanText);
        utterance.rate = options?.rate ?? rate;
        utterance.pitch = options?.pitch ?? 1.0;
        utterance.lang = "en-US";

        // Try to select an English voice
        const voices = window.speechSynthesis.getVoices?.() || [];
        const preferredVoice = voiceRef.current ||
          voices.find((v) => v.lang.startsWith("en") && /David|Daniel|James|George|Guy|Male/i.test(v.name) && !/female/i.test(v.name)) ||
          voices.find((v) => v.lang.startsWith("en")) ||
          voices[0];

        if (preferredVoice) {
          voiceRef.current = preferredVoice;
          utterance.voice = preferredVoice;
        }

        utterance.onstart = () => {
          setIsSpeaking(true);
          setIsPaused(false);
        };

        utterance.onend = () => {
          if (request !== requestRef.current) return;
          setIsSpeaking(false);
          setIsPaused(false);
          onEndCallbackRef.current?.();
        };

        utterance.onerror = (e) => {
          if (request !== requestRef.current) return;
          setIsSpeaking(false);
          setIsPaused(false);
          options?.onError?.(e);
        };

        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn("[PracticalNarration] Speech synthesis error:", err);
        setIsSpeaking(false);
        setIsPaused(false);
        options?.onEnd?.();
      }
    },
    [hasSpeechSupport, isMuted, rate, stop]
  );

  const pause = useCallback(() => {
    if (hasSpeechSupport && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      try {
        window.speechSynthesis.pause();
        setIsPaused(true);
        setIsSpeaking(false);
      } catch (e) {}
    }
  }, [hasSpeechSupport]);

  const resume = useCallback(() => {
    if (hasSpeechSupport && window.speechSynthesis.paused) {
      try {
        window.speechSynthesis.resume();
        setIsPaused(false);
        setIsSpeaking(true);
      } catch (e) {}
    } else if (lastSpokenTextRef.current) {
      speak(lastSpokenTextRef.current);
    }
  }, [hasSpeechSupport, speak]);

  const replay = useCallback(() => {
    if (lastSpokenTextRef.current) {
      speak(lastSpokenTextRef.current);
    }
  }, [speak]);

  const setRate = useCallback(
    (newRate: number) => {
      setRateState(newRate);
      if (isSpeaking && lastSpokenTextRef.current) {
        speak(lastSpokenTextRef.current, { rate: newRate });
      }
    },
    [isSpeaking, speak]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        stop();
      }
      return next;
    });
  }, [stop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      requestRef.current += 1;
      if (timerRef.current) clearTimeout(timerRef.current);
      if (hasSpeechSupport) {
        try {
          window.speechSynthesis.cancel();
        } catch (e) {}
      }
    };
  }, [hasSpeechSupport]);

  return {
    speak,
    stop,
    pause,
    resume,
    replay,
    isSpeaking,
    isPaused,
    isMuted,
    setIsMuted,
    toggleMute,
    rate,
    setRate,
    currentCaption,
    hasSpeechSupport,
  };
}
