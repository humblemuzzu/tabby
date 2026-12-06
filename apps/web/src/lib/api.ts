import {
  DEMO_CASES,
  type DbStatsResponse,
  type LanguageCode,
  type MatraAnalysisResult,
  type MedicineSearchHit,
  type PatientContext,
  type TtsResponse,
} from "@matra/shared";

const API_BASE = "";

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
  const res = await fetch(`${API_BASE}/api/stats`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch DB stats (${res.status})`);
  }
  return parseJsonSafe<DbStatsResponse>(res);
}

export async function searchMedicines(
  q: string,
  limit = 8
): Promise<MedicineSearchHit[]> {
  const trimmed = q.trim();
  if (!trimmed) return [];

  const params = new URLSearchParams({
    q: trimmed,
    limit: String(limit),
  });

  const res = await fetch(`${API_BASE}/api/search?${params.toString()}`, {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error(`Medicine search failed (${res.status})`);
  }

  const data = await parseJsonSafe<
    | MedicineSearchHit[]
    | { hits?: MedicineSearchHit[]; results?: MedicineSearchHit[]; items?: MedicineSearchHit[] }
  >(res);

  if (Array.isArray(data)) {
    return data;
  }
  return data.hits ?? data.results ?? data.items ?? [];
}

export async function fetchDemoCase(id: string): Promise<MatraAnalysisResult> {
  try {
    const res = await fetch(`${API_BASE}/api/demo/${encodeURIComponent(id)}`, {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      return await parseJsonSafe<MatraAnalysisResult>(res);
    }
  } catch {
    // Seamless offline fallback below
  }

  const fallback = DEMO_CASES[id];
  if (!fallback) {
    throw new Error(`Demo case "${id}" not found`);
  }
  return structuredClone(fallback);
}

export async function analyzeDocuments(payload: {
  rxImageBase64?: string;
  rxMimeType?: string;
  labFileBase64?: string;
  labMimeType?: string;
  patientContext: PatientContext;
}): Promise<MatraAnalysisResult> {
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

  return parseJsonSafe<MatraAnalysisResult>(res);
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
      return await parseJsonSafe<TtsResponse>(res);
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
