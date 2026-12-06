// ============================================================================
// TABBY — ElysiaJS Clinical Intelligence API Server
// Zero database storage of patient documents (DPDP Act 2023 compliant).
// Orchestrates parallel Vision/LlamaParse extraction, NIH RxNorm + OpenFDA
// enrichment, deterministic SQLite FTS5/DDInter clinical auditing, and
// Sarvam AI Bulbul multilingual voice synthesis.
// ============================================================================

import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import {
  DEMO_CASES,
  ICMR_BIOMARKER_SPECS,
  NABH_LASA_RULES,
  type DbStatsResponse,
  type FdaCitation,
  type LanguageCode,
  type TabbyAnalysisResult,
  type PatientContext,
  type PipelineTelemetry,
  type RawExtractedBiomarker,
  type RawExtractedMedication,
} from "@tabby/shared";

import { getDbStats, searchIndianMedicines } from "./db/queries";
import { runClinicalEngine } from "./clinical/engine";
import { parsePdfWithLlamaParse } from "./parsers/llamaparse";
import {
  extractBiomarkersFromMarkdownOrPdf,
  extractPrescriptionViaClaude,
  synthesizeMultilingualSummaries,
} from "./parsers/claudeVision";
import { normalizeMoleculeToRxCUI } from "./external/rxnorm";
import { fetchOpenFdaCitation } from "./external/openfda";
import { synthesizeSpeech } from "./external/sarvamTts";

const STARTED_AT = Date.now();
const PORT = Number(process.env.PORT || 4000);

const DEFAULT_PATIENT_CONTEXT: PatientContext = {
  sex: "male",
  ageBracket: "41-60",
  pregnantOrBreastfeeding: false,
  allergies: [],
  language: "en",
};

interface ParsedAnalyzePayload {
  rxImageBase64?: string;
  rxMimeType?: string;
  labFileBase64?: string;
  labMimeType?: string;
  labFilename?: string;
  patientContext: PatientContext;
}

function isFileLike(val: unknown): val is Blob {
  return (
    typeof val === "object" &&
    val !== null &&
    typeof (val as Blob).arrayBuffer === "function" &&
    typeof (val as Blob).size === "number"
  );
}

async function blobToBase64(blob: Blob): Promise<{ base64: string; mimeType: string; name?: string }> {
  const buf = await blob.arrayBuffer();
  const base64 = Buffer.from(buf).toString("base64");
  const mimeType = blob.type || "application/octet-stream";
  const name = "name" in blob && typeof (blob as File).name === "string" ? (blob as File).name : undefined;
  return { base64, mimeType, name };
}

function normalizePatientContext(raw: unknown): PatientContext {
  let obj: Record<string, unknown> = {};
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        obj = parsed as Record<string, unknown>;
      }
    } catch {
      // fall through to defaults
    }
  } else if (raw && typeof raw === "object") {
    obj = raw as Record<string, unknown>;
  }

  const sex = obj.sex === "female" ? "female" : "male";
  const ageBracket =
    obj.ageBracket === "18-40" || obj.ageBracket === "41-60" || obj.ageBracket === "60+"
      ? obj.ageBracket
      : DEFAULT_PATIENT_CONTEXT.ageBracket;
  const language: LanguageCode =
    obj.language === "hi" || obj.language === "gu" || obj.language === "en" ? obj.language : "en";
  const allergies = Array.isArray(obj.allergies)
    ? obj.allergies.map((a) => String(a).trim()).filter(Boolean)
    : [];

  return {
    sex,
    ageBracket,
    pregnantOrBreastfeeding: Boolean(obj.pregnantOrBreastfeeding),
    allergies,
    language,
  };
}

