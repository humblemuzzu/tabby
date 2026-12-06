// ============================================================================
// TABBY — OpenFDA Drug Label Citation Fetcher
// Translates Indian INN names via INDIAN_TO_USAN_MAP (e.g. paracetamol ->
// acetaminophen), queries OpenFDA drug/label.json with a 4s timeout, and
// extracts clean boxed warnings, drug interactions, warnings & DailyMed URLs.
// ============================================================================

import { INDIAN_TO_USAN_MAP, type FdaCitation } from "@tabby/shared";

const OPENFDA_LABEL_URL = "https://api.fda.gov/drug/label.json";
const REQUEST_TIMEOUT_MS = 4_000;
const MAX_EXCERPT_CHARS = 340;

const fdaCache = new Map<string, FdaCitation | null>();

interface OpenFdaLabelEntry {
  openfda?: {
    generic_name?: string[];
    substance_name?: string[];
    spl_set_id?: string[];
  };
  boxed_warning?: string[];
  drug_interactions?: string[];
  warnings_and_cautions?: string[];
  warnings?: string[];
}

interface OpenFdaResponse {
  results?: OpenFdaLabelEntry[];
}

function mapMoleculeToUsan(molecule: string): string {
  const cleaned = molecule
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(ip|bp|usp|sr|er|xr|cr|mr|pr|dr)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";
  if (INDIAN_TO_USAN_MAP[cleaned]) {
    return INDIAN_TO_USAN_MAP[cleaned];
  }

  const baseOnly = cleaned
    .replace(
      /\b(hydrochloride|hcl|sodium|potassium|calcium|maleate|besylate|tartrate|succinate|fumarate|mesylate|citrate|sulfate|sulphate|acetate|phosphate|monohydrate|dihydrate|trihydrate|bisulfate|nitrate)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();

  if (baseOnly && INDIAN_TO_USAN_MAP[baseOnly]) {
    return INDIAN_TO_USAN_MAP[baseOnly];
  }

  return baseOnly || cleaned;
}

function clipExcerpt(raw?: string): string | undefined {
  if (!raw) return undefined;
  const normalized = raw.replace(/\s+/g, " ").trim();
  if (!normalized) return undefined;
  if (normalized.length <= MAX_EXCERPT_CHARS) {
    return normalized;
  }

  const sliced = normalized.slice(0, MAX_EXCERPT_CHARS);
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace > MAX_EXCERPT_CHARS * 0.65 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[,;:\s]+$/, "")}…`;
}

function buildDailyMedUrl(entry: OpenFdaLabelEntry, usan: string): string {
  const setId = entry.openfda?.spl_set_id?.[0]?.trim();
  if (setId) {
    return `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setId)}`;
  }
  return `https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=${encodeURIComponent(usan)}`;
}

async function queryOpenFda(field: "openfda.generic_name" | "openfda.substance_name", usan: string): Promise<OpenFdaLabelEntry | null> {
  const escaped = usan.replace(/"/g, "");
  const query = `${field}:"${escaped}"`;
  const url = `${OPENFDA_LABEL_URL}?search=${encodeURIComponent(query)}&limit=1`;

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as OpenFdaResponse;
  return data.results?.[0] ?? null;
}

/**
 * Fetches an OpenFDA drug label citation (boxed warning, interactions, warnings, DailyMed URL)
 * for a given molecule, automatically mapping Indian INN names to USAN equivalents.
 * Never throws; returns `null` on timeout or lookup miss.
 */
export async function fetchOpenFdaCitation(molecule: string): Promise<FdaCitation | null> {
  const usan = mapMoleculeToUsan(molecule);
  if (!usan) {
    return null;
  }

  if (fdaCache.has(usan)) {
    return fdaCache.get(usan) ?? null;
  }

  try {
    let entry = await queryOpenFda("openfda.generic_name", usan);
    if (!entry) {
      entry = await queryOpenFda("openfda.substance_name", usan);
    }

    if (!entry) {
      fdaCache.set(usan, null);
      return null;
    }

    const citation: FdaCitation = {
      genericName: entry.openfda?.generic_name?.[0] ?? entry.openfda?.substance_name?.[0] ?? usan.toUpperCase(),
      boxedWarning: clipExcerpt(entry.boxed_warning?.[0]),
      drugInteractionsExcerpt: clipExcerpt(entry.drug_interactions?.[0]),
      warningsExcerpt: clipExcerpt(entry.warnings_and_cautions?.[0] ?? entry.warnings?.[0]),
      sourceUrl: buildDailyMedUrl(entry, usan),
    };

    fdaCache.set(usan, citation);
    return citation;
  } catch {
    return null;
  }
}
