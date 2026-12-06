// ============================================================================
// TABBY — Claude Vision, Native PDF Biomarker Extraction & Multilingual Engine
// 1) extractPrescriptionViaClaude: Indian cursive Rx decoding with Hard Safety Lock
// 2) extractBiomarkersFromMarkdownOrPdf: LlamaParse Markdown or native Claude PDF/Image
// 3) synthesizeMultilingualSummaries: Warm EN / HI (Devanagari) / GU (Gujarati)
//    briefings + deterministic zero-crash fallback builder
// ============================================================================

import Anthropic from "@anthropic-ai/sdk";
import type {
  Base64ImageSource,
  ContentBlockParam,
} from "@anthropic-ai/sdk/resources/messages/messages";
import type {
  CrossMarkerPattern,
  DecodedBiomarker,
  DecodedMedication,
  GenericSavingsSummary,
  LanguageCode,
  MealRelation,
  MultilingualSummary,
  PatientContext,
  RawExtractedBiomarker,
  RawExtractedMedication,
  SafetyAlert,
  ScheduleSlots,
} from "@tabby/shared";

import type { TabbyRuntimeEnv } from "../db/driver";

// Official latest Dec 2026 fast multimodal Claude models:
// - claude-sonnet-5-5 (effort: "low") for fast, razor-accurate handwriting & lab extraction
// - claude-haiku-5-5 (effort: "low") for blazing-fast EN/HI/GU patient summary synthesis (~3x faster!)
const DEFAULT_CLAUDE_MODEL = "claude-sonnet-5-5";
const FAST_SUMMARY_MODEL = "claude-haiku-5-5";

const VALID_MEAL_RELATIONS = new Set<MealRelation>([
  "EMPTY_STOMACH",
  "BEFORE_FOOD",
  "AFTER_FOOD",
  "WITH_FOOD",
  "ANYTIME",
]);

function getModel(env?: TabbyRuntimeEnv): string {
  return (env?.CLAUDE_MODEL ?? globalThis.process?.env?.CLAUDE_MODEL)?.trim() || DEFAULT_CLAUDE_MODEL;
}

function createAnthropicClient(env?: TabbyRuntimeEnv): Anthropic {
  const apiKey = (env?.ANTHROPIC_API_KEY ?? globalThis.process?.env?.ANTHROPIC_API_KEY)?.trim();
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not configured");
  }
  return new Anthropic({ apiKey });
}

function stripDataUrlPrefix(base64: string): { data: string; detectedMime?: string } {
  const trimmed = base64.trim();
  if (trimmed.startsWith("data:")) {
    const match = trimmed.match(/^data:([^;]+);base64,(.*)$/s);
    if (match) {
      return {
        detectedMime: match[1]?.trim().toLowerCase(),
        data: (match[2] ?? "").trim(),
      };
    }
    const commaIdx = trimmed.indexOf(",");
    if (commaIdx !== -1) {
      return { data: trimmed.slice(commaIdx + 1).trim() };
    }
  }
  return { data: trimmed };
}

function normalizeImageMime(mimeType?: string): Base64ImageSource["media_type"] {
  const m = (mimeType ?? "image/jpeg").toLowerCase().trim();
  if (m === "image/png") return "image/png";
  if (m === "image/webp") return "image/webp";
  if (m === "image/gif") return "image/gif";
  return "image/jpeg";
}

function collectTextFromResponse(message: Anthropic.Message): string {
  return message.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
}

/**
 * Safely strips optional markdown code fences and extracts/parses a JSON object or array
 * from an LLM text response.
 */
export function extractJsonObject<T = unknown>(text: string): T {
  let cleaned = text.trim();

  // Strip ```json ... ``` or ``` ... ``` fences if present
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Attempt to slice from outermost JSON delimiter ({...} or [...])
    const firstBrace = cleaned.indexOf("{");
    const firstBracket = cleaned.indexOf("[");
    let startIdx = -1;
    let endChar = "}";

    if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
      startIdx = firstBrace;
      endChar = "}";
    } else if (firstBracket !== -1) {
      startIdx = firstBracket;
      endChar = "]";
    }

    if (startIdx !== -1) {
      const endIdx = cleaned.lastIndexOf(endChar);
      if (endIdx > startIdx) {
        return JSON.parse(cleaned.slice(startIdx, endIdx + 1)) as T;
      }
    }

    throw new Error("Failed to parse JSON payload from Claude response");
  }
}

