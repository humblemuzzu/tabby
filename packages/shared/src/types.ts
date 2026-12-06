// ============================================================================
// TABBY — Canonical Shared TypeScript Data Contracts
// Single Source of Truth across Bun/Elysia API & Vite/React 19 Web SPA
// ============================================================================

export type LanguageCode = "en" | "hi" | "gu";
export type SeverityLevel = "MAJOR" | "MODERATE" | "MINOR" | "INFO";
export type BiomarkerStatus =
  | "CRITICAL_LOW"
  | "LOW"
  | "OPTIMAL"
  | "BORDERLINE_HIGH"
  | "HIGH"
  | "CRITICAL_HIGH";

export type MealRelation =
  | "EMPTY_STOMACH"
  | "BEFORE_FOOD"
  | "AFTER_FOOD"
  | "WITH_FOOD"
  | "ANYTIME";

export type BiomarkerPanel =
  | "CBC"
  | "Diabetes"
  | "Lipid"
  | "Liver"
  | "Kidney"
  | "Thyroid"
  | "Vitamins"
  | "Other";

export interface PatientContext {
  sex: "male" | "female";
  ageBracket: "18-40" | "41-60" | "60+";
  pregnantOrBreastfeeding: boolean;
  allergies: string[];
  language: LanguageCode;
}

export interface ActiveSalt {
  molecule: string;
  strengthMg: number | null;
  unit: string;
  rxcui?: string | null;
}

export interface ScheduleSlots {
  earlyMorningEmpty: number;
  morningAfterFood: number;
  afternoon: number;
  night: number;
  sos: boolean;
}

export interface FdaCitation {
  genericName: string;
  boxedWarning?: string;
  drugInteractionsExcerpt?: string;
  warningsExcerpt?: string;
  sourceUrl: string;
}

export interface DecodedMedication {
  id: string;
  rawText: string;
  brandName: string;
  matchedDbBrand?: string | null;
  manufacturer?: string | null;
  packSizeLabel?: string | null;
  salts: ActiveSalt[];
  dosageForm: string;
  therapeuticClass: string;
  frequencyRaw: string;
  mealRelation: MealRelation;
  scheduleSlots: ScheduleSlots;
  durationDays: number | null;
  timingRule: string;
  sideEffectsSummary?: string | null;
  confidence: number; // 0.0 - 1.0
  needsPharmacistVerification: boolean; // true if confidence < 0.65 (Hard Safety Lock)
  ambiguityNote: string | null;
  lasaWarning: string | null;
  tallManLabel?: string | null;
  narrowTherapeuticIndex: boolean;
  fdaCitation?: FdaCitation | null;
}

export interface DecodedBiomarker {
  id: string;
  panel: BiomarkerPanel;
  name: string;
  value: number;
  unit: string;
  refMin: number | null;
  refMax: number | null;
  refSource: "lab_printed" | "icmr_nabl";
  status: BiomarkerStatus;
  percentPosition: number; // 0 - 100 for horizontal spectrum gauge
  plainEnglishMeaning: string;
}

export interface CrossMarkerPattern {
  id: string;
  title: string;
  severity: SeverityLevel;
  involvedMarkers: string[];
  explanation: string;
}

export interface SafetyAlert {
  id: string;
  category:
    | "DRUG_DRUG"
    | "DUPLICATE_SALT"
    | "DRUG_LAB"
    | "TIMING_CLASH"
    | "ALLERGY"
    | "LASA";
  severity: SeverityLevel;
  title: string;
  involvedItems: string[];
  mechanism: string;
  patientExplanation: string;
  doctorQuestion: string;
  evidenceSource: "DDInter" | "OpenFDA" | "IndianClinicalRule" | "NABH_LASA" | "DeterministicMath";
  fdaVerified: boolean;
  fdaExcerpt?: string;
  sourceUrl?: string;
}

export interface GenericSavingsItem {
  medicationId: string;
  prescribedBrand: string;
  exactSaltLabel: string;
  packSize: string;
  brandedMrpInr: number;
  janAushadhiMrpInr: number;
  janAushadhiDrugCode?: number | null;
  janAushadhiName?: string | null;
  savingsPerStripInr: number;
  savingsPercent: number;
  estimatedMonthlyBrandInr: number;
  estimatedMonthlyGenericInr: number;
  narrowTherapeuticIndexNote?: string | null;
}

export interface GenericSavingsSummary {
  items: GenericSavingsItem[];
  totalMonthlyBrandedInr: number;
  totalMonthlyGenericInr: number;
  totalMonthlySavingsInr: number;
  projectedAnnualSavingsInr: number;
  averageSavingsPercent: number;
}

export interface MultilingualSummary {
  language: LanguageCode;
  spokenScript60Sec: string;
  bulletHighlights: string[];
  doctorQuestions: string[];
  whatsappShareText: string;
}

export interface PipelineTelemetry {
  parserUsedRx?: "claude-vision" | "demo-preset" | "none";
  parserUsedLab?: "llamaparse-ocria-1.5" | "claude-pdf" | "claude-vision" | "demo-preset" | "none";
  dbQueryMs: number;
  totalPipelineMs: number;
  ddiPairsChecked: number;
  openFdaHits: number;
  rxNormHits: number;
}

export interface TabbyAnalysisResult {
  analysisId: string;
  caseLabel?: string;
  analyzedAtIso: string;
  overallSafetyScore: number; // 0 - 100
  emergencyTriageBanner: string | null;
  medications: DecodedMedication[];
  biomarkers: DecodedBiomarker[];
  crossMarkerPatterns: CrossMarkerPattern[];
  safetyAlerts: SafetyAlert[];
  savings: GenericSavingsSummary;
  summaries: Record<LanguageCode, MultilingualSummary>;
  telemetry: PipelineTelemetry;
}

// Raw Extraction Shapes (From Vision / LlamaParse -> Deterministic Clinical Engine)
export interface RawExtractedMedication {
  rawText: string;
  brandName: string;
  suspectedSalts: { molecule: string; strengthMg: number | null; unit: string }[];
  dosageForm: string;
  frequencyRaw: string;
  scheduleSlots: ScheduleSlots;
  mealRelation: MealRelation;
  durationDays: number | null;
  specialInstructions: string | null;
  confidence: number;
  ambiguityNote: string | null;
}

export interface RawExtractedBiomarker {
  name: string;
  value: number;
  unit: string;
  printedRefMin?: number | null;
  printedRefMax?: number | null;
}

// Live DB Search & Stats API Responses
export interface MedicineSearchHit {
  id: number;
  name: string;
  priceInr: number;
  manufacturer: string;
  packSize: string;
  saltComposition: string;
  sideEffects: string;
  janAushadhiMatch: JanAushadhiHit | null;
}

export interface JanAushadhiHit {
  drugCode: number;
  genericName: string;
  unitSize: string;
  mrpInr: number;
  groupName: string;
  comparePrice: string;
}

export interface DbStatsResponse {
  indianMedicinesCount: number;
  janAushadhiCount: number;
  ddiPairsCount: number;
  biomarkersCount: number;
  lasaRulesCount: number;
  dbReady: boolean;
  llamaParseConfigured: boolean;
  anthropicConfigured: boolean;
  sarvamConfigured: boolean;
}

export interface TtsResponse {
  provider: "sarvam" | "browser-speech";
  audioBase64?: string;
  mimeType?: string;
  langCode: string;
  text: string;
}
