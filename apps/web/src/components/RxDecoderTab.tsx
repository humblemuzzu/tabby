import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FlaskConical,
  Lock,
  Pill,
  ShieldAlert,
  Utensils,
} from "lucide-react";
import type { DecodedMedication, MealRelation } from "@tabby/shared";

export interface RxDecoderTabProps {
  medications: DecodedMedication[];
}

const MEAL_LABELS: Record<MealRelation, { label: string; tone: string }> = {
  EMPTY_STOMACH: {
    label: "Empty Stomach",
    tone: "border-amber-200 bg-amber-50 text-[#D97706]",
  },
  BEFORE_FOOD: {
    label: "Before Food (AC)",
    tone: "border-amber-200 bg-amber-50 text-[#D97706]",
  },
  AFTER_FOOD: {
    label: "After Food (PC)",
    tone: "border-[#0D6E6E]/25 bg-[#F0FDFA] text-[#0D6E6E]",
  },
  WITH_FOOD: {
    label: "With Food",
    tone: "border-[#0D6E6E]/25 bg-[#F0FDFA] text-[#0D6E6E]",
  },
  ANYTIME: {
    label: "Anytime",
    tone: "border-slate-200 bg-slate-50 text-slate-600",
  },
};

function formatSaltStrength(strengthMg: number | null, unit: string): string {
  if (strengthMg === null || Number.isNaN(strengthMg)) return "";
  if (unit === "mg" && strengthMg < 1) {
    const mcg = Math.round(strengthMg * 1000 * 100) / 100;
    return `${mcg} mcg`;
  }
  return `${strengthMg} ${unit}`;
}

