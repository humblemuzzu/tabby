import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Pause, Play, RotateCcw } from "lucide-react";
import type { LanguageCode, MultilingualSummary } from "@tabby/shared";
import { requestTts } from "../lib/api";
import { LANGUAGES, cx } from "./ui";

interface VoicePlayerProps {
  summary: MultilingualSummary;
  language: LanguageCode;
  onLanguageChange: (l: LanguageCode) => void;
}

type PlaybackStatus = "idle" | "loading" | "playing" | "paused" | "ended";

const BCP47: Record<LanguageCode, string> = { en: "en-IN", hi: "hi-IN", gu: "gu-IN" };

const TITLES: Record<LanguageCode, string> = {
  en: "Listen to your summary",
  hi: "अपना सारांश सुनें",
  gu: "તમારો સારાંશ સાંભળો",
};

function selectBestVoice(voices: SpeechSynthesisVoice[], language: LanguageCode): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const tag = BCP47[language].toLowerCase();
  return (
    voices.find((v) => v.lang.toLowerCase() === tag) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(`${language}-`)) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(language)) ??
    (language === "en" ? (voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? voices[0]) : null)
  );
}

export function VoicePlayer({ summary, language, onLanguageChange }: VoicePlayerProps) {
  const [status, setStatus] = useState<PlaybackStatus>("idle");
  const [notice, setNotice] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const requestSeqRef = useRef(0);

  const stopAllPlayback = useCallback(() => {
    requestSeqRef.current += 1;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.onplay = null;
      audioRef.current.onpause = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setStatus("idle");
  }, []);

  useEffect(() => {
    stopAllPlayback();
    setNotice(null);
    return stopAllPlayback;
  }, [language, summary.spokenScript60Sec, stopAllPlayback]);

  useEffect(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
  }, []);

  const playWithBrowserSpeech = useCallback((text: string, lang: LanguageCode, seq: number) => {
    if (seq !== requestSeqRef.current) return;
    if (!("speechSynthesis" in window)) {
      setStatus("idle");
      setNotice("This browser can't speak. You can read the summary instead.");
      setShowTranscript(true);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = BCP47[lang];
    utterance.rate = 0.94;
    const voice = selectBestVoice(window.speechSynthesis.getVoices(), lang);
    if (voice) utterance.voice = voice;
    utterance.onstart = () => {
      if (seq === requestSeqRef.current) setStatus("playing");
    };
    utterance.onend = () => {
      if (seq === requestSeqRef.current) setStatus("ended");
    };
    utterance.onerror = (evt) => {
      if (seq !== requestSeqRef.current) return;
      setStatus("idle");
      if (evt.error !== "canceled" && evt.error !== "interrupted") {
        setNotice("No voice for this language on this device. You can read the summary instead.");
        setShowTranscript(true);
      }
    };
    setStatus("playing");
    window.speechSynthesis.speak(utterance);
  }, []);

  const startFreshPlayback = useCallback(async () => {
    const text = summary.spokenScript60Sec?.trim();
    if (!text) return;
    stopAllPlayback();
    const seq = requestSeqRef.current;
    setStatus("loading");
    setNotice(null);
    try {
      const res = await requestTts(text, language);
      if (seq !== requestSeqRef.current) return;
      if (res.provider === "sarvam" && res.audioBase64) {
        const audio = new Audio(`data:${res.mimeType || "audio/wav"};base64,${res.audioBase64}`);
        audioRef.current = audio;
        audio.onplay = () => {
          if (seq === requestSeqRef.current) setStatus("playing");
        };
        audio.onpause = () => {
          if (seq === requestSeqRef.current && !audio.ended) setStatus("paused");
        };
        audio.onended = () => {
          if (seq === requestSeqRef.current) setStatus("ended");
        };
        audio.onerror = () => {
          if (seq !== requestSeqRef.current) return;
          audioRef.current = null;
          playWithBrowserSpeech(text, language, seq);
        };
        try {
          await audio.play();
          return;
        } catch {
          if (seq !== requestSeqRef.current) return;
          audioRef.current = null;
        }
      }
      playWithBrowserSpeech(text, language, seq);
    } catch {
      if (seq === requestSeqRef.current) playWithBrowserSpeech(text, language, seq);
    }
  }, [language, summary.spokenScript60Sec, stopAllPlayback, playWithBrowserSpeech]);

  const handlePrimary = () => {
    if (status === "loading") return;
    if (status === "playing") {
      if (audioRef.current) audioRef.current.pause();
      else window.speechSynthesis.pause();
      setStatus("paused");
      return;
    }
    if (status === "paused") {
      if (audioRef.current) {
        audioRef.current.play().catch(() => void startFreshPlayback());
      } else if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      } else {
        void startFreshPlayback();
        return;
      }
      setStatus("playing");
      return;
    }
    void startFreshPlayback();
  };

  const label =
    status === "loading" ? "Getting ready" : status === "playing" ? "Pause" : status === "paused" ? "Resume" : status === "ended" ? "Play again" : "Play summary";

  return (
    <div className="glass w-full rounded-card p-7 sm:p-8">
      <h3 className="text-[26px] leading-tight font-medium tracking-[-0.01em] text-ink">{TITLES[language]}</h3>
      <p className="mt-2 text-[15px] text-ink-soft">About a minute, in plain words.</p>

      <div role="radiogroup" aria-label="Summary language" className="mt-6 space-y-1">
        {LANGUAGES.map((lang) => {
          const selected = lang.code === language;
          return (
            <button
              key={lang.code}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                if (selected) return;
                stopAllPlayback();
                onLanguageChange(lang.code);
              }}
              className="flex w-full items-center gap-3 py-1.5 text-left text-[17px] text-ink"
            >
              <span
                className={cx(
                  "flex h-5 w-5 items-center justify-center rounded-full border-2",
                  selected ? "border-ink" : "border-ink/30"
                )}
              >
                {selected ? <span className="h-2.5 w-2.5 rounded-full bg-ink" /> : null}
              </span>
              {lang.native}
            </button>
          );
        })}
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={handlePrimary}
          disabled={status === "loading"}
          className="inline-flex h-12 items-center gap-2.5 rounded-full bg-ink px-6 text-[15px] font-medium text-paper hover:bg-black disabled:cursor-wait"
        >
          {status === "loading" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : status === "playing" ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : status === "ended" ? (
            <RotateCcw className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4 fill-current" />
          )}
          {label}
        </button>
        {status === "playing" ? (
          <span aria-hidden="true" className="flex h-6 items-end gap-1">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="animate-waveform h-full w-1 rounded-full bg-ink" style={{ animationDelay: `${i * 120}ms` }} />
            ))}
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          className="text-[15px] text-ink underline underline-offset-2"
          aria-expanded={showTranscript}
        >
          {showTranscript ? "Hide text" : "Read instead"}
        </button>
      </div>

      {notice ? <p className="mt-4 text-sm text-ink">{notice}</p> : null}
      {showTranscript ? (
        <p className="mt-5 max-h-56 overflow-y-auto rounded-field bg-paper/60 p-4 text-[15px] leading-relaxed text-ink">
          {summary.spokenScript60Sec}
        </p>
      ) : null}
    </div>
  );
}
