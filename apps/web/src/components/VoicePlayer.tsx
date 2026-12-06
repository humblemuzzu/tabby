import { useCallback, useEffect, useRef, useState } from "react";
import {
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { LanguageCode, MultilingualSummary } from "@tabby/shared";
import { requestTts } from "../lib/api";

interface VoicePlayerProps {
  summary: MultilingualSummary;
  language: LanguageCode;
  onLanguageChange: (l: LanguageCode) => void;
}

type PlaybackStatus = "idle" | "loading" | "playing" | "paused" | "ended";
type ActiveProvider = "sarvam" | "browser-speech" | null;

const LANGUAGE_OPTIONS: {
  code: LanguageCode;
  label: string;
  bcp47: string;
  briefTitle: string;
}[] = [
  {
    code: "en",
    label: "English",
    bcp47: "en-IN",
    briefTitle: "60-Second Voice Care Brief",
  },
  {
    code: "hi",
    label: "हिन्दी",
    bcp47: "hi-IN",
    briefTitle: "60-सेकंड वॉइस केयर ब्रीफ",
  },
  {
    code: "gu",
    label: "ગુજરાતી",
    bcp47: "gu-IN",
    briefTitle: "60-સેકન્ડ વૉઇસ કેર બ્રીફ",
  },
];

function selectBestVoice(
  voices: SpeechSynthesisVoice[],
  language: LanguageCode
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const targetTag =
    language === "gu" ? "gu-in" : language === "hi" ? "hi-in" : "en-in";
  const targetPrefix = language;

  const exactMatch = voices.find((v) => v.lang.toLowerCase() === targetTag);
  if (exactMatch) return exactMatch;

  const prefixMatch = voices.find((v) =>
    v.lang.toLowerCase().startsWith(`${targetPrefix}-`)
  );
  if (prefixMatch) return prefixMatch;

  const loosePrefix = voices.find((v) =>
    v.lang.toLowerCase().startsWith(targetPrefix)
  );
  if (loosePrefix) return loosePrefix;

  if (language === "en") {
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? voices[0]
    );
  }

  return null;
}

