import { useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  MessageCircle,
  Pill,
  Printer,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type {
  DecodedMedication,
  LanguageCode,
  TabbyAnalysisResult,
  MealRelation,
} from "@tabby/shared";
import { VoicePlayer } from "./VoicePlayer";
import { DoctorQuestionsCard } from "./DoctorQuestionsCard";

interface PillScheduleVoiceTabProps {
  result: TabbyAnalysisResult;
  language: LanguageCode;
  onLanguageChange: (l: LanguageCode) => void;
  elderMode: boolean;
}

interface SlotDefinition {
  key: "earlyMorningEmpty" | "morningAfterFood" | "afternoon" | "night";
  emoji: string;
  title: string;
  timeLabel: string;
  mealHint: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
}

const SLOTS: SlotDefinition[] = [
  {
    key: "earlyMorningEmpty",
    emoji: "🌅",
    title: "Early Morning",
    timeLabel: "6:30 AM — Empty Stomach",
    mealHint: "45 min before chai / breakfast",
    accentBg: "bg-amber-50/70",
    accentBorder: "border-amber-200",
    accentText: "text-amber-900",
  },
  {
    key: "morningAfterFood",
    emoji: "☀️",
    title: "Morning",
    timeLabel: "9:00 AM — After Breakfast",
    mealHint: "With or immediately after breakfast",
    accentBg: "bg-teal-50/60",
    accentBorder: "border-teal-200",
    accentText: "text-teal-900",
  },
  {
    key: "afternoon",
    emoji: "🌤️",
    title: "Afternoon",
    timeLabel: "2:00 PM — After Lunch",
    mealHint: "After midday meal (4hr gap kept)",
    accentBg: "bg-sky-50/60",
    accentBorder: "border-sky-200",
    accentText: "text-sky-900",
  },
  {
    key: "night",
    emoji: "🌙",
    title: "Night",
    timeLabel: "9:30 PM — After Dinner / Bedtime",
    mealHint: "After dinner or before sleep",
    accentBg: "bg-indigo-50/60",
    accentBorder: "border-indigo-200",
    accentText: "text-indigo-900",
  },
];

function formatMealRelation(relation: MealRelation): string {
  switch (relation) {
    case "EMPTY_STOMACH":
      return "Empty Stomach";
    case "BEFORE_FOOD":
      return "Before Food";
    case "AFTER_FOOD":
      return "After Food";
    case "WITH_FOOD":
      return "With Food";
    default:
      return "Anytime";
  }
}

function formatSaltSummary(med: DecodedMedication): string {
  if (!med.salts.length) return med.therapeuticClass;
  return med.salts
    .map((s) => {
      if (s.strengthMg === null || s.strengthMg === undefined) {
        return s.molecule;
      }
      if (s.unit === "mg" && s.strengthMg < 1 && s.strengthMg > 0) {
        const mcg = Math.round(s.strengthMg * 1000);
        return `${s.molecule} ${mcg} mcg`;
      }
      return `${s.molecule} ${s.strengthMg} ${s.unit}`;
    })
    .join(" + ");
}

function formatDoseCount(qty: number, dosageForm: string): string {
  const shortForm = dosageForm.toLowerCase().includes("cap")
    ? qty === 1
      ? "Cap"
      : "Caps"
    : dosageForm.toLowerCase().includes("syrup") ||
        dosageForm.toLowerCase().includes("ml")
      ? "Dose"
      : qty === 1
        ? "Tab"
        : "Tabs";
  return `${qty} ${shortForm}`;
}

export function PillScheduleVoiceTab({
  result,
  language,
  onLanguageChange,
  elderMode,
}: PillScheduleVoiceTabProps) {
  const [whatsappCopied, setWhatsappCopied] = useState(false);

  const activeSummary =
    result.summaries[language] ??
    result.summaries.en ??
    Object.values(result.summaries)[0];

  const lockedMeds = result.medications.filter(
    (m) => m.needsPharmacistVerification
  );
  const activeMeds = result.medications.filter(
    (m) => !m.needsPharmacistVerification
  );
  const sosMeds = activeMeds.filter((m) => m.scheduleSlots.sos);

  const handleCopyWhatsApp = async () => {
    const shareText = activeSummary?.whatsappShareText ?? "";
    if (!shareText) return;

    try {
      await navigator.clipboard.writeText(shareText);
      setWhatsappCopied(true);
      window.setTimeout(() => setWhatsappCopied(false), 2600);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareText;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setWhatsappCopied(true);
      window.setTimeout(() => setWhatsappCopied(false), 2600);
    }
  };

  const handlePrintFridgeChart = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top: Multilingual 60-Second Voice Care Brief */}
      {activeSummary && (
        <div className="print:hidden">
          <VoicePlayer
            summary={activeSummary}
            language={language}
            onLanguageChange={onLanguageChange}
          />
        </div>
      )}

      {/* Action Bar: WhatsApp Family Share + Print Fridge Pill Chart */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 sm:px-6 print:hidden">
        <div className="flex items-center gap-2.5">
          <CalendarClock className="h-5 w-5 text-teal-700" />
          <div>
            <h3 className="text-sm font-bold text-slate-950 sm:text-base">
              Daily Pill Timetable &amp; Family Care Tools
            </h3>
            <p className="text-xs text-slate-500">
              Auto-spaced for food &amp; absorption gaps — ready for WhatsApp or refrigerator print
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
          >
            {whatsappCopied ? (
              <>
                <Check className="h-4 w-4" />
                <span>Copied for WhatsApp!</span>
              </>
            ) : (
              <>
                <MessageCircle className="h-4 w-4" />
                <span>Copy for WhatsApp Family Group</span>
              </>
            )}
          </button>

          {result.medications.length > 0 && (
            <button
              type="button"
              onClick={handlePrintFridgeChart}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-teal-600 hover:text-teal-800"
            >
              <Printer className="h-4 w-4 text-teal-700" />
              <span>Print Fridge Pill Chart</span>
            </button>
          )}
        </div>
      </div>

      {/* Toast confirmation banner for WhatsApp copy */}
      {whatsappCopied && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900 print:hidden"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            WhatsApp brief copied in{" "}
            {language === "gu"
              ? "Gujarati"
              : language === "hi"
                ? "Hindi"
                : "English"}{" "}
            — paste directly into your family WhatsApp group!
          </span>
        </div>
      )}

      {/* Middle: 4-Slot Visual Daily Pill Timetable (print-area for 1-page refrigerator chart) */}
      {result.medications.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-teal-700">
            <Pill className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-bold text-slate-900">
            Blood-Report-Only Session — No Prescription Schedule
          </h3>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-600">
            No prescription medicines were uploaded in this checkup. Your multilingual voice care brief, key highlights, and tailored doctor questions are ready above and below.
          </p>
        </section>
      ) : (
        <section className="print-area space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 print:border-0 print:p-0">
          {/* Refrigerator Print Header */}
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                TABBY 1-Page Refrigerator Pill Chart
              </p>
              <h3
                className={`mt-0.5 font-bold tracking-tight text-slate-950 ${
                  elderMode ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"
                }`}
              >
                {result.caseLabel || "Daily Medicine Schedule"}
              </h3>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p className="font-semibold text-slate-700">
                4 Daily Time Slots • Interaction-Safe Spacing
              </p>
              <p className="tabular-nums">
                {activeMeds.length} scheduled medicine
                {activeMeds.length === 1 ? "" : "s"}
                {lockedMeds.length > 0
                  ? ` • ${lockedMeds.length} safety-locked`
                  : ""}
              </p>
            </div>
          </div>

          {/* 4-Slot Visual Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {SLOTS.map((slot) => {
              const slotMeds = activeMeds.filter(
                (m) => m.scheduleSlots[slot.key] > 0
              );

              return (
                <div
                  key={slot.key}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-[#F7F9FA]"
                >
                  {/* Slot Header */}
                  <div
                    className={`flex items-center justify-between gap-2 border-b px-4 py-3 ${slot.accentBg} ${slot.accentBorder}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="text-xl leading-none"
                        role="img"
                        aria-label={slot.title}
                      >
                        {slot.emoji}
                      </span>
                      <div>
                        <h4
                          className={`font-bold leading-tight ${slot.accentText} ${
                            elderMode ? "text-base" : "text-sm"
                          }`}
                        >
                          {slot.title}
                        </h4>
                        <p className="text-xs font-semibold text-slate-700 tabular-nums">
                          {slot.timeLabel}
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full border border-slate-300/80 bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 tabular-nums">
                      {slotMeds.length}{" "}
                      {slotMeds.length === 1 ? "pill" : "pills"}
                    </span>
                  </div>

                  {/* Slot Medicines */}
                  <div className="flex-1 space-y-2.5 p-3.5">
                    {slotMeds.length === 0 ? (
                      <div className="flex h-full min-h-[76px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white/70 px-3 py-4 text-center text-xs font-medium text-slate-400">
                        No scheduled medicine in this slot
                      </div>
                    ) : (
                      slotMeds.map((med) => {
                        const qty = med.scheduleSlots[slot.key];
                        const isAutoSpaced = med.timingRule
                          .toUpperCase()
                          .includes("AUTO-SPACED");

                        return (
                          <div
                            key={`${slot.key}-${med.id}`}
                            className={`rounded-xl border bg-white p-3.5 shadow-2xs ${
                              isAutoSpaced
                                ? "border-teal-300 ring-1 ring-teal-100"
                                : med.narrowTherapeuticIndex
                                  ? "border-amber-300"
                                  : "border-slate-200"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`font-bold text-slate-950 ${
                                      elderMode ? "text-lg" : "text-base"
                                    }`}
                                  >
                                    {med.brandName}
                                  </span>
                                  {med.narrowTherapeuticIndex && (
                                    <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                                      NTI Precision
                                    </span>
                                  )}
                                  {isAutoSpaced && (
                                    <span className="rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-800">
                                      Auto-Spaced
                                    </span>
                                  )}
                                </div>

                                <p
                                  className={`mt-0.5 font-medium text-slate-600 ${
                                    elderMode ? "text-sm" : "text-xs"
                                  }`}
                                >
                                  {formatSaltSummary(med)}
                                </p>
                              </div>

                              <span className="shrink-0 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-extrabold text-teal-900 tabular-nums">
                                {formatDoseCount(qty, med.dosageForm)}
                              </span>
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                                <Clock className="h-3 w-3 text-slate-500" />
                                {formatMealRelation(med.mealRelation)}
                              </span>
                              {med.durationDays ? (
                                <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600 tabular-nums">
                                  {med.durationDays} days
                                </span>
                              ) : null}
                            </div>

                            {med.timingRule && (
                              <p
                                className={`mt-2 leading-snug ${
                                  isAutoSpaced
                                    ? "font-semibold text-teal-800"
                                    : "text-slate-600"
                                } ${elderMode ? "text-sm" : "text-xs"}`}
                              >
                                {med.timingRule}
                              </p>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* SOS (Only When Needed) Strip */}
          {sosMeds.length > 0 && (
            <div className="rounded-xl border border-slate-300 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                SOS — Only When Needed ({sosMeds.length})
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {sosMeds.map((med) => (
                  <div
                    key={`sos-${med.id}`}
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5"
                  >
                    <p className="text-sm font-bold text-slate-950">
                      {med.brandName}{" "}
                      <span className="text-xs font-medium text-slate-500">
                        ({formatSaltSummary(med)})
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {med.timingRule}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Safety-Locked Medicines Warning Strip */}
          {lockedMeds.length > 0 && (
            <div className="rounded-xl border-2 border-red-300 bg-red-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-red-900">
                  <Lock className="h-4 w-4 shrink-0 text-red-600" />
                  Safety-Locked Medicines — Held Out of Timetable (
                  {lockedMeds.length})
                </div>
                <span className="rounded-full border border-red-200 bg-white px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-red-700">
                  Pharmacist Verification Required
                </span>
              </div>

              <p className="mt-1 text-xs leading-relaxed text-red-900/90">
                Handwriting confidence was below Tabby&apos;s 65% clinical safety threshold. Do NOT take these until your pharmacist or doctor confirms the exact medicine name and strength.
              </p>

              <div className="mt-3 space-y-2.5">
                {lockedMeds.map((med) => (
                  <div
                    key={`locked-${med.id}`}
                    className="rounded-lg border border-red-200 bg-white p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-950">
                          {med.brandName}
                        </p>
                        <p className="font-mono text-xs text-slate-600">
                          Rx line: &ldquo;{med.rawText}&rdquo;
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs font-bold text-red-800 tabular-nums">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {Math.round(med.confidence * 100)}% legibility
                      </span>
                    </div>
                    {med.ambiguityNote && (
                      <p className="mt-2 text-xs font-medium text-red-800">
                        {med.ambiguityNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Print-Only Footer */}
          <p className="hidden border-t border-slate-200 pt-2 text-[11px] text-slate-500 print:block">
            Generated by Tabby Clinical Aid. Educational schedule only — never stop or change prescribed medicines without consulting your doctor.
          </p>
        </section>
      )}

      {/* Bottom: Key Bullet Highlights + Auto-Tailored Doctor Questions */}
      {activeSummary && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 print:hidden">
          {activeSummary.bulletHighlights.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-700">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-950">
                    Key Care Highlights
                  </h3>
                  <p className="text-xs text-slate-500">
                    Quick takeaways at a glance
                  </p>
                </div>
              </div>

              <ul className="mt-4 space-y-3">
                {activeSummary.bulletHighlights.map((highlight, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-800"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div
            className={
              activeSummary.bulletHighlights.length > 0
                ? "lg:col-span-7"
                : "lg:col-span-12"
            }
          >
            <DoctorQuestionsCard
              questions={activeSummary.doctorQuestions}
              language={language}
            />
          </div>
        </div>
      )}
    </div>
  );
}
