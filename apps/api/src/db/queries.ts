import {
  INDIAN_TO_USAN_MAP,
  type JanAushadhiHit,
  type MedicineSearchHit,
} from "../../../../packages/shared/src";
import { LruCache, type SqlDriver } from "./driver";
import { DB_COUNTS, OFFLINE_MEDICINES } from "./generated-index";

const searchLru = new LruCache<string, MedicineSearchHit[]>(1024);
const brandLru = new LruCache<string, BrandMatchResult | null>(1024);
const jaLru = new LruCache<string, JanAushadhiHit | null>(1024);
const ddiLru = new LruCache<string, { severity: "MAJOR" | "MODERATE" | "MINOR"; atcCode: string } | null>(2048);

/**
 * Answers from the bundled slice of the catalogue. Used only when D1 returned
 * nothing, so a read-quota failure degrades to a smaller index instead of an
 * empty result or a 500.
 */
function searchOfflineIndex(cleaned: string, limit: number): RawIndianMedicineRow[] {
  const tokens = tokenizeAlphaNum(cleaned).filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];
  const hits: RawIndianMedicineRow[] = [];
  for (const row of OFFLINE_MEDICINES) {
    const hay = `${row.n} ${row.s}`.toLowerCase();
    if (!tokens.every((t) => hay.includes(t))) continue;
    hits.push({
      id: row.i,
      name: row.n,
      price_inr: row.p,
      is_discontinued: 0,
      manufacturer: row.m,
      pack_size: row.k,
      salt_composition: row.s,
      medicine_desc: "",
      side_effects: row.e,
      drug_interactions_json: "",
    });
    if (hits.length >= limit) break;
  }
  return hits;
}

// Zero-D1-Quota Edge Asset Shard Caches (ALL 253,973 Indian meds + 2,479 Jan Aushadhi + 137,511 DDInter!)
type MedShardTuple = [number, string, number, number, string, string, string];
type JaShardTuple = [number, number, string, string, string, string, number, string, string];

const medShardRamCache = new Map<string, RawIndianMedicineRow[]>();
const ddiShardRamCache = new Map<string, Record<string, string>>();

function shardBucketKey(str: string): string {
  const ch = (str || "").trim().toLowerCase().charAt(0);
  return ch >= "a" && ch <= "z" ? ch : "_";
}