export function VoicePlayer({
  summary,
  language,
  onLanguageChange,
}: VoicePlayerProps) {
  const [status, setStatus] = useState<PlaybackStatus>("idle");
  const [provider, setProvider] = useState<ActiveProvider>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const requestSeqRef = useRef(0);

  const stopAllPlayback = useCallback(() => {
    requestSeqRef.current += 1;

    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.onplay = null;
      audioRef.current.onpause = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setStatus("idle");
  }, []);

  // Stop playback immediately on language or script change, and clean up on unmount
  useEffect(() => {
    stopAllPlayback();
    setNotice(null);
    return () => {
      stopAllPlayback();
    };
  }, [language, summary.spokenScript60Sec, stopAllPlayback]);

  // Preload browser voices where supported
  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  const playWithBrowserSpeech = useCallback(
    (text: string, lang: LanguageCode, seq: number) => {
      if (seq !== requestSeqRef.current) return;

      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setProvider("browser-speech");
        setStatus("idle");
        setNotice(
          "Voice synthesis is unavailable in this browser — read the full care brief below."
        );
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      const bcp47 =
        lang === "gu" ? "gu-IN" : lang === "hi" ? "hi-IN" : "en-IN";
      utterance.lang = bcp47;
      utterance.rate = 0.94;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const matchedVoice = selectBestVoice(voices, lang);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => {
        if (seq !== requestSeqRef.current) return;
        setProvider("browser-speech");
        setStatus("playing");
        setNotice(null);
      };

      utterance.onend = () => {
        if (seq !== requestSeqRef.current) return;
        utteranceRef.current = null;
        setStatus("ended");
      };

      utterance.onerror = (evt) => {
        if (seq !== requestSeqRef.current) return;
        utteranceRef.current = null;
        if (evt.error === "canceled" || evt.error === "interrupted") {
          setStatus("idle");
          return;
        }
        setStatus("idle");
        setNotice(
          "Could not start device voice for this language — full script is readable below."
        );
      };

      utteranceRef.current = utterance;
      setProvider("browser-speech");
      setStatus("playing");
      window.speechSynthesis.speak(utterance);
    },
    []
  );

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
        const mime = res.mimeType || "audio/wav";
        const audio = new Audio(`data:${mime};base64,${res.audioBase64}`);
        audioRef.current = audio;

        audio.onplay = () => {
          if (seq !== requestSeqRef.current) return;
          setProvider("sarvam");
          setStatus("playing");
        };

        audio.onpause = () => {
          if (seq !== requestSeqRef.current) return;
          if (!audio.ended) {
            setStatus("paused");
          }
        };

        audio.onended = () => {
          if (seq !== requestSeqRef.current) return;
          setStatus("ended");
        };

        audio.onerror = () => {
          if (seq !== requestSeqRef.current) return;
          audioRef.current = null;
          playWithBrowserSpeech(text, language, seq);
        };

        try {
          setProvider("sarvam");
          await audio.play();
          return;
        } catch {
          if (seq !== requestSeqRef.current) return;
          audioRef.current = null;
          playWithBrowserSpeech(text, language, seq);
          return;
        }
      }

      playWithBrowserSpeech(text, language, seq);
    } catch {
      if (seq !== requestSeqRef.current) return;
      playWithBrowserSpeech(text, language, seq);
    }
  }, [language, summary.spokenScript60Sec, stopAllPlayback, playWithBrowserSpeech]);

  const handlePrimaryToggle = () => {
    if (status === "loading") return;

    if (status === "playing") {
      if (audioRef.current) {
        audioRef.current.pause();
        setStatus("paused");
        return;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.pause();
        setStatus("paused");
        return;
      }
    }

    if (status === "paused") {
      if (audioRef.current) {
        audioRef.current.play().catch(() => {
          void startFreshPlayback();
        });
        setStatus("playing");
        return;
      }
      if (
        typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        window.speechSynthesis.paused
      ) {
        window.speechSynthesis.resume();
        setStatus("playing");
        return;
      }
    }

    void startFreshPlayback();
  };

  const handleLanguageSelect = (nextLang: LanguageCode) => {
    if (nextLang === language) return;
    stopAllPlayback();
    onLanguageChange(nextLang);
  };

  const activeLangMeta =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ??
    LANGUAGE_OPTIONS[0];

  const primaryButtonLabel =
    status === "loading"
      ? "Preparing Voice Brief..."
      : status === "playing"
        ? "Pause Voice Care Brief"
        : status === "paused"
          ? "Resume Voice Care Brief"
          : status === "ended"
            ? "Replay 60-Second Voice Care Brief"
            : "Play 60-Second Voice Care Brief";

  return (
    <section className="overflow-hidden rounded-2xl border border-teal-200 bg-white shadow-xs">
      {/* Header Row with Segmented Language Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-teal-50/60 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
            <Volume2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-950 sm:text-lg">
              {activeLangMeta.briefTitle}
            </h2>
            <p className="text-xs text-slate-600">
              Warm spoken health summary for patients &amp; family caregivers
            </p>
          </div>
        </div>

        {/* Segmented Language Control */}
        <div
          role="radiogroup"
          aria-label="Voice brief language"
          className="inline-flex rounded-xl border border-slate-300 bg-white p-1 shadow-xs"
        >
          {LANGUAGE_OPTIONS.map((opt) => {
            const isSelected = opt.code === language;
            return (
              <button
                key={opt.code}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleLanguageSelect(opt.code)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all ${
                  isSelected
                    ? "bg-teal-700 text-white shadow-xs"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls + Audio Visualizer Bar */}
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePrimaryToggle}
              disabled={status === "loading"}
              className="inline-flex items-center gap-2.5 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-teal-800 disabled:cursor-wait disabled:opacity-80 sm:text-base"
            >
              {status === "loading" ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : status === "playing" ? (
                <Pause className="h-5 w-5" />
              ) : status === "ended" ? (
                <RotateCcw className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5 fill-current" />
              )}
              <span>{primaryButtonLabel}</span>
            </button>

            {(status === "playing" || status === "paused") && (
              <button
                type="button"
                onClick={stopAllPlayback}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <VolumeX className="h-4 w-4 text-slate-500" />
                Stop
              </button>
            )}
          </div>

          {/* Right side: Animated Clinical Audio Bars + Provider Badge */}
          <div className="flex items-center gap-3">
            {/* Subtle Clinical Audio Bars */}
            <div
              aria-hidden="true"
              className="flex h-7 items-end gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
            >
              {[0, 1, 2, 3, 4].map((barIdx) => {
                const idleHeights = ["h-1.5", "h-2.5", "h-2", "h-3", "h-1.5"];
                const activeHeights = ["h-2.5", "h-4", "h-3", "h-4", "h-2"];
                return (
                  <span
                    key={barIdx}
                    style={
                      status === "playing"
                        ? {
                            animationDelay: `${barIdx * 110}ms`,
                            animationDuration: "680ms",
                          }
                        : undefined
                    }
                    className={`w-1 rounded-full transition-all ${
                      status === "playing"
                        ? `${activeHeights[barIdx]} animate-bounce bg-teal-600`
                        : `${idleHeights[barIdx]} bg-slate-300`
                    }`}
                  />
                );
              })}
            </div>

            {/* Provider Badge */}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                provider === "sarvam"
                  ? "border-teal-200 bg-teal-50 text-teal-800"
                  : "border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              <Sparkles
                className={`h-3.5 w-3.5 ${
                  provider === "sarvam" ? "text-teal-600" : "text-slate-500"
                }`}
              />
              {provider === "sarvam"
                ? "Sarvam Indic Voice"
                : provider === "browser-speech"
                  ? "Instant Local Voice"
                  : "Sarvam + Local Voice Ready"}
            </span>
          </div>
        </div>

        {notice && (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
            {notice}
          </p>
        )}

        {/* Full Readable Native-Script Transcript */}
        <div className="mt-5 rounded-xl border border-slate-200 bg-[#F7F9FA] p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Spoken Care Transcript ({activeLangMeta.label})</span>
            <span className="tabular-nums">~60 sec brief</span>
          </div>
          <p className="text-[15px] leading-relaxed text-slate-900 sm:text-base sm:leading-7">
            {summary.spokenScript60Sec}
          </p>
        </div>
      </div>
    </section>
  );
}
