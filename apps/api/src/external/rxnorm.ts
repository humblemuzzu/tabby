// ============================================================================
// TABBY — NIH RxNorm Molecule -> RxCUI Normalizer
// Maps Indian INN salt names via INDIAN_TO_USAN_MAP and resolves canonical
// RxCUI identifiers from the free NLM RxNav REST API with 3.5s timeout.
// ============================================================================

import { INDIAN_TO_USAN_MAP } from "@tabby/shared";

const RXNAV_BASE = "https://rxnav.nlm.nih.gov/REST";
const REQUEST_TIMEOUT_MS = 3_500;

const rxcuiCache = new Map<string, string | null>();

interface RxCuiExactResponse {
  idGroup?: {
    rxnormId?: string[];
  };
}

interface RxCuiApproxResponse {
  approximateGroup?: {
    candidate?: Array<{
      rxcui?: string;
      score?: string;
    }>;
  };
}

function normalizeToUsanTerm(molecule: string): string {
  const cleaned = molecule
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(ip|bp|usp|sr|er|xr|cr|mr|pr|dr|tablets?|capsules?)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";

  // Direct Indian INN -> USAN lookup
  if (INDIAN_TO_USAN_MAP[cleaned]) {
    return INDIAN_TO_USAN_MAP[cleaned];
  }

  // Strip common salt suffixes for USAN lookup if base molecule matches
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

/**
 * Resolves an Indian or USAN active salt molecule name to its NIH RxNorm RxCUI.
 * Uses exact/normalized `rxcui.json` lookup first, then `approximateTerm.json`.
 * Never throws; returns `null` on timeout or lookup miss.
 */
export async function normalizeMoleculeToRxCUI(molecule: string): Promise<string | null> {
  const term = normalizeToUsanTerm(molecule);
  if (!term) {
    return null;
  }

  if (rxcuiCache.has(term)) {
    return rxcuiCache.get(term) ?? null;
  }

  try {
    // 1. Exact / normalized RxNorm search
    const exactUrl = `${RXNAV_BASE}/rxcui.json?name=${encodeURIComponent(term)}&search=2`;
    const exactRes = await fetch(exactUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (exactRes.ok) {
      const exactData = (await exactRes.json()) as RxCuiExactResponse;
      const exactId = exactData.idGroup?.rxnormId?.[0];
      if (exactId) {
        rxcuiCache.set(term, exactId);
        return exactId;
      }
    }

    // 2. Fallback to approximateTerm search for spelling variants
    const approxUrl = `${RXNAV_BASE}/approximateTerm.json?term=${encodeURIComponent(term)}&maxEntries=1`;
    const approxRes = await fetch(approxUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (approxRes.ok) {
      const approxData = (await approxRes.json()) as RxCuiApproxResponse;
      const approxId = approxData.approximateGroup?.candidate?.[0]?.rxcui;
      if (approxId) {
        rxcuiCache.set(term, approxId);
        return approxId;
      }
    }

    rxcuiCache.set(term, null);
    return null;
  } catch {
    return null;
  }
}
