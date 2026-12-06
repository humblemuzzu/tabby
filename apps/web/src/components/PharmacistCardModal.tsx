import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Check,
  Copy,
  Printer,
  ShieldAlert,
  ShieldCheck,
  X,
  Building2,
} from "lucide-react";
import type { GenericSavingsSummary, LanguageCode } from "@matra/shared";

interface PharmacistCardModalProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  savings: GenericSavingsSummary;
  language: LanguageCode;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function PharmacistCardModal({
  open,
  onOpenChange,
  savings,
  language,
}: PharmacistCardModalProps) {
  const [copied, setCopied] = useState(false);

  const eligibleItems = savings.items.filter(
    (item) => !item.narrowTherapeuticIndexNote
  );
  const ntiItems = savings.items.filter((item) =>
    Boolean(item.narrowTherapeuticIndexNote)
  );

  const buildCopyText = () => {
    const lines: string[] = [
      "JAN AUSHADHI / WHO-GMP GENERIC REQUEST CARD (MATRA)",
      "Kripya mujhe isi exact chemical salt aur strength ki WHO-GMP certified Jan Aushadhi / generic dawai dijiye.",
      "",
      "ELIGIBLE GENERIC SALTS:",
    ];

    eligibleItems.forEach((item, idx) => {
      const codePart = item.janAushadhiDrugCode
        ? ` [PMBJP Code #${item.janAushadhiDrugCode}]`
        : "";
      lines.push(
        `${idx + 1}. ${item.exactSaltLabel}${codePart} — Prescribed as: ${item.prescribedBrand} (Jan Aushadhi ~${formatInr(item.janAushadhiMrpInr)} / ${item.packSize})`
      );
    });

    if (ntiItems.length > 0) {
      lines.push("");
      lines.push("DO NOT SUBSTITUTE (NTI PRECISION-DOSE — KEEP EXACT BRAND):");
      ntiItems.forEach((item) => {
        lines.push(
          `- ${item.prescribedBrand} (${item.exactSaltLabel}) — Keep prescribed brand unchanged unless doctor approves.`
        );
      });
    }

    return lines.join("\n");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildCopyText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = buildCopyText();
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] print:hidden" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[92vh] w-[95vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-slate-300 bg-white shadow-2xl focus:outline-none print:static print:max-h-none print:w-full print:max-w-none print:translate-x-0 print:translate-y-0 print:border-0 print:shadow-none">
          {/* Printable High-Contrast Counter Card */}
          <div className="print-area bg-white p-5 sm:p-7">
            {/* Top Header Strip */}
            <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-md bg-teal-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-teal-800 border border-teal-200">
                  <Building2 className="h-3.5 w-3.5" />
                  Jan Aushadhi / Chemist Counter Card
                </div>
                <Dialog.Title className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                  Ask Your Pharmacist — Exact Salt Checklist
                </Dialog.Title>
                <Dialog.Description className="text-xs font-medium text-slate-600 sm:text-sm">
                  Hold this screen up at any Pradhan Mantri Bhartiya Jan Aushadhi Kendra or licensed pharmacy.
                </Dialog.Description>
              </div>

              <Dialog.Close
                aria-label="Close pharmacist card"
                className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 print:hidden"
              >
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>

            {/* Trilingual Polite Counter Script */}
            <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div
                className={`rounded-lg border px-3.5 py-2.5 ${
                  language === "en"
                    ? "border-teal-600 bg-white shadow-xs"
                    : "border-slate-200 bg-white/80"
                }`}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  English
                </span>
                <p className="mt-0.5 text-sm font-semibold leading-snug text-slate-950">
                  “Please provide WHO-GMP certified Jan Aushadhi / generic medicines with the exact chemical salt and strength listed below.”
                </p>
              </div>

              <div
                className={`rounded-lg border px-3.5 py-2.5 ${
                  language === "hi"
                    ? "border-teal-600 bg-white shadow-xs"
                    : "border-slate-200 bg-white/80"
                }`}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  हिन्दी / Hinglish
                </span>
                <p className="mt-0.5 text-sm font-semibold leading-snug text-slate-950">
                  “कृपया मुझे इसी exact chemical salt और strength की WHO-GMP प्रमाणित Jan Aushadhi / जेनेरिक दवाई दीजिए।”
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Kripya mujhe isi exact chemical salt aur strength ki WHO-GMP certified Jan Aushadhi / generic dawai dijiye.
                </p>
              </div>

              <div
                className={`rounded-lg border px-3.5 py-2.5 ${
                  language === "gu"
                    ? "border-teal-600 bg-white shadow-xs"
                    : "border-slate-200 bg-white/80"
                }`}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  ગુજરાતી
                </span>
                <p className="mt-0.5 text-sm font-semibold leading-snug text-slate-950">
                  “કૃપા કરીને મને આ જ કેમિકલ સોલ્ટ અને સ્ટ્રેન્થની WHO-GMP પ્રમાણિત Jan Aushadhi / જેનેરિક દવા આપો.”
                </p>
              </div>
            </div>

            {/* Section 1: Eligible Generic Salts Checklist */}
            <div className="mt-5">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-800">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Eligible WHO-GMP Generic Salts ({eligibleItems.length})
                </h3>
                <span className="text-xs font-medium text-slate-500">
                  Verify strength matches Rx strip
                </span>
              </div>

              {eligibleItems.length === 0 ? (
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                  No generic substitutions listed for this prescription.
                </p>
              ) : (
                <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border-2 border-slate-900 bg-white">
                  {eligibleItems.map((item) => (
                    <li
                      key={item.medicationId}
                      className="flex items-start justify-between gap-3 p-3.5 sm:items-center"
                    >
                      <div className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-slate-800 bg-white"
                        />
                        <div>
                          <p className="text-base font-bold leading-tight text-slate-950">
                            {item.exactSaltLabel}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                            <span>
                              Rx Brand:{" "}
                              <strong className="font-semibold text-slate-800">
                                {item.prescribedBrand}
                              </strong>
                            </span>
                            {item.janAushadhiDrugCode ? (
                              <span className="inline-flex items-center rounded bg-teal-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-teal-800 border border-teal-200 tabular-nums">
                                PMBJP #{item.janAushadhiDrugCode}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right tabular-nums">
                        <div className="text-base font-bold text-emerald-700">
                          {formatInr(item.janAushadhiMrpInr)}
                        </div>
                        <div className="text-[11px] font-medium text-slate-500">
                          per {item.packSize}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Section 2: Explicitly Separated NTI Brand-Keep Medicines */}
            {ntiItems.length > 0 && (
              <div className="mt-5 rounded-xl border-2 border-amber-500 bg-amber-50 p-4">
                <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-amber-900">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
                  Keep Exact Brand — Do Not Substitute ({ntiItems.length})
                </div>
                <p className="mt-1 text-xs font-medium text-amber-900/90">
                  Narrow Therapeutic Index (NTI) precision-dose medicine. Dispense ONLY the prescribed brand unless the doctor explicitly authorizes a change.
                </p>

                <ul className="mt-3 space-y-2">
                  {ntiItems.map((item) => (
                    <li
                      key={item.medicationId}
                      className="flex flex-col justify-between gap-1 rounded-lg border border-amber-300 bg-white px-3.5 py-2.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-950">
                          {item.prescribedBrand}{" "}
                          <span className="font-normal text-slate-600">
                            ({item.exactSaltLabel})
                          </span>
                        </p>
                        {item.narrowTherapeuticIndexNote ? (
                          <p className="mt-0.5 text-xs text-amber-800">
                            {item.narrowTherapeuticIndexNote}
                          </p>
                        ) : null}
                      </div>
                      <span className="inline-flex w-fit shrink-0 items-center rounded-md bg-amber-100 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-900 border border-amber-300">
                        NTI Brand Lock
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Print Footer Note */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[11px] text-slate-500">
              <span>
                PMBJP Jan Aushadhi reference prices are indicative. Pharmacist must verify final Rx & dose.
              </span>
              <span className="font-semibold text-slate-700 tabular-nums">
                Est. Savings: {formatInr(savings.totalMonthlySavingsInr)}/mo
              </span>
            </div>
          </div>

          {/* Sticky Action Footer (hidden on print) */}
          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-7 print:hidden">
            <p className="text-xs text-slate-500">
              Show at counter or print for family caregiver
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    <span className="text-emerald-700">Salt List Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-slate-600" />
                    <span>Copy Salt List</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
              >
                <Printer className="h-4 w-4" />
                <span>Print Pharmacist Card</span>
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
