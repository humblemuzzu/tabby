import {
  CURATED_INDIAN_DDI_RULES,
  DRUG_LAB_CONFLICT_RULES,
  ICMR_BIOMARKER_SPECS,
  INDIAN_TO_USAN_MAP,
  NABH_LASA_RULES,
  NARROW_THERAPEUTIC_INDEX_MOLECULES,
  type ActiveSalt,
  type BiomarkerRefSpec,
  type BiomarkerStatus,
  type CrossMarkerPattern,
  type DecodedBiomarker,
  type DecodedMedication,
  type FdaCitation,
  type GenericSavingsItem,
  type GenericSavingsSummary,
  type PatientContext,
  type RawExtractedBiomarker,
  type RawExtractedMedication,
  type SafetyAlert,
  type ScheduleSlots,
  type SeverityLevel,
} from "../../../../packages/shared/src";
import type { SqlDriver } from "../db/driver";
import {
  checkDdinterInteraction,
  findBestBrandMatch,
  findBestJanAushadhiMatch,
  getMoleculeSynonyms,
  normalizeMoleculeBase,
  parseSaltComposition,
  type BrandMatchResult,
} from "../db/queries";

export interface ClinicalEngineInput {
  driver: SqlDriver;
  rawMedications: RawExtractedMedication[];
  rawBiomarkers: RawExtractedBiomarker[];
  context: PatientContext;
  fdaCitationsByMolecule?: Record<string, FdaCitation | null>;
  rxcuiByMolecule?: Record<string, string | null>;
}

export interface ClinicalEngineOutput {
  overallSafetyScore: number;
  emergencyTriageBanner: string | null;
  medications: DecodedMedication[];
  biomarkers: DecodedBiomarker[];
  crossMarkerPatterns: CrossMarkerPattern[];
  safetyAlerts: SafetyAlert[];
  savings: GenericSavingsSummary;
  dbQueryMs: number;
  ddiPairsChecked: number;
}

interface InternalMedRecord {
  med: DecodedMedication;
  dbMatch: BrandMatchResult | null;
}

interface InternalBioRecord {
  bio: DecodedBiomarker;
  spec: BiomarkerRefSpec | null;
}

const CONFIDENCE_LOCK_THRESHOLD = 0.65;

const LEVOTHYROXINE_TERMS = ["levothyroxine", "thyroxine"];
const FLUOROQUINOLONE_TETRACYCLINE_TERMS = [
  "ciprofloxacin",
  "levofloxacin",
  "ofloxacin",
  "norfloxacin",
  "moxifloxacin",
  "doxycycline",
  "minocycline",
];
const CATION_BINDER_TERMS = [
  "calcium",
  "calcium carbonate",
  "elemental calcium",
  "iron",
  "ferrous",
  "ferric",
  "sucralfate",
  "aluminum hydroxide",
  "aluminium hydroxide",
  "magnesium hydroxide",
];
const ANTIBIOTIC_CATION_BINDER_TERMS = [...CATION_BINDER_TERMS, "zinc"];

const ALLERGY_CLASS_MAP: Record<string, string[]> = {
  penicillin: ["amoxicillin", "amoxycillin", "ampicillin", "penicillin", "piperacillin", "cloxacillin", "clavulanic acid"],
  amoxicillin: ["amoxicillin", "amoxycillin"],
  sulfa: ["sulfamethoxazole", "sulfasalazine", "cotrimoxazole", "sulfadiazine"],
  nsaid: ["ibuprofen", "diclofenac", "aceclofenac", "naproxen", "mefenamic acid", "ketorolac", "piroxicam", "nimesulide", "indomethacin"],
  aspirin: ["aspirin", "acetylsalicylic acid"],
  cephalosporin: ["cefixime", "cefpodoxime", "cefuroxime", "ceftriaxone", "cefotaxime", "cephalexin"],
  paracetamol: ["paracetamol", "acetaminophen"],
  acetaminophen: ["paracetamol", "acetaminophen"],
};

const HIGH_RISK_DUPLICATE_MOLECULES = new Set([
  "paracetamol",
  "acetaminophen",
  "ibuprofen",
  "diclofenac",
  "aceclofenac",
  "naproxen",
  "aspirin",
  "clopidogrel",
  "warfarin",
  "metformin",
  "glimepiride",
  "gliclazide",
  "glibenclamide",
  "telmisartan",
  "losartan",
  "amlodipine",
  "metoprolol",
  "atenolol",
  "atorvastatin",
  "rosuvastatin",
  "levothyroxine",
  "pantoprazole",
  "omeprazole",
  "domperidone",
]);

function getCanonicalKey(molecule: string): string {
  const base = normalizeMoleculeBase(molecule);
  if (base === "acetaminophen" || base === "paracetamol") return "paracetamol";
  if (base === "amoxycillin" || base === "amoxicillin") return "amoxicillin";
  if (base === "thyroxine" || base === "levothyroxine") return "levothyroxine";
  if (base === "frusemide" || base === "furosemide") return "furosemide";
  if (base === "cholecalciferol" || base === "colecalciferol" || base === "vitamin d3") return "vitamin d3";
  if (base === "mecobalamin" || base === "methylcobalamin") return "methylcobalamin";
  return base;
}

function getAllNormalizedKeys(molecule: string): string[] {
  const keys = new Set<string>();
  const rawLower = molecule.toLowerCase().trim();
  const base = normalizeMoleculeBase(molecule);
  const canonical = getCanonicalKey(molecule);

  if (rawLower) keys.add(rawLower);
  if (base) keys.add(base);
  if (canonical) keys.add(canonical);

  for (const syn of getMoleculeSynonyms(molecule)) {
    keys.add(syn);
  }
  const usan = INDIAN_TO_USAN_MAP[base] ?? INDIAN_TO_USAN_MAP[rawLower];
  if (usan) keys.add(usan);

  return Array.from(keys);
}

function medHasAnyMolecule(med: DecodedMedication, targets: string[]): boolean {
  const normalizedTargets = targets.map((t) => t.toLowerCase().trim());
  for (const salt of med.salts) {
    const saltKeys = getAllNormalizedKeys(salt.molecule);
    for (const sk of saltKeys) {
      for (const target of normalizedTargets) {
        if (sk === target || sk.includes(target) || (sk.length >= 4 && target.includes(sk))) {
          return true;
        }
      }
    }
  }
  return false;
}

function lookupByMoleculeMap<T>(
  map: Record<string, T | null> | undefined,
  molecule: string
): T | null {
  if (!map) return null;
  const keys = getAllNormalizedKeys(molecule);
  for (const k of keys) {
    if (Object.prototype.hasOwnProperty.call(map, k) && map[k] != null) {
      return map[k] as T;
    }
  }
  // Case-insensitive fallback scan over map keys
  const keySet = new Set(keys);
  for (const [entryKey, val] of Object.entries(map)) {
    if (val != null && keySet.has(entryKey.toLowerCase().trim())) {
      return val;
    }
  }
  return null;
}

function inferTherapeuticClass(salts: ActiveSalt[], medicineDesc?: string): string {
  const joined = salts.map((s) => getCanonicalKey(s.molecule)).join(" ");

  if (/\b(clopidogrel|aspirin|prasugrel|ticagrelor|warfarin|apixaban|rivaroxaban)\b/.test(joined)) {
    return "Blood Thinner (Antiplatelet / Anticoagulant)";
  }
  if (/\b(metformin|glimepiride|gliclazide|glibenclamide|sitagliptin|vildagliptin|teneligliptin|empagliflozin|dapagliflozin|voglibose|insulin)\b/.test(joined)) {
    return "Antidiabetic (Blood Sugar Control)";
  }
  if (/\b(telmisartan|losartan|olmesartan|ramipril|enalapril|amlodipine|cilnidipine|metoprolol|atenolol|bisoprolol|propranolol|nebivolol|hydrochlorothiazide|chlorthalidone|furosemide|spironolactone)\b/.test(joined)) {
    return "Blood Pressure / Cardiac Medicine";
  }
  if (/\b(atorvastatin|rosuvastatin|simvastatin|fenofibrate)\b/.test(joined)) {
    return "Cholesterol Lowering (Statin)";
  }
  if (/\b(levothyroxine|thyroxine)\b/.test(joined)) {
    return "Thyroid Hormone Replacement";
  }
  if (/\b(pantoprazole|omeprazole|rabeprazole|esomeprazole|lansoprazole|famotidine|ranitidine|domperidone)\b/.test(joined)) {
    return "Acidity / Gastric Protection (PPI)";
  }
  if (/\b(aceclofenac|diclofenac|ibuprofen|naproxen|mefenamic|ketorolac|piroxicam|nimesulide)\b/.test(joined)) {
    return "Pain & Inflammation (NSAID)";
  }
  if (/\b(paracetamol|acetaminophen)\b/.test(joined)) {
    return "Fever & Pain Reliever (Analgesic)";
  }
  if (/\b(amoxicillin|azithromycin|ciprofloxacin|levofloxacin|ofloxacin|cefixime|cefpodoxime|cefuroxime|doxycycline|metronidazole|clarithromycin)\b/.test(joined)) {
    return "Antibiotic (Infection Treatment)";
  }
  if (/\b(calcium|vitamin d3|methylcobalamin|iron|ferrous|folic acid|zinc)\b/.test(joined)) {
    return "Vitamin & Mineral Supplement";
  }
  if (/\b(cetirizine|levocetirizine|fexofenadine|montelukast|chlorpheniramine|phenylephrine)\b/.test(joined)) {
    return "Allergy / Cold Relief";
  }

  if (medicineDesc && medicineDesc.trim().length > 0) {
    const firstSentence = medicineDesc.split(/[.!?]/)[0]?.trim();
    if (firstSentence && firstSentence.length <= 70) {
      return firstSentence;
    }
  }
  return "Prescription Medication";
}

