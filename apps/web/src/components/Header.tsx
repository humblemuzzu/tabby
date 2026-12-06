import { Database, RotateCcw, ShieldCheck, Type } from "lucide-react";
import type { DbStatsResponse, LanguageCode } from "@matra/shared";

export interface HeaderProps {
  language: LanguageCode;
  onLanguageChange: (l: LanguageCode) => void;
  elderMode: boolean;
  onToggleElderMode: () => void;
  hasResult: boolean;
  onWipeSession: () => void;
  stats: DbStatsResponse | null;
}

const LANGUAGES: { code: LanguageCode; label: string; ariaLabel: string }[] = [
  { code: "en", label: "EN", ariaLabel: "English" },
  { code: "hi", label: "हिन्दी", ariaLabel: "Hindi" },
  { code: "gu", label: "ગુજરાતી", ariaLabel: "Gujarati" },
];

function formatRecordCount(stats: DbStatsResponse | null): string {
  if (!stats) return "393k+ Clinical Records";
  const total =
    stats.indianMedicinesCount +
    stats.janAushadhiCount +
    stats.ddiPairsCount +
    stats.biomarkersCount +
    stats.lasaRulesCount;
  if (total <= 0) return "393k+ Clinical Records";
  if (total >= 1000) {
    return `${Math.floor(total / 1000).toLocaleString("en-IN")}k+ Clinical Records`;
  }
  return `${total.toLocaleString("en-IN")} Clinical Records`;
}

export function Header({
  language,
  onLanguageChange,
  elderMode,
  onToggleElderMode,
  hasResult,
  onWipeSession,
  stats,
}: HeaderProps) {
  const recordsLabel = formatRecordCount(stats);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Matra Geometric Mark + Clinical Trust Pills */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0D6E6E] shadow-xs"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 32 32"
                className="h-5 w-5"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M16 5.5V26.5M5.5 16H26.5"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <circle
                  cx="16"
                  cy="16"
                  r="4"
                  fill="#0D6E6E"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                />
              </svg>
            </div>
            <div className="leading-tight">
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-extrabold tracking-tight text-[#0F172A]">
                  Matra
                </span>
                <span className="text-sm font-semibold text-[#0D6E6E]">
                  मात्रा
                </span>
              </div>
              <p className="hidden text-[11px] font-medium tracking-wide text-slate-500 sm:block">
                Clinical Verification &amp; Salt Audit
              </p>
            </div>
          </div>

          <div className="hidden h-5 w-px bg-[#E2E8F0] md:block" />

          {/* DPDP Zero-Retention & Live DB Count Badges */}
          <div className="hidden items-center gap-2 md:flex">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#059669]"
              title="Documents are processed in ephemeral memory and wiped on reset — zero cloud storage."
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              DPDP Zero-Retention
            </span>

            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F7F9FA] px-2.5 py-1 font-mono text-xs font-medium text-slate-700 tabular-nums"
              title={
                stats
                  ? `${stats.indianMedicinesCount.toLocaleString("en-IN")} Indian Brands • ${stats.ddiPairsCount.toLocaleString("en-IN")} DDI Pairs • ${stats.janAushadhiCount.toLocaleString("en-IN")} Jan Aushadhi SKUs`
                  : "Local clinical SQLite database"
              }
            >
              <Database className="h-3.5 w-3.5 shrink-0 text-[#0D6E6E]" />
              {recordsLabel}
            </span>
          </div>
        </div>

        {/* Right: Language Switcher + Elder Text Toggle + Wipe Session */}
        <div className="no-print flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Segmented EN | हिन्दी | ગુજરાતી Switcher */}
          <div
            role="radiogroup"
            aria-label="Output language"
            className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F7F9FA] p-0.5"
          >
            {LANGUAGES.map((item) => {
              const active = language === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={item.ariaLabel}
                  onClick={() => onLanguageChange(item.code)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#0D6E6E] text-white shadow-xs"
                      : "text-slate-600 hover:bg-white hover:text-[#0F172A]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Elder Text Toggle */}
          <button
            type="button"
            onClick={onToggleElderMode}
            aria-pressed={elderMode}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              elderMode
                ? "border-[#0D6E6E] bg-[#F0FDFA] text-[#0D6E6E]"
                : "border-[#E2E8F0] bg-white text-slate-700 hover:border-slate-300 hover:bg-[#F7F9FA]"
            }`}
            title="Scale text up to 18-20px for comfortable reading by parents & seniors"
          >
            <Type className="h-3.5 w-3.5" />
            <span>Elder Text</span>
            <span
              className={`ml-0.5 rounded px-1 py-0.2 font-mono text-[10px] ${
                elderMode
                  ? "bg-[#0D6E6E] text-white"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {elderMode ? "ON" : "A+"}
            </span>
          </button>

          {/* New Scan / Wipe Session */}
          {hasResult && (
            <button
              type="button"
              onClick={onWipeSession}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#DC2626] transition-colors hover:border-red-300 hover:bg-red-100"
              title="Wipe current session data from memory and start a fresh scan"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>New Scan / Wipe</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile trust bar */}
      <div className="flex items-center justify-between border-t border-[#E2E8F0]/70 bg-[#F7F9FA] px-4 py-1.5 text-[11px] md:hidden">
        <span className="inline-flex items-center gap-1 font-semibold text-[#059669]">
          <ShieldCheck className="h-3 w-3" />
          DPDP Zero-Retention
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-slate-600 tabular-nums">
          <Database className="h-3 w-3 text-[#0D6E6E]" />
          {recordsLabel}
        </span>
      </div>
    </header>
  );
}

export default Header;