async function parseAnalyzeRequest(body: unknown): Promise<ParsedAnalyzePayload> {
  const rec = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;

  let rxImageBase64 = typeof rec.rxImageBase64 === "string" ? rec.rxImageBase64.trim() : undefined;
  let rxMimeType = typeof rec.rxMimeType === "string" ? rec.rxMimeType.trim() : undefined;
  let labFileBase64 = typeof rec.labFileBase64 === "string" ? rec.labFileBase64.trim() : undefined;
  let labMimeType = typeof rec.labMimeType === "string" ? rec.labMimeType.trim() : undefined;
  let labFilename = typeof rec.labFilename === "string" ? rec.labFilename.trim() : undefined;

  // Support multipart/form-data File/Blob uploads under standard field names
  const rxBlobCandidate = rec.rxFile ?? rec.rxImage ?? rec.prescription;
  if (!rxImageBase64 && isFileLike(rxBlobCandidate) && rxBlobCandidate.size > 0) {
    const converted = await blobToBase64(rxBlobCandidate);
    rxImageBase64 = converted.base64;
    rxMimeType = rxMimeType || converted.mimeType || "image/jpeg";
  }

  const labBlobCandidate = rec.labFile ?? rec.labReport ?? rec.report;
  if (!labFileBase64 && isFileLike(labBlobCandidate) && labBlobCandidate.size > 0) {
    const converted = await blobToBase64(labBlobCandidate);
    labFileBase64 = converted.base64;
    labMimeType = labMimeType || converted.mimeType || "application/pdf";
    labFilename = labFilename || converted.name;
  }

  return {
    rxImageBase64: rxImageBase64 || undefined,
    rxMimeType: rxMimeType || "image/jpeg",
    labFileBase64: labFileBase64 || undefined,
    labMimeType: labMimeType || "application/pdf",
    labFilename,
    patientContext: normalizePatientContext(rec.patientContext),
  };
}

function collectUniqueMolecules(rawMedications: RawExtractedMedication[]): string[] {
  const seen = new Map<string, string>();
  for (const med of rawMedications) {
    for (const salt of med.suspectedSalts) {
      const trimmed = salt.molecule.trim();
      const key = trimmed.toLowerCase();
      if (key && !seen.has(key)) {
        seen.set(key, trimmed);
      }
    }
  }
  return Array.from(seen.values());
}