function buildDefaultTimingRule(
  med: { salts: ActiveSalt[]; mealRelation: RawExtractedMedication["mealRelation"] },
  specialInstructions: string | null
): string {
  const keys = med.salts.map((s) => getCanonicalKey(s.molecule));

  if (keys.includes("levothyroxine")) {
    return "STRICT: Take early morning on an EMPTY stomach with plain water, 30–60 min before tea/breakfast. Keep 4-hour gap from Calcium & Iron.";
  }
  if (keys.includes("metformin")) {
    return "Take WITH or immediately AFTER meals to reduce stomach upset.";
  }
  if (keys.some((k) => ["pantoprazole", "omeprazole", "rabeprazole", "esomeprazole"].includes(k))) {
    return "Take 30 minutes BEFORE breakfast on an empty stomach for best acid control.";
  }
  if (keys.some((k) => ["aceclofenac", "diclofenac", "ibuprofen", "naproxen", "mefenamic acid"].includes(k))) {
    return "Take strictly AFTER food with water; avoid long-term unmonitored use.";
  }
  if (keys.includes("clopidogrel")) {
    return "Take at the same time daily. Never stop abruptly without consulting your cardiologist.";
  }

  if (specialInstructions && specialInstructions.trim().length > 0) {
    return specialInstructions.trim();
  }

  switch (med.mealRelation) {
    case "EMPTY_STOMACH":
      return "Take on an empty stomach with plain water at least 30 minutes before food.";
    case "BEFORE_FOOD":
      return "Take 20–30 minutes before meals.";
    case "WITH_FOOD":
      return "Take with your meal for best absorption and stomach comfort.";
    case "AFTER_FOOD":
      return "Take after meals with a full glass of water.";
    default:
      return "Take at a consistent time every day as prescribed.";
  }
}

function formatSideEffects(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (cleaned.length <= 150) return cleaned;
  return `${cleaned.slice(0, 147).trimEnd()}...`;
}

function getDailyDoseCount(slots: ScheduleSlots): number {
  const scheduled =
    (slots.earlyMorningEmpty || 0) +
    (slots.morningAfterFood || 0) +
    (slots.afternoon || 0) +
    (slots.night || 0);
  if (scheduled > 0) return scheduled;
  return slots.sos ? 1 : 0;
}

function saltStrengthInMg(salt: ActiveSalt): number | null {
  if (salt.strengthMg === null || !Number.isFinite(salt.strengthMg)) return null;
  const u = (salt.unit || "mg").toLowerCase().trim();
  if (u === "mg") return salt.strengthMg;
  if (u === "g" || u === "gm") return salt.strengthMg * 1000;
  if (u === "mcg" || u === "ug" || u === "µg") return salt.strengthMg / 1000;
  return null;
}

