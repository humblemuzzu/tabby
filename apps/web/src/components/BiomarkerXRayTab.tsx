import { useState } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  GitCompareArrows,
  Layers,
} from "lucide-react";
import type {
  BiomarkerPanel,
  BiomarkerStatus,
  CrossMarkerPattern,
  DecodedBiomarker,
} from "@tabby/shared";

export interface BiomarkerXRayTabProps {
  biomarkers: DecodedBiomarker[];
  patterns: CrossMarkerPattern[];
}

const PANEL_ORDER: BiomarkerPanel[] = [
  "Diabetes",
  "Kidney",
  "Vitamins",
  "Lipid",
  "Liver",
  "Thyroid",
  "CBC",
  "Other",
];

const PANEL_META: Record<BiomarkerPanel, { title: string; subtitle: string }> = {
  Diabetes: { title: "Diabetes & Glycemic Control", subtitle: "Glucose & 3-month HbA1c" },
  Kidney: { title: "Kidney Function (Renal Panel)", subtitle: "Filtration & electrolyte clearance" },
  Vitamins: { title: "Vitamins & Micronutrients", subtitle: "Energy, nerve & bone reserves" },
  Lipid: { title: "Lipid & Cardiovascular Panel", subtitle: "Cholesterol & triglyceride risk" },
  Liver: { title: "Liver Function (Hepatic Panel)", subtitle: "Liver enzymes & fatty liver signals" },
  Thyroid: { title: "Thyroid Profile", subtitle: "Metabolic hormone balance" },
  CBC: { title: "Complete Blood Count (CBC)", subtitle: "Red cells, hemoglobin & immunity" },
  Other: { title: "Additional Biomarkers", subtitle: "Other reported lab markers" },
};

function getStatusMeta(status: BiomarkerStatus): {
  label: string;
  badgeClass: string;
  pinColor: string;
  valueClass: string;
} {
  switch (status) {
    case "CRITICAL_LOW":
      return {
        label: "CRITICAL LOW",
        badgeClass: "border-red-300 bg-red-50 text-[#DC2626]",
        pinColor: "#DC2626",
        valueClass: "text-[#DC2626]",
      };
    case "LOW":
      return {
        label: "LOW",
        badgeClass: "border-amber-200 bg-amber-50 text-[#D97706]",
        pinColor: "#D97706",
        valueClass: "text-[#D97706]",
      };
    case "OPTIMAL":
      return {
        label: "OPTIMAL",
        badgeClass: "border-emerald-200 bg-emerald-50 text-[#059669]",
        pinColor: "#059669",
        valueClass: "text-[#059669]",
      };
    case "BORDERLINE_HIGH":
      return {
        label: "BORDERLINE HIGH",
        badgeClass: "border-amber-200 bg-amber-50 text-[#D97706]",
        pinColor: "#D97706",
        valueClass: "text-[#D97706]",
      };
    case "HIGH":
      return {
        label: "HIGH",
        badgeClass: "border-red-200 bg-red-50 text-[#DC2626]",
        pinColor: "#DC2626",
        valueClass: "text-[#DC2626]",
      };
    case "CRITICAL_HIGH":
      return {
        label: "CRITICAL HIGH",
        badgeClass: "border-red-300 bg-red-100 text-[#DC2626]",
        pinColor: "#DC2626",
        valueClass: "text-[#DC2626]",
      };
  }
}