function toFiniteNumberOrNull(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const parsed = Number(val.replace(/,/g, "").trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function toNonNegativeCount(val: unknown): number {
  const num = toFiniteNumberOrNull(val);
  if (num === null || num < 0) return 0;
  return Math.round(num * 2) / 2; // supports 0.5 tablet doses
}

function normalizeScheduleSlots(raw: unknown): ScheduleSlots {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    earlyMorningEmpty: toNonNegativeCount(obj.earlyMorningEmpty),
    morningAfterFood: toNonNegativeCount(obj.morningAfterFood),
    afternoon: toNonNegativeCount(obj.afternoon),
    night: toNonNegativeCount(obj.night),
    sos: Boolean(obj.sos),
  };
}

function normalizeMealRelation(raw: unknown): MealRelation {
  if (typeof raw === "string") {
    const upper = raw.trim().toUpperCase() as MealRelation;
    if (VALID_MEAL_RELATIONS.has(upper)) {
      return upper;
    }
  }
  return "AFTER_FOOD";
}

function sanitizeMedication(item: unknown): RawExtractedMedication | null {
  if (!item || typeof item !== "object") return null;
  const rec = item as Record<string, unknown>;

  const brandName = typeof rec.brandName === "string" ? rec.brandName.trim() : "";
  const rawText = typeof rec.rawText === "string" ? rec.rawText.trim() : brandName;
  if (!brandName && !rawText) return null;

  const rawSalts = Array.isArray(rec.suspectedSalts) ? rec.suspectedSalts : [];
  const suspectedSalts = rawSalts
    .map((s) => {
      if (!s || typeof s !== "object") return null;
      const saltRec = s as Record<string, unknown>;
      const molecule = typeof saltRec.molecule === "string" ? saltRec.molecule.trim() : "";
      if (!molecule) return null;
      const strengthMg = toFiniteNumberOrNull(saltRec.strengthMg);
      const unit = typeof saltRec.unit === "string" && saltRec.unit.trim() ? saltRec.unit.trim() : "mg";
      return { molecule, strengthMg, unit };
    })
    .filter((s): s is { molecule: string; strengthMg: number | null; unit: string } => s !== null);

  const rawConf = toFiniteNumberOrNull(rec.confidence);
  const confidence = rawConf === null ? 0.75 : Math.min(1, Math.max(0, rawConf));

  const durationDays = toFiniteNumberOrNull(rec.durationDays);
  const mealRelation = normalizeMealRelation(rec.mealRelation);
  const scheduleSlots = normalizeScheduleSlots(rec.scheduleSlots);

  return {
    rawText: rawText || brandName,
    brandName: brandName || rawText,
    suspectedSalts,
    dosageForm:
      typeof rec.dosageForm === "string" && rec.dosageForm.trim() ? rec.dosageForm.trim() : "Tablet",
    frequencyRaw:
      typeof rec.frequencyRaw === "string" && rec.frequencyRaw.trim() ? rec.frequencyRaw.trim() : "1-0-0 (OD)",
    scheduleSlots,
    mealRelation,
    durationDays: durationDays !== null && durationDays > 0 ? Math.round(durationDays) : null,
    specialInstructions:
      typeof rec.specialInstructions === "string" && rec.specialInstructions.trim()
        ? rec.specialInstructions.trim()
        : null,
    confidence,
    ambiguityNote:
      typeof rec.ambiguityNote === "string" && rec.ambiguityNote.trim() ? rec.ambiguityNote.trim() : null,
  };
}

function sanitizeBiomarker(item: unknown): RawExtractedBiomarker | null {
  if (!item || typeof item !== "object") return null;
  const rec = item as Record<string, unknown>;

  const name = typeof rec.name === "string" ? rec.name.trim() : "";
  const value = toFiniteNumberOrNull(rec.value);
  if (!name || value === null) return null;

  const unit = typeof rec.unit === "string" ? rec.unit.trim() : "";
  const printedRefMin = toFiniteNumberOrNull(rec.printedRefMin);
  const printedRefMax = toFiniteNumberOrNull(rec.printedRefMax);

  return {
    name,
    value,
    unit,
    printedRefMin,
    printedRefMax,
  };
}

// ============================================================================
// 1. Indian Prescription Vision Extraction
// ============================================================================

const RX_SYSTEM_PROMPT = `You are a senior Indian clinical pharmacist with 25 years of experience decoding Indian OPD handwritten cursive prescriptions and printed clinic slips.

CRITICAL CLINICAL SAFETY RULES:
1. Decode Indian brand names accurately (e.g. Clopilet, Zerodol-P, Glycomet, Telma, Atorva, Thyronorm, Shelcal, Dolo 650, Combiflam, Sinarest, Pan-D, Pantocid DSR, Ecosprin, Azithral, Augmentin, Augmentin 625 Duo, Allegra, Montair LC, Metolar, Stamlo, Amlong, Losar, Lasix, Daonil, Limcee, Neurobion Forte, Uprise-D3, etc.) and populate their known active INN salts in suspectedSalts (e.g. Paracetamol not Acetaminophen, Aceclofenac, Clopidogrel, Metformin, Telmisartan, Levothyroxine, Pantoprazole + Domperidone).
2. Decode Indian prescription shorthand faithfully:
   - "1-0-1" or "BD" = morning + night
   - "1-1-1" or "TDS" = morning + afternoon + night
   - "1-0-0" or "OD" = morning once daily (or earlyMorningEmpty if AC/Empty Stomach/Thyroid/PPI)
   - "0-0-1" or "HS" = night / bedtime
   - "AC" or "B/F" = BEFORE_FOOD (or EMPTY_STOMACH for Thyronorm/Levothyroxine/Pan-D/Pantoprazole/Omeprazole/Rabeprazole)
   - "PC" or "A/F" = AFTER_FOOD
   - "SOS" or "PRN" = sos: true (as needed)
   - Duration shorthand: "x 5/7" = 5 days, "x 2/52" = 14 days, "x 1/12" = 30 days, "x 3/12" = 90 days, "x 5d" = 5 days, "Cont." = 30 days.
   - Dosage forms: "Tab." -> Tablet, "Cap." -> Capsule, "Syp." -> Syrup, "Inj." -> Injection, "Oint." -> Ointment, "Drops" -> Drops.
3. NEVER GUESS UNREADABLE OR SMUDGED HANDWRITING!
   - If a drug name, strength, or cursive word is smudged, blurry, cut off, or risks a Look-Alike Sound-Alike (LASA) confusion (e.g. Metformin vs Metoprolol, Losar vs Lasix, Daonil vs Duodil, Az~~, Clonazepam vs Clozapine), set "confidence" strictly BELOW 0.65 (e.g., 0.35 to 0.58) and explain the ambiguity and top candidate drugs in "ambiguityNote".
   - If a line is crisp and unambiguous, set confidence between 0.85 and 0.99 and "ambiguityNote": null.
4. For strengths in mcg (e.g. Thyronorm 50mcg), convert strengthMg to mg (0.05) with unit "mg" OR provide exact strengthMg and unit clearly (prefer mg: 50 mcg -> strengthMg: 0.05, unit: "mg").
5. Return ONLY valid JSON matching the exact schema requested — no prose, no commentary.`;

const RX_USER_PROMPT = `Extract every prescribed medication line from this Indian prescription into a JSON object with a single key "medications":

{
  "medications": [
    {
      "rawText": "exact line as written on Rx, e.g. Tab. Glycomet 500mg 1-0-1 PC x 1/12",
      "brandName": "normalized brand name, e.g. Glycomet 500",
      "suspectedSalts": [
        { "molecule": "Metformin", "strengthMg": 500, "unit": "mg" }
      ],
      "dosageForm": "Tablet",
      "frequencyRaw": "1-0-1 PC",
      "scheduleSlots": {
        "earlyMorningEmpty": 0,
        "morningAfterFood": 1,
        "afternoon": 0,
        "night": 1,
        "sos": false
      },
      "mealRelation": "EMPTY_STOMACH | BEFORE_FOOD | AFTER_FOOD | WITH_FOOD | ANYTIME",
      "durationDays": 30,
      "specialInstructions": "optional note or null",
      "confidence": 0.94,
      "ambiguityNote": null
    }
  ]
}

If no medications are visible, return { "medications": [] }. Output strictly valid JSON only.`;

export async function extractPrescriptionViaClaude(
  base64Image: string,
  mimeType: string,
  env?: TabbyRuntimeEnv
): Promise<RawExtractedMedication[]> {
  const client = createAnthropicClient(env);
  const { data, detectedMime } = stripDataUrlPrefix(base64Image);
  const resolvedMime = (mimeType || detectedMime || "image/jpeg").toLowerCase().trim();

  const mediaBlock: ContentBlockParam =
    resolvedMime === "application/pdf"
      ? {
          type: "document",
          source: {
            type: "base64",
            media_type: "application/pdf",
            data,
          },
        }
      : {
          type: "image",
          source: {
            type: "base64",
            media_type: normalizeImageMime(resolvedMime),
            data,
          },
        };

  // Official Claude 5.x (Fable 5.2 / Opus 5.5 / Sonnet 5.5 / Haiku 5.5) rules:
  // - NEVER pass temperature, top_p, or top_k (returns HTTP 400!).
  // - Control reasoning depth & latency via output_config.effort.
  const response = await client.messages.create({
    model: getModel(env),
    max_tokens: 4096,
    system: RX_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [mediaBlock, { type: "text", text: RX_USER_PROMPT }],
      },
    ],
    ...({ output_config: { effort: "low" } } as Record<string, unknown>),
  });

  const rawText = collectTextFromResponse(response);
  const parsed = extractJsonObject<{ medications?: unknown[] } | unknown[]>(rawText);
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.medications)
      ? parsed.medications
      : [];

  return list
    .map(sanitizeMedication)
    .filter((m): m is RawExtractedMedication => m !== null);
}