export const app = new Elysia({
  name: "tabby-api",
  serve: {
    maxRequestBodySize: 25 * 1024 * 1024, // 25 MB for high-res Rx photos & multi-page lab PDFs
    idleTimeout: 120, // Allow full LlamaParse + Claude Vision + OpenFDA pipeline to complete
  },
})
  .use(cors())

  // --------------------------------------------------------------------------
  // GET /api/health
  // --------------------------------------------------------------------------
  .get("/api/health", () => ({
    status: "ok" as const,
    service: "tabby-api" as const,
    uptimeMs: Date.now() - STARTED_AT,
  }))

  // --------------------------------------------------------------------------
  // GET /api/stats
  // --------------------------------------------------------------------------
  .get("/api/stats", (): DbStatsResponse => {
    const dbStats = getDbStats();
    return {
      indianMedicinesCount: dbStats.indianMedicinesCount,
      janAushadhiCount: dbStats.janAushadhiCount,
      ddiPairsCount: dbStats.ddiPairsCount,
      biomarkersCount: ICMR_BIOMARKER_SPECS.length,
      lasaRulesCount: NABH_LASA_RULES.length,
      dbReady: dbStats.dbReady,
      llamaParseConfigured: Boolean(process.env.LLAMA_CLOUD_API_KEY?.trim()),
      anthropicConfigured: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      sarvamConfigured: Boolean(process.env.SARVAM_API_KEY?.trim()),
    };
  })

  // --------------------------------------------------------------------------
  // GET /api/search?q=...&limit=8
  // --------------------------------------------------------------------------
  .get("/api/search", ({ query }) => {
    const q = typeof query.q === "string" ? query.q.trim() : "";
    if (!q) return [];
    const parsedLimit = Number(query.limit ?? 8);
    const limit = Number.isFinite(parsedLimit) ? Math.min(25, Math.max(1, Math.round(parsedLimit))) : 8;
    return searchIndianMedicines(q, limit);
  })

  // --------------------------------------------------------------------------
  // GET /api/demo/:id
  // --------------------------------------------------------------------------
  .get("/api/demo/:id", ({ params, set }) => {
    const demo = DEMO_CASES[params.id];
    if (!demo) {
      set.status = 404;
      return {
        error: `Demo case "${params.id}" not found`,
        availableIds: Object.keys(DEMO_CASES),
      };
    }
    return demo;
  })

  // --------------------------------------------------------------------------
  // POST /api/analyze (JSON or multipart/form-data)
  // --------------------------------------------------------------------------
  .post("/api/analyze", async ({ body, set }) => {
    const pipelineStart = performance.now();

    const payload = await parseAnalyzeRequest(body);

    if (!payload.rxImageBase64 && !payload.labFileBase64) {
      set.status = 400;
      return {
        error: "Please upload a prescription image, a pathology lab report (PDF/image), or both.",
        code: "NO_DOCUMENT_PROVIDED",
      };
    }

    if (!process.env.ANTHROPIC_API_KEY?.trim()) {
      set.status = 400;
      return {
        error:
          "ANTHROPIC_API_KEY is not configured for live document parsing. Add ANTHROPIC_API_KEY in your .env file, or try any of the 1-click Demo Cases right away!",
        code: "ANTHROPIC_API_KEY_MISSING",
      };
    }

    try {
      let parserUsedRx: PipelineTelemetry["parserUsedRx"] = "none";
      let parserUsedLab: PipelineTelemetry["parserUsedLab"] = "none";

      // 1) Parallel Document Extraction (Rx via Claude Vision + Lab via LlamaParse -> Claude fallback)
      const rxTask: Promise<RawExtractedMedication[]> = payload.rxImageBase64
        ? (async () => {
            parserUsedRx = "claude-vision";
            return extractPrescriptionViaClaude(payload.rxImageBase64!, payload.rxMimeType || "image/jpeg");
          })()
        : Promise.resolve([]);

      const labTask: Promise<RawExtractedBiomarker[]> = payload.labFileBase64
        ? (async () => {
            const isPdf = (payload.labMimeType || "").toLowerCase().includes("pdf");
            if (isPdf) {
              const markdown = await parsePdfWithLlamaParse(
                payload.labFileBase64!,
                payload.labFilename || "lab-report.pdf"
              );
              if (markdown) {
                parserUsedLab = "llamaparse-ocria-1.5";
                return extractBiomarkersFromMarkdownOrPdf({ markdown });
              }
              parserUsedLab = "claude-pdf";
              return extractBiomarkersFromMarkdownOrPdf({
                base64File: payload.labFileBase64!,
                mimeType: "application/pdf",
              });
            }

            parserUsedLab = "claude-vision";
            return extractBiomarkersFromMarkdownOrPdf({
              base64File: payload.labFileBase64!,
              mimeType: payload.labMimeType || "image/jpeg",
            });
          })()
        : Promise.resolve([]);

      const [rawMedications, rawBiomarkers] = await Promise.all([rxTask, labTask]);

      // 2) Parallel External Clinical Enrichment (NIH RxNorm + OpenFDA) for all unique active salts
      const uniqueMolecules = collectUniqueMolecules(rawMedications);
      const rxcuiByMolecule: Record<string, string | null> = {};
      const fdaCitationsByMolecule: Record<string, FdaCitation | null> = {};
      let rxNormHits = 0;
      let openFdaHits = 0;

      await Promise.all(
        uniqueMolecules.map(async (molecule) => {
          const [rxcui, citation] = await Promise.all([
            normalizeMoleculeToRxCUI(molecule),
            fetchOpenFdaCitation(molecule),
          ]);

          const lowerKey = molecule.toLowerCase();
          rxcuiByMolecule[lowerKey] = rxcui;
          fdaCitationsByMolecule[lowerKey] = citation;
          if (molecule !== lowerKey) {
            rxcuiByMolecule[molecule] = rxcui;
            fdaCitationsByMolecule[molecule] = citation;
          }

          if (rxcui) rxNormHits += 1;
          if (citation) openFdaHits += 1;
        })
      );

      // 3) Deterministic Local Clinical Audit Engine (SQLite FTS5 + 244k DDInter + ICMR/NABL + Jan Aushadhi)
      const engineResult = runClinicalEngine({
        rawMedications,
        rawBiomarkers,
        context: payload.patientContext,
        fdaCitationsByMolecule,
        rxcuiByMolecule,
      });

      // 4) Multilingual Patient Briefings (EN + HI Devanagari + GU Gujarati)
      const summaries = await synthesizeMultilingualSummaries({
        medications: engineResult.medications,
        biomarkers: engineResult.biomarkers,
        patterns: engineResult.crossMarkerPatterns,
        alerts: engineResult.safetyAlerts,
        savings: engineResult.savings,
        context: payload.patientContext,
      });

      const totalPipelineMs = Math.round(performance.now() - pipelineStart);

      // 5) Complete TabbyAnalysisResult
      const result: TabbyAnalysisResult = {
        analysisId: crypto.randomUUID(),
        analyzedAtIso: new Date().toISOString(),
        overallSafetyScore: engineResult.overallSafetyScore,
        emergencyTriageBanner: engineResult.emergencyTriageBanner,
        medications: engineResult.medications,
        biomarkers: engineResult.biomarkers,
        crossMarkerPatterns: engineResult.crossMarkerPatterns,
        safetyAlerts: engineResult.safetyAlerts,
        savings: engineResult.savings,
        summaries,
        telemetry: {
          parserUsedRx,
          parserUsedLab,
          dbQueryMs: engineResult.dbQueryMs,
          totalPipelineMs,
          ddiPairsChecked: engineResult.ddiPairsChecked,
          openFdaHits,
          rxNormHits,
        },
      };

      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected analysis pipeline failure";
      console.error("[Tabby API] /api/analyze error:", err);
      set.status = 500;
      return {
        error: `Analysis failed: ${message}`,
        code: "ANALYSIS_PIPELINE_ERROR",
      };
    }
  })

  // --------------------------------------------------------------------------
  // POST /api/tts
  // --------------------------------------------------------------------------
  .post("/api/tts", async ({ body, set }) => {
    const rec = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
    const text = typeof rec.text === "string" ? rec.text.trim() : "";
    const rawLang = typeof rec.language === "string" ? rec.language.trim().toLowerCase() : "en";
    const language: LanguageCode =
      rawLang === "hi" || rawLang === "gu" || rawLang === "en" ? rawLang : "en";

    if (!text) {
      set.status = 400;
      return { error: "Missing required 'text' field for speech synthesis." };
    }

    return synthesizeSpeech(text, language);
  });

