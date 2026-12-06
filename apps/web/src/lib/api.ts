import type {
  DbStatsResponse,
  LanguageCode,
  MedicineSearchHit,
  PatientContext,
  TabbyAnalysisResult,
  TtsResponse,
} from "@tabby/shared";

const API_BASE = "";

// Client-side RAM cache for instant 0ms re-queries & chip clicks
const searchCache = new Map<string, MedicineSearchHit[]>();
const ttsCache = new Map<string, TtsResponse>();
let statsCache: DbStatsResponse | null = null;

async function parseJsonSafe<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text) {
    throw new Error(`Empty response from server (${res.status})`);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Invalid JSON response (${res.status})`);
  }
}

export async function fetchDbStats(): Promise<DbStatsResponse> {
  if (statsCache) return statsCache;
  const res = await fetch(`${API_BASE}/api/stats`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch DB stats (${res.status})`);
  }
  const data = await parseJsonSafe<DbStatsResponse>(res);
  statsCache = data;
  return data;
}

export async function searchMedicines(
  q: string,
  limit = 8,
  signal?: AbortSignal
): Promise<MedicineSearchHit[]> {
  const trimmed = q.trim();
  if (!trimmed) return [];

  const cacheKey = `${trimmed.toLowerCase()}:${limit}`;
  const hit = searchCache.get(cacheKey);
  if (hit) return hit;

  const params = new URLSearchParams({
    q: trimmed,
    limit: String(limit),
  });

  const res = await fetch(`${API_BASE}/api/search?${params.toString()}`, {
    headers: { Accept: "application/json" },
    signal,
  });

  if (!res.ok) {
    throw new Error(`Medicine search failed (${res.status})`);
  }

  const data = await parseJsonSafe<
    | MedicineSearchHit[]
    | { hits?: MedicineSearchHit[]; results?: MedicineSearchHit[]; items?: MedicineSearchHit[] }
  >(res);

  const results = Array.isArray(data) ? data : data.hits ?? data.results ?? data.items ?? [];
  searchCache.set(cacheKey, results);
  return results;
}

export function getCachedSearch(q: string, limit = 8): MedicineSearchHit[] | undefined {
  return searchCache.get(`${q.trim().toLowerCase()}:${limit}`);
}

export async function analyzeDocuments(payload: {
  rxImageBase64?: string;
  rxMimeType?: string;
  labFileBase64?: string;
  labMimeType?: string;
  patientContext: PatientContext;
}): Promise<TabbyAnalysisResult> {
  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    let errMessage = `Analysis failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { error?: string; message?: string };
      if (errBody.error || errBody.message) {
        errMessage = errBody.error ?? errBody.message ?? errMessage;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(errMessage);
  }

  return parseJsonSafe<TabbyAnalysisResult>(res);
}

export async function requestTts(
  text: string,
  language: LanguageCode
): Promise<TtsResponse> {
  const fallbackLangMap: Record<LanguageCode, string> = {
    en: "en-IN",
    hi: "hi-IN",
    gu: "gu-IN",
  };

  const cacheKey = `${language}:${text.trim()}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(`${API_BASE}/api/tts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ text, language }),
    });

    if (res.ok) {
      const data = await parseJsonSafe<TtsResponse>(res);
      if (data.provider === "sarvam" && data.audioBase64) {
        ttsCache.set(cacheKey, data);
      }
      return data;
    }
  } catch {
    // Graceful fallback to browser speech synthesis when API is offline
  }

  return {
    provider: "browser-speech",
    langCode: fallbackLangMap[language] ?? "en-IN",
    text,
  };
}
