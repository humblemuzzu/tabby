import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  Loader2,
  Shield,
  Sparkles,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import {
  DEMO_CASE_META,
  type DbStatsResponse,
  type PatientContext,
} from "@matra/shared";
import {
  fileToBase64,
  preprocessPrescriptionImage,
} from "../lib/canvasPreprocess";

export interface SplitUploadProps {
  context: PatientContext;
  onContextChange: (ctx: PatientContext) => void;
  onAnalyze: (files: {
    rxImageBase64?: string;
    rxMimeType?: string;
    labFileBase64?: string;
    labMimeType?: string;
  }) => Promise<void>;
  onLoadDemo: (demoId: string) => void;
  isAnalyzing: boolean;
  activeStage: string;
  stats: DbStatsResponse | null;
}

const ALLERGY_OPTIONS = ["Penicillin", "Sulfa", "NSAIDs"] as const;

const PIPELINE_STAGES = [
  "Canvas / OCRia-1.5 Extraction",
  "253k Indian Brand & RxNorm Match",
  "DDInter + OpenFDA + Lab Fusion",
  "Jan Aushadhi Pricing & Voice Brief",
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SplitUpload({
  context,
  onContextChange,
  onAnalyze,
  onLoadDemo,
  isAnalyzing,
  activeStage,
  stats,
}: SplitUploadProps) {
  // Left dropzone state (Handwritten Prescription Photo)
  const [rxFile, setRxFile] = useState<File | null>(null);
  const [enhanceContrast, setEnhanceContrast] = useState(true);
  const [blurHeaderPii, setBlurHeaderPii] = useState(true);
  const [rxPreviewUrl, setRxPreviewUrl] = useState<string | null>(null);
  const [rxEncoded, setRxEncoded] = useState<{
    base64: string;
    mimeType: "image/jpeg";
  } | null>(null);
  const [isProcessingRx, setIsProcessingRx] = useState(false);
  const [rxDragActive, setRxDragActive] = useState(false);

  // Right dropzone state (Pathology Blood Report PDF/Image)
  const [labFile, setLabFile] = useState<File | null>(null);
  const [labEncoded, setLabEncoded] = useState<{
    base64: string;
    mimeType: string;
  } | null>(null);
  const [labDragActive, setLabDragActive] = useState(false);

  const [uploadError, setUploadError] = useState<string | null>(null);

  const rxInputRef = useRef<HTMLInputElement>(null);
  const labInputRef = useRef<HTMLInputElement>(null);

  // Re-run HTML5 Canvas preprocessing live whenever rxFile or checkboxes change
  useEffect(() => {
    if (!rxFile) {
      setRxPreviewUrl(null);
      setRxEncoded(null);
      return;
    }

    let cancelled = false;
    setIsProcessingRx(true);
    setUploadError(null);

    preprocessPrescriptionImage(rxFile, { enhanceContrast, blurHeaderPii })
      .then((res) => {
        if (cancelled) return;
        setRxPreviewUrl(res.previewUrl);
        setRxEncoded({ base64: res.base64, mimeType: res.mimeType });
      })
      .catch((err) => {
        if (cancelled) return;
        setUploadError(
          err instanceof Error ? err.message : "Could not process prescription image"
        );
      })
      .finally(() => {
        if (!cancelled) setIsProcessingRx(false);
      });

    return () => {
      cancelled = true;
    };
  }, [rxFile, enhanceContrast, blurHeaderPii]);

  async function handleSelectRx(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please upload a JPG, PNG, or WebP photo for the prescription.");
      return;
    }
    setUploadError(null);
    setRxFile(file);
  }

  async function handleSelectLab(file: File | null) {
    if (!file) return;
    const isValid =
      file.type === "application/pdf" ||
      file.type.startsWith("image/") ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isValid) {
      setUploadError("Please upload a PDF or image for the pathology blood report.");
      return;
    }

    setUploadError(null);
    setLabFile(file);
    try {
      const encoded = await fileToBase64(file);
      setLabEncoded(encoded);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not read pathology report"
      );
      setLabFile(null);
      setLabEncoded(null);
    }
  }

  function clearRx() {
    setRxFile(null);
    setRxPreviewUrl(null);
    setRxEncoded(null);
    if (rxInputRef.current) rxInputRef.current.value = "";
  }

  function clearLab() {
    setLabFile(null);
    setLabEncoded(null);
    if (labInputRef.current) labInputRef.current.value = "";
  }

  function toggleAllergy(allergy: string) {
    const exists = context.allergies.includes(allergy);
    const nextAllergies = exists
      ? context.allergies.filter((a) => a !== allergy)
      : [...context.allergies, allergy];
    onContextChange({ ...context, allergies: nextAllergies });
  }

  async function handleRunVerification() {
    if (!rxEncoded && !labEncoded) return;
    setUploadError(null);
    try {
      await onAnalyze({
        rxImageBase64: rxEncoded?.base64,
        rxMimeType: rxEncoded?.mimeType,
        labFileBase64: labEncoded?.base64,
        labMimeType: labEncoded?.mimeType,
      });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Verification failed. Please try again."
      );
    }
  }

  const canAnalyze = Boolean(rxEncoded || labEncoded) && !isAnalyzing && !isProcessingRx;

  return (
    <section className="space-y-8">
      {/* Hero Header — Swiss-Medical Precision */}
      <div className="space-y-3 text-center">
        <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#0D6E6E]/20 bg-[#F0FDFA] px-3.5 py-1 text-xs font-semibold text-[#0D6E6E]">
          <span>Indian Pharmacopoeia</span>
          <span className="text-[#0D6E6E]/40">•</span>
          <span>OpenFDA &amp; DDInter Audited</span>
          <span className="text-[#0D6E6E]/40">•</span>
          <span>PMBJP Jan Aushadhi Priced</span>
        </div>

        <h1 className="mx-auto max-w-4xl text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
          Every pill verified. Every salt priced.{" "}
          <span className="text-[#0D6E6E]">Every report understood.</span>
        </h1>

        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Upload a handwritten Indian doctor&apos;s prescription, a pathology blood report PDF,
          or both together for cross-document clinical safety auditing in English, हिन्दी, and ગુજરાતી.
        </p>
      </div>

      {/* Dual Dropzones */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* LEFT DROPZONE: Handwritten Prescription Photo */}
        <div className="clinical-card flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xs transition-colors">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#0D6E6E]/20 bg-[#F0FDFA] text-[#0D6E6E]">
                  <ImagePlus className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    1. Handwritten Prescription Photo
                  </h2>
                  <p className="text-xs text-slate-500">
                    JPG, PNG, or WebP • On-device HTML5 Canvas pre-processing
                  </p>
                </div>
              </div>
              <span className="rounded-md border border-[#E2E8F0] bg-[#F7F9FA] px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                Rx Vision
              </span>
            </div>

            {/* Dropzone or Live Preprocessed Preview */}
            {!rxFile ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => rxInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    rxInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setRxDragActive(true);
                }}
                onDragLeave={() => setRxDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setRxDragActive(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) void handleSelectRx(dropped);
                }}
                className={`group flex min-h-[196px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-all ${
                  rxDragActive
                    ? "border-[#0D6E6E] bg-[#F0FDFA]"
                    : "border-slate-300 bg-[#F7F9FA]/70 hover:border-[#0D6E6E]/60 hover:bg-[#F0FDFA]/40"
                }`}
              >
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0D6E6E] shadow-2xs transition-transform group-hover:scale-105">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  Drop prescription photo or click to browse
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Decodes Indian brand handwriting, active salts &amp; 1-0-1 PC schedules
                </p>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F7F9FA] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                    <span className="truncate text-xs font-semibold text-[#0F172A]">
                      {rxFile.name}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                      ({formatFileSize(rxFile.size)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearRx}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:border-red-200 hover:text-[#DC2626]"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <div className="relative overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
                  {isProcessingRx && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80 backdrop-blur-xs">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0D6E6E]">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Updating Canvas Preview…
                      </span>
                    </div>
                  )}
                  {rxPreviewUrl && (
                    <img
                      src={rxPreviewUrl}
                      alt="Preprocessed prescription preview"
                      className="max-h-56 w-full object-contain bg-slate-50"
                    />
                  )}
                </div>
              </div>
            )}

            <input
              ref={rxInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                void handleSelectRx(file);
              }}
            />
          </div>

          {/* Interactive Canvas Preprocessing Checkboxes */}
          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#E2E8F0] pt-3.5 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#E2E8F0] bg-[#F7F9FA] px-3 py-2 text-xs transition-colors hover:border-[#0D6E6E]/40">
              <input
                type="checkbox"
                checked={enhanceContrast}
                onChange={(e) => setEnhanceContrast(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#0D6E6E]"
              />
              <span>
                <span className="flex items-center gap-1 font-semibold text-[#0F172A]">
                  <Eye className="h-3.5 w-3.5 text-[#0D6E6E]" />
                  Enhance Ink Contrast
                </span>
                <span className="block text-[11px] text-slate-500">
                  Lifts faint blue/black pen strokes
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#E2E8F0] bg-[#F7F9FA] px-3 py-2 text-xs transition-colors hover:border-[#0D6E6E]/40">
              <input
                type="checkbox"
                checked={blurHeaderPii}
                onChange={(e) => setBlurHeaderPii(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#0D6E6E]"
              />
              <span>
                <span className="flex items-center gap-1 font-semibold text-[#0F172A]">
                  <Shield className="h-3.5 w-3.5 text-[#059669]" />
                  DPDP Auto-Blur Name/Phone Header
                </span>
                <span className="block text-[11px] text-slate-500">
                  Masks top 16% PII on-device
                </span>
              </span>
            </label>
          </div>
        </div>

        {/* RIGHT DROPZONE: Pathology Blood Report (PDF or Image) */}
        <div className="clinical-card flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xs transition-colors">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#0D6E6E]/20 bg-[#F0FDFA] text-[#0D6E6E]">
                  <FileSpreadsheet className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    2. Pathology Blood Report
                  </h2>
                  <p className="text-xs text-slate-500">
                    PDF or Photo • Thyrocare, Lal PathLabs, Metropolis, 1mg
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#0D6E6E]/25 bg-[#F0FDFA] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0D6E6E]">
                Powered by OCRia-1.5 / Claude PDF
              </span>
            </div>

            {!labFile ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => labInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    labInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setLabDragActive(true);
                }}
                onDragLeave={() => setLabDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setLabDragActive(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) void handleSelectLab(dropped);
                }}
                className={`group flex min-h-[196px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-all ${
                  labDragActive
                    ? "border-[#0D6E6E] bg-[#F0FDFA]"
                    : "border-slate-300 bg-[#F7F9FA]/70 hover:border-[#0D6E6E]/60 hover:bg-[#F0FDFA]/40"
                }`}
              >
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0D6E6E] shadow-2xs transition-transform group-hover:scale-105">
                  <FileText className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  Drop pathology PDF / report image or click to browse
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Extracts 65+ biomarkers &amp; cross-checks drugs against Kidney, Liver &amp; B12 labs
                </p>
              </div>
            ) : (
              <div className="flex min-h-[196px] flex-col justify-between rounded-xl border border-emerald-200 bg-emerald-50/40 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-white text-[#059669]">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#0F172A]">
                        {labFile.name}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
                        {labFile.type === "application/pdf" ||
                        labFile.name.toLowerCase().endsWith(".pdf")
                          ? "PDF Document"
                          : "Image Document"}{" "}
                        • {formatFileSize(labFile.size)}
                      </p>
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Ready for OCRia-1.5 / Claude PDF extraction
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={clearLab}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:border-red-200 hover:text-[#DC2626]"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <p className="mt-4 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-slate-600">
                  Tip: Uploading both a prescription and blood report unlocks{" "}
                  <strong className="font-semibold text-[#0F172A]">
                    Cross-Document Drug ↔ Lab Alerts
                  </strong>{" "}
                  (e.g., Metformin/NSAIDs vs. Serum Creatinine &amp; Vitamin B12).
                </p>
              </div>
            )}

            <input
              ref={labInputRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                void handleSelectLab(file);
              }}
            />
          </div>

          {/* Lab Engine Capabilities Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3.5 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
              <Sparkles className="h-3.5 w-3.5 text-[#0D6E6E]" />
              Cross-marker pattern synthesis (Metabolic, Renal, Fatigue)
            </span>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {stats ? `${stats.biomarkersCount} ICMR/NABL Refs` : "ICMR / NABL Refs"}
            </span>
          </div>
        </div>
      </div>

      {/* Patient Context Bar + Primary CTA */}
      <div className="clinical-card rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <UserCheck className="h-4 w-4 text-[#0D6E6E]" />
              <span>Patient Context</span>
            </div>

            {/* Sex Segmented Control */}
            <div className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F7F9FA] p-0.5">
              {(["male", "female"] as const).map((sex) => {
                const active = context.sex === sex;
                return (
                  <button
                    key={sex}
                    type="button"
                    onClick={() =>
                      onContextChange({
                        ...context,
                        sex,
                        pregnantOrBreastfeeding:
                          sex === "male" ? false : context.pregnantOrBreastfeeding,
                      })
                    }
                    className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                      active
                        ? "bg-white text-[#0F172A] shadow-2xs ring-1 ring-[#E2E8F0]"
                        : "text-slate-600 hover:text-[#0F172A]"
                    }`}
                  >
                    {sex}
                  </button>
                );
              })}
            </div>

            {/* Age Bracket */}
            <div className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F7F9FA] p-0.5">
              {(["18-40", "41-60", "60+"] as const).map((bracket) => {
                const active = context.ageBracket === bracket;
                return (
                  <button
                    key={bracket}
                    type="button"
                    onClick={() =>
                      onContextChange({ ...context, ageBracket: bracket })
                    }
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors ${
                      active
                        ? "bg-white text-[#0F172A] shadow-2xs ring-1 ring-[#E2E8F0]"
                        : "text-slate-600 hover:text-[#0F172A]"
                    }`}
                  >
                    {bracket}
                  </button>
                );
              })}
            </div>

            {/* Allergies Quick Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-slate-500">
                Allergies:
              </span>
              {ALLERGY_OPTIONS.map((allergy) => {
                const selected = context.allergies.includes(allergy);
                return (
                  <button
                    key={allergy}
                    type="button"
                    onClick={() => toggleAllergy(allergy)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-red-300 bg-red-50 text-[#DC2626]"
                        : "border-[#E2E8F0] bg-[#F7F9FA] text-slate-600 hover:border-slate-300 hover:bg-white"
                    }`}
                  >
                    {selected ? `✕ ${allergy}` : `+ ${allergy}`}
                  </button>
                );
              })}
            </div>

            {context.sex === "female" && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={context.pregnantOrBreastfeeding}
                  onChange={(e) =>
                    onContextChange({
                      ...context,
                      pregnantOrBreastfeeding: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 rounded accent-[#0D6E6E]"
                />
                Pregnant / Nursing
              </label>
            )}
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            disabled={!canAnalyze}
            onClick={() => void handleRunVerification()}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0D6E6E] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-all hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying…</span>
              </>
            ) : (
              <>
                <span>Run Matra Verification</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>

        {/* Error Message */}
        {uploadError && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {/* Live Animated Multi-Stage Progress Indicator while analyzing */}
        {isAnalyzing && (
          <div className="mt-4 space-y-3 rounded-xl border border-[#0D6E6E]/25 bg-[#F0FDFA]/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0D6E6E] opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#0D6E6E]" />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0D6E6E]">
                  Active Clinical Pipeline
                </span>
              </div>
              <span className="font-mono text-xs font-semibold text-[#0F172A]">
                {activeStage || "Running deterministic verification…"}
              </span>
            </div>

            {/* Precision Scan Bar */}
            <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#0D6E6E]/15">
              <div className="animate-scan-line absolute inset-y-0 w-1/2 rounded-full bg-[#0D6E6E]" />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {PIPELINE_STAGES.map((stageLabel, idx) => {
                const lowerActive = (activeStage || "").toLowerCase();
                const isMatch =
                  (idx === 0 &&
                    (lowerActive.includes("extract") ||
                      lowerActive.includes("ocr") ||
                      lowerActive.includes("canvas") ||
                      lowerActive.includes("read"))) ||
                  (idx === 1 &&
                    (lowerActive.includes("match") ||
                      lowerActive.includes("salt") ||
                      lowerActive.includes("rxnorm") ||
                      lowerActive.includes("drug"))) ||
                  (idx === 2 &&
                    (lowerActive.includes("ddi") ||
                      lowerActive.includes("fda") ||
                      lowerActive.includes("audit") ||
                      lowerActive.includes("lab"))) ||
                  (idx === 3 &&
                    (lowerActive.includes("jan") ||
                      lowerActive.includes("price") ||
                      lowerActive.includes("brief") ||
                      lowerActive.includes("summary")));

                return (
                  <div
                    key={stageLabel}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                      isMatch
                        ? "border-[#0D6E6E] bg-white font-semibold text-[#0D6E6E] shadow-2xs"
                        : "border-[#E2E8F0] bg-white/70 text-slate-600"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                        isMatch
                          ? "bg-[#0D6E6E] text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="truncate">{stageLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3 One-Click Realistic Indian Patient Demo Cards */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Instant Realistic Indian Patient Cases (1-Click Demo)
            </h2>
            <p className="text-xs text-slate-500">
              Inspect full cross-document verification, OpenFDA citations, and Jan Aushadhi savings without uploading files.
            </p>
          </div>
          {stats && (
            <div className="hidden items-center gap-3 font-mono text-[11px] text-slate-500 tabular-nums md:flex">
              <span>{stats.indianMedicinesCount.toLocaleString("en-IN")} Brands</span>
              <span>•</span>
              <span>{stats.ddiPairsCount.toLocaleString("en-IN")} DDI Pairs</span>
              <span>•</span>
              <span>{stats.janAushadhiCount.toLocaleString("en-IN")} Jan Aushadhi SKUs</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {DEMO_CASE_META.map((demo) => {
            const langBadge =
              demo.defaultLanguage === "gu"
                ? "ગુજરાતી"
                : demo.defaultLanguage === "hi"
                  ? "हिन्दी"
                  : "English";

            const isCriticalDemo = demo.id === "sunita-paracetamol-overdose";
            const isFusionDemo = demo.id === "rameshbhai-cardiac-diabetes";

            return (
              <button
                key={demo.id}
                type="button"
                disabled={isAnalyzing}
                onClick={() => onLoadDemo(demo.id)}
                className="group flex cursor-pointer flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 text-left shadow-2xs transition-all hover:border-[#0D6E6E] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isCriticalDemo
                          ? "border border-red-200 bg-red-50 text-[#DC2626]"
                          : isFusionDemo
                            ? "border border-[#0D6E6E]/25 bg-[#F0FDFA] text-[#0D6E6E]"
                            : "border border-amber-200 bg-amber-50 text-[#D97706]"
                      }`}
                    >
                      {demo.badge}
                    </span>
                    <span className="rounded-md border border-[#E2E8F0] bg-[#F7F9FA] px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {langBadge}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[#0F172A] group-hover:text-[#0D6E6E]">
                    {demo.title}
                  </h3>

                  <p className="text-xs leading-relaxed text-slate-600">
                    {demo.subtitle}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs font-semibold text-[#0D6E6E]">
                  <span>Load Verified Case</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default SplitUpload;