// ============================================================================
// 2. Lab Report Biomarker Extraction (LlamaParse Markdown OR Claude Native PDF/Image)
// ============================================================================

const LAB_SYSTEM_PROMPT = `You are a precision Indian clinical pathology data extractor specializing in Indian diagnostic lab reports (Dr. Lal PathLabs, Thyrocare, Metropolis, SRL Diagnostics, Neuberg, Apollo Diagnostics, hospital lab sheets).

RULES:
1. Extract EVERY numeric biomarker test result present in the report (CBC, Diabetes/HbA1c/FBS/PPBS, Lipid Profile, Liver Function Test/SGOT/SGPT/Bilirubin/ALP/Albumin, Kidney Function Test/Creatinine/BUN/Urea/Uric Acid/Sodium/Potassium, Thyroid/TSH/FT3/FT4, Vitamins/Vitamin D/Vitamin B12/Ferritin, etc.).
2. Preserve exact numeric values as numbers (convert Indian commas like "1,85,000" to 185000, and if platelets are reported as "1.85 lakh/uL" or "185 x10^3/uL", normalize to 185000 with unit "/µL").
3. Extract printed reference ranges into printedRefMin and printedRefMax when printed on the report (for ranges like "< 200", set printedRefMin: null, printedRefMax: 200; for "> 40", set printedRefMin: 40, printedRefMax: null; if absent, both null).
4. Skip non-numeric qualitative lines (e.g., "Clear", "Pale Yellow", "Negative"), headers, sample barcodes, and patient demographics.
5. Output strictly valid JSON only — no prose or explanation.`;

const LAB_USER_PROMPT = `Extract all numeric blood/pathology biomarkers into strictly valid JSON:

{
  "biomarkers": [
    {
      "name": "Serum Creatinine",
      "value": 1.7,
      "unit": "mg/dL",
      "printedRefMin": 0.7,
      "printedRefMax": 1.3
    }
  ]
}

If no numeric biomarkers are found, return { "biomarkers": [] }. Output strictly valid JSON only.`;

