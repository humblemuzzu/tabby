import * as Accordion from "@radix-ui/react-accordion";
import {
  AlertOctagon,
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Info,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import type { SafetyAlert, SeverityLevel } from "@matra/shared";

export interface SafetyAuditTabProps {
  alerts: SafetyAlert[];
  emergencyBanner: string | null;
}

const SEVERITY_ORDER: Record<SeverityLevel, number> = {
  MAJOR: 0,
  MODERATE: 1,
  MINOR: 2,
  INFO: 3,
};

const CATEGORY_LABELS: Record<SafetyAlert["category"], string> = {
  DRUG_DRUG: "DRUG-DRUG",
  DUPLICATE_SALT: "DUPLICATE SALT",
  DRUG_LAB: "DRUG ↔ LAB",
  TIMING_CLASH: "TIMING CLASH",
  ALLERGY: "ALLERGY",
  LASA: "LASA LOCK",
};

const EVIDENCE_LABELS: Record<SafetyAlert["evidenceSource"], string> = {
  OpenFDA: "OpenFDA Verified",
  DDInter: "DDInter",
  DeterministicMath: "Deterministic Math",
  NABH_LASA: "NABH LASA",
  IndianClinicalRule: "Indian Clinical Rule",
};

function getSeverityStyles(severity: SeverityLevel) {
  switch (severity) {
    case "MAJOR":
      return {
        borderAccent: "border-l-[#DC2626]",
        badge: "border-red-200 bg-red-50 text-[#DC2626]",
        icon: AlertOctagon,
        iconColor: "text-[#DC2626]",
        label: "MAJOR CLINICAL ALERT",
      };
    case "MODERATE":
      return {
        borderAccent: "border-l-[#D97706]",
        badge: "border-amber-200 bg-amber-50 text-[#D97706]",
        icon: AlertTriangle,
        iconColor: "text-[#D97706]",
        label: "MODERATE CAUTION",
      };
    case "MINOR":
      return {
        borderAccent: "border-l-[#0D6E6E]",
        badge: "border-[#0D6E6E]/25 bg-[#F0FDFA] text-[#0D6E6E]",
        icon: Info,
        iconColor: "text-[#0D6E6E]",
        label: "MINOR NOTE",
      };
    default:
      return {
        borderAccent: "border-l-slate-400",
        badge: "border-slate-200 bg-slate-50 text-slate-600",
        icon: Info,
        iconColor: "text-slate-500",
        label: "CLINICAL INFO",
      };
  }
}

export function SafetyAuditTab({
  alerts,
  emergencyBanner,
}: SafetyAuditTabProps) {
  const sortedAlerts = [...alerts].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
  );

  const majorCount = sortedAlerts.filter((a) => a.severity === "MAJOR").length;
  const moderateCount = sortedAlerts.filter((a) => a.severity === "MODERATE").length;

  return (
    <div className="space-y-5">
      {/* Urgent Emergency Triage Banner */}
      {emergencyBanner && (
        <div
          role="alert"
          className="rounded-xl border-2 border-[#DC2626] bg-red-50 p-4 shadow-xs sm:p-5"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#DC2626] text-white">
              <AlertOctagon className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#DC2626]">
                Immediate Clinical Triage Alert
              </div>
              <p className="text-sm font-bold leading-relaxed text-red-950">
                {emergencyBanner}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Summary Strip */}
      {sortedAlerts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700">
            <span>Audited Findings:</span>
            {majorCount > 0 && (
              <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[#DC2626] tabular-nums">
                {majorCount} Major
              </span>
            )}
            {moderateCount > 0 && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[#D97706] tabular-nums">
                {moderateCount} Moderate
              </span>
            )}
            {sortedAlerts.length - majorCount - moderateCount > 0 && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-slate-600 tabular-nums">
                {sortedAlerts.length - majorCount - moderateCount} Minor/Info
              </span>
            )}
          </div>
          <span className="text-xs text-slate-500">
            Sorted by clinical severity • Never stop prescribed medicines without your doctor
          </span>
        </div>
      )}

      {/* Empty All-Clear State */}
      {sortedAlerts.length === 0 && !emergencyBanner && (
        <div className="clinical-card flex flex-col items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50/50 px-6 py-10 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-[#059669]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-[#0F172A]">
            No Drug-Drug or Drug-Lab Safety Conflicts Detected
          </h3>
          <p className="mt-1 max-w-lg text-sm text-slate-600">
            Matra checked active salt interactions, duplicate molecules, timing rules, and lab contraindications with zero major alerts flagged.
          </p>
        </div>
      )}

      {/* Alert Cards */}
      <div className="space-y-4">
        {sortedAlerts.map((alert) => {
          const style = getSeverityStyles(alert.severity);
          const IconComponent = style.icon;
          const evidenceLabel =
            alert.evidenceSource === "OpenFDA" || alert.fdaVerified
              ? alert.evidenceSource === "OpenFDA"
                ? "OpenFDA Verified"
                : `${EVIDENCE_LABELS[alert.evidenceSource]} • OpenFDA Verified`
              : EVIDENCE_LABELS[alert.evidenceSource];

          return (
            <article
              key={alert.id}
              className={`clinical-card overflow-hidden rounded-xl border border-[#E2E8F0] border-l-4 bg-white shadow-2xs ${style.borderAccent}`}
            >
              <div className="space-y-4 p-5">
                {/* Top Metadata Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${style.badge}`}
                    >
                      <IconComponent className="h-3.5 w-3.5" />
                      {style.label}
                    </span>

                    <span className="rounded-md border border-[#E2E8F0] bg-[#F7F9FA] px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                      {CATEGORY_LABELS[alert.category]}
                    </span>
                  </div>

                  {/* Evidence Source Pill */}
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      alert.fdaVerified
                        ? "border-emerald-200 bg-emerald-50 text-[#059669]"
                        : "border-[#E2E8F0] bg-[#F7F9FA] text-slate-600"
                    }`}
                  >
                    {alert.fdaVerified && <CheckCircle2 className="h-3.5 w-3.5" />}
                    <span>{evidenceLabel}</span>
                  </span>
                </div>

                {/* Title & Involved Items */}
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-[#0F172A]">
                    {alert.title}
                  </h3>

                  {alert.involvedItems.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {alert.involvedItems.map((item) => (
                        <span
                          key={item}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-800"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Plain-English Patient Explanation */}
                <p className="text-sm leading-relaxed text-slate-700">
                  {alert.patientExplanation}
                </p>

                {/* Highlighted "Ask Your Doctor" Box */}
                {alert.doctorQuestion && (
                  <div className="rounded-lg border border-[#0D6E6E]/25 bg-[#F0FDFA] p-3.5">
                    <div className="flex items-start gap-2.5">
                      <Stethoscope className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#0D6E6E]" />
                      <div className="space-y-0.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#0D6E6E]">
                          Ask Your Doctor
                        </div>
                        <p className="text-sm font-semibold text-[#0F172A]">
                          &ldquo;{alert.doctorQuestion}&rdquo;
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Radix UI Accordion for Official FDA Label Excerpt & Clinical Mechanism */}
                <Accordion.Root type="single" collapsible className="pt-1">
                  <Accordion.Item
                    value={`evidence-${alert.id}`}
                    className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F7F9FA]"
                  >
                    <Accordion.Header>
                      <Accordion.Trigger className="group flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100/70">
                        <span className="inline-flex items-center gap-2">
                          <BookOpenCheck className="h-4 w-4 text-[#0D6E6E]" />
                          <span>
                            {alert.fdaExcerpt
                              ? "Official FDA Label Excerpt & Clinical Mechanism"
                              : "Clinical Mechanism & Verification Source"}
                          </span>
                        </span>
                        <ChevronDown className="h-4 w-4 text-slate-400 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                      </Accordion.Trigger>
                    </Accordion.Header>

                    <Accordion.Content className="accordion-content overflow-hidden border-t border-[#E2E8F0] bg-white">
                      <div className="space-y-3 p-3.5 text-xs leading-relaxed text-slate-600">
                        <div>
                          <div className="font-bold uppercase tracking-wider text-slate-500">
                            Pharmacological Mechanism
                          </div>
                          <p className="mt-1 text-slate-700">{alert.mechanism}</p>
                        </div>

                        {alert.fdaExcerpt && (
                          <div className="rounded-lg border border-slate-200 bg-[#F7F9FA] p-3">
                            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0D6E6E]">
                              Verbatim Official FDA Drug Label Citation
                            </div>
                            <blockquote className="mt-1.5 border-l-2 border-[#0D6E6E] pl-3 font-mono text-xs text-slate-800">
                              &ldquo;{alert.fdaExcerpt}&rdquo;
                            </blockquote>
                          </div>
                        )}

                        {alert.sourceUrl && (
                          <div className="flex items-center justify-end">
                            <a
                              href={alert.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 font-semibold text-[#0D6E6E] hover:underline"
                            >
                              <span>Inspect Official Source</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        )}
                      </div>
                    </Accordion.Content>
                  </Accordion.Item>
                </Accordion.Root>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default SafetyAuditTab;
