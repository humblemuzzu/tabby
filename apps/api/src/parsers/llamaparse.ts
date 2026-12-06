// TABBY — LlamaParse REST API v2 (OCRia-1.5) PDF Lab Report Parser
// Uploads PDF via /api/v2/parse/upload (tier: "agentic", version: "latest")
// and polls /api/v2/parse/{jobId} until completion. Returns null gracefully
// on missing key, timeout, or API error so Claude native PDF takes over.
import { base64ToUint8Array, type TabbyRuntimeEnv } from "../db/driver";

const LLAMAPARSE_V2_BASE = "https://api.cloud.llamaindex.ai/api/v2/parse";
const POLL_INTERVAL_MS = 1_500;
const MAX_POLL_DURATION_MS = 25_000;
const UPLOAD_TIMEOUT_MS = 12_000;
const POLL_REQUEST_TIMEOUT_MS = 6_000;

interface LlamaParseUploadResponse {
  id?: string;
  job_id?: string;
  job?: {
    id?: string;
    status?: string;
  };
}

interface LlamaParseMarkdownPage {
  markdown?: string;
  md?: string;
  text?: string;
}

interface LlamaParseStatusResponse {
  id?: string;
  status?: string;
  job?: {
    id?: string;
    status?: string;
    error_message?: string;
  };
  markdown?: string | { pages?: LlamaParseMarkdownPage[] };
  markdown_full?: string;
  text?: string | { pages?: LlamaParseMarkdownPage[] };
  result?: {
    markdown?: string;
  };
  error_message?: string;
}

function stripDataUrlPrefix(base64: string): string {
  const commaIdx = base64.indexOf(",");
  if (base64.startsWith("data:") && commaIdx !== -1) {
    return base64.slice(commaIdx + 1).trim();
  }
  return base64.trim();
}

function extractMarkdownFromPayload(payload: LlamaParseStatusResponse): string | null {
  if (typeof payload.markdown_full === "string" && payload.markdown_full.trim().length > 0) {
    return payload.markdown_full.trim();
  }

  if (typeof payload.markdown === "string" && payload.markdown.trim().length > 0) {
    return payload.markdown.trim();
  }

  if (payload.markdown && typeof payload.markdown === "object" && Array.isArray(payload.markdown.pages)) {
    const joined = payload.markdown.pages
      .map((page) => page.markdown ?? page.md ?? page.text ?? "")
      .filter((chunk) => chunk.trim().length > 0)
      .join("\n\n---\n\n");
    if (joined.trim().length > 0) {
      return joined.trim();
    }
  }

  if (typeof payload.result?.markdown === "string" && payload.result.markdown.trim().length > 0) {
    return payload.result.markdown.trim();
  }

  if (typeof payload.text === "string" && payload.text.trim().length > 0) {
    return payload.text.trim();
  }

  if (payload.text && typeof payload.text === "object" && Array.isArray(payload.text.pages)) {
    const joined = payload.text.pages
      .map((page) => page.text ?? page.markdown ?? "")
      .filter((chunk) => chunk.trim().length > 0)
      .join("\n\n---\n\n");
    if (joined.trim().length > 0) {
      return joined.trim();
    }
  }

  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function uploadPdfJob(
  apiKey: string,
  pdfBytes: Uint8Array<ArrayBuffer>,
  filename: string
): Promise<string | null> {
  const safeFilename = filename.toLowerCase().endsWith(".pdf") ? filename : `${filename}.pdf`;

  const buildFormData = (useConfigJson: boolean): FormData => {
    const form = new FormData();
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    form.append("file", blob, safeFilename);
    if (useConfigJson) {
      form.append(
        "configuration",
        JSON.stringify({
          tier: "agentic",
          version: "latest",
        })
      );
    } else {
      form.append("tier", "agentic");
      form.append("version", "latest");
    }
    return form;
  };

  // Official LlamaParse REST API v2 spec: send `file` + JSON-encoded `configuration` string first!
  let res = await fetch(`${LLAMAPARSE_V2_BASE}/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
    body: buildFormData(true),
    signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
  });

  // Fallback to flat form fields only if needed
  if (res.status === 422) {
    res = await fetch(`${LLAMAPARSE_V2_BASE}/upload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      body: buildFormData(false),
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
    });
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.warn(`[LlamaParse] Upload failed (${res.status}): ${errText.slice(0, 200)}`);
    return null;
  }

  const data = (await res.json()) as LlamaParseUploadResponse;
  const jobId = data.id ?? data.job_id ?? data.job?.id ?? null;
  if (!jobId) {
    console.warn("[LlamaParse] Upload succeeded but no job ID returned");
  }
  return jobId;
}