export async function extractBiomarkersFromMarkdownOrPdf(input: {
  markdown?: string;
  base64File?: string;
  mimeType?: string;
  env?: TabbyRuntimeEnv;
}): Promise<RawExtractedBiomarker[]> {
  const client = createAnthropicClient(input.env);
  const contentBlocks: ContentBlockParam[] = [];

  if (input.markdown && input.markdown.trim().length > 0) {
    // Path A: LlamaParse OCRia-1.5 Markdown tables -> Claude structured JSON extraction
    const clippedMarkdown = input.markdown.slice(0, 60_000);
    contentBlocks.push({
      type: "text",
      text: `Here is the Markdown table output parsed from an Indian pathology lab report:\n\n${clippedMarkdown}\n\n${LAB_USER_PROMPT}`,
    });
  } else if (input.base64File && input.base64File.trim().length > 0) {
    // Path B: Native Claude PDF document block OR Vision image block
    const { data, detectedMime } = stripDataUrlPrefix(input.base64File);
    const resolvedMime = (input.mimeType || detectedMime || "application/pdf").toLowerCase().trim();

    if (resolvedMime === "application/pdf") {
      contentBlocks.push({
        type: "document",
        source: {
          type: "base64",
          media_type: "application/pdf",
          data,
        },
      });
    } else {
      contentBlocks.push({
        type: "image",
        source: {
          type: "base64",
          media_type: normalizeImageMime(resolvedMime),
          data,
        },
      });
    }
    contentBlocks.push({ type: "text", text: LAB_USER_PROMPT });
  } else {
    return [];
  }

  const response = await client.messages.create({
    model: getModel(input.env),
    max_tokens: 4096,
    system: LAB_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: contentBlocks,
      },
    ],
    ...({ output_config: { effort: "low" } } as Record<string, unknown>),
  });

  const rawText = collectTextFromResponse(response);
  const parsed = extractJsonObject<{ biomarkers?: unknown[] } | unknown[]>(rawText);
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.biomarkers)
      ? parsed.biomarkers
      : [];

  return list
    .map(sanitizeBiomarker)
    .filter((b): b is RawExtractedBiomarker => b !== null);
}

// ============================================================================
// 3. Multilingual Summary Synthesizer (EN / HI Devanagari / GU Gujarati)
//    + Deterministic Zero-Crash Fallback Builder
// ============================================================================