function SpectrumGauge({ marker }: { marker: DecodedBiomarker }) {
  const statusMeta = getStatusMeta(marker.status);
  const clampedPos = Math.max(4, Math.min(96, marker.percentPosition));

  return (
    <div className="space-y-1.5">
      {/* Crisp SVG + Tailwind Horizontal Spectrum Bar */}
      <div className="relative pt-1">
        <svg
          viewBox="0 0 320 26"
          className="h-6.5 w-full overflow-visible"
          role="img"
          aria-label={`${marker.name}: ${marker.value} ${marker.unit} (${statusMeta.label})`}
        >
          {/* Low Zone (0% - 28%) */}
          <rect
            x="0"
            y="8"
            width="89.6"
            height="8"
            rx="4"
            fill="#FEF3C7"
            stroke="#FDE68A"
            strokeWidth="0.75"
          />
          {/* Optimal Green Zone (28% - 72%) */}
          <rect
            x="92"
            y="7"
            width="136"
            height="10"
            rx="3"
            fill="#D1FAE5"
            stroke="#6EE7B7"
            strokeWidth="1"
          />
          {/* High Zone (72% - 100%) */}
          <rect
            x="230.4"
            y="8"
            width="89.6"
            height="8"
            rx="4"
            fill="#FEE2E2"
            stroke="#FECACA"
            strokeWidth="0.75"
          />

          {/* Subtle Reference Boundary Ticks */}
          <line x1="92" y1="4" x2="92" y2="20" stroke="#059669" strokeWidth="1.2" opacity="0.55" />
          <line x1="228" y1="4" x2="228" y2="20" stroke="#059669" strokeWidth="1.2" opacity="0.55" />

          {/* Value Pin at percentPosition% */}
          <g transform={`translate(${(clampedPos / 100) * 320}, 12)`}>
            <circle r="7.5" fill="#FFFFFF" stroke={statusMeta.pinColor} strokeWidth="2.5" />
            <circle r="3" fill={statusMeta.pinColor} />
          </g>
        </svg>
      </div>

      {/* Reference Range Min / Max & Source Label */}
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-500 tabular-nums">
        <span>
          Optimal:{" "}
          <strong className="font-semibold text-slate-700">
            {marker.refMin !== null && marker.refMax !== null
              ? `${marker.refMin} – ${marker.refMax} ${marker.unit}`
              : marker.refMax !== null
                ? `< ${marker.refMax} ${marker.unit}`
                : marker.refMin !== null
                  ? `> ${marker.refMin} ${marker.unit}`
                  : "See lab sheet"}
          </strong>
        </span>

        <span
          className={`rounded px-1.5 py-0.2 text-[10px] font-semibold ${
            marker.refSource === "lab_printed"
              ? "bg-slate-100 text-slate-600"
              : "bg-[#F0FDFA] text-[#0D6E6E]"
          }`}
        >
          {marker.refSource === "lab_printed" ? "Lab-Printed Range" : "ICMR / NABL Range"}
        </span>
      </div>
    </div>
  );
}