export type App = typeof app;

if (import.meta.main) {
  app.listen(PORT);

  let dbSummary = "DB not initialized";
  try {
    const stats = getDbStats();
    dbSummary = stats.dbReady
      ? `SQLite READY (${stats.indianMedicinesCount.toLocaleString()} Indian brands | ${stats.janAushadhiCount.toLocaleString()} Jan Aushadhi | ${stats.ddiPairsCount.toLocaleString()} DDInter pairs)`
      : "SQLite NOT READY";
  } catch (err) {
    dbSummary = `SQLite unavailable (${err instanceof Error ? err.message : String(err)})`;
  }

  console.log("┌─────────────────────────────────────────────────────────────────────┐");
  console.log(`│  TABBY API (ElysiaJS + Bun) listening on http://localhost:${String(PORT).padEnd(10)}│`);
  console.log(`│  ${dbSummary.padEnd(67)}│`);
  console.log(
    `│  Keys -> Anthropic: ${process.env.ANTHROPIC_API_KEY?.trim() ? "ON " : "OFF"} | LlamaParse: ${
      process.env.LLAMA_CLOUD_API_KEY?.trim() ? "ON " : "OFF"
    } | Sarvam TTS: ${process.env.SARVAM_API_KEY?.trim() ? "ON " : "OFF"}          │`
  );
  console.log("└─────────────────────────────────────────────────────────────────────┘");
}