export function RxDecoderTab({ medications }: RxDecoderTabProps) {
  if (medications.length === 0) {
    return (
      <div className="clinical-card flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-6 py-12 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F7F9FA] text-slate-400">
          <Pill className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-[#0F172A]">
          No Prescription Medications in This Scan
        </h3>
        <p className="mt-1 max-w-md text-sm text-slate-500">
          Upload a handwritten prescription photo to decode brand names, active chemical salts, RxCUI identifiers, and safe dosing schedules.
        </p>
      </div>
    );
  }

  const lockedCount = medications.filter(
    (m) => m.needsPharmacistVerification || m.confidence < 0.65
  ).length;
  const verifiedCount = medications.length - lockedCount;

  return (
    <div className="space-y-4">
      {/* Summary Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-[#0F172A] tabular-nums">
            {medications.length} Decoded Prescriptions
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#059669] tabular-nums">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {verifiedCount} Verified
          </span>
          {lockedCount > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-[#DC2626] tabular-nums">
              <Lock className="h-3.5 w-3.5" />
              {lockedCount} Safety-Locked (&lt;65% legibility)
            </span>
          )}
        </div>
        <span className="font-mono text-[11px] text-slate-500">
          Matched against 253k Indian Brand DB + RxNorm
        </span>
      </div>

      {/* Per-Medicine Clinical Cards */}
      <div className="space-y-4">
        {medications.map((med) => {
          const isLocked = med.needsPharmacistVerification || med.confidence < 0.65;
          const confidencePct = Math.round(med.confidence * 100);
          const mealBadge = MEAL_LABELS[med.mealRelation] ?? MEAL_LABELS.ANYTIME;

          const slotItems = [
            { label: "Empty AM", count: med.scheduleSlots.earlyMorningEmpty },
            { label: "Morning", count: med.scheduleSlots.morningAfterFood },
            { label: "Afternoon", count: med.scheduleSlots.afternoon },
            { label: "Night", count: med.scheduleSlots.night },
          ];

          return (
            <article
              key={med.id}
              className={`clinical-card overflow-hidden rounded-xl border bg-white shadow-2xs ${
                isLocked
                  ? "border-red-300 ring-1 ring-red-200"
                  : "border-[#E2E8F0]"
              }`}
            >
              {/* HARD SAFETY LOCK BANNER (<65% confidence) */}
              {isLocked && (
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-red-200 bg-[#DC2626] px-4 py-3 text-white">
                  <div className="flex items-start gap-2.5">
                    <Lock className="mt-0.5 h-4.5 w-4.5 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider">
                        HARD SAFETY LOCK — CONFIRM WITH PHARMACIST ({confidencePct}% LEGIBILITY)
                      </div>
                      {med.ambiguityNote && (
                        <p className="mt-0.5 text-xs text-red-50">
                          {med.ambiguityNote}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-[11px] font-bold">
                    HELD FROM SCHEDULE
                  </span>
                </div>
              )}

              <div className="space-y-4 p-5">
                {/* Row 1: Raw Handwritten Text -> Decoded Brand + Vision Confidence Bar */}
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-2">
                    {/* Raw Handwritten Transcription -> Decoded */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
                        {med.rawText}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="text-base font-extrabold text-[#0F172A]">
                        {med.matchedDbBrand || med.brandName}
                      </span>
                    </div>

                    {/* Manufacturer, Pack Size, Therapeutic Class, NTI Badge */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      {med.manufacturer && (
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          <Building2 className="h-3.5 w-3.5 text-slate-400" />
                          {med.manufacturer}
                        </span>
                      )}
                      {med.packSizeLabel && (
                        <span className="rounded bg-[#F7F9FA] px-2 py-0.5 font-mono text-[11px] text-slate-500">
                          {med.packSizeLabel}
                        </span>
                      )}
                      <span className="rounded-full border border-[#E2E8F0] bg-[#F7F9FA] px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        {med.therapeuticClass}
                      </span>
                      {med.narrowTherapeuticIndex && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-[#D97706]">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          NTI Precision-Dose — Keep Brand Consistent
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Vision Confidence Bar */}
                  <div className="w-full shrink-0 rounded-lg border border-[#E2E8F0] bg-[#F7F9FA] p-2.5 lg:w-52">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-slate-500">Vision Confidence</span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          isLocked
                            ? "text-[#DC2626]"
                            : confidencePct >= 85
                              ? "text-[#059669]"
                              : "text-[#D97706]"
                        }`}
                      >
                        {confidencePct}% {isLocked ? "Locked" : "Verified"}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isLocked
                            ? "bg-[#DC2626]"
                            : confidencePct >= 85
                              ? "bg-[#059669]"
                              : "bg-[#D97706]"
                        }`}
                        style={{ width: `${Math.max(6, Math.min(100, confidencePct))}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Row 2: Exact Chemical Salt Chips + RxCUI Badges */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <FlaskConical className="h-3.5 w-3.5 text-[#0D6E6E]" />
                    <span>Active Chemical Salts</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {med.salts.map((salt, idx) => {
                      const strength = formatSaltStrength(salt.strengthMg, salt.unit);
                      return (
                        <div
                          key={`${med.id}-salt-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D6E6E]/25 bg-[#F0FDFA] px-2.5 py-1 text-xs"
                        >
                          <span className="font-bold text-[#0F172A]">
                            {salt.molecule}
                          </span>
                          {strength && (
                            <span className="font-mono font-semibold text-[#0D6E6E] tabular-nums">
                              {strength}
                            </span>
                          )}
                          {salt.rxcui && (
                            <span className="ml-1 rounded bg-white px-1.5 py-0.2 font-mono text-[10px] font-medium text-slate-500 ring-1 ring-[#0D6E6E]/20">
                              RxCUI {salt.rxcui}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Row 3: Dosing Schedule & Meal Relation & Timing Rule */}
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FA] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#0F172A] tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#0D6E6E]" />
                        {med.frequencyRaw}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${mealBadge.tone}`}
                      >
                        <Utensils className="h-3.5 w-3.5" />
                        {mealBadge.label}
                      </span>

                      {med.durationDays !== null && (
                        <span className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                          {med.durationDays} days
                        </span>
                      )}

                      {med.scheduleSlots.sos && (
                        <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 font-mono text-xs font-bold text-[#D97706]">
                          SOS (As Needed)
                        </span>
                      )}
                    </div>

                    {/* 4-Slot Daily Breakdown */}
                    <div className="flex items-center gap-1.5">
                      {slotItems.map((slot) => (
                        <div
                          key={slot.label}
                          className={`rounded-md border px-2 py-1 text-center ${
                            slot.count > 0
                              ? "border-[#0D6E6E]/30 bg-[#0D6E6E] text-white"
                              : "border-[#E2E8F0] bg-white text-slate-400"
                          }`}
                        >
                          <div className="text-[9px] font-semibold uppercase tracking-wide">
                            {slot.label}
                          </div>
                          <div className="font-mono text-xs font-bold tabular-nums">
                            {slot.count}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {med.timingRule && (
                    <p className="mt-2.5 border-t border-[#E2E8F0] pt-2.5 text-xs font-medium leading-relaxed text-slate-700">
                      <strong className="font-bold text-[#0F172A]">
                        Timing Guidance:{" "}
                      </strong>
                      {med.timingRule}
                    </p>
                  )}

                  {med.sideEffectsSummary && (
                    <p className="mt-1.5 text-xs text-slate-500">
                      <strong className="font-semibold text-slate-600">
                        Watch for:{" "}
                      </strong>
                      {med.sideEffectsSummary}
                    </p>
                  )}
                </div>

                {/* Row 4: NABH Tall-Man Lettering LASA Alert Strip */}
                {(med.lasaWarning || med.tallManLabel) && (
                  <div className="flex flex-col gap-1.5 rounded-lg border border-amber-300 bg-amber-50/80 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2 text-xs text-amber-950">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                      <div>
                        <span className="font-bold uppercase tracking-wide text-[#D97706]">
                          NABH LASA Verification:{" "}
                        </span>
                        <span>{med.lasaWarning ?? "Look-Alike Sound-Alike molecule — confirm exact salt on strip."}</span>
                      </div>
                    </div>

                    {med.tallManLabel && (
                      <span className="w-fit shrink-0 rounded border border-amber-300 bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#0F172A]">
                        {med.tallManLabel}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default RxDecoderTab;