export function BiomarkerXRayTab({
  biomarkers,
  patterns,
}: BiomarkerXRayTabProps) {
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  if (biomarkers.length === 0) {
    return (
      <div className="clinical-card flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-6 py-12 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F7F9FA] text-slate-400">
          <FlaskConical className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-[#0F172A]">
          No Pathology Blood Report Uploaded
        </h3>
        <p className="mt-1 max-w-md text-sm text-slate-500">
          Upload a PDF or image of your blood report to see organ-system spectrum gauges, ICMR/NABL ranges, and cross-marker clinical patterns.
        </p>
      </div>
    );
  }

  const flaggedCount = biomarkers.filter((b) => b.status !== "OPTIMAL").length;
  const visibleMarkers = flaggedOnly
    ? biomarkers.filter((b) => b.status !== "OPTIMAL")
    : biomarkers;

  // Group markers by organ system panel in clinical order
  const groupedPanels = PANEL_ORDER.map((panel) => ({
    panel,
    items: visibleMarkers.filter((b) => b.panel === panel),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="space-y-6">
      {/* Top Cross-Marker Pattern Synthesis Cards */}
      {patterns.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <GitCompareArrows className="h-4.5 w-4.5 text-[#0D6E6E]" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Cross-Marker Clinical Pattern Synthesis
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {patterns.map((pattern) => {
              const isMajor = pattern.severity === "MAJOR";
              return (
                <article
                  key={pattern.id}
                  className={`clinical-card rounded-xl border border-[#E2E8F0] border-l-4 bg-white p-4 shadow-2xs ${
                    isMajor ? "border-l-[#DC2626]" : "border-l-[#D97706]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        isMajor
                          ? "border-red-200 bg-red-50 text-[#DC2626]"
                          : "border-amber-200 bg-amber-50 text-[#D97706]"
                      }`}
                    >
                      {isMajor ? (
                        <AlertOctagon className="h-3.5 w-3.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                      {pattern.severity} PATTERN
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {pattern.involvedMarkers.length} linked markers
                    </span>
                  </div>

                  <h4 className="mt-2.5 text-sm font-bold text-[#0F172A]">
                    {pattern.title}
                  </h4>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {pattern.involvedMarkers.map((label) => (
                      <span
                        key={label}
                        className="rounded-md border border-[#E2E8F0] bg-[#F7F9FA] px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700"
                      >
                        {label}
                      </span>
                    ))}
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    {pattern.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter & Legend Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFlaggedOnly(false)}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              !flaggedOnly
                ? "bg-[#0D6E6E] text-white"
                : "bg-[#F7F9FA] text-slate-600 hover:bg-slate-100"
            }`}
          >
            All Biomarkers ({biomarkers.length})
          </button>
          <button
            type="button"
            onClick={() => setFlaggedOnly(true)}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              flaggedOnly
                ? "bg-[#DC2626] text-white"
                : "bg-[#F7F9FA] text-slate-600 hover:bg-slate-100"
            }`}
          >
            Flagged Only ({flaggedCount})
          </button>
        </div>

        {/* Spectrum Zone Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs border border-amber-300 bg-amber-100" />
            Low
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs border border-emerald-400 bg-emerald-100" />
            Optimal Zone
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs border border-red-300 bg-red-100" />
            High
          </span>
        </div>
      </div>

      {/* Organ System Panel Groups */}
      <div className="space-y-5">
        {groupedPanels.map(({ panel, items }) => {
          const meta = PANEL_META[panel];
          const panelAbnormal = items.filter((m) => m.status !== "OPTIMAL").length;

          return (
            <section
              key={panel}
              className="clinical-card overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-2xs"
            >
              {/* Organ Panel Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F7F9FA] px-5 py-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md border border-[#0D6E6E]/20 bg-white text-[#0D6E6E]">
                    {panelAbnormal > 0 ? (
                      <Activity className="h-4 w-4" />
                    ) : (
                      <Layers className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      {meta.title}
                    </h3>
                    <p className="text-[11px] text-slate-500">{meta.subtitle}</p>
                  </div>
                </div>

                {panelAbnormal > 0 ? (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#D97706] tabular-nums">
                    {panelAbnormal} of {items.length} flagged
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    All Optimal
                  </span>
                )}
              </div>

              {/* Biomarker Rows */}
              <div className="divide-y divide-[#E2E8F0]">
                {items.map((marker) => {
                  const statusMeta = getStatusMeta(marker.status);

                  return (
                    <div
                      key={marker.id}
                      className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-12 lg:items-center"
                    >
                      {/* Col 1: Name, Value, Unit, Status Pill */}
                      <div className="space-y-1.5 lg:col-span-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-[#0F172A]">
                            {marker.name}
                          </h4>
                          <span
                            className={`rounded-full border px-2 py-0.2 font-mono text-[10px] font-bold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>

                        <div className="flex items-baseline gap-1.5">
                          <span
                            className={`font-mono text-2xl font-extrabold tabular-nums ${statusMeta.valueClass}`}
                          >
                            {marker.value}
                          </span>
                          <span className="font-mono text-xs font-medium text-slate-500">
                            {marker.unit}
                          </span>
                        </div>
                      </div>

                      {/* Col 2: Horizontal Range Spectrum Bar */}
                      <div className="lg:col-span-4">
                        <SpectrumGauge marker={marker} />
                      </div>

                      {/* Col 3: 1-Line Plain-English Meaning */}
                      <div className="lg:col-span-4">
                        <p className="rounded-lg border border-[#E2E8F0]/80 bg-[#F7F9FA] px-3 py-2 text-xs leading-relaxed text-slate-700">
                          {marker.plainEnglishMeaning}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export default BiomarkerXRayTab;