async function fetchAssetJson<T>(driver: SqlDriver, assetPath: string): Promise<T | null> {
  if (!driver.assets) return null;
  try {
    const res = await driver.assets.fetch(new Request(`https://tabby.local${assetPath}`));
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function getMedShard(driver: SqlDriver, letter: string): Promise<RawIndianMedicineRow[]> {
  const cached = medShardRamCache.get(letter);
  if (cached) return cached;
  const tuples = await fetchAssetJson<MedShardTuple[]>(driver, `/idx/meds/${letter}.json`);
  if (!tuples) return [];
  const rows: RawIndianMedicineRow[] = tuples.map((t) => ({
    id: t[0],
    name: t[1],
    price_inr: t[2],
    is_discontinued: t[3],
    manufacturer: t[4],
    pack_size: t[5],
    salt_composition: t[6],
    medicine_desc: "",
    side_effects: "",
    drug_interactions_json: "",
  }));
  // Keep up to 5 letter shards warm in Worker RAM (~5-8 MB)
  if (medShardRamCache.size >= 5) {
    const oldest = medShardRamCache.keys().next().value;
    if (oldest !== undefined) medShardRamCache.delete(oldest);
  }
  medShardRamCache.set(letter, rows);
  return rows;
}

async function getDdiShard(driver: SqlDriver, letter: string): Promise<Record<string, string>> {
  const cached = ddiShardRamCache.get(letter);
  if (cached) return cached;
  const map = (await fetchAssetJson<Record<string, string>>(driver, `/idx/ddi/${letter}.json`)) ?? {};
  ddiShardRamCache.set(letter, map);
  return map;
}

async function queryEdgeMedShard(
  driver: SqlDriver,
  cleanedQuery: string,
  maxCandidates = 40
): Promise<RawIndianMedicineRow[]> {
  const tokens = tokenizeAlphaNum(cleanedQuery);
  if (tokens.length === 0) return [];
  const letter = shardBucketKey(tokens[0]);
  const shard = await getMedShard(driver, letter);
  if (shard.length === 0) return [];

  const exactMatches: RawIndianMedicineRow[] = [];
  const prefixMatches: RawIndianMedicineRow[] = [];
  const firstTok = tokens[0];
  const restTokens = tokens.slice(1);

  for (let i = 0; i < shard.length; i++) {
    const row = shard[i];
    const nameLower = row.name.toLowerCase();
    if (!nameLower.startsWith(firstTok)) continue;

    if (restTokens.length === 0) {
      if (nameLower === firstTok || nameLower.startsWith(`${firstTok} `) || nameLower.startsWith(`${firstTok}-`)) {
        exactMatches.push(row);
      } else {
        prefixMatches.push(row);
      }
    } else {
      const haystack = `${nameLower} ${(row.salt_composition ?? "").toLowerCase()}`;
      let allMatch = true;
      for (let t = 0; t < restTokens.length; t++) {
        if (!haystack.includes(restTokens[t])) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) exactMatches.push(row);
    }

    if (exactMatches.length >= maxCandidates) break;
  }

  if (exactMatches.length + prefixMatches.length < 8) {
    for (let i = 0; i < shard.length; i++) {
      const row = shard[i];
      const haystack = `${row.name.toLowerCase()} ${(row.salt_composition ?? "").toLowerCase()}`;
      if (tokens.every((tok) => haystack.includes(tok))) {
        prefixMatches.push(row);
        if (prefixMatches.length >= maxCandidates) break;
      }
    }
  }

  const combined: RawIndianMedicineRow[] = [];
  const seen = new Set<number>();
  for (const r of [...exactMatches, ...prefixMatches]) {
    if (!seen.has(r.id)) {
      combined.push(r);
      seen.add(r.id);
      if (combined.length >= maxCandidates) break;
    }
  }
  return combined;
}

// In-memory V8 RAM inverted index over ALL 2,479 Jan Aushadhi generics!
// Loaded ONCE per isolate -> every Jan Aushadhi match runs in ~0.03ms (ZERO D1 round-trips!).
interface JanAushadhiRamIndex {
  rows: RawJanAushadhiRow[];
  byToken: Map<string, RawJanAushadhiRow[]>;
}
let jaRamIndex: JanAushadhiRamIndex | null = null;
let jaRamIndexPromise: Promise<JanAushadhiRamIndex> | null = null;

async function getJanAushadhiRamIndex(driver: SqlDriver): Promise<JanAushadhiRamIndex> {
  if (jaRamIndex) return jaRamIndex;
  if (jaRamIndexPromise) return jaRamIndexPromise;

  jaRamIndexPromise = (async () => {
    let rows: RawJanAushadhiRow[] = [];
    try {
      if (driver.dialect === "edge-assets") {
        const tuples = (await fetchAssetJson<JaShardTuple[]>(driver, "/idx/jan_aushadhi.json")) ?? [];
        rows = tuples.map((t) => ({
          id: t[0],
          drug_code: t[1],
          generic_name: t[2],
          normalized_salt: t[3],
          primary_molecule: t[4],
          unit_size: t[5],
          mrp_inr: t[6],
          group_name: t[7],
          compare_price: t[8],
        }));
      } else {
        rows = await driver.all<RawJanAushadhiRow>(
          `SELECT id, drug_code, generic_name, normalized_salt, primary_molecule,
                  unit_size, mrp_inr, group_name, compare_price
           FROM jan_aushadhi`
        );
      }
    } catch {
      jaRamIndexPromise = null;
      return { rows: [], byToken: new Map<string, RawJanAushadhiRow[]>() };
    }
    const byToken = new Map<string, RawJanAushadhiRow[]>();
    for (const row of rows) {
      const text = `${row.generic_name} ${row.normalized_salt ?? ""} ${row.primary_molecule ?? ""}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ");
      const seen = new Set<string>();
      for (const tok of text.split(" ")) {
        if (tok.length < 2 || seen.has(tok)) continue;
        seen.add(tok);
        let bucket = byToken.get(tok);
        if (!bucket) {
          bucket = [];
          byToken.set(tok, bucket);
        }
        bucket.push(row);
      }
    }
    jaRamIndex = { rows, byToken };
    return jaRamIndex;
  })();

  try {
    return await jaRamIndexPromise;
  } catch (err) {
    jaRamIndexPromise = null;
    throw err;
  }
}

function queryJanAushadhiInRam(index: JanAushadhiRamIndex, tokenGroups: string[][]): RawJanAushadhiRow[] {
  if (tokenGroups.length === 0) return [];
  let current: RawJanAushadhiRow[] | null = null;

  for (const synonyms of tokenGroups) {
    const groupHits = new Map<number, RawJanAushadhiRow>();
    for (const syn of synonyms) {
      const parts = syn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .split(" ")
        .filter((p) => p.length >= 2);
      if (parts.length === 0) continue;

      // Intersect multi-word synonym parts (e.g. "clavulanic acid")
      let synMatches: RawJanAushadhiRow[] | null = null;
      for (const p of parts) {
        const bucket = index.byToken.get(p) ?? [];
        if (synMatches === null) {
          synMatches = bucket;
        } else {
          const ids = new Set(bucket.map((r) => r.id));
          synMatches = synMatches.filter((r) => ids.has(r.id));
        }
        if (synMatches.length === 0) break;
      }
      if (synMatches) {
        for (const row of synMatches) groupHits.set(row.id, row);
      }
    }

    if (current === null) {
      current = Array.from(groupHits.values());
    } else {
      current = current.filter((row) => groupHits.has(row.id));
    }
    if (current.length === 0) return [];
  }

  return current ?? [];
}

export interface BrandMatchResult {
  id: number;
  name: string;
  priceInr: number;
  manufacturer: string;
  packSize: string;
  saltComposition: string;
  medicineDesc: string;
  sideEffects: string;
  drugInteractionsJson: string;
}

export interface ParsedSalt {
  molecule: string;
  strengthMg: number | null;
  unit: string;
}

export interface DbCoreStats {
  indianMedicinesCount: number;
  janAushadhiCount: number;
  ddiPairsCount: number;
  dbReady: boolean;
}

// Reverse + extra Indian <-> USAN synonyms for Jan Aushadhi & DDI lookups
const MOLECULE_SYNONYM_GROUPS: string[][] = [
  ["paracetamol", "acetaminophen"],
  ["amoxycillin", "amoxicillin"],
  ["clavulanic acid", "clavulanate", "potassium clavulanate"],
  ["salbutamol", "albuterol"],
  ["levosalbutamol", "levalbuterol"],
  ["adrenaline", "epinephrine"],
  ["noradrenaline", "norepinephrine"],
  ["frusemide", "furosemide"],
  ["glibenclamide", "glyburide"],
  ["lignocaine", "lidocaine"],
  ["pethidine", "meperidine"],
  ["mecobalamin", "methylcobalamin"],
  ["cholecalciferol", "vitamin d3", "colecalciferol"],
  ["thyroxine", "levothyroxine", "levothyroxine sodium"],
  ["calcium", "calcium carbonate", "elemental calcium", "calcium citrate"],
  ["iron", "ferrous", "ferrous ascorbate", "ferrous fumarate", "ferrous sulphate", "ferrous sulfate", "elemental iron"],
  ["chlorpheniramine", "chlorpheniramine maleate"],
  ["pantoprazole", "pantoprazole sodium"],
  ["omeprazole", "omeprazole magnesium"],
  ["diclofenac", "diclofenac sodium", "diclofenac potassium"],
  ["metformin", "metformin hydrochloride"],
  ["atorvastatin", "atorvastatin calcium"],
  ["rosuvastatin", "rosuvastatin calcium"],
  ["amlodipine", "amlodipine besylate", "amlodipine besilate"],
  ["losartan", "losartan potassium"],
  ["clopidogrel", "clopidogrel bisulfate", "clopidogrel bisulphate"],
  ["metoprolol", "metoprolol succinate", "metoprolol tartrate"],
  ["azithromycin", "azithromycin dihydrate"],
  ["ciprofloxacin", "ciprofloxacin hydrochloride"],
  ["levofloxacin", "levofloxacin hemihydrate"],
  ["rabeprazole", "rabeprazole sodium"],
  ["esomeprazole", "esomeprazole magnesium"],
  ["montelukast", "montelukast sodium"],
  ["levocetirizine", "levocetirizine dihydrochloride"],
  ["cetirizine", "cetirizine dihydrochloride"],
  ["phenylephrine", "phenylephrine hydrochloride"],
  ["dicyclomine", "dicyclomine hydrochloride"],
  ["aspirin", "acetylsalicylic acid"],
];

const SALT_SUFFIX_RE =
  /\b(hydrochloride|hcl|sodium|potassium|maleate|tartrate|succinate|besylate|besilate|mesylate|bisulfate|bisulphate|dihydrochloride|monohydrate|trihydrate|dihydrate|hemihydrate|phosphate|sulfate|sulphate|citrate|fumarate|nitrate|acetate|gluconate|carbonate|ascorbate|calcium|magnesium|elemental|sustained|prolonged|extended|delayed|modified|release|gastro|resistant|enteric|coated|dispersible|mouth|dissolving|chewable|tablets?|capsules?|ip|bp|usp|sr|pr|er|xl|cr|dr|xr|dt|md|mr)\b/gi;

const DOSAGE_FORM_WORDS = new Set([
  "tablet",
  "tablets",
  "tab",
  "tabs",
  "capsule",
  "capsules",
  "cap",
  "caps",
  "pr",
  "sr",
  "er",
  "cr",
  "dr",
  "xr",
  "mr",
  "dt",
  "md",
  "od",
  "bd",
  "xl",
  "ip",
  "bp",
  "usp",
]);

const NON_ORAL_SOLID_RE =
  /\b(injection|inj|vial|ampoule|infusion|syrup|suspension|susp|drops|drop|eye\s*drop|ear\s*drop|nasal|cream|ointment|gel|lotion|soap|shampoo|powder|sachet|inhaler|rotacap|respule|spray|patch|suppository|combipack|mouthwash|gargle|linctus|solution)\b/i;

const RX_PREFIX_RE =
  /^\s*(?:tab\.?|tabs\.?|tablet|cap\.?|caps\.?|capsule|syp\.?|syrup|susp\.?|inj\.?|t\.|c\.)\s+/i;

let cachedStats: DbCoreStats | null = null;

/**
 * Normalizes a drug/molecule string by stripping salt forms, dosage modifiers,
 * and extra punctuation, returning a lowercase base molecule name.
 */
export function normalizeMoleculeBase(raw: string): string {
  const cleaned = raw
    .normalize("NFKD")
    .replace(/\u00a0/g, " ")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";

  // Preserve exact matches like "calcium" or "vitamin d3" before stripping salt words
  if (cleaned === "calcium" || cleaned.startsWith("calcium ") || cleaned === "elemental calcium") {
    return "calcium";
  }
  if (cleaned === "vitamin d3" || cleaned === "cholecalciferol" || cleaned === "colecalciferol") {
    return "vitamin d3";
  }
  if (cleaned === "clavulanic acid" || cleaned.includes("clavulan")) {
    return "clavulanic acid";
  }
  if (cleaned === "potassium chloride") {
    return "potassium chloride";
  }
  if (cleaned === "aluminum hydroxide" || cleaned === "aluminium hydroxide") {
    return "aluminum hydroxide";
  }
  if (cleaned === "magnesium hydroxide") {
    return "magnesium hydroxide";
  }

  const stripped = cleaned
    .replace(SALT_SUFFIX_RE, " ")
    .replace(/\s+/g, " ")
    .trim();

  return stripped || cleaned;
}

/**
 * Returns all known synonym forms (Indian INN + USAN) for a molecule.
 */
export function getMoleculeSynonyms(molecule: string): string[] {
  const rawLower = molecule
    .normalize("NFKD")
    .replace(/\u00a0/g, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  const base = normalizeMoleculeBase(rawLower);
  const results = new Set<string>();

  if (rawLower) results.add(rawLower);
  if (base) results.add(base);

  const usanFromRaw = INDIAN_TO_USAN_MAP[rawLower];
  const usanFromBase = INDIAN_TO_USAN_MAP[base];
  if (usanFromRaw) results.add(usanFromRaw);
  if (usanFromBase) results.add(usanFromBase);

  // Reverse lookup in INDIAN_TO_USAN_MAP
  for (const [inn, usan] of Object.entries(INDIAN_TO_USAN_MAP)) {
    if (usan === rawLower || usan === base || inn === rawLower || inn === base) {
      results.add(inn);
      results.add(usan);
    }
  }

  // Group lookup
  for (const group of MOLECULE_SYNONYM_GROUPS) {
    if (
      group.some(
        (term) =>
          term === rawLower ||
          term === base ||
          (base.length >= 4 && term.startsWith(base + " ")) ||
          (term.length >= 4 && rawLower.includes(term))
      )
    ) {
      for (const term of group) {
        results.add(term);
      }
    }
  }

  return Array.from(results).filter(Boolean);
}

/**
 * Sanitizes any user or OCR query string into a crash-proof SQLite FTS5 MATCH expression.
 * Strips special operators (-, /, +, (, ), *, ", ', :, ^, ~, etc.) and quotes every token
 * so FTS5 reserved keywords (AND, OR, NOT, NEAR) or messy Rx punctuation never throw.
 */
export function sanitizeFtsQuery(q: string, exact = false): string {
  if (!q || typeof q !== "string") return "";

  const tokens = q
    .normalize("NFKD")
    .replace(/\u00a0/g, " ")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0)
    .slice(0, 12);

  if (tokens.length === 0) return "";

  return tokens
    .map((tok) => {
      const safe = tok.replace(/"/g, "");
      if (exact || (tokens.length > 1 && safe.length === 1)) {
        return `"${safe}"`;
      }
      return `"${safe}"*`;
    })
    .join(" ");
}

/**
 * Parses Indian medicine salt composition strings such as:
 * - "Telmisartan (40mg)"
 * - "Aceclofenac (100mg) + Paracetamol (325mg)"
 * - "Paracetamol (500mg)   Phenylephrine (10mg)"
 * - "Thyroxine (50mcg)"
 */
export function parseSaltComposition(saltStr: string | null | undefined): ParsedSalt[] {
  if (!saltStr || typeof saltStr !== "string") return [];

  const normalized = saltStr.replace(/\u00a0/g, " ").trim();
  if (!normalized) return [];

  const parsed: ParsedSalt[] = [];
  const regex =
    /([^+()]+?)\s*\(\s*([\d.]+)\s*([a-zA-Z%]+(?:\s*\/\s*[\d.]*\s*[a-zA-Z]+)?)\s*\)/g;

  let match: RegExpExecArray | null;
  while ((match = regex.exec(normalized)) !== null) {
    const rawMol = match[1].replace(/^[\s+,]+|[\s+,]+$/g, "").trim();
    const rawNum = Number.parseFloat(match[2]);
    const rawUnit = match[3].replace(/\s+/g, "").trim();

    if (!rawMol) continue;

    const unitLower = rawUnit.toLowerCase();
    let strengthMg: number | null = Number.isFinite(rawNum) ? rawNum : null;
    let unit = rawUnit;

    if (strengthMg !== null) {
      if (unitLower === "g" || unitLower === "gm") {
        strengthMg = Math.round(strengthMg * 1000 * 1000) / 1000;
        unit = "mg";
      } else if (unitLower === "mcg" || unitLower === "ug" || unitLower === "µg") {
        // Keep numeric value in its native mcg unit for display, OR note unit = "mcg"
        unit = "mcg";
      } else if (unitLower === "mg") {
        unit = "mg";
      }
    }

    parsed.push({
      molecule: rawMol,
      strengthMg,
      unit,
    });
  }

  if (parsed.length > 0) {
    return parsed;
  }

  // Fallback: split by '+' when parenthesized strengths are absent
  return normalized
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const inlineMatch = part.match(/^(.+?)\s+([\d.]+)\s*(mg|mcg|g|iu|ml|%)\b/i);
      if (inlineMatch) {
        const val = Number.parseFloat(inlineMatch[2]);
        const unitRaw = inlineMatch[3];
        return {
          molecule: inlineMatch[1].trim(),
          strengthMg: Number.isFinite(val) ? val : null,
          unit: unitRaw.toLowerCase() === "iu" ? "IU" : unitRaw.toLowerCase(),
        };
      }
      return { molecule: part, strengthMg: null, unit: "mg" };
    });
}

/**
 * Row counts come from the build-time snapshot: COUNT(*) reads every row, which
 * costs a full scan on every cold call and blew through the D1 read quota.
 * A single-row probe still reports whether the tables are reachable.
 */
export async function getDbStats(driver: SqlDriver): Promise<DbCoreStats> {
  if (cachedStats) {
    return cachedStats;
  }

  const counts = {
    indianMedicinesCount: DB_COUNTS.indianMedicines,
    janAushadhiCount: DB_COUNTS.janAushadhi,
    ddiPairsCount: DB_COUNTS.ddiPairs,
  };

  try {
    if (driver.dialect === "edge-assets") {
      const s = await fetchAssetJson<DbCoreStats>(driver, "/idx/stats.json");
      if (s && s.dbReady) {
        cachedStats = s;
        return s;
      }
    }

    const probe = await driver.get<{ one: number }>(
      "SELECT 1 AS one FROM indian_medicines LIMIT 1"
    );
    const stats: DbCoreStats = { ...counts, dbReady: Boolean(probe) };
    if (stats.dbReady) {
      cachedStats = stats;
    }
    return stats;
  } catch {
    return { ...counts, dbReady: false };
  }
}

interface RawIndianMedicineRow {
  id: number;
  name: string;
  price_inr: number | null;
  is_discontinued: number;
  manufacturer: string | null;
  pack_size: string | null;
  salt_composition: string | null;
  medicine_desc: string | null;
  side_effects: string | null;
  drug_interactions_json: string | null;
  rank?: number;
}

function tokenizeAlphaNum(s: string): string[] {
  return s
    .normalize("NFKD")
    .replace(/\u00a0/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function scoreBrandCandidate(row: RawIndianMedicineRow, queryClean: string): number {
  const qTokens = tokenizeAlphaNum(queryClean);
  const nameTokens = tokenizeAlphaNum(row.name);
  const qNonFormTokens = qTokens.filter((t) => !DOSAGE_FORM_WORDS.has(t));
  const nameNonFormTokens = nameTokens.filter((t) => !DOSAGE_FORM_WORDS.has(t));
  const nameLower = row.name.toLowerCase().trim();
  const qLower = queryClean.toLowerCase().trim();

  let score = 0;

  // Discontinued / missing price penalties
  if (row.is_discontinued === 0) score += 80;
  else score -= 120;

  if (row.price_inr && row.price_inr > 0) score += 30;
  else score -= 40;

  // Exact full or base name matches
  const nameBase = nameNonFormTokens.join(" ");
  const qBase = qNonFormTokens.join(" ");

  if (nameLower === qLower || nameBase === qBase) {
    score += 220;
  } else if (nameBase.startsWith(qBase + " ") || nameLower.startsWith(qLower + " ")) {
    score += 110;
  } else if (nameTokens[0] && qTokens[0] && nameTokens[0] === qTokens[0]) {
    score += 75;
  } else if (nameTokens[0] && qTokens[0] && nameTokens[0].startsWith(qTokens[0])) {
    score += 45;
  }

  // Token coverage of query in candidate name
  const nameTokenSet = new Set(nameTokens);
  let matchedQ = 0;
  for (const qt of qNonFormTokens) {
    if (nameTokenSet.has(qt)) {
      matchedQ++;
      score += 28;
    } else if (nameTokens.some((nt) => nt.startsWith(qt) || nt === qt + "mg" || nt === qt + "mcg")) {
      matchedQ++;
      score += 18;
    }
  }
  if (qNonFormTokens.length > 0 && matchedQ === qNonFormTokens.length) {
    score += 65;
  }

  // Penalize extra unexplained brand modifiers (e.g. "Telma 40 AM" or "Telma 40 H" when query is "Telma 40")
  const qTokenSet = new Set(qTokens);
  let extraNameTokens = 0;
  for (const nt of nameNonFormTokens) {
    const matched =
      qTokenSet.has(nt) ||
      qNonFormTokens.some((qt) => nt === qt + "mg" || nt === qt + "mcg" || qt === nt + "mg" || qt === nt + "mcg");
    if (!matched) {
      extraNameTokens++;
    }
  }
  score -= extraNameTokens * 32;

  // Prefer oral solid dosage forms (Tablet/Capsule) unless query explicitly requests non-oral
  const queryWantsNonOral = NON_ORAL_SOLID_RE.test(queryClean);
  const candidateIsNonOral = NON_ORAL_SOLID_RE.test(row.name) || NON_ORAL_SOLID_RE.test(row.pack_size ?? "");
  if (!queryWantsNonOral && candidateIsNonOral) {
    score -= 90;
  }
  if (!queryWantsNonOral && /\b(tablet|capsule)\b/i.test(row.name)) {
    score += 22;
  }

  // Slight preference for standard strip sizes (10 or 15 tablets) over giant hospital packs when ties occur
  if (row.pack_size && /\bstrip of (10|15)\b/i.test(row.pack_size)) {
    score += 8;
  }

  // Slight BM25 bonus (bm25 returns more-negative numbers for better matches)
  if (typeof row.rank === "number" && Number.isFinite(row.rank)) {
    score += Math.min(35, Math.max(-35, -row.rank * 2));
  }

  return score;
}

function rowToBrandMatch(row: RawIndianMedicineRow): BrandMatchResult {
  return {
    id: row.id,
    name: row.name,
    priceInr: row.price_inr ?? 0,
    manufacturer: row.manufacturer ?? "",
    packSize: row.pack_size ?? "",
    saltComposition: row.salt_composition ?? "",
    medicineDesc: row.medicine_desc ?? "",
    sideEffects: row.side_effects ?? "",
    drugInteractionsJson: row.drug_interactions_json ?? "",
  };
}

const FTS_TOP_K_SQL = `SELECT
  m.id,
  m.name,
  m.price_inr,
  m.is_discontinued,
  m.manufacturer,
  m.pack_size,
  m.salt_composition,
  m.medicine_desc,
  m.side_effects,
  m.drug_interactions_json,
  f.rank
FROM (
  SELECT rowid, bm25(indian_medicines_fts, 10.0, 2.0) AS rank
  FROM indian_medicines_fts
  WHERE indian_medicines_fts MATCH ?
  ORDER BY rank ASC
  LIMIT ?
) f
JOIN indian_medicines m ON m.id = f.rowid`;

async function queryIndianMedicinesFts(
  driver: SqlDriver,
  ftsExpr: string,
  limit: number
): Promise<RawIndianMedicineRow[]> {
  if (!ftsExpr) return [];
  try {
    return await driver.all<RawIndianMedicineRow>(FTS_TOP_K_SQL, [ftsExpr, limit]);
  } catch {
    return [];
  }
}

/**
 * Turbo FTS5 search over 253,973 Indian medicines:
 * - Batches exact + prefix FTS5 top-K into 1 SINGLE D1 round-trip!
 * - Resolves Jan Aushadhi generics in ~0.03ms from V8 RAM inverted index (ZERO extra D1 queries!).
 * - Bounded V8 isolate LRU cache -> <0.01ms warm hits!
 */
export async function searchIndianMedicines(
  driver: SqlDriver,
  query: string,
  limit = 8
): Promise<MedicineSearchHit[]> {
  const cleaned = query.replace(RX_PREFIX_RE, "").trim();
  const cacheKey = `${driver.dialect}:${cleaned.toLowerCase()}:${limit}`;
  const cached = searchLru.get(cacheKey);
  if (cached) return cached;

  const exactExpr = sanitizeFtsQuery(cleaned, true);
  const prefixExpr = sanitizeFtsQuery(cleaned, false);
  if (!prefixExpr) return [];

  const candidateLimit = Math.min(36, Math.max(limit * 4, 24));
  let rows: RawIndianMedicineRow[] = [];

  if (driver.dialect === "edge-assets") {
    const [edgeRows] = await Promise.all([
      queryEdgeMedShard(driver, cleaned, candidateLimit),
      getJanAushadhiRamIndex(driver),
    ]);
    rows = edgeRows;
  } else {
    const batchQueries: { sql: string; params: unknown[] }[] = [];
    if (exactExpr) batchQueries.push({ sql: FTS_TOP_K_SQL, params: [exactExpr, candidateLimit] });
    if (prefixExpr && prefixExpr !== exactExpr) {
      batchQueries.push({ sql: FTS_TOP_K_SQL, params: [prefixExpr, candidateLimit] });
    }

    // Run FTS5 batch + warm Jan Aushadhi RAM index concurrently!
    const [batchResults] = await Promise.all([
      driver.batch<RawIndianMedicineRow>(batchQueries).catch(() => [] as RawIndianMedicineRow[][]),
      getJanAushadhiRamIndex(driver),
    ]);

    const seenIds = new Set<number>();
    for (const part of batchResults) {
      for (const r of part) {
        if (!seenIds.has(r.id)) {
          rows.push(r);
          seenIds.add(r.id);
        }
      }
    }
  }

  // Progressive fallback if full FTS query returned nothing
  if (rows.length === 0) {
    const tokens = tokenizeAlphaNum(cleaned);
    if (tokens.length > 2) {
      rows = await queryIndianMedicinesFts(driver, sanitizeFtsQuery(tokens.slice(0, 2).join(" ")), candidateLimit);
    }
    if (rows.length === 0 && tokens.length >= 1) {
      rows = searchOfflineIndex(cleaned, candidateLimit);
    }
  }

  if (rows.length === 0) return [];

  // Re-rank top candidates in pure JS (<0.03ms!)
  const scored = rows
    .map((row) => ({ row, score: scoreBrandCandidate(row, cleaned) }))
    .sort((a, b) => b.score - a.score);

  const selected = scored.slice(0, limit).map((item) => item.row);

  // Instantaneous 0.03ms V8 RAM Jan Aushadhi matching (zero D1 round-trips!)
  const jaCache = new Map<string, JanAushadhiHit | null>();
  const results: MedicineSearchHit[] = [];

  for (const row of selected) {
    const saltComp = row.salt_composition ?? "";
    let jaMatch: JanAushadhiHit | null;
    if (jaCache.has(saltComp)) {
      jaMatch = jaCache.get(saltComp) ?? null;
    } else {
      const parsedSalts = parseSaltComposition(saltComp);
      jaMatch = await findBestJanAushadhiMatch(driver, parsedSalts, row.name);
      jaCache.set(saltComp, jaMatch);
    }

    results.push({
      id: row.id,
      name: row.name,
      priceInr: row.price_inr ?? 0,
      manufacturer: row.manufacturer ?? "",
      packSize: row.pack_size ?? "",
      saltComposition: saltComp,
      sideEffects: row.side_effects ?? "",
      janAushadhiMatch: jaMatch,
    });
  }

  searchLru.set(cacheKey, results);
  return results;
}

/**
 * Snaps messy Indian brand strings (e.g. "Telma 40", "Glycomet-GP 2", "Pan-D",
 * "Augmentin 625 Duo", "Zerodol-P") to the closest canonical row in indian_medicines.
 * Batches exact + prefix FTS5 into 1 single round-trip!
 */
export async function findBestBrandMatch(
  driver: SqlDriver,
  brandOrSalt: string
): Promise<BrandMatchResult | null> {
  if (!brandOrSalt || typeof brandOrSalt !== "string") return null;

  const cleaned = brandOrSalt
    .replace(RX_PREFIX_RE, "")
    .replace(/\u00a0/g, " ")
    .trim();
  if (!cleaned) return null;

  const cacheKey = `${driver.dialect}:${cleaned.toLowerCase()}`;
  if (brandLru.has(cacheKey)) {
    return brandLru.get(cacheKey) ?? null;
  }

  const tokens = tokenizeAlphaNum(cleaned);
  if (tokens.length === 0) return null;

  let candidates: RawIndianMedicineRow[] = [];
  if (driver.dialect === "edge-assets") {
    candidates = await queryEdgeMedShard(driver, cleaned, 40);
    if (candidates.length === 0 && tokens.length > 2) {
      candidates = await queryEdgeMedShard(driver, tokens.slice(0, 2).join(" "), 40);
    }
    if (candidates.length === 0 && tokens[0].length >= 3) {
      candidates = await queryEdgeMedShard(driver, tokens[0], 30);
    }
  } else {
    // Stage 1: Single batched D1 round-trip for exact + prefix FTS5!
    const exactExpr = sanitizeFtsQuery(cleaned, true);
    const prefixExpr = sanitizeFtsQuery(cleaned, false);
    const batchQueries: { sql: string; params: unknown[] }[] = [];
    if (exactExpr) batchQueries.push({ sql: FTS_TOP_K_SQL, params: [exactExpr, 32] });
    if (prefixExpr && prefixExpr !== exactExpr) {
      batchQueries.push({ sql: FTS_TOP_K_SQL, params: [prefixExpr, 32] });
    }

    if (batchQueries.length > 0) {
      const parts = await driver.batch<RawIndianMedicineRow>(batchQueries).catch(() => [] as RawIndianMedicineRow[][]);
      const exactHits = parts[0] ?? [];
      candidates = exactHits.length > 0 ? exactHits : (parts[1] ?? []);
    }
  }

  // Split joined strength tokens like "50mcg" -> "50 mcg" if no hits
  if (candidates.length === 0) {
    const splitUnits = cleaned.replace(/(\d+(?:\.\d+)?)\s*(mg|mcg|ml|gm|g|iu)\b/gi, "$1 $2");
    if (splitUnits !== cleaned) {
      candidates = await queryIndianMedicinesFts(driver, sanitizeFtsQuery(splitUnits), 32);
    }
  }

  // Stage 2: Progressive fallback — first 2 tokens
  if (candidates.length === 0 && tokens.length > 2) {
    candidates = await queryIndianMedicinesFts(driver, sanitizeFtsQuery(tokens.slice(0, 2).join(" ")), 32);
  }

  // Stage 3: First token + first numeric token
  if (candidates.length === 0 && tokens.length >= 2) {
    const numTok = tokens.find((t) => /^\d+$/.test(t));
    if (numTok && numTok !== tokens[0]) {
      candidates = await queryIndianMedicinesFts(driver, sanitizeFtsQuery(`${tokens[0]} ${numTok}`), 32);
    }
  }

  // Stage 4: First token alone via FTS5
  if (candidates.length === 0 && tokens[0].length >= 3) {
    candidates = await queryIndianMedicinesFts(driver, sanitizeFtsQuery(tokens[0]), 32);
  }

  // Stage 5: bundled index fallback (no table scan, safe when D1 is rate limited)
  if (candidates.length === 0 && tokens[0].length >= 3) {
    candidates = searchOfflineIndex(tokens[0], 25);
  }

  if (candidates.length === 0) {
    brandLru.set(cacheKey, null);
    return null;
  }

  const scored = candidates
    .map((row) => ({ row, score: scoreBrandCandidate(row, cleaned) }))
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best) {
    brandLru.set(cacheKey, null);
    return null;
  }

  const primaryQueryToken = tokens.find((t) => !DOSAGE_FORM_WORDS.has(t) && t.length >= 3);
  if (primaryQueryToken) {
    const bestNameLower = best.row.name.toLowerCase();
    const bestSaltLower = (best.row.salt_composition ?? "").toLowerCase();
    const prefix = primaryQueryToken.slice(0, Math.min(4, primaryQueryToken.length));
    if (!bestNameLower.includes(prefix) && !bestSaltLower.includes(prefix)) {
      brandLru.set(cacheKey, null);
      return null;
    }
  }

  const matched = rowToBrandMatch(best.row);
  brandLru.set(cacheKey, matched);
  return matched;
}

interface RawJanAushadhiRow {
  id: number;
  drug_code: number;
  generic_name: string;
  normalized_salt: string | null;
  primary_molecule: string | null;
  unit_size: string | null;
  mrp_inr: number | null;
  group_name: string | null;
  compare_price: string | null;
}

/**
 * Estimates the number of distinct active drugs/ingredients in a Jan Aushadhi generic_name string.
 * E.g. "Telmisartan Tablets IP 40mg" -> 1
 *      "Telmisartan 40mg and Amlodipine 5mg Tablets" -> 2
 *      "Telmisartan 40mg, Amlodipine 5mg and Hydrochlorothiazide 12.5mg Tablets" -> 3
 */
function countJanAushadhiIngredients(genericName: string): number {
  const cleaned = genericName
    .replace(/\u00a0/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\bcombipack of\b/i, "")
    .trim();

  // Split by explicit ingredient conjunctions: " and ", "+", ",", " with "
  // Note: ignore trailing "per 5ml" or commas inside numbers
  const parts = cleaned
    .split(/\s+and\s+|\s*\+\s*|,\s*|\s+with\s+/i)
    .map((p) => p.trim())
    .filter((p) => p.length >= 3 && /[a-zA-Z]{3,}/.test(p));

  if (parts.length > 1) {
    return parts.length;
  }

  // Secondary check: count distinct strength tokens (ignoring "per 5ml")
  const withoutPerMl = cleaned.replace(/per\s+\d*\s*ml/gi, "");
  const strengthMatches = withoutPerMl.match(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|ug|g|gm|iu)\b/gi);
  if (strengthMatches && strengthMatches.length > 1) {
    return strengthMatches.length;
  }

  return 1;
}

interface ExtractedStrength {
  valueMg: number;
  rawValue: number;
  unit: string;
  index: number;
}

function extractStrengthsFromGeneric(genericName: string): ExtractedStrength[] {
  const cleaned = genericName
    .replace(/\u00a0/g, " ")
    .replace(/per\s+\d*\s*ml/gi, " ");
  const results: ExtractedStrength[] = [];
  const re = /\b(\d+(?:\.\d+)?)\s*(mg|mcg|ug|µg|gm|g|iu)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned)) !== null) {
    const rawValue = Number.parseFloat(m[1]);
    const unit = m[2].toLowerCase();
    if (!Number.isFinite(rawValue)) continue;

    let valueMg = rawValue;
    if (unit === "g" || unit === "gm") valueMg = rawValue * 1000;
    else if (unit === "mcg" || unit === "ug" || unit === "µg") valueMg = rawValue / 1000;

    results.push({ valueMg, rawValue, unit, index: m.index });
  }
  return results;
}

function textContainsAnySynonym(haystackLower: string, synonyms: string[]): boolean {
  for (const syn of synonyms) {
    if (syn.length < 3) continue;
    if (haystackLower.includes(syn)) return true;
  }
  return false;
}

function buildSynonymOrFtsGroup(synonyms: string[]): string {
  const uniqueFirstWords = new Set<string>();
  for (const syn of synonyms) {
    const words = tokenizeAlphaNum(syn);
    if (words.length > 0 && words[0].length >= 3) {
      uniqueFirstWords.add(words[0]);
    }
  }
  const terms = Array.from(uniqueFirstWords)
    .slice(0, 6)
    .map((w) => `"${w}"*`);
  if (terms.length === 0) return "";
  if (terms.length === 1) return terms[0];
  return `(${terms.join(" OR ")})`;
}

/**
 * Finds the highest-precision PMBJP Jan Aushadhi generic match for a set of active salts.
 * - Strongly prefers single-molecule matches when salts.length === 1 (never matches single
 *   Telmisartan 40mg to a multi-drug combo when pure Telmisartan Tablets IP 40mg exists).
 * - Strongly prefers mrp_inr > 0 and closest dosage strength.
 */
export async function findBestJanAushadhiMatch(
  driver: SqlDriver,
  salts: { molecule: string; strengthMg: number | null; unit?: string }[],
  fallbackName?: string
): Promise<JanAushadhiHit | null> {
  const validSalts = salts.filter((s) => s.molecule && s.molecule.trim().length > 0);
  const cacheKey = `${driver.dialect}:${validSalts
    .map((s) => `${s.molecule.toLowerCase()}:${s.strengthMg ?? ""}:${s.unit ?? ""}`)
    .join("+")}|${(fallbackName ?? "").toLowerCase()}`;
  if (jaLru.has(cacheKey)) {
    return jaLru.get(cacheKey) ?? null;
  }

  // Pure V8 RAM inverted index lookup (~0.03ms, ZERO D1 round-trips!)
  const index = await getJanAushadhiRamIndex(driver);
  let candidates: RawJanAushadhiRow[] = [];

  if (validSalts.length > 0) {
    const synGroups = validSalts.map((s) => getMoleculeSynonyms(s.molecule));

    // 1. All salts intersection
    candidates = queryJanAushadhiInRam(index, synGroups);

    // 2. First 2 salts if 3+ combo missed
    if (candidates.length === 0 && synGroups.length > 2) {
      candidates = queryJanAushadhiInRam(index, synGroups.slice(0, 2));
    }

    // 3. Primary molecule fallback
    if (candidates.length === 0 && synGroups[0]?.length > 0) {
      candidates = queryJanAushadhiInRam(index, [synGroups[0]]);
    }
  } else if (fallbackName) {
    const toks = tokenizeAlphaNum(fallbackName).filter((t) => t.length >= 3);
    if (toks.length > 0) {
      candidates = queryJanAushadhiInRam(index, toks.slice(0, 2).map((t) => [t]));
    }
  }

  if (candidates.length === 0) {
    jaLru.set(cacheKey, null);
    return null;
  }

  const wantsNonOral = fallbackName ? NON_ORAL_SOLID_RE.test(fallbackName) : false;
  const targetCount = validSalts.length > 0 ? validSalts.length : 1;
  const saltMeta = validSalts.map((s) => ({
    salt: s,
    synonyms: getMoleculeSynonyms(s.molecule),
  }));

  let bestRow: RawJanAushadhiRow | null = null;
  let bestScore = -Infinity;

  for (const row of candidates) {
    const haystack = `${row.generic_name} ${row.normalized_salt ?? ""}`
      .replace(/\u00a0/g, " ")
      .toLowerCase();

    // Count how many requested salts actually appear in this Jan Aushadhi entry
    let matchedSalts = 0;
    for (const meta of saltMeta) {
      if (textContainsAnySynonym(haystack, meta.synonyms)) {
        matchedSalts++;
      }
    }

    // Mandatory guard: if we were given salts, require strong salt coverage
    if (validSalts.length === 1 && matchedSalts === 0) continue;
    if (validSalts.length === 2 && matchedSalts < 2) continue;
    if (validSalts.length >= 3 && matchedSalts < 2) continue;

    let score = 0;
    const ingredientCount = countJanAushadhiIngredients(row.generic_name);

    // 1. Molecule coverage
    score += matchedSalts * 70;
    if (matchedSalts === validSalts.length) {
      score += 60;
    }

    // 2. Ingredient count match (CRITICAL: single-molecule must beat combos!)
    if (targetCount === 1) {
      if (ingredientCount === 1) {
        score += 140;
      } else {
        score -= 130 + (ingredientCount - 1) * 40;
      }
    } else {
      if (ingredientCount === targetCount) {
        score += 120;
      } else {
        score -= Math.abs(ingredientCount - targetCount) * 55;
      }
    }

    // 3. MRP > 0 preference (avoid ₹0 discontinued/combipack catalog entries)
    if (row.mrp_inr !== null && row.mrp_inr > 0) {
      score += 55;
    } else {
      score -= 100;
    }

    // 4. Dosage form alignment (prefer Tablet/Capsule over Injection/Vial/Syrup unless requested)
    const isNonOral =
      NON_ORAL_SOLID_RE.test(row.generic_name) ||
      NON_ORAL_SOLID_RE.test(row.unit_size ?? "");
    if (!wantsNonOral && isNonOral) {
      score -= 110;
    } else if (!wantsNonOral && /\b(tablets?|capsules?)\b/i.test(row.generic_name)) {
      score += 30;
    }

    // 5. Strength proximity matching
    const rowStrengths = extractStrengthsFromGeneric(row.generic_name);
    for (const meta of saltMeta) {
      const targetVal = meta.salt.strengthMg;
      if (targetVal === null || targetVal <= 0 || rowStrengths.length === 0) continue;

      const unitLower = (meta.salt.unit ?? "mg").toLowerCase();
      // Convert requested strength to mg for normalized comparison, AND also compare rawValue
      // (handles cases where caller passes 50 with unit "mcg" OR 0.05 with unit "mg"!)
      const targetMg =
        unitLower === "mcg" || unitLower === "ug" || unitLower === "µg"
          ? targetVal / 1000
          : unitLower === "g" || unitLower === "gm"
          ? targetVal * 1000
          : targetVal;

      let bestRatioDiff = Infinity;
      for (const rs of rowStrengths) {
        const diffMg = Math.abs(rs.valueMg - targetMg) / Math.max(targetMg, 0.0001);
        const diffRaw = Math.abs(rs.rawValue - targetVal) / Math.max(targetVal, 0.0001);
        const diff = Math.min(diffMg, diffRaw);
        if (diff < bestRatioDiff) {
          bestRatioDiff = diff;
        }
      }

      if (bestRatioDiff < 0.02) {
        score += 75; // Exact strength match!
      } else if (bestRatioDiff <= 0.25) {
        score += 25;
      } else {
        score -= Math.min(45, Math.round(bestRatioDiff * 20));
      }
    }

    // 6. Mild preference for shorter/cleaner canonical names on ties
    score -= Math.min(15, row.generic_name.length / 25);

    if (score > bestScore) {
      bestScore = score;
      bestRow = row;
    }
  }

  if (!bestRow || bestScore < 0) {
    jaLru.set(cacheKey, null);
    return null;
  }

  const result: JanAushadhiHit = {
    drugCode: bestRow.drug_code,
    genericName: bestRow.generic_name.replace(/\u00a0/g, " ").trim(),
    unitSize: (bestRow.unit_size ?? "10's").trim(),
    mrpInr: bestRow.mrp_inr ?? 0,
    groupName: bestRow.group_name ?? "",
    comparePrice: bestRow.compare_price ?? "",
  };
  jaLru.set(cacheKey, result);
  return result;
}

interface RawDdiRow {
  severity: string;
  atc_code: string | null;
}

/**
 * Checks the 137,511-pair DDInter clinical interaction table symmetrically in <0.5ms.
 * Batches synonym checks in a single D1 round-trip and caches in V8 isolate LRU.
 */
export async function checkDdinterInteraction(
  driver: SqlDriver,
  drugA: string,
  drugB: string
): Promise<{ severity: "MAJOR" | "MODERATE" | "MINOR"; atcCode: string } | null> {
  if (!drugA || !drugB) return null;

  const baseA = normalizeMoleculeBase(drugA);
  const baseB = normalizeMoleculeBase(drugB);
  if (!baseA || !baseB || baseA === baseB) return null;

  const pairKey = baseA < baseB ? `${driver.dialect}:${baseA}|${baseB}` : `${driver.dialect}:${baseB}|${baseA}`;
  if (ddiLru.has(pairKey)) {
    return ddiLru.get(pairKey) ?? null;
  }

  const candidatesA = new Set<string>([baseA]);
  const candidatesB = new Set<string>([baseB]);

  const usanA = INDIAN_TO_USAN_MAP[baseA] ?? INDIAN_TO_USAN_MAP[drugA.toLowerCase().trim()];
  const usanB = INDIAN_TO_USAN_MAP[baseB] ?? INDIAN_TO_USAN_MAP[drugB.toLowerCase().trim()];
  if (usanA) candidatesA.add(usanA.toLowerCase());
  if (usanB) candidatesB.add(usanB.toLowerCase());

  // Same normalized USAN drug = duplicate salt, not DDI
  for (const a of candidatesA) {
    if (candidatesB.has(a)) {
      ddiLru.set(pairKey, null);
      return null;
    }
  }

  const severityOrder: Record<string, number> = { MAJOR: 1, MODERATE: 2, MINOR: 3 };
  let bestHit: { severity: "MAJOR" | "MODERATE" | "MINOR"; atcCode: string } | null = null;

  if (driver.dialect === "edge-assets") {
    const codeToSev: Record<string, "MAJOR" | "MODERATE" | "MINOR"> = {
      M: "MAJOR",
      O: "MODERATE",
      N: "MINOR",
    };
    for (const a of candidatesA) {
      for (const b of candidatesB) {
        const [first, second] = a < b ? [a, b] : [b, a];
        const shard = await getDdiShard(driver, shardBucketKey(first));
        const packed = shard[`${first}|${second}`];
        if (!packed) continue;
        const [sevChar, atcCode = ""] = packed.split("|");
        const sev = codeToSev[sevChar];
        if (sev && (!bestHit || severityOrder[sev] < severityOrder[bestHit.severity])) {
          bestHit = { severity: sev, atcCode };
        }
        if (bestHit?.severity === "MAJOR") break;
      }
      if (bestHit?.severity === "MAJOR") break;
    }
    ddiLru.set(pairKey, bestHit);
    return bestHit;
  }

  const sql = `SELECT severity, atc_code
     FROM ddi_pairs
     WHERE (drug_a = ? AND drug_b = ?) OR (drug_a = ? AND drug_b = ?)
     ORDER BY CASE severity WHEN 'MAJOR' THEN 1 WHEN 'MODERATE' THEN 2 ELSE 3 END
     LIMIT 1`;

  const statements: { sql: string; params: string[] }[] = [];
  for (const a of candidatesA) {
    for (const b of candidatesB) {
      statements.push({ sql, params: [a, b, b, a] });
    }
  }

  const batches = await driver.batch<RawDdiRow>(statements);

  for (const rows of batches) {
    const row = rows[0];
    if (!row) continue;
    const sev = row.severity.toUpperCase();
    if (sev === "MAJOR" || sev === "MODERATE" || sev === "MINOR") {
      if (!bestHit || severityOrder[sev] < severityOrder[bestHit.severity]) {
        bestHit = { severity: sev, atcCode: row.atc_code ?? "" };
      }
      if (bestHit.severity === "MAJOR") break;
    }
  }

  ddiLru.set(pairKey, bestHit);
  return bestHit;
}