export interface SummarySynthesisInput {
  medications: DecodedMedication[];
  biomarkers: DecodedBiomarker[];
  patterns: CrossMarkerPattern[];
  alerts: SafetyAlert[];
  savings: GenericSavingsSummary;
  context: PatientContext;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function buildSlotNames(meds: DecodedMedication[]): {
  empty: string[];
  morning: string[];
  afternoon: string[];
  night: string[];
} {
  const empty: string[] = [];
  const morning: string[] = [];
  const afternoon: string[] = [];
  const night: string[] = [];

  for (const med of meds) {
    if (med.needsPharmacistVerification) continue;
    if (med.scheduleSlots.earlyMorningEmpty > 0) empty.push(med.brandName);
    if (med.scheduleSlots.morningAfterFood > 0) morning.push(med.brandName);
    if (med.scheduleSlots.afternoon > 0) afternoon.push(med.brandName);
    if (med.scheduleSlots.night > 0) night.push(med.brandName);
  }

  return { empty, morning, afternoon, night };
}

/**
 * Deterministic, zero-crash fallback builder that produces crisp, empathetic,
 * non-diagnostic summaries in English (`en`), Hindi Devanagari (`hi`), and
 * Gujarati script (`gu`) directly from structured clinical engine results.
 */
export function buildDeterministicSummaries(
  input: SummarySynthesisInput
): Record<LanguageCode, MultilingualSummary> {
  const { medications, biomarkers, patterns, alerts, savings } = input;
  const majorAlerts = alerts.filter((a) => a.severity === "MAJOR");
  const abnormalLabs = biomarkers.filter((b) => b.status !== "OPTIMAL");
  const lockedMeds = medications.filter((m) => m.needsPharmacistVerification);
  const slots = buildSlotNames(medications);

  const topAlertTitle = majorAlerts[0]?.title ?? alerts[0]?.title ?? null;
  const topLabSummary = abnormalLabs
    .slice(0, 3)
    .map((b) => `${b.name} (${b.value} ${b.unit})`)
    .join(", ");

  const monthlySaveStr = formatInr(savings.totalMonthlySavingsInr);
  const annualSaveStr = formatInr(savings.projectedAnnualSavingsInr);

  // ---------------- ENGLISH ----------------
  const enBullets: string[] = [];
  if (majorAlerts.length > 0) {
    enBullets.push(
      `${majorAlerts.length} Major Safety Alert${majorAlerts.length > 1 ? "s" : ""}: ${majorAlerts[0].title} — discuss with your doctor before changing doses.`
    );
  } else if (alerts.length > 0) {
    enBullets.push(`Safety Note: ${alerts[0].title} — review timing and precautions with your doctor.`);
  } else if (medications.length > 0) {
    enBullets.push(`All ${medications.length} decoded medicines checked cleanly across DDInter & Indian clinical safety rules.`);
  }

  if (lockedMeds.length > 0) {
    enBullets.push(
      `Pharmacist Safety Lock: ${lockedMeds.map((m) => m.brandName).join(", ")} had low legibility — confirm exact strip at pharmacy.`
    );
  }

  if (abnormalLabs.length > 0) {
    enBullets.push(`Key Lab Findings (${abnormalLabs.length} out of range): ${topLabSummary}.`);
  } else if (biomarkers.length > 0) {
    enBullets.push(`All ${biomarkers.length} checked blood biomarkers are within optimal reference ranges.`);
  }

  if (patterns.length > 0) {
    enBullets.push(`Cross-Marker Pattern: ${patterns[0].title}.`);
  }

  if (savings.totalMonthlySavingsInr > 0) {
    enBullets.push(
      `Jan Aushadhi Generic Savings: Save ~${monthlySaveStr}/month (${annualSaveStr}/year) on identical WHO-GMP salts.`
    );
  }

  const enQuestions: string[] = [];
  for (const a of alerts.slice(0, 3)) {
    if (a.doctorQuestion) enQuestions.push(a.doctorQuestion);
  }
  if (abnormalLabs.length > 0) {
    enQuestions.push(
      `My report shows ${abnormalLabs[0].name} at ${abnormalLabs[0].value} ${abnormalLabs[0].unit} — what follow-up test or lifestyle step do you recommend?`
    );
  }
  if (savings.totalMonthlySavingsInr > 0) {
    enQuestions.push(
      `Can I switch my eligible strips to equivalent WHO-GMP Jan Aushadhi generic salts to save ${monthlySaveStr}/month?`
    );
  }
  while (enQuestions.length < 5) {
    const defaults = [
      "Should any of my medicines be spaced apart from meals, chai, or supplements like Calcium/Iron?",
      "Which warning symptoms should prompt me to call your clinic early?",
      "When should I schedule my next follow-up visit and repeat blood tests?",
      "Are all my current prescriptions still necessary at their current strengths?",
      "Should I avoid any over-the-counter painkillers or cold medicines with my current regimen?",
    ];
    const candidate = defaults[enQuestions.length % defaults.length];
    if (!enQuestions.includes(candidate)) enQuestions.push(candidate);
    else break;
  }

  const enSpokenParts: string[] = [
    `Hello! Tabby has finished reviewing your ${
      medications.length > 0 && biomarkers.length > 0
        ? "prescription and blood report together"
        : medications.length > 0
          ? "prescription"
          : "blood report"
    }.`,
  ];
  if (majorAlerts.length > 0) {
    enSpokenParts.push(
      `We spotted ${majorAlerts.length} important safety alert${majorAlerts.length > 1 ? "s" : ""} to discuss promptly with your doctor, including ${majorAlerts[0].title}. Please never stop a regular medicine on your own — simply show this summary at your next check-in.`
    );
  } else if (alerts.length > 0) {
    enSpokenParts.push(
      `Everything looks manageable, with one helpful note regarding ${alerts[0].title} to confirm with your doctor.`
    );
  } else {
    enSpokenParts.push("No major drug-interaction red flags were found in this review.");
  }
  if (abnormalLabs.length > 0) {
    enSpokenParts.push(`On your blood report, ${topLabSummary} stood outside the optimal range and is worth discussing with your physician.`);
  }
  if (savings.totalMonthlySavingsInr > 0) {
    enSpokenParts.push(
      `Good news on cost: asking your doctor about exact-salt Jan Aushadhi generics could save approximately ${annualSaveStr} per year.`
    );
  }

  const enScheduleLines = [
    slots.empty.length ? `🌅 Empty Stomach (6:30 AM): ${slots.empty.join(", ")}` : null,
    slots.morning.length ? `☀️ After Breakfast (9:00 AM): ${slots.morning.join(", ")}` : null,
    slots.afternoon.length ? `🌤️ After Lunch (2:00 PM): ${slots.afternoon.join(", ")}` : null,
    slots.night.length ? `🌙 After Dinner (9:30 PM): ${slots.night.join(", ")}` : null,
  ].filter(Boolean);

  const enWhatsapp = [
    "*Tabby Health Brief*",
    topAlertTitle ? `⚠️ *Top Alert:* ${topAlertTitle}` : "✅ *Safety Check:* No major interaction alerts",
    abnormalLabs.length ? `🧪 *Labs to Review:* ${topLabSummary}` : null,
    enScheduleLines.length ? `\n⏰ *Daily Pill Schedule:*\n${enScheduleLines.join("\n")}` : null,
    savings.totalMonthlySavingsInr > 0
      ? `\n💰 *Jan Aushadhi Savings:* ${monthlySaveStr}/mo (${annualSaveStr}/yr)`
      : null,
    "\n_Generated by Tabby — discuss with your doctor before any changes._",
  ]
    .filter(Boolean)
    .join("\n");

  // ---------------- HINDI (DEVANAGARI) ----------------
  const hiBullets: string[] = [];
  if (majorAlerts.length > 0) {
    hiBullets.push(
      `मुख्य सुरक्षा चेतावनी (${majorAlerts.length}): ${majorAlerts[0].title} — डॉक्टर से सलाह अवश्य लें।`
    );
  } else if (alerts.length > 0) {
    hiBullets.push(`ध्यान देने योग्य बात: ${alerts[0].title} — डॉक्टर से समय और सावधानी की पुष्टि करें।`);
  } else if (medications.length > 0) {
    hiBullets.push(`आपकी सभी ${medications.length} दवाइयों की जांच पूरी हुई — कोई बड़ा इंटरैक्शन नहीं मिला।`);
  }
  if (lockedMeds.length > 0) {
    hiBullets.push(
      `फार्मासिस्ट जांच ज़रूरी: ${lockedMeds.map((m) => m.brandName).join(", ")} की लिखावट स्पष्ट नहीं है — दवाई लेने से पहले पुष्टि करें।`
    );
  }
  if (abnormalLabs.length > 0) {
    hiBullets.push(`ब्लड रिपोर्ट के मुख्य बिंदु: ${topLabSummary} सामान्य सीमा से बाहर हैं।`);
  } else if (biomarkers.length > 0) {
    hiBullets.push(`आपकी ब्लड रिपोर्ट के सभी ${biomarkers.length} पैरामीटर सामान्य सीमा में हैं।`);
  }
  if (savings.totalMonthlySavingsInr > 0) {
    hiBullets.push(
      `जन औषधि बचत: समान WHO-GMP सॉल्ट वाली जेनेरिक दवाइयों से लगभग ${monthlySaveStr}/महीना (${annualSaveStr}/साल) की बचत संभव है।`
    );
  }

  const hiQuestions = [
    topAlertTitle
      ? `मेरी रिपोर्ट में "${topAlertTitle}" का अलर्ट आया है — क्या मेरी किसी दवाई का विकल्प या डोज़ बदलना चाहिए?`
      : "क्या मेरी वर्तमान सभी दवाइयाँ एक साथ लेना पूरी तरह सुरक्षित है?",
    abnormalLabs.length > 0
      ? `मेरी रिपोर्ट में ${abnormalLabs[0].name} (${abnormalLabs[0].value} ${abnormalLabs[0].unit}) सामान्य से अलग है — इसके लिए क्या कदम उठाएँ?`
      : "मुझे अगली ब्लड जांच कब करवानी चाहिए?",
    "क्या इनमें से किसी दवाई को खाली पेट या कैल्शियम/आयरन से अलग समय पर लेना चाहिए?",
    savings.totalMonthlySavingsInr > 0
      ? `क्या मैं इन दवाइयों के समान सॉल्ट वाले जन औषधि जेनेरिक ले सकता/सकती हूँ (बचत ~${monthlySaveStr}/महीना)?`
      : "क्या इन दवाइयों का कोई सुरक्षित और किफ़ायती जेनेरिक विकल्प उपलब्ध है?",
    "किस लक्षण के दिखने पर मुझे तुरंत डॉक्टर से संपर्क करना चाहिए?",
  ];

  const hiSpokenParts: string[] = [
    "नमस्ते! टैबी ने आपकी मेडिकल रिपोर्ट की सावधानीपूर्वक जांच पूरी कर ली है।",
  ];
  if (majorAlerts.length > 0) {
    hiSpokenParts.push(
      `हमें ${majorAlerts.length} ज़रूरी सुरक्षा संकेत मिले हैं, विशेष रूप से ${majorAlerts[0].title}। कृपया अपनी कोई भी नियमित दवाई खुद से बंद न करें, बल्कि अगली मुलाकात में डॉक्टर से इस पर ज़रूर बात करें।`
    );
  } else {
    hiSpokenParts.push("आपकी दवाइयों में कोई बड़ा खतरनाक टकराव नहीं मिला है।");
  }
  if (abnormalLabs.length > 0) {
    hiSpokenParts.push(`ब्लड रिपोर्ट में ${topLabSummary} सामान्य सीमा से बाहर हैं, जिन्हें डॉक्टर को दिखाना उपयोगी रहेगा।`);
  }
  if (savings.totalMonthlySavingsInr > 0) {
    hiSpokenParts.push(
      `अच्छी बात यह है कि डॉक्टर की सहमति से जन औषधि की समान सॉल्ट दवाइयाँ लेने पर आप हर साल लगभग ${annualSaveStr} बचा सकते हैं।`
    );
  }

  const hiWhatsapp = [
    "*Tabby हेल्थ सारांश*",
    topAlertTitle ? `⚠️ *मुख्य अलर्ट:* ${topAlertTitle}` : "✅ *सुरक्षा जांच:* कोई बड़ा अलर्ट नहीं",
    abnormalLabs.length ? `🧪 *रिपोर्ट बिंदु:* ${topLabSummary}` : null,
    enScheduleLines.length ? `\n⏰ *दवा का समय:*\n${enScheduleLines.join("\n")}` : null,
    savings.totalMonthlySavingsInr > 0
      ? `\n💰 *जन औषधि बचत:* ${monthlySaveStr}/महीना (${annualSaveStr}/साल)`
      : null,
    "\n_कृपया किसी भी बदलाव से पहले अपने डॉक्टर से सलाह लें।_",
  ]
    .filter(Boolean)
    .join("\n");

  // ---------------- GUJARATI SCRIPT ----------------
  const guBullets: string[] = [];
  if (majorAlerts.length > 0) {
    guBullets.push(
      `મહત્વની સુરક્ષા ચેતવણી (${majorAlerts.length}): ${majorAlerts[0].title} — ડોક્ટર સાથે ચોક્કસ ચર્ચા કરો.`
    );
  } else if (alerts.length > 0) {
    guBullets.push(`ધ્યાન આપવા જેવી વાત: ${alerts[0].title} — ડોક્ટર પાસેથી સમય અને સાવચેતીની પુષ્ટિ કરો.`);
  } else if (medications.length > 0) {
    guBullets.push(`તમારી બધી ${medications.length} દવાઓની તપાસ પૂરી થઈ — કોઈ મોટું જોખમ મળ્યું નથી.`);
  }
  if (lockedMeds.length > 0) {
    guBullets.push(
      `ફાર્માસિસ્ટ ચકાસણી જરૂરી: ${lockedMeds.map((m) => m.brandName).join(", ")} નું લખાણ સ્પષ્ટ નથી — લેતા પહેલાં સ્ટ્રિપ ચકાસો.`
    );
  }
  if (abnormalLabs.length > 0) {
    guBullets.push(`બ્લડ રિપોર્ટના મુખ્ય મુદ્દા: ${topLabSummary} સામાન્ય મર્યાદાથી બહાર છે.`);
  } else if (biomarkers.length > 0) {
    guBullets.push(`તમારા બ્લડ રિપોર્ટના બધા ${biomarkers.length} પેરામીટર સામાન્ય મર્યાદામાં છે.`);
  }
  if (savings.totalMonthlySavingsInr > 0) {
    guBullets.push(
      `જન ઔષધિ બચત: સમાન WHO-GMP સોલ્ટ ધરાવતી જેનેરિક દવાઓથી દર મહિને અંદાજે ${monthlySaveStr} (વાર્ષિક ${annualSaveStr}) બચાવી શકાય છે.`
    );
  }

  const guQuestions = [
    topAlertTitle
      ? `મારા રિપોર્ટમાં "${topAlertTitle}" ની ચેતવણી આવી છે — શું મારે કોઈ દવાનો વિકલ્પ કે ડોઝ બદલવો જોઈએ?`
      : "શું મારી હાલની બધી દવાઓ એકસાથે લેવી સંપૂર્ણ સુરક્ષિત છે?",
    abnormalLabs.length > 0
      ? `મારા રિપોર્ટમાં ${abnormalLabs[0].name} (${abnormalLabs[0].value} ${abnormalLabs[0].unit}) સામાન્ય કરતાં અલગ છે — આગળ શું કરવું જોઈએ?`
      : "મારે હવે પછીનો બ્લડ ટેસ્ટ ક્યારે કરાવવો જોઈએ?",
    "શું કોઈ દવા ખાલી પેટે કે કેલ્શિયમ/આયર્નથી અલગ સમયે લેવાની જરૂર છે?",
    savings.totalMonthlySavingsInr > 0
      ? `શું હું યોગ્ય દવાઓ માટે WHO-GMP જન ઔષધિ જેનેરિક સોલ્ટ વાપરી શકું (બચત ~${monthlySaveStr}/મહિને)?`
      : "શું આ દવાઓ માટે કોઈ વિશ્વસનીય જેનેરિક વિકલ્પ ઉપલબ્ધ છે?",
    "કયા લક્ષણો દેખાય તો મારે તરત જ ડોક્ટરનો સંપર્ક કરવો જોઈએ?",
  ];

  const guSpokenParts: string[] = [
    "નમસ્તે! ટૅબીએ તમારા મેડિકલ રિપોર્ટની સંપૂર્ણ તપાસ પૂરી કરી લીધી છે.",
  ];
  if (majorAlerts.length > 0) {
    guSpokenParts.push(
      `અમને ${majorAlerts.length} મહત્વની સુરક્ષા ચેતવણી મળી છે, ખાસ કરીને ${majorAlerts[0].title}. કૃપા કરીને કોઈ પણ નિયમિત દવા જાતે બંધ ન કરો, પરંતુ ડોક્ટર સાથે આ મુદ્દે જરૂર ચર્ચા કરો.`
    );
  } else {
    guSpokenParts.push("તમારી દવાઓમાં કોઈ મોટો જોખમી ટકરાવ જોવા મળ્યો નથી.");
  }
  if (abnormalLabs.length > 0) {
    guSpokenParts.push(`બ્લડ રિપોર્ટમાં ${topLabSummary} સામાન્ય મર્યાદાથી અલગ છે, જે ડોક્ટરને બતાવવું જરૂરી છે.`);
  }
  if (savings.totalMonthlySavingsInr > 0) {
    guSpokenParts.push(
      `સારી વાત એ છે કે ડોક્ટરની સલાહથી જન ઔષધિ જેનેરિક દવાઓ વાપરવાથી તમે દર વર્ષે અંદાજે ${annualSaveStr} બચાવી શકો છો.`
    );
  }

  const guWhatsapp = [
    "*Tabby હેલ્થ રિપોર્ટ*",
    topAlertTitle ? `⚠️ *મુખ્ય ચેતવણી:* ${topAlertTitle}` : "✅ *સુરક્ષા તપાસ:* કોઈ મોટી ચેતવણી નથી",
    abnormalLabs.length ? `🧪 *રિપોર્ટ મુદ્દા:* ${topLabSummary}` : null,
    enScheduleLines.length ? `\n⏰ *દવાનો સમય:*\n${enScheduleLines.join("\n")}` : null,
    savings.totalMonthlySavingsInr > 0
      ? `\n💰 *જન ઔષધિ બચત:* ${monthlySaveStr}/મહિને (${annualSaveStr}/વર્ષે)`
      : null,
    "\n_કોઈ પણ ફેરફાર કરતા પહેલાં તમારા ડોક્ટરની સલાહ અવશ્ય લો._",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    en: {
      language: "en",
      spokenScript60Sec: enSpokenParts.join(" "),
      bulletHighlights: enBullets.slice(0, 5),
      doctorQuestions: enQuestions.slice(0, 5),
      whatsappShareText: enWhatsapp,
    },
    hi: {
      language: "hi",
      spokenScript60Sec: hiSpokenParts.join(" "),
      bulletHighlights: hiBullets.slice(0, 5),
      doctorQuestions: hiQuestions.slice(0, 5),
      whatsappShareText: hiWhatsapp,
    },
    gu: {
      language: "gu",
      spokenScript60Sec: guSpokenParts.join(" "),
      bulletHighlights: guBullets.slice(0, 5),
      doctorQuestions: guQuestions.slice(0, 5),
      whatsappShareText: guWhatsapp,
    },
  };
}

const MULTILINGUAL_SYSTEM_PROMPT = `You are Tabby's warm, empathetic Indian clinical health communicator.
Generate patient-friendly, calm, STRICTLY NON-DIAGNOSTIC summaries in ALL 3 languages:
- "en": Warm, clear Indian English
- "hi": Natural, warm Hindi written strictly in Devanagari script (हिन्दी) — keep medicine brand names & lab numbers readable (e.g., Clopilet 75, Creatinine 1.7)
- "gu": Natural, warm Gujarati written strictly in Gujarati script (ગુજરાતી) — keep medicine brand names & lab numbers readable

SAFETY & TONE RULES:
1. NEVER diagnose a disease or instruct the patient to stop/change any medicine on their own. Always advise confirming with their doctor or pharmacist.
2. Each spokenScript60Sec must sound natural when read aloud (~100–145 words, smooth punctuation, no markdown symbols, no bullet dashes).
3. Provide 3–5 concise bulletHighlights, EXACTLY 5 smart, specific doctorQuestions, and a cleanly formatted whatsappShareText (with *bold* and clear daily schedule / alerts / Jan Aushadhi savings).
4. Return ONLY strictly valid JSON matching the exact schema requested.`;

function isValidLangSummary(obj: unknown, expectedLang: LanguageCode): obj is MultilingualSummary {
  if (!obj || typeof obj !== "object") return false;
  const rec = obj as Record<string, unknown>;
  return (
    typeof rec.spokenScript60Sec === "string" &&
    rec.spokenScript60Sec.trim().length > 20 &&
    Array.isArray(rec.bulletHighlights) &&
    rec.bulletHighlights.length > 0 &&
    Array.isArray(rec.doctorQuestions) &&
    rec.doctorQuestions.length > 0 &&
    typeof rec.whatsappShareText === "string" &&
    rec.whatsappShareText.trim().length > 10 &&
    (rec.language === undefined || rec.language === expectedLang)
  );
}

/**
 * Generates warm, calm, non-diagnostic multilingual summaries in EN, HI (Devanagari),
 * and GU (Gujarati) via Claude. Automatically falls back to `buildDeterministicSummaries`
 * whenever ANTHROPIC_API_KEY is missing or the LLM call/parsing fails.
 */
export async function synthesizeMultilingualSummaries(
  input: SummarySynthesisInput,
  env?: TabbyRuntimeEnv
): Promise<Record<LanguageCode, MultilingualSummary>> {
  const fallback = buildDeterministicSummaries(input);

  if (!(env?.ANTHROPIC_API_KEY ?? globalThis.process?.env?.ANTHROPIC_API_KEY)?.trim()) {
    return fallback;
  }

  try {
    const client = createAnthropicClient(env);

    const compactClinicalBrief = {
      patientContext: input.context,
      medications: input.medications.map((m) => ({
        brandName: m.brandName,
        salts: m.salts.map((s) => `${s.molecule}${s.strengthMg ? ` ${s.strengthMg}${s.unit}` : ""}`),
        frequency: m.frequencyRaw,
        mealRelation: m.mealRelation,
        scheduleSlots: m.scheduleSlots,
        timingRule: m.timingRule,
        needsPharmacistVerification: m.needsPharmacistVerification,
        ambiguityNote: m.ambiguityNote,
        narrowTherapeuticIndex: m.narrowTherapeuticIndex,
      })),
      abnormalBiomarkers: input.biomarkers
        .filter((b) => b.status !== "OPTIMAL")
        .map((b) => ({
          name: b.name,
          value: b.value,
          unit: b.unit,
          status: b.status,
          refRange: `${b.refMin ?? "?"}-${b.refMax ?? "?"}`,
        })),
      totalBiomarkersCount: input.biomarkers.length,
      crossMarkerPatterns: input.patterns.map((p) => ({
        title: p.title,
        severity: p.severity,
        explanation: p.explanation,
      })),
      safetyAlerts: input.alerts.map((a) => ({
        category: a.category,
        severity: a.severity,
        title: a.title,
        involvedItems: a.involvedItems,
        patientExplanation: a.patientExplanation,
        doctorQuestion: a.doctorQuestion,
      })),
      janAushadhiSavings: {
        monthlySavingsInr: input.savings.totalMonthlySavingsInr,
        annualSavingsInr: input.savings.projectedAnnualSavingsInr,
        averageSavingsPercent: input.savings.averageSavingsPercent,
      },
    };

    const userPrompt = `Based on this structured clinical audit, produce JSON with keys "en", "hi", and "gu":

${JSON.stringify(compactClinicalBrief, null, 2)}

Required exact JSON format:
{
  "en": {
    "language": "en",
    "spokenScript60Sec": "...",
    "bulletHighlights": ["...", "..."],
    "doctorQuestions": ["Q1", "Q2", "Q3", "Q4", "Q5"],
    "whatsappShareText": "..."
  },
  "hi": {
    "language": "hi",
    "spokenScript60Sec": "... (Devanagari)",
    "bulletHighlights": ["..."],
    "doctorQuestions": ["Q1", "Q2", "Q3", "Q4", "Q5"],
    "whatsappShareText": "..."
  },
  "gu": {
    "language": "gu",
    "spokenScript60Sec": "... (Gujarati script)",
    "bulletHighlights": ["..."],
    "doctorQuestions": ["Q1", "Q2", "Q3", "Q4", "Q5"],
    "whatsappShareText": "..."
  }
}

Output strictly valid JSON only.`;

    const response = await client.messages.create({
      model: FAST_SUMMARY_MODEL,
      max_tokens: 3000,
      system: MULTILINGUAL_SYSTEM_PROMPT,
      messages: [{ role: "user", content: userPrompt }],
      ...({ output_config: { effort: "low" } } as Record<string, unknown>),
    });

    const rawText = collectTextFromResponse(response);
    const parsed = extractJsonObject<Partial<Record<LanguageCode, MultilingualSummary>>>(rawText);

    const normalizeOne = (lang: LanguageCode): MultilingualSummary => {
      const candidate = parsed?.[lang];
      if (!isValidLangSummary(candidate, lang)) {
        return fallback[lang];
      }
      return {
        language: lang,
        spokenScript60Sec: candidate.spokenScript60Sec.trim(),
        bulletHighlights: candidate.bulletHighlights.map((s) => String(s).trim()).filter(Boolean).slice(0, 5),
        doctorQuestions: candidate.doctorQuestions.map((s) => String(s).trim()).filter(Boolean).slice(0, 5),
        whatsappShareText: candidate.whatsappShareText.trim(),
      };
    };

    return {
      en: normalizeOne("en"),
      hi: normalizeOne("hi"),
      gu: normalizeOne("gu"),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[ClaudeSummary] Falling back to deterministic multilingual summaries: ${message}`);
    return fallback;
  }
}
