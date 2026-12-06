// ============================================================================
// TABBY — Sarvam AI Bulbul v4 Flash Multilingual TTS Client
// Verified against official Sarvam REST API docs (Dec 2026):
//   POST https://api.sarvam.ai/text-to-speech
//   Header: api-subscription-key
//   Fields: text (1-2500 chars), language_code, model ("bulbul:v4-flash"),
//           speaker (verified v4-flash medical/conversational personas!),
//           pace, speech_sample_rate, enable_preprocessing, output_audio_codec
// Gracefully falls back to browser Web Speech API on missing key or error.
// ============================================================================

import type { LanguageCode, TtsResponse } from "@tabby/shared";
import type { TabbyRuntimeEnv } from "../db/driver";

const SARVAM_TTS_ENDPOINT = "https://api.sarvam.ai/text-to-speech";
const SARVAM_TIMEOUT_MS = 10_000;
const SARVAM_MAX_CHARS = 2_450; // Official Sarvam REST limit: 2,500 chars

const LANG_CODE_MAP: Record<LanguageCode, string> = {
  en: "en-IN",
  hi: "hi-IN",
  gu: "gu-IN",
};

// Official verified Bulbul v4 Flash personas from docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices
const V4_SPEAKER_MAP: Record<LanguageCode, string> = {
  en: "ishita_en_medical",      // Official Sarvam English medical persona
  hi: "ritu_hi_medical",        // Official Sarvam Hindi medical persona
  gu: "pooja_gu_conversational", // Official Sarvam Gujarati conversational persona
};

interface SarvamTtsApiResponse {
  request_id?: string | null;
  audios?: string[];
}

function clipForTts(text: string): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= SARVAM_MAX_CHARS) return normalized;

  const sliced = normalized.slice(0, SARVAM_MAX_CHARS);
  const lastSentenceEnd = Math.max(
    sliced.lastIndexOf("."),
    sliced.lastIndexOf("।"),
    sliced.lastIndexOf("!"),
    sliced.lastIndexOf("?")
  );
  if (lastSentenceEnd > SARVAM_MAX_CHARS * 0.6) {
    return sliced.slice(0, lastSentenceEnd + 1).trim();
  }
  return sliced.trim();
}

export async function synthesizeSpeech(
  text: string,
  language: LanguageCode,
  env?: TabbyRuntimeEnv
): Promise<TtsResponse> {
  const langCode = LANG_CODE_MAP[language] ?? "en-IN";
  const speaker = V4_SPEAKER_MAP[language] ?? "ishita_en_medical";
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
        text: clippedText,
        language_code: langCode,
        model: "bulbul:v4-flash",
        speaker,
        pace: 0.94,
        speech_sample_rate: 24000,
        enable_preprocessing: true,
        output_audio_codec: "wav",
      }),
      signal: AbortSignal.timeout(SARVAM_TIMEOUT_MS),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.warn(`[Sarvam TTS] HTTP ${res.status} (${speaker}/${langCode}): ${errText.slice(0, 200)}`);
      return {
        provider: "browser-speech",
        langCode,
        text: cleanedText,
      };
    }

    const data = (await res.json()) as SarvamTtsApiResponse;
    const audioBase64 = data?.audios?.[0];

    if (typeof audioBase64 === "string" && audioBase64.length > 0) {
      return {
        provider: "sarvam",
        audioBase64,
        mimeType: "audio/wav",
        langCode,
        text: clippedText,
      };
    }

    console.warn("[Sarvam TTS] Response missing audios[0]; falling back to browser speech");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[Sarvam TTS] Request failed (${message}); falling back to browser speech`);
  }

  return {
    provider: "browser-speech",
    langCode,
    text: cleanedText,
  };
}
