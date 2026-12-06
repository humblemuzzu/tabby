import {
  Activity,
  BadgeIndianRupee,
  CheckCircle2,
  Cpu,
  Lock,
  Pill,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { TabbyAnalysisResult } from "@tabby/shared";

export interface ExecutiveStripProps {
  result: TabbyAnalysisResult;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function getScorePalette(score: number): {
  stroke: string;
  text: string;
  badgeBg: string;
  label: string;
} {
  if (score >= 80) {
    return {
      stroke: "#059669",
      text: "text-[#059669]",
      badgeBg: "bg-emerald-50 text-[#059669] border-emerald-200",
      label: "Low Risk",
    };
  }
  if (score >= 55) {
    return {
      stroke: "#D97706",
      text: "text-[#D97706]",
      badgeBg: "bg-amber-50 text-[#D97706] border-amber-200",
      label: "Review Needed",
    };
  }
  return {
    stroke: "#DC2626",
    text: "text-[#DC2626]",
    badgeBg: "bg-red-50 text-[#DC2626] border-red-200",
    label: "Action Required",
  };
}

export function ExecutiveStrip({ result }: ExecutiveStripProps) {
  const majorCount = result.safetyAlerts.filter((a) => a.severity === "MAJOR").length;
  const moderateCount = result.safetyAlerts.filter((a) => a.severity === "MODERATE").length;

  const totalMeds = result.medications.length;
  const lockedMeds = result.medications.filter(
    (m) => m.needsPharmacistVerification || m.confidence < 0.65
  ).length;
  const verifiedMeds = totalMeds - lockedMeds;

  const totalBiomarkers = result.biomarkers.length;
  const abnormalBiomarkers = result.biomarkers.filter(
    (b) => b.status !== "OPTIMAL"
  ).length;
  const criticalBiomarkers = result.biomarkers.filter(
    (b) => b.status === "CRITICAL_HIGH" || b.status === "CRITICAL_LOW"
  ).length;

  const score = Math.max(0, Math.min(100, Math.round(result.overallSafetyScore)));
  const scorePalette = getScorePalette(score);

  // SVG ring geometry
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  const { telemetry, savings } = result;

  return (
    <section className="space-y-2.5">
      {result.caseLabel && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0F172A] sm:text-base">
            {result.caseLabel}
          </h2>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            ID: {result.analysisId}
          </span>
        </div>
      )}

      {/* 4 Balanced KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1: Safety Score Ring */}
        <div className="clinical-card flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xs">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {majorCount > 0 ? (
                <ShieldAlert className="h-3.5 w-3.5 text-[#DC2626]" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
              )}
              <span>Safety Score</span>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span
                className={`font-mono text-2xl font-extrabold tabular-nums ${scorePalette.text}`}
              >
                {score}
              </span>
              <span className="font-mono text-xs font-medium text-slate-400">
                /100
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {majorCount > 0 && (
                <span className="rounded bg-red-50 px-1.5 py-0.5 font-semibold text-[#DC2626] tabular-nums">
                  {majorCount} Major
                </span>
              )}
              {moderateCount > 0 && (
                <span className="rounded bg-amber-50 px-1.5 py-0.5 font-semibold text-[#D97706] tabular-nums">
                  {moderateCount} Moderate
                </span>
              )}
              {majorCount === 0 && moderateCount === 0 && (
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-[#059669]">
                  0 Conflicts
                </span>
              )}
            </div>
          </div>

          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 60 60">
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="5"
              />
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke={scorePalette.stroke}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <span
              className={`absolute font-mono text-xs font-bold tabular-nums ${scorePalette.text}`}
            >
              {score}%
            </span>
          </div>
        </div>

        {/* KPI 2: Jan Aushadhi Savings */}
        <div className="clinical-card flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <BadgeIndianRupee className="h-3.5 w-3.5 text-[#059669]" />
              <span>Jan Aushadhi Savings</span>
            </div>
            {savings.averageSavingsPercent > 0 && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.2 font-mono text-[11px] font-bold text-[#059669] tabular-nums">
                -{savings.averageSavingsPercent}%
              </span>
            )}
          </div>

          <div className="mt-1.5">
            {savings.totalMonthlySavingsInr > 0 ? (
              <>
                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-2xl font-extrabold text-[#059669] tabular-nums">
                    {formatInr(savings.totalMonthlySavingsInr)}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">/mo</span>
                </div>
                <p className="mt-1 font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                  {formatInr(savings.projectedAnnualSavingsInr)}/yr projected
                </p>
              </>
            ) : (
              <>
                <div className="font-mono text-2xl font-extrabold text-slate-400 tabular-nums">
                  ₹0
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {totalMeds === 0
                    ? "Upload Rx for PMBJP salt savings"
                    : "No generic savings applicable"}
                </p>
              </>
            )}
          </div>
        </div>

        {/* KPI 3: Medicines Decoded */}
        <div className="clinical-card flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Pill className="h-3.5 w-3.5 text-[#0D6E6E]" />
            <span>Medicines Decoded</span>
          </div>

          <div className="mt-1.5">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-2xl font-extrabold text-[#0F172A] tabular-nums">
                {totalMeds}
              </span>
              <span className="text-xs font-medium text-slate-500">
                {totalMeds === 1 ? "prescription item" : "prescription items"}
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-[#059669] tabular-nums">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {verifiedMeds} verified
              </span>
              <span
                className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                  lockedMeds > 0 ? "text-[#DC2626]" : "text-slate-400"
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                {lockedMeds} locked
              </span>
            </div>
          </div>
        </div>

        {/* KPI 4: Abnormal Biomarkers */}
        <div className="clinical-card flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Activity className="h-3.5 w-3.5 text-[#0D6E6E]" />
            <span>Abnormal Biomarkers</span>
          </div>

          <div className="mt-1.5">
            {totalBiomarkers > 0 ? (
              <>
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={`font-mono text-2xl font-extrabold tabular-nums ${
                      criticalBiomarkers > 0
                        ? "text-[#DC2626]"
                        : abnormalBiomarkers > 0
                          ? "text-[#D97706]"
                          : "text-[#059669]"
                    }`}
                  >
                    {abnormalBiomarkers}
                  </span>
                  <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                    of {totalBiomarkers} flagged
                  </span>
                </div>

                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {criticalBiomarkers > 0 ? (
                    <span className="font-semibold text-[#DC2626]">
                      {criticalBiomarkers} critical value{criticalBiomarkers > 1 ? "s" : ""} •{" "}
                    </span>
                  ) : null}
                  {result.crossMarkerPatterns.length > 0
                    ? `${result.crossMarkerPatterns.length} clinical pattern${
                        result.crossMarkerPatterns.length > 1 ? "s" : ""
                      } linked`
                    : `${totalBiomarkers - abnormalBiomarkers} optimal`}
                </p>
              </>
            ) : (
              <>
                <div className="font-mono text-2xl font-extrabold text-slate-400 tabular-nums">
                  —
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Rx-only scan (no lab report attached)
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Subtle Clinical Telemetry Footer Strip */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-lg border border-[#E2E8F0] bg-white/80 px-3.5 py-2 font-mono text-[11px] text-slate-500 tabular-nums">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <Cpu className="h-3.5 w-3.5 text-[#0D6E6E]" />
            DB query {telemetry.dbQueryMs.toFixed(1)}ms
          </span>
          <span className="text-slate-300">•</span>
          <span>{telemetry.ddiPairsChecked} DDI pairs checked</span>
          <span className="text-slate-300">•</span>
          <span>
            {telemetry.openFdaHits > 0
              ? `${telemetry.openFdaHits} OpenFDA verified`
              : "OpenFDA checked"}
          </span>
          <span className="text-slate-300">•</span>
          <span>
            {telemetry.rxNormHits > 0
              ? `${telemetry.rxNormHits} RxNorm normalized`
              : "RxNorm active"}
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          {telemetry.parserUsedRx && telemetry.parserUsedRx !== "none" && (
            <span>Rx: {telemetry.parserUsedRx}</span>
          )}
          {telemetry.parserUsedLab && telemetry.parserUsedLab !== "none" && (
            <span>Lab: {telemetry.parserUsedLab}</span>
          )}
          <span>• {telemetry.totalPipelineMs}ms total</span>
        </div>
      </div>
    </section>
  );
}

export default ExecutiveStrip;