/**
 * Parses a base64-encoded PDF pathology report using LlamaParse REST API v2 (OCRia-1.5).
 * Returns clean Markdown tables/text, or `null` if unconfigured, failed, or timed out
 * so the caller seamlessly falls back to Claude native PDF parsing.
 */
export async function parsePdfWithLlamaParse(
  base64Pdf: string,
  filename = "lab-report.pdf",
  env?: TabbyRuntimeEnv
): Promise<string | null> {
  const apiKey = (env?.LLAMA_CLOUD_API_KEY ?? globalThis.process?.env?.LLAMA_CLOUD_API_KEY)?.trim();
  if (!apiKey) {
    return null;
  }

  const cleaned = stripDataUrlPrefix(base64Pdf);
  if (!cleaned) {
    return null;
  }

  try {
    const rawBytes = base64ToUint8Array(cleaned);
    const pdfBytes = new Uint8Array(new ArrayBuffer(rawBytes.byteLength));
    pdfBytes.set(rawBytes);
    if (pdfBytes.byteLength === 0) {
      return null;
    }

    const jobId = await uploadPdfJob(apiKey, pdfBytes, filename);
    if (!jobId) {
      return null;
    }

    const deadline = Date.now() + MAX_POLL_DURATION_MS;

    while (Date.now() < deadline) {
      await sleep(POLL_INTERVAL_MS);

      const pollUrl = `${LLAMAPARSE_V2_BASE}/${encodeURIComponent(jobId)}?expand=markdown_full,markdown`;
      const pollRes = await fetch(pollUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(POLL_REQUEST_TIMEOUT_MS),
      });

      if (!pollRes.ok) {
        if (pollRes.status >= 400 && pollRes.status < 500 && pollRes.status !== 429) {
          console.warn(`[LlamaParse] Poll returned non-retryable HTTP ${pollRes.status}`);
          return null;
        }
        continue;
      }

      const payload = (await pollRes.json()) as LlamaParseStatusResponse;
      const rawStatus = (payload.status ?? payload.job?.status ?? "").toUpperCase();

      if (rawStatus === "SUCCESS" || rawStatus === "COMPLETED") {
        const md = extractMarkdownFromPayload(payload);
        if (md) {
          return md;
        }

        // Secondary fetch without query params in case endpoint structure differs
        const altRes = await fetch(`${LLAMAPARSE_V2_BASE}/${encodeURIComponent(jobId)}`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(POLL_REQUEST_TIMEOUT_MS),
        }).catch(() => null);

        if (altRes?.ok) {
          const altPayload = (await altRes.json()) as LlamaParseStatusResponse;
          const altMd = extractMarkdownFromPayload(altPayload);
          if (altMd) {
            return altMd;
          }
        }
        return null;
      }

      if (rawStatus === "FAILED" || rawStatus === "ERROR" || rawStatus === "CANCELLED") {
        const reason = payload.error_message ?? payload.job?.error_message ?? rawStatus;
        console.warn(`[LlamaParse] Job ${jobId} failed: ${reason}`);
        return null;
      }
    }

    console.warn(`[LlamaParse] Job ${jobId} timed out after ${MAX_POLL_DURATION_MS}ms; falling back to Claude PDF`);
    return null;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[LlamaParse] Fallback triggered due to error: ${message}`);
    return null;
  }
}