function parsePackUnitCount(packStr: string | null | undefined): number {
  if (!packStr) return 10;
  const clean = packStr.toLowerCase();

  // Matches "strip of 15 tablets", "bottle of 120 tablets", "box of 30"
  const ofMatch = clean.match(/\bof\s+(\d+)\b/);
  if (ofMatch) {
    const n = Number.parseInt(ofMatch[1], 10);
    if (n > 0 && n <= 500) return n;
  }

  // Matches Jan Aushadhi "10's", "15's", "6's", "10s"
  const aposMatch = clean.match(/\b(\d+)\s*'?\s*s\b/);
  if (aposMatch) {
    const n = Number.parseInt(aposMatch[1], 10);
    if (n > 0 && n <= 500) return n;
  }

  // Fallback first integer
  const numMatch = clean.match(/\b(\d+)\b/);
  if (numMatch) {
    const n = Number.parseInt(numMatch[1], 10);
    if (n >= 2 && n <= 500) return n;
  }

  return 10;
}

function isUnitCompatibleWithSpec(rawUnit: string, spec: BiomarkerRefSpec): boolean {
  const u = (rawUnit || "").toLowerCase().replace(/\s+/g, "");
  if (!u) return true;
  if (/hpf|lpf|ratio|index/.test(u)) return false;
  if (spec.id === "hba1c" && u.includes("mmol")) return false; // IFCC mmol/mol != NGSP %
  if (spec.id === "creatinine" && !u.includes("mg") && !u.includes("dl")) return false;
  return true;
}

function normalizeValueForCriticalCheck(value: number, rawUnit: string, spec: BiomarkerRefSpec | null): number {
  if (!spec) return value;
  const u = (rawUnit || "").toLowerCase().replace(/\s+/g, "");
  if (spec.id === "platelets" || spec.id === "wbc") {
    if (/lakh/.test(u)) return value * 100000;
    if (/10\^?9|10\^?3|10e3|thou|k\/|×10/.test(u) || (spec.id === "platelets" && value < 2000 && !u.includes("lakh"))) {
      return value * 1000;
    }
  }
  return value;
}

function matchBiomarkerSpec(rawName: string, rawUnit = ""): BiomarkerRefSpec | null {
  const rawLower = rawName.toLowerCase().trim();
  const unitLower = (rawUnit || "").toLowerCase().trim();

  // Never let ratios, urine microscopy, Non-HDL, or IFCC mmol/mol collide with base serum specs!
  if (
    /\bratio\b|\bnon[\s-]?hdl\b|\burine\b|\bdirect\s+bilirubin|\bindirect\s+bilirubin|\bmpv\b|\bpdw\b|\brdw\b|\bpct\b|\bmean\s+platelet|\babsolute\s+(?:lymph|neutro|mono|eosino|baso)|\bestimated\s+average\s+glucose|\beag\b/i.test(
      rawLower
    ) ||
    rawLower.includes("/") ||
    /\/hpf|\/lpf|\bratio\b|mmol\/mol/i.test(unitLower)
  ) {
    return null;
  }

  const norm = rawLower
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9+\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Pass 1: Exact match against canonicalName or alias
  for (const spec of ICMR_BIOMARKER_SPECS) {
    if (!isUnitCompatibleWithSpec(rawUnit, spec)) continue;
    if (spec.canonicalName.toLowerCase() === rawLower) return spec;
    for (const alias of spec.aliases) {
      if (alias.toLowerCase() === rawLower || alias.toLowerCase() === norm) {
        return spec;
      }
    }
  }

  // Pass 2: Longest alias substring match
  let bestSpec: BiomarkerRefSpec | null = null;
  let bestAliasLen = 0;

  for (const spec of ICMR_BIOMARKER_SPECS) {
    if (!isUnitCompatibleWithSpec(rawUnit, spec)) continue;
    for (const alias of spec.aliases) {
      const a = alias.toLowerCase();
      if (a.length < 2) continue;
      const wordBoundaryRe = new RegExp(`(?:^|[^a-z0-9])${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`, "i");
      if (wordBoundaryRe.test(rawLower) || wordBoundaryRe.test(norm)) {
        if (a.length > bestAliasLen) {
          bestAliasLen = a.length;
          bestSpec = spec;
        }
      }
    }
  }

  return bestSpec;
}

function computeBiomarkerPosition(
  value: number,
  refMin: number | null,
  refMax: number | null
): number {
  if (refMin !== null && refMax !== null && refMax > refMin) {
    const span = refMax - refMin;
    if (value >= refMin && value <= refMax) {
      return Math.round(25 + ((value - refMin) / span) * 50);
    }
    if (value < refMin) {
      const pos = 25 - ((refMin - value) / span) * 25;
      return Math.max(2, Math.min(24, Math.round(pos)));
    }
    const pos = 75 + ((value - refMax) / span) * 25;
    return Math.max(76, Math.min(98, Math.round(pos)));
  }

  if (refMax !== null && refMax > 0) {
    const ratio = value / refMax;
    if (ratio <= 1) return Math.max(10, Math.min(75, Math.round(ratio * 75)));
    return Math.min(98, Math.round(75 + (ratio - 1) * 25));
  }

  return 50;
}

function classifyBiomarkerStatus(
  value: number,
  refMin: number | null,
  refMax: number | null,
  spec: BiomarkerRefSpec | null,
  rawUnit = ""
): BiomarkerStatus {
  const normCriticalVal = normalizeValueForCriticalCheck(value, rawUnit, spec);

  // Explicit clinical critical thresholds (unit-normalized!)
  if (spec?.id === "platelets" && normCriticalVal < 50000) return "CRITICAL_LOW";
  if (spec?.id === "potassium" && normCriticalVal > 5.8) return "CRITICAL_HIGH";
  if (spec?.id === "hb" && normCriticalVal < 8.0) return "CRITICAL_LOW";
  if (spec?.id === "creatinine" && normCriticalVal > 2.5) return "CRITICAL_HIGH";

  if (spec?.criticalLow !== undefined && normCriticalVal < spec.criticalLow) {
    return "CRITICAL_LOW";
  }
  if (spec?.criticalHigh !== undefined && normCriticalVal > spec.criticalHigh) {
    return "CRITICAL_HIGH";
  }

  if (refMin !== null && value < refMin) {
    return "LOW";
  }

  if (refMax !== null && value > refMax) {
    // Borderline high band (e.g. HbA1c 5.7–6.4, FBS 100–125, or within 15% above refMax)
    if (spec?.id === "hba1c" && value <= 6.4) return "BORDERLINE_HIGH";
    if (spec?.id === "fbs" && value <= 125) return "BORDERLINE_HIGH";
    if (refMax > 0 && value <= refMax * 1.15) return "BORDERLINE_HIGH";
    return "HIGH";
  }

  return "OPTIMAL";
}

function parseEmbeddedInteractions(
  jsonStr: string | null | undefined
): { drug: string; effect: string }[] {
  if (!jsonStr || jsonStr.length < 15) return [];
  try {
    const parsed = JSON.parse(jsonStr) as {
      drug?: unknown;
      effect?: unknown;
    };
    if (!Array.isArray(parsed.drug) || !Array.isArray(parsed.effect)) return [];
    const out: { drug: string; effect: string }[] = [];
    const len = Math.min(parsed.drug.length, parsed.effect.length);
    for (let i = 0; i < len; i++) {
      const d = typeof parsed.drug[i] === "string" ? parsed.drug[i].trim() : "";
      const e = typeof parsed.effect[i] === "string" ? parsed.effect[i].trim() : "";
      if (d && e) {
        out.push({ drug: d, effect: e });
      }
    }
    return out;
  } catch {
    return [];
  }
}

function findFdaCitationForMeds(
  medA: DecodedMedication,
  medB?: DecodedMedication
): { fdaVerified: boolean; fdaExcerpt?: string; sourceUrl?: string } {
  const candidates = [medA.fdaCitation, medB?.fdaCitation].filter(
    (c): c is FdaCitation => c != null
  );
  for (const cite of candidates) {
    const excerpt = cite.drugInteractionsExcerpt || cite.boxedWarning || cite.warningsExcerpt;
    if (excerpt) {
      return {
        fdaVerified: true,
        fdaExcerpt: excerpt,
        sourceUrl: cite.sourceUrl,
      };
    }
  }
  return { fdaVerified: false };
}

/**
 * Runs all 8 deterministic clinical safety, biomarker, timing, and Jan Aushadhi cost stages.
 */
export async function runClinicalEngine(input: ClinicalEngineInput): Promise<ClinicalEngineOutput> {
  const {
    driver,
    rawMedications,
    rawBiomarkers,
    context,
    fdaCitationsByMolecule,
    rxcuiByMolecule,
  } = input;

  let dbQueryMsTotal = 0;
  let ddiPairsChecked = 0;
  let alertSeq = 1;
  const nextAlertId = () => `alert-${alertSeq++}`;

  const safetyAlerts: SafetyAlert[] = [];
  const emergencyReasons: string[] = [];

  // ============================================================================
  // STAGE 1 & STAGE 2: Brand-to-Salt Snapper + Hard Confidence Lock + NABH LASA + NTI + Allergy
  // ============================================================================
  const medRecords: InternalMedRecord[] = [];

  // Pre-fetch all brand matches in parallel (1 concurrent burst instead of N sequential D1 calls!)
  const brandT0 = performance.now();
  const brandMatches = await Promise.all(
    rawMedications.map((raw) => {
      const isLowConf = raw.confidence < CONFIDENCE_LOCK_THRESHOLD;
      const looksUnreadable = /\?|\[unclear\]|illegible/i.test(raw.brandName);
      if (isLowConf && looksUnreadable) return Promise.resolve<BrandMatchResult | null>(null);
      return findBestBrandMatch(driver, raw.brandName || raw.rawText);
    })
  );
  if (rawMedications.length > 0) {
    dbQueryMsTotal += performance.now() - brandT0;
  }

  for (let i = 0; i < rawMedications.length; i++) {
    const raw = rawMedications[i];
    const medId = `med-${i + 1}`;
    const isLowConfidence = raw.confidence < CONFIDENCE_LOCK_THRESHOLD;
    const dbMatch: BrandMatchResult | null = brandMatches[i] ?? null;

    // Parse active salts from DB match (preferring canonical DB salt composition when matched)
    const dbParsedSalts = dbMatch?.saltComposition
      ? parseSaltComposition(dbMatch.saltComposition)
      : [];

    const sourceSalts =
      dbParsedSalts.length > 0
        ? dbParsedSalts
        : (raw.suspectedSalts ?? []).map((s) => ({
            molecule: s.molecule,
            strengthMg: s.strengthMg,
            unit: s.unit || "mg",
          }));

    const salts: ActiveSalt[] = sourceSalts.map((s) => {
      // Standardize display for Thyroxine -> Levothyroxine so clinical rules and patients see exact hormone
      const displayMol =
        s.molecule.toLowerCase().trim() === "thyroxine" ? "Levothyroxine" : s.molecule;
      const rxcui = lookupByMoleculeMap(rxcuiByMolecule, displayMol);
      return {
        molecule: displayMol,
        strengthMg: s.strengthMg,
        unit: s.unit || "mg",
        rxcui: rxcui ?? null,
      };
    });

    // Attach OpenFDA citation from first matching salt
    let fdaCitation: FdaCitation | null = null;
    for (const salt of salts) {
      const hit = lookupByMoleculeMap(fdaCitationsByMolecule, salt.molecule);
      if (hit) {
        fdaCitation = hit;
        break;
      }
    }

    // Check NABH LASA Rules
    const searchHaystack = [
      raw.brandName,
      dbMatch?.name ?? "",
      raw.rawText,
      ...salts.map((s) => s.molecule),
    ]
      .join(" ")
      .toLowerCase();

    let lasaWarning: string | null = null;
    let tallManLabel: string | null = null;
    for (const rule of NABH_LASA_RULES) {
      if (rule.triggerTerms.some((term) => searchHaystack.includes(term.toLowerCase()))) {
        lasaWarning = rule.warning;
        tallManLabel = rule.tallManLabel;
        break;
      }
    }

    // Check Narrow Therapeutic Index (NTI) Guard
    const narrowTherapeuticIndex = salts.some((s) => {
      const keys = getAllNormalizedKeys(s.molecule);
      return NARROW_THERAPEUTIC_INDEX_MOLECULES.some((nti) => keys.includes(nti));
    });

    // Apply Hard Confidence Safety Lock (< 0.65 -> ZERO OUT schedule slots!)
    const scheduleSlots: ScheduleSlots = isLowConfidence
      ? {
          earlyMorningEmpty: 0,
          morningAfterFood: 0,
          afternoon: 0,
          night: 0,
          sos: false,
        }
      : {
          earlyMorningEmpty: raw.scheduleSlots?.earlyMorningEmpty ?? 0,
          morningAfterFood: raw.scheduleSlots?.morningAfterFood ?? 0,
          afternoon: raw.scheduleSlots?.afternoon ?? 0,
          night: raw.scheduleSlots?.night ?? 0,
          sos: Boolean(raw.scheduleSlots?.sos),
        };

    const ambiguityNote = isLowConfidence
      ? raw.ambiguityNote ||
        `Hard Safety Lock (${Math.round(raw.confidence * 100)}% OCR confidence): excluded from daily pill schedule until a licensed pharmacist verifies the exact drug and strength.`
      : raw.ambiguityNote ?? null;

    const timingRule = isLowConfidence
      ? "LOCKED — DO NOT TAKE until pharmacist verifies exact written medicine and dosage."
      : buildDefaultTimingRule({ salts, mealRelation: raw.mealRelation }, raw.specialInstructions);

    const decodedMed: DecodedMedication = {
      id: medId,
      rawText: raw.rawText,
      brandName: raw.brandName,
      matchedDbBrand: dbMatch?.name ?? null,
      manufacturer: dbMatch?.manufacturer || null,
      packSizeLabel: dbMatch?.packSize || null,
      salts,
      dosageForm: raw.dosageForm || "Tablet",
      therapeuticClass: inferTherapeuticClass(salts, dbMatch?.medicineDesc),
      frequencyRaw: raw.frequencyRaw,
      mealRelation: raw.mealRelation,
      scheduleSlots,
      durationDays: raw.durationDays ?? null,
      timingRule,
      sideEffectsSummary: formatSideEffects(dbMatch?.sideEffects),
      confidence: raw.confidence,
      needsPharmacistVerification: isLowConfidence,
      ambiguityNote,
      lasaWarning,
      tallManLabel,
      narrowTherapeuticIndex,
      fdaCitation,
    };

    medRecords.push({ med: decodedMed, dbMatch });

    // Emit Hard Confidence Lock LASA Alert
    if (isLowConfidence) {
      safetyAlerts.push({
        id: nextAlertId(),
        category: "LASA",
        severity: "MAJOR",
        title: `Unclear Handwriting Locked Out of Schedule: "${raw.brandName}"`,
        involvedItems: [raw.brandName || raw.rawText],
        mechanism: `OCR confidence was ${Math.round(raw.confidence * 100)}% (below Tabby's 65% NABH clinical safety threshold). To prevent Look-Alike Sound-Alike (LASA) dispensing errors, this item was automatically excluded from your daily pill schedule.`,
        patientExplanation: `The handwriting for "${raw.brandName}" could not be read with high certainty. Tabby refused to place it in your daily schedule — please confirm the exact medicine strip with your pharmacist or doctor before taking it.`,
        doctorQuestion: `Could you please confirm the exact medicine name, active salt, and dosage written as "${raw.rawText}"?`,
        evidenceSource: "NABH_LASA",
        fdaVerified: false,
      });
    }

    // Patient Allergy Check
    if (!isLowConfidence && context.allergies && context.allergies.length > 0) {
      for (const rawAllergy of context.allergies) {
        const allergyLower = rawAllergy.toLowerCase().trim();
        if (!allergyLower) continue;
        const expandedAllergyTargets = ALLERGY_CLASS_MAP[allergyLower] ?? [allergyLower];
        const brandMatch = decodedMed.brandName.toLowerCase().includes(allergyLower);
        const saltMatch = medHasAnyMolecule(decodedMed, expandedAllergyTargets);

        if (brandMatch || saltMatch) {
          safetyAlerts.push({
            id: nextAlertId(),
            category: "ALLERGY",
            severity: "MAJOR",
            title: `Recorded Allergy Conflict: ${rawAllergy} vs ${decodedMed.brandName}`,
            involvedItems: [decodedMed.brandName, `Allergy: ${rawAllergy}`],
            mechanism: `Patient profile reports allergy to ${rawAllergy}; prescribed medicine contains a matching or cross-reactive active salt.`,
            patientExplanation: `You listed an allergy to "${rawAllergy}", and ${decodedMed.brandName} contains an ingredient that may trigger an allergic reaction. Do NOT take this medicine before confirming with your doctor.`,
            doctorQuestion: `I have an allergy to ${rawAllergy} — is ${decodedMed.brandName} safe for me, or should we switch to a non-reactive alternative?`,
            evidenceSource: "IndianClinicalRule",
            fdaVerified: false,
          });
        }
      }
    }
  }

  // ============================================================================
  // STAGE 3: Duplicate Active-Salt Daily Aggregator
  // ============================================================================
  interface SaltAccumEntry {
    displayName: string;
    totalDailyMg: number;
    hasMgStrength: boolean;
    sources: { brandName: string; medId: string; dailyMg: number; strengthLabel: string; dailyDoses: number }[];
  }

  const saltTotals = new Map<string, SaltAccumEntry>();

  for (const { med } of medRecords) {
    if (med.needsPharmacistVerification) continue;
    const dailyDoses = getDailyDoseCount(med.scheduleSlots);
    const effectiveDoses = dailyDoses > 0 ? dailyDoses : 1;

    for (const salt of med.salts) {
      const canonical = getCanonicalKey(salt.molecule);
      if (!canonical) continue;

      const mgPerUnit = saltStrengthInMg(salt);
      const dailyMg = mgPerUnit !== null ? Math.round(mgPerUnit * effectiveDoses * 100) / 100 : 0;
      const strengthLabel =
        salt.strengthMg !== null ? `${salt.strengthMg}${salt.unit}` : "unknown strength";

      const existing = saltTotals.get(canonical);
      if (existing) {
        existing.totalDailyMg = Math.round((existing.totalDailyMg + dailyMg) * 100) / 100;
        if (mgPerUnit !== null) existing.hasMgStrength = true;
        // Avoid double-adding the same medication if duplicate salt listed inside one med
        if (!existing.sources.some((src) => src.medId === med.id)) {
          existing.sources.push({
            brandName: med.brandName,
            medId: med.id,
            dailyMg,
            strengthLabel,
            dailyDoses: effectiveDoses,
          });
        }
      } else {
        saltTotals.set(canonical, {
          displayName: canonical === "paracetamol" ? "Paracetamol (Acetaminophen)" : salt.molecule,
          totalDailyMg: dailyMg,
          hasMgStrength: mgPerUnit !== null,
          sources: [
            {
              brandName: med.brandName,
              medId: med.id,
              dailyMg,
              strengthLabel,
              dailyDoses: effectiveDoses,
            },
          ],
        });
      }
    }
  }

  for (const [canonical, entry] of saltTotals.entries()) {
    const isParacetamol = canonical === "paracetamol";

    if (isParacetamol && entry.totalDailyMg >= 3000) {
      const totalRounded = Math.round(entry.totalDailyMg);
      const breakdown = entry.sources
        .map((s) => `${s.brandName} (${s.strengthLabel} × ${s.dailyDoses}/day = ${Math.round(s.dailyMg)} mg)`)
        .join(" + ");

      if (totalRounded >= 3500) {
        emergencyReasons.push(
          `URGENT LIVER SAFETY ALERT: Combined daily Paracetamol reaches ${totalRounded.toLocaleString("en-IN")} mg/day across ${entry.sources.length} medicines (toxic overdose threshold). Stop duplicate fever/pain pills and consult a doctor immediately.`
        );
      }

      safetyAlerts.push({
        id: nextAlertId(),
        category: "DUPLICATE_SALT",
        severity: "MAJOR",
        title: `Dangerous Duplicate Paracetamol Total: ${totalRounded.toLocaleString("en-IN")} mg/day`,
        involvedItems: entry.sources.map((s) => `${s.brandName} (${s.strengthLabel})`),
        mechanism: `Cumulative daily Acetaminophen/Paracetamol intake (${breakdown}) equals ${totalRounded.toLocaleString("en-IN")} mg/day, exceeding the safe daily ceiling (3,000 mg/day conservative adult limit) and risking acute hepatic glutathione depletion and liver injury.`,
        patientExplanation: `Multiple tablets in your prescription secretly contain Paracetamol! Taken together, they add up to ${totalRounded.toLocaleString("en-IN")} mg/day (${breakdown}), which can seriously harm your liver. Ask your doctor which single Paracetamol pill to keep.`,
        doctorQuestion: `My medicines add up to ${totalRounded.toLocaleString("en-IN")} mg/day of Paracetamol across ${entry.sources.map((s) => s.brandName).join(", ")} — which ones should I stop to stay safely under 2,000–3,000 mg/day?`,
        evidenceSource: "DeterministicMath",
        fdaVerified: false,
      });
      continue;
    }

    if (entry.sources.length >= 2) {
      const severity: SeverityLevel = HIGH_RISK_DUPLICATE_MOLECULES.has(canonical)
        ? "MAJOR"
        : "MODERATE";
      const totalDesc = entry.hasMgStrength
        ? ` (combined ${Math.round(entry.totalDailyMg).toLocaleString("en-IN")} mg/day)`
        : "";
      const breakdown = entry.sources
        .map((s) => `${s.brandName} (${s.strengthLabel})`)
        .join(" + ");

      safetyAlerts.push({
        id: nextAlertId(),
        category: "DUPLICATE_SALT",
        severity,
        title: `Duplicate Active Salt Detected: ${entry.displayName} in ${entry.sources.length} Medicines`,
        involvedItems: entry.sources.map((s) => `${s.brandName} (${s.strengthLabel})`),
        mechanism: `Therapeutic duplication: ${entry.displayName} appears in ${entry.sources.length} concurrent medications (${breakdown})${totalDesc}.`,
        patientExplanation: `Both ${entry.sources.map((s) => s.brandName).join(" and ")} contain the exact same active medicine (${entry.displayName})${totalDesc}. Doubling up unintentionally raises side-effect and overdose risk.`,
        doctorQuestion: `Both ${entry.sources.map((s) => s.brandName).join(" and ")} contain ${entry.displayName} — was this intentional, or should I take only one?`,
        evidenceSource: "DeterministicMath",
        fdaVerified: false,
      });
    }
  }

  // ============================================================================
  // STAGE 5 (Slot Resolution Prepared) & STAGE 4: Pairwise DDI Screening
  // ============================================================================
  const activeRecords = medRecords.filter((r) => !r.med.needsPharmacistVerification);
  const alertedDdiKeys = new Set<string>();

  // Track timing-clash pairs handled in Stage 5 so Stage 4 doesn't emit redundant duplicate alerts
  const timingHandledPairs = new Set<string>();

  // --- STAGE 5: Timing Clash Auto-Resolver (runs cleanly before/alongside DDI) ---
  // 5A. Levothyroxine + Calcium / Iron / Sucralfate / Antacids
  for (const recA of activeRecords) {
    if (!medHasAnyMolecule(recA.med, LEVOTHYROXINE_TERMS)) continue;

    for (const recB of activeRecords) {
      if (recA.med.id === recB.med.id) continue;
      if (!medHasAnyMolecule(recB.med, CATION_BINDER_TERMS)) continue;

      const pairId = [recA.med.id, recB.med.id].sort().join("::");
      timingHandledPairs.add(pairId);

      const thyroMorning =
        recA.med.scheduleSlots.earlyMorningEmpty > 0 ||
        recA.med.scheduleSlots.morningAfterFood > 0;
      const binderMorningCount =
        recB.med.scheduleSlots.earlyMorningEmpty + recB.med.scheduleSlots.morningAfterFood;

      if (thyroMorning && binderMorningCount > 0) {
        // Automatically shift Calcium/Iron morning slot to afternoon: 1 (clearing morning!)
        recB.med.scheduleSlots.earlyMorningEmpty = 0;
        recB.med.scheduleSlots.morningAfterFood = 0;
        recB.med.scheduleSlots.afternoon = Math.max(1, recB.med.scheduleSlots.afternoon || binderMorningCount);
        recB.med.timingRule = `AUTO-SPACED TO AFTERNOON (After Lunch) by Tabby so it stays at least 4 hours away from ${recA.med.brandName}!`;

        const fdaInfo = findFdaCitationForMeds(recA.med, recB.med);
        safetyAlerts.push({
          id: nextAlertId(),
          category: "TIMING_CLASH",
          severity: "MODERATE",
          title: `Calcium / Iron Blocks ${recA.med.brandName} Absorption — Auto-Spaced by 4+ Hours`,
          involvedItems: [recA.med.brandName, recB.med.brandName],
          mechanism:
            "Divalent/trivalent cations (Calcium, Iron, Aluminum/Magnesium antacids) chelate Levothyroxine in the GI tract, reducing hormone absorption by up to 50%.",
          patientExplanation: `${recA.med.brandName} and ${recB.med.brandName} were both scheduled in the morning. Taking them close together blocks your thyroid medicine from absorbing. Tabby automatically shifted ${recB.med.brandName} to Afternoon (After Lunch) to keep a safe 4-hour separation!`,
          doctorQuestion: `Confirming I should take ${recA.med.brandName} early morning on an empty stomach and keep ${recB.med.brandName} at least 4 hours later after lunch.`,
          evidenceSource: fdaInfo.fdaVerified ? "OpenFDA" : "IndianClinicalRule",
          fdaVerified: fdaInfo.fdaVerified,
          fdaExcerpt: fdaInfo.fdaExcerpt,
          sourceUrl: fdaInfo.sourceUrl,
        });
      }
    }
  }

  // 5B. Fluoroquinolones / Tetracyclines + Calcium / Iron / Zinc / Antacids
  for (const recA of activeRecords) {
    if (!medHasAnyMolecule(recA.med, FLUOROQUINOLONE_TETRACYCLINE_TERMS)) continue;

    for (const recB of activeRecords) {
      if (recA.med.id === recB.med.id) continue;
      if (!medHasAnyMolecule(recB.med, ANTIBIOTIC_CATION_BINDER_TERMS)) continue;

      const pairId = [recA.med.id, recB.med.id].sort().join("::");
      timingHandledPairs.add(pairId);

      const abxMorning =
        recA.med.scheduleSlots.earlyMorningEmpty > 0 || recA.med.scheduleSlots.morningAfterFood > 0;
      const supMorning =
        recB.med.scheduleSlots.earlyMorningEmpty + recB.med.scheduleSlots.morningAfterFood;
      const abxAfternoon = recA.med.scheduleSlots.afternoon > 0;
      const supAfternoon = recB.med.scheduleSlots.afternoon;
      const abxNight = recA.med.scheduleSlots.night > 0;
      const supNight = recB.med.scheduleSlots.night;

      let shifted = false;
      let shiftDesc = "at least 2 hours apart";

      if (abxMorning && supMorning > 0) {
        recB.med.scheduleSlots.earlyMorningEmpty = 0;
        recB.med.scheduleSlots.morningAfterFood = 0;
        recB.med.scheduleSlots.afternoon = Math.max(1, recB.med.scheduleSlots.afternoon || supMorning);
        shifted = true;
        shiftDesc = "shifted to Afternoon (After Lunch) to maintain a strict 2-hour separation";
      } else if (abxAfternoon && supAfternoon > 0) {
        recB.med.scheduleSlots.afternoon = 0;
        recB.med.scheduleSlots.night = Math.max(1, recB.med.scheduleSlots.night || supAfternoon);
        shifted = true;
        shiftDesc = "shifted to Night to maintain a strict 2-hour separation";
      } else if (abxNight && supNight > 0) {
        recB.med.scheduleSlots.night = 0;
        recB.med.scheduleSlots.afternoon = Math.max(1, recB.med.scheduleSlots.afternoon || supNight);
        shifted = true;
        shiftDesc = "shifted to Afternoon to maintain a strict 2-hour separation";
      }

      if (shifted) {
        recB.med.timingRule = `AUTO-SPACED by Tabby (${shiftDesc} from ${recA.med.brandName}).`;
        const fdaInfo = findFdaCitationForMeds(recA.med, recB.med);
        safetyAlerts.push({
          id: nextAlertId(),
          category: "TIMING_CLASH",
          severity: "MODERATE",
          title: `Antibiotic Absorption Blocked by ${recB.med.brandName} — Auto-Spaced (2-Hour Gap)`,
          involvedItems: [recA.med.brandName, recB.med.brandName],
          mechanism:
            "Metal cations (Calcium, Iron, Zinc, antacids) chelate fluoroquinolones and tetracyclines into non-absorbable complexes, causing treatment failure.",
          patientExplanation: `Taking ${recB.med.brandName} at the same time as ${recA.med.brandName} prevents the antibiotic from entering your bloodstream. Tabby automatically ${shiftDesc}.`,
          doctorQuestion: `Confirming I should keep a strict 2-hour gap between ${recA.med.brandName} and ${recB.med.brandName} (or dairy/antacids).`,
          evidenceSource: fdaInfo.fdaVerified ? "OpenFDA" : "IndianClinicalRule",
          fdaVerified: fdaInfo.fdaVerified,
          fdaExcerpt: fdaInfo.fdaExcerpt,
          sourceUrl: fdaInfo.sourceUrl,
        });
      }
    }
  }

  // --- STAGE 4: Pairwise DDI Screening across ALL decoded meds (never suppress a MAJOR clash even on low-confidence handwriting!) ---
  for (let i = 0; i < medRecords.length; i++) {
    for (let j = i + 1; j < medRecords.length; j++) {
      const recA = medRecords[i];
      const recB = medRecords[j];
      const pairId = [recA.med.id, recB.med.id].sort().join("::");

      // Skip timing-clash pairs already resolved in Stage 5
      if (timingHandledPairs.has(pairId)) continue;

      let pairMatchedByCurated = false;

      // 4A. Curated High-Impact Indian Clinical Rules (highest clinical precision & plain-English copy)
      for (const rule of CURATED_INDIAN_DDI_RULES) {
        // IND-DDI-005 & IND-DDI-006 are timing-clash rules handled in Stage 5
        if (rule.id === "IND-DDI-005" || rule.id === "IND-DDI-006") continue;

        const matchForward =
          medHasAnyMolecule(recA.med, rule.drugA) && medHasAnyMolecule(recB.med, rule.drugB);
        const matchReverse =
          medHasAnyMolecule(recA.med, rule.drugB) && medHasAnyMolecule(recB.med, rule.drugA);

        if (matchForward || matchReverse) {
          const dedupeKey = `${pairId}::${rule.id}`;
          if (alertedDdiKeys.has(dedupeKey)) continue;
          alertedDdiKeys.add(dedupeKey);
          pairMatchedByCurated = true;
          ddiPairsChecked++;

          const fdaInfo = findFdaCitationForMeds(recA.med, recB.med);
          safetyAlerts.push({
            id: nextAlertId(),
            category: "DRUG_DRUG",
            severity: rule.severity,
            title: rule.title,
            involvedItems: [
              `${recA.med.brandName} (${recA.med.salts.map((s) => s.molecule).join(" + ") || recA.med.brandName})`,
              `${recB.med.brandName} (${recB.med.salts.map((s) => s.molecule).join(" + ") || recB.med.brandName})`,
            ],
            mechanism: rule.mechanism,
            patientExplanation: rule.patientExplanation,
            doctorQuestion: rule.doctorQuestion,
            evidenceSource: fdaInfo.fdaVerified ? "OpenFDA" : "IndianClinicalRule",
            fdaVerified: fdaInfo.fdaVerified,
            fdaExcerpt: fdaInfo.fdaExcerpt,
            sourceUrl: fdaInfo.sourceUrl,
          });
        }
      }

      // 4B. Live 137,511-Pair DDInter Database Screening (batched concurrently for zero D1 lag!)
      let pairMatchedByDdinter = false;
      const candidateSaltPairs: Array<{ saltA: ActiveSalt; saltB: ActiveSalt; keyA: string; keyB: string }> = [];
      for (const saltA of recA.med.salts) {
        for (const saltB of recB.med.salts) {
          ddiPairsChecked++;
          const keyA = getCanonicalKey(saltA.molecule);
          const keyB = getCanonicalKey(saltB.molecule);
          if (!keyA || !keyB || keyA === keyB || pairMatchedByCurated) continue;
          candidateSaltPairs.push({ saltA, saltB, keyA, keyB });
        }
      }

      if (candidateSaltPairs.length > 0) {
        const t0 = performance.now();
        const ddiHits = await Promise.all(
          candidateSaltPairs.map(({ saltA, saltB }) =>
            checkDdinterInteraction(driver, saltA.molecule, saltB.molecule)
          )
        );
        dbQueryMsTotal += performance.now() - t0;

        for (let pIdx = 0; pIdx < candidateSaltPairs.length; pIdx++) {
          const { saltA, saltB, keyA, keyB } = candidateSaltPairs[pIdx];
          const ddiHit = ddiHits[pIdx];

          if (ddiHit && (ddiHit.severity === "MAJOR" || ddiHit.severity === "MODERATE")) {
            const saltPairKey = `${pairId}::ddi::${[keyA, keyB].sort().join("+")}`;
            if (alertedDdiKeys.has(saltPairKey)) continue;
            alertedDdiKeys.add(saltPairKey);
            pairMatchedByDdinter = true;

            const fdaInfo = findFdaCitationForMeds(recA.med, recB.med);
            safetyAlerts.push({
              id: nextAlertId(),
              category: "DRUG_DRUG",
              severity: ddiHit.severity,
              title: `${ddiHit.severity === "MAJOR" ? "Major" : "Moderate"} Drug Interaction: ${saltA.molecule} + ${saltB.molecule}`,
              involvedItems: [
                `${recA.med.brandName} (${saltA.molecule})`,
                `${recB.med.brandName} (${saltB.molecule})`,
              ],
              mechanism: `Verified in DDInter clinical interaction registry (ATC class ${ddiHit.atcCode || "General"}, severity: ${ddiHit.severity}).`,
              patientExplanation: `${recA.med.brandName} (${saltA.molecule}) and ${recB.med.brandName} (${saltB.molecule}) have a documented ${ddiHit.severity.toLowerCase()} interaction that may increase side effects or alter how well either medicine works.`,
              doctorQuestion: `Are ${recA.med.brandName} and ${recB.med.brandName} safe to take together, or should we monitor closely / adjust one of them?`,
              evidenceSource: "DDInter",
              fdaVerified: fdaInfo.fdaVerified,
              fdaExcerpt: fdaInfo.fdaExcerpt,
              sourceUrl: fdaInfo.sourceUrl,
            });
          }
        }
      }

      // 4C. Embedded Indian CSV Drug Interactions Fallback
      if (!pairMatchedByCurated && !pairMatchedByDdinter) {
        const checkEmbedded = (sourceRec: InternalMedRecord, targetRec: InternalMedRecord) => {
          const embeddedList = parseEmbeddedInteractions(sourceRec.dbMatch?.drugInteractionsJson);
          if (embeddedList.length === 0) return;

          for (const item of embeddedList) {
            const effectUpper = item.effect.toUpperCase();
            if (effectUpper !== "LIFE-THREATENING" && effectUpper !== "SERIOUS" && effectUpper !== "MODERATE") {
              continue;
            }
            if (medHasAnyMolecule(targetRec.med, [item.drug])) {
              const dedupeKey = `${pairId}::csv::${item.drug.toLowerCase()}`;
              if (alertedDdiKeys.has(dedupeKey)) continue;
              alertedDdiKeys.add(dedupeKey);

              const severity: SeverityLevel =
                effectUpper === "LIFE-THREATENING" || effectUpper === "SERIOUS"
                  ? "MAJOR"
                  : "MODERATE";
              safetyAlerts.push({
                id: nextAlertId(),
                category: "DRUG_DRUG",
                severity,
                title: `Indian Formulary Interaction (${effectUpper}): ${sourceRec.med.brandName} + ${targetRec.med.brandName}`,
                involvedItems: [sourceRec.med.brandName, targetRec.med.brandName],
                mechanism: `Indian medicine formulary flags a ${effectUpper.toLowerCase()} interaction between ${sourceRec.med.brandName} and ${item.drug}.`,
                patientExplanation: `${sourceRec.med.brandName} and ${targetRec.med.brandName} may interact (${effectUpper.toLowerCase()} caution). Review both strips with your prescribing doctor.`,
                doctorQuestion: `Is it safe to take ${sourceRec.med.brandName} alongside ${targetRec.med.brandName}?`,
                evidenceSource: "IndianClinicalRule",
                fdaVerified: false,
              });
            }
          }
        };

        checkEmbedded(recA, recB);
        checkEmbedded(recB, recA);
      }
    }
  }

  // ============================================================================
  // STAGE 6: ICMR/NABL Biomarker Scorer + Critical Lab Triage + Cross-Marker Patterns
  // ============================================================================
  const bioRecords: InternalBioRecord[] = [];
  const bioBySpecId = new Map<string, DecodedBiomarker>();

  for (let i = 0; i < rawBiomarkers.length; i++) {
    const raw = rawBiomarkers[i];
    const spec = matchBiomarkerSpec(raw.name, raw.unit);

    const specMin = spec ? (context.sex === "female" ? spec.femaleMin : spec.maleMin) : null;
    const specMax = spec ? (context.sex === "female" ? spec.femaleMax : spec.maleMax) : null;

    const hasPrintedRef = raw.printedRefMin != null || raw.printedRefMax != null;
    const refMin = hasPrintedRef ? (raw.printedRefMin ?? specMin) : specMin;
    const refMax = hasPrintedRef ? (raw.printedRefMax ?? specMax) : specMax;
    const refSource: DecodedBiomarker["refSource"] = hasPrintedRef ? "lab_printed" : "icmr_nabl";

    const status = classifyBiomarkerStatus(raw.value, refMin, refMax, spec, raw.unit);
    const percentPosition = computeBiomarkerPosition(raw.value, refMin, refMax);

    const decodedBio: DecodedBiomarker = {
      id: spec ? spec.id : `bio-${i + 1}`,
      panel: spec ? spec.panel : "Other",
      name: spec ? spec.canonicalName : raw.name,
      value: raw.value,
      unit: raw.unit || spec?.unit || "",
      refMin,
      refMax,
      refSource,
      status,
      percentPosition,
      plainEnglishMeaning:
        spec?.plainEnglishMeaning ??
        "Pathology marker extracted from your lab report — review alongside your doctor's clinical notes.",
    };

    bioRecords.push({ bio: decodedBio, spec });
    if (spec && !bioBySpecId.has(spec.id)) {
      bioBySpecId.set(spec.id, decodedBio);
    }

    // Emergency Critical Lab Detection (unit-normalized so 226 10^9/L Platelets = 2,26,000 /µL NORMAL!)
    const critVal = normalizeValueForCriticalCheck(raw.value, raw.unit, spec);
    if (spec?.id === "platelets" && critVal < 50000) {
      emergencyReasons.push(
        `CRITICAL PLATELET COUNT (${critVal.toLocaleString("en-IN")} /µL — below 50,000): High bleeding risk; seek urgent medical evaluation immediately.`
      );
    } else if (spec?.id === "potassium" && critVal > 5.8) {
      emergencyReasons.push(
        `CRITICAL HIGH POTASSIUM (${raw.value} mEq/L — above 5.8): Risk of dangerous heart rhythm disturbances; contact a doctor or emergency care immediately.`
      );
    } else if (spec?.id === "hb" && critVal < 8.0) {
      emergencyReasons.push(
        `CRITICAL LOW HEMOGLOBIN (${raw.value} g/dL — below 8.0): Severe anemia requiring prompt medical evaluation.`
      );
    } else if (spec?.id === "creatinine" && critVal > 2.5) {
      emergencyReasons.push(
        `CRITICAL ELEVATED CREATININE (${raw.value} mg/dL — above 2.5): Significant kidney impairment; seek prompt physician evaluation and avoid NSAID painkillers.`
      );
    }
  }

  // Cross-Marker Pattern Synthesizer
  const crossMarkerPatterns: CrossMarkerPattern[] = [];

  const hb = bioBySpecId.get("hb");
  const mcv = bioBySpecId.get("mcv");
  const ferritin = bioBySpecId.get("ferritin");
  const vitB12 = bioBySpecId.get("vit_b12");
  const vitD = bioBySpecId.get("vit_d");
  const tsh = bioBySpecId.get("tsh");
  const ft4 = bioBySpecId.get("ft4");
  const tg = bioBySpecId.get("triglycerides");
  const hba1c = bioBySpecId.get("hba1c");
  const fbs = bioBySpecId.get("fbs");
  const sgpt = bioBySpecId.get("sgpt");
  const sgot = bioBySpecId.get("sgot");
  const hdl = bioBySpecId.get("hdl");

  // Pattern 1: Metabolic / Early Fatty Liver (NAFLD) Pattern
  const hasMetabolicElevation =
    (tg && tg.value > 150) ||
    (hba1c && hba1c.value >= 5.7) ||
    (fbs && fbs.value >= 100);
  const hasLiverElevation =
    (sgpt && sgpt.refMax !== null && sgpt.value > sgpt.refMax) ||
    (sgot && sgot.refMax !== null && sgot.value > sgot.refMax);

  if (hasMetabolicElevation && hasLiverElevation) {
    const involved: string[] = [];
    if (sgpt && sgpt.refMax !== null && sgpt.value > sgpt.refMax) involved.push(`SGPT (${sgpt.value} ${sgpt.unit})`);
    if (sgot && sgot.refMax !== null && sgot.value > sgot.refMax) involved.push(`SGOT (${sgot.value} ${sgot.unit})`);
    if (tg && tg.value > 150) involved.push(`Triglycerides (${tg.value} ${tg.unit})`);
    if (hba1c && hba1c.value >= 5.7) involved.push(`HbA1c (${hba1c.value}%)`);
    if (fbs && fbs.value >= 100) involved.push(`FBS (${fbs.value} ${fbs.unit})`);
    if (hdl && hdl.refMin !== null && hdl.value < hdl.refMin) involved.push(`Low HDL (${hdl.value} ${hdl.unit})`);

    crossMarkerPatterns.push({
      id: "pat-metabolic-fatty-liver",
      title: "Metabolic / Early Fatty Liver (NAFLD) Pattern",
      severity: "MODERATE",
      involvedMarkers: involved,
      explanation:
        "Elevated liver enzymes (SGPT/SGOT) traveling alongside high Triglycerides or rising blood sugar is the classic Indian metabolic fatty-liver cluster. Early lifestyle adjustments and physician review can reverse it effectively.",
    });
  }

  // Pattern 2: Iron-Deficiency Microcytic Anemia
  if (
    hb &&
    hb.refMin !== null &&
    hb.value < hb.refMin &&
    ((mcv && mcv.value < 80) || (ferritin && ferritin.refMin !== null && ferritin.value < ferritin.refMin))
  ) {
    const involved = [`Hemoglobin (${hb.value} ${hb.unit})`];
    if (mcv && mcv.value < 80) involved.push(`MCV (${mcv.value} ${mcv.unit})`);
    if (ferritin && ferritin.refMin !== null && ferritin.value < ferritin.refMin) {
      involved.push(`Ferritin (${ferritin.value} ${ferritin.unit})`);
    }
    crossMarkerPatterns.push({
      id: "pat-iron-microcytic-anemia",
      title: "Iron-Deficiency Microcytic Anemia Pattern",
      severity: hb.value < 10 ? "MAJOR" : "MODERATE",
      involvedMarkers: involved,
      explanation:
        "Low Hemoglobin paired with small red blood cells (low MCV) or depleted Ferritin strongly points to iron-deficiency anemia, causing fatigue, breathlessness, and hair thinning.",
    });
  }

  // Pattern 3: Vitamin B12 Macrocytic Anemia
  if (
    (hb && hb.refMin !== null && hb.value < hb.refMin && ((mcv && mcv.value > 100) || (vitB12 && vitB12.value < 200))) ||
    (mcv && mcv.value > 100 && vitB12 && vitB12.value < 200)
  ) {
    const involved: string[] = [];
    if (hb && hb.refMin !== null && hb.value < hb.refMin) involved.push(`Hemoglobin (${hb.value} ${hb.unit})`);
    if (mcv && mcv.value > 100) involved.push(`High MCV (${mcv.value} ${mcv.unit})`);
    if (vitB12 && vitB12.value < 200) involved.push(`Vitamin B12 (${vitB12.value} ${vitB12.unit})`);
    crossMarkerPatterns.push({
      id: "pat-b12-macrocytic-anemia",
      title: "Vitamin B12 Macrocytic Anemia Pattern",
      severity: "MODERATE",
      involvedMarkers: involved,
      explanation:
        "Low Vitamin B12 alongside enlarged red blood cells (high MCV) or low Hemoglobin points to megaloblastic/macrocytic anemia — treatable with doctor-guided B12 replenishment.",
    });
  }

  // Pattern 4: Double Vitamin D + B12 Fatigue Cluster
  if (vitD && vitD.value < 30 && vitB12 && vitB12.value < 200) {
    crossMarkerPatterns.push({
      id: "pat-double-vitamin-fatigue",
      title: "Double Vitamin Deficiency (Vitamin D + Vitamin B12 Fatigue Cluster)",
      severity: "MODERATE",
      involvedMarkers: [
        `Vitamin D (${vitD.value} ${vitD.unit})`,
        `Vitamin B12 (${vitB12.value} ${vitB12.unit})`,
      ],
      explanation:
        "Both Vitamin D and Vitamin B12 are deficient — an extremely common Indian urban pattern that together explains chronic tiredness, body/knee aches, and hand/foot tingling.",
    });
  }

  // Pattern 5: Hypothyroidism Pattern
  if (tsh && tsh.refMax !== null && tsh.value > tsh.refMax) {
    const isOvert = ft4 !== undefined && ft4.refMin !== null && ft4.value < ft4.refMin;
    const involved = [`TSH (${tsh.value} ${tsh.unit})`];
    if (ft4) involved.push(`Free T4 (${ft4.value} ${ft4.unit})`);

    crossMarkerPatterns.push({
      id: "pat-hypothyroidism",
      title: isOvert ? "Overt Hypothyroidism Pattern" : "Hypothyroidism / Elevated TSH Pattern",
      severity: tsh.value >= 10 || isOvert ? "MAJOR" : "MODERATE",
      involvedMarkers: involved,
      explanation: isOvert
        ? "Elevated TSH paired with low Free T4 indicates an underactive thyroid (overt hypothyroidism), which slows metabolism and requires doctor-guided thyroid hormone evaluation."
        : "Elevated TSH above normal limits signals reduced thyroid reserve (subclinical or overt hypothyroidism) — discuss repeat testing or dose review with your doctor.",
    });
  }

  // ============================================================================
  // STAGE 7: Cross-Document Drug <-> Lab Conflict Engine
  // ============================================================================
  const alertedDrugLabKeys = new Set<string>();

  for (const rule of DRUG_LAB_CONFLICT_RULES) {
    for (const { med } of activeRecords) {
      if (!medHasAnyMolecule(med, rule.drugs)) continue;

      for (const { bio, spec } of bioRecords) {
        // Strictly match verified unit-compatible ICMR specs (never ratio/urine/unrelated substrings!)
        if (!spec) continue;
        const specNames = [spec.canonicalName.toLowerCase(), ...spec.aliases.map((a) => a.toLowerCase())];
        const markerMatches = rule.biomarkerMatch.some((target) => {
          const t = target.toLowerCase();
          return specNames.includes(t);
        });
        if (!markerMatches) continue;

        const normalizedVal = normalizeValueForCriticalCheck(bio.value, bio.unit, spec);
        const triggered =
          rule.operator === ">" ? normalizedVal > rule.threshold : normalizedVal < rule.threshold;
        if (!triggered) continue;

        const dedupeKey = `${rule.id}::${med.id}::${bio.id}`;
        if (alertedDrugLabKeys.has(dedupeKey)) continue;
        alertedDrugLabKeys.add(dedupeKey);

        const fdaInfo = findFdaCitationForMeds(med);
        safetyAlerts.push({
          id: nextAlertId(),
          category: "DRUG_LAB",
          severity: rule.severity,
          title: `${rule.title} (${bio.value} ${bio.unit})`,
          involvedItems: [med.brandName, `${bio.name}: ${bio.value} ${bio.unit}`],
          mechanism: rule.mechanism,
          patientExplanation: `${rule.patientExplanation} (Observed ${bio.name}: ${bio.value} ${bio.unit}).`,
          doctorQuestion: rule.doctorQuestion,
          evidenceSource: "IndianClinicalRule",
          fdaVerified: fdaInfo.fdaVerified,
          fdaExcerpt: fdaInfo.fdaExcerpt,
          sourceUrl: fdaInfo.sourceUrl,
        });
      }
    }
  }

  // ============================================================================
  // STAGE 8: Jan Aushadhi Cost Arbitrage Calculator (with NTI Guard) + Overall Safety Score
  // ============================================================================
  const savingsItems: GenericSavingsItem[] = [];
  let totalMonthlyBrandedInr = 0;
  let totalMonthlyGenericInr = 0;

  for (const { med, dbMatch } of activeRecords) {
    const brandedMrp = dbMatch?.priceInr && dbMatch.priceInr > 0 ? dbMatch.priceInr : 0;
    const brandPackCount = parsePackUnitCount(dbMatch?.packSize || med.packSizeLabel);
    const dailyDoses = Math.max(1, getDailyDoseCount(med.scheduleSlots));
    const monthlyUnits = dailyDoses * 30;

    const exactSaltLabel =
      med.salts.length > 0
        ? med.salts
            .map((s) =>
              s.strengthMg !== null ? `${s.molecule} ${s.strengthMg} ${s.unit}` : s.molecule
            )
            .join(" + ")
        : med.brandName;

    // Respect Narrow Therapeutic Index (NTI) Guard: ZERO swap savings counted!
    if (med.narrowTherapeuticIndex) {
      const estMonthlyBrand =
        brandedMrp > 0 ? Math.round((brandedMrp / brandPackCount) * monthlyUnits) : 0;

      if (brandedMrp > 0) {
        totalMonthlyBrandedInr += estMonthlyBrand;
        totalMonthlyGenericInr += estMonthlyBrand;
      }

      savingsItems.push({
        medicationId: med.id,
        prescribedBrand: med.brandName,
        exactSaltLabel,
        packSize: `${brandPackCount}'s`,
        brandedMrpInr: Math.round(brandedMrp * 100) / 100,
        janAushadhiMrpInr: Math.round(brandedMrp * 100) / 100,
        janAushadhiDrugCode: null,
        janAushadhiName: "Keep Brand Consistent (NTI Guard)",
        savingsPerStripInr: 0,
        savingsPercent: 0,
        estimatedMonthlyBrandInr: estMonthlyBrand,
        estimatedMonthlyGenericInr: estMonthlyBrand,
        narrowTherapeuticIndexNote:
          "Precision-Dose Narrow Therapeutic Index (NTI) medicine: Do NOT switch brands without your doctor's approval and follow-up lab monitoring.",
      });
      continue;
    }

    const t0 = performance.now();
    const jaMatch = await findBestJanAushadhiMatch(
      driver,
      med.salts.map((s) => ({ molecule: s.molecule, strengthMg: s.strengthMg, unit: s.unit })),
      med.brandName
    );
    dbQueryMsTotal += performance.now() - t0;

    if (!jaMatch || jaMatch.mrpInr <= 0 || brandedMrp <= 0) {
      continue;
    }

    const jaPackCount = parsePackUnitCount(jaMatch.unitSize);
    const perUnitBrand = brandedMrp / brandPackCount;
    const perUnitGeneric = jaMatch.mrpInr / jaPackCount;

    // Normalize generic price to the same strip size for fair apples-to-apples strip comparison
    const normalizedBrandStrip = Math.round(brandedMrp * 100) / 100;
    const normalizedGenericStrip = Math.round(perUnitGeneric * brandPackCount * 100) / 100;
    const savingsPerStrip = Math.max(
      0,
      Math.round((normalizedBrandStrip - normalizedGenericStrip) * 100) / 100
    );
    const savingsPct =
      normalizedBrandStrip > 0
        ? Math.max(0, Math.round((savingsPerStrip / normalizedBrandStrip) * 100))
        : 0;

    const estMonthlyBrand = Math.round(perUnitBrand * monthlyUnits);
    const estMonthlyGeneric = Math.min(estMonthlyBrand, Math.round(perUnitGeneric * monthlyUnits));

    totalMonthlyBrandedInr += estMonthlyBrand;
    totalMonthlyGenericInr += estMonthlyGeneric;

    savingsItems.push({
      medicationId: med.id,
      prescribedBrand: med.brandName,
      exactSaltLabel,
      packSize: `${brandPackCount}'s`,
      brandedMrpInr: normalizedBrandStrip,
      janAushadhiMrpInr: normalizedGenericStrip,
      janAushadhiDrugCode: jaMatch.drugCode,
      janAushadhiName: jaMatch.genericName,
      savingsPerStripInr: savingsPerStrip,
      savingsPercent: savingsPct,
      estimatedMonthlyBrandInr: estMonthlyBrand,
      estimatedMonthlyGenericInr: estMonthlyGeneric,
      narrowTherapeuticIndexNote: null,
    });
  }

  const totalMonthlySavingsInr = Math.max(0, totalMonthlyBrandedInr - totalMonthlyGenericInr);
  const projectedAnnualSavingsInr = totalMonthlySavingsInr * 12;
  const averageSavingsPercent =
    totalMonthlyBrandedInr > 0
      ? Math.round((totalMonthlySavingsInr / totalMonthlyBrandedInr) * 100)
      : 0;

  const savings: GenericSavingsSummary = {
    items: savingsItems,
    totalMonthlyBrandedInr,
    totalMonthlyGenericInr,
    totalMonthlySavingsInr,
    projectedAnnualSavingsInr,
    averageSavingsPercent,
  };

  // Sort safety alerts by clinical urgency (MAJOR -> MODERATE -> MINOR -> INFO)
  const severityRank: Record<SeverityLevel, number> = {
    MAJOR: 1,
    MODERATE: 2,
    MINOR: 3,
    INFO: 4,
  };
  safetyAlerts.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  const emergencyTriageBanner =
    emergencyReasons.length > 0 ? emergencyReasons.join(" | ") : null;

  // Compute deterministic overallSafetyScore (100 minus weighted clinical penalties, clamped 15..100)
  let score = 100;
  for (const alert of safetyAlerts) {
    if (alert.severity === "MAJOR") score -= 18;
    else if (alert.severity === "MODERATE") score -= 8;
    else if (alert.severity === "MINOR") score -= 3;
  }
  for (const { bio } of bioRecords) {
    if (bio.status === "CRITICAL_LOW" || bio.status === "CRITICAL_HIGH") score -= 12;
    else if (bio.status === "HIGH" || bio.status === "LOW") score -= 2;
  }
  if (emergencyTriageBanner) {
    score -= 15;
  }
  const overallSafetyScore = Math.max(15, Math.min(100, Math.round(score)));

  return {
    overallSafetyScore,
    emergencyTriageBanner,
    medications: medRecords.map((r) => r.med),
    biomarkers: bioRecords.map((r) => r.bio),
    crossMarkerPatterns,
    safetyAlerts,
    savings,
    dbQueryMs: Math.round(dbQueryMsTotal * 100) / 100,
    ddiPairsChecked,
  };
}
