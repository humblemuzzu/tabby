// ============================================================================
// TABBY — Sarvam AI Bulbul Multilingual TTS (en-IN / hi-IN / gu-IN)
// Synthesizes natural Indian-language patient voice briefings via Sarvam AI
// when SARVAM_API_KEY is configured, and falls back seamlessly to the browser
// Web Speech API when unconfigured or on transient network errors.
// ============================================================================

import type { LanguageCode, TtsResponse } from "@tabby/shared";

const SARVAM_TTS_ENDPOINT = "https://api.sarvam.ai/text-to-speech";
const REQUEST_TIMEOUT_MS = 12_000;
const MAX_SARVAM_TEXT_CHARS = 1_450;

const LANG_CODE_MAP: Record<LanguageCode, string> = {
  en: "en-IN",
  hi: "hi-IN",
  gu: "gu-IN",
};

interface SarvamTtsApiResponse {
  audios?: string[];
}

function clipForTts(text: string): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= MAX_SARVAM_TEXT_CHARS) {
    return normalized;
  }
  const sliced = normalized.slice(0, MAX_SARVAM_TEXT_CHARS);
  const lastPeriod = Math.max(
    sliced.lastIndexOf("."),
    sliced.lastIndexOf("।"),
    sliced.lastIndexOf("!"),
    sliced.lastIndexOf("?")
  );
  if (lastPeriod > MAX_SARVAM_TEXT_CHARS * 0.6) {
    return sliced.slice(0, lastPeriod + 1).trim();
  }
  return sliced.trim();
}

/**
 * Synthesizes speech using Sarvam AI Bulbul TTS (`en-IN`, `hi-IN`, `gu-IN`, pace 0.94).
 * Returns `{ provider: "browser-speech", langCode, text }` cleanly whenever
 * `SARVAM_API_KEY` is absent or the upstream request fails.
 */
import type { TabbyRuntimeEnv } from "../db/driver";

export async function synthesizeSpeech(
  text: string,
  language: LanguageCode,
  env?: TabbyRuntimeEnv
): Promise<TtsResponse> {
  const langCode = LANG_CODE_MAP[language] ?? "en-IN";
  const cleanedText = text.trim();

  if (!cleanedText) {
    return {
      provider: "browser-speech",
      langCode,
      text: "",
    };
  }

  const apiKey = (env?.SARVAM_API_KEY ?? globalThis.process?.env?.SARVAM_API_KEY)?.trim();
  if (!apiKey) {
    return {
      provider: "browser-speech",
      langCode,
      text: cleanedText,
    };
  }

  const clippedText = clipForTts(cleanedText);

  try {
    const res = await fetch(SARVAM_TTS_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        inputs: [clippedText],
        target_language_code: langCode,
        speaker: "anushka",
        pace: 0.94,
        speech_sample_rate: 22050,
        enable_preprocessing: true,
        model: "bulbul:v2",
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.warn(`[SarvamTTS] HTTP ${res.status}: ${errBody.slice(0, 180)} — falling back to browser-speech`);
      return {
        provider: "browser-speech",
        langCode,
        text: cleanedText,
      };
    }

    const data = (await res.json()) as SarvamTtsApiResponse;
    const audioBase64 = data.audios?.[0];

    if (!audioBase64) {
      return {
        provider: "browser-speech",
        langCode,
        text: cleanedText,
      };
    }

    return {
      provider: "sarvam",
      audioBase64,
      mimeType: "audio/wav",
      langCode,
      text: cleanedText,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[SarvamTTS] Error (${message}) — falling back to browser-speech`);
    return {
      provider: "browser-speech",
      langCode,
      text: cleanedText,
    };
  }
}
