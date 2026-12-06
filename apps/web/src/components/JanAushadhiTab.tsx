import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  ExternalLink,
  FileSpreadsheet,
  MapPin,
  ShieldAlert,
  Sparkles,
  Wallet,
} from "lucide-react";
import type {
  DecodedMedication,
  GenericSavingsSummary,
  LanguageCode,
} from "@matra/shared";
import { PharmacistCardModal } from "./PharmacistCardModal";

interface JanAushadhiTabProps {
  savings: GenericSavingsSummary;
  medications: DecodedMedication[];
  language: LanguageCode;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function JanAushadhiTab({
  savings,
  medications,
  language,
}: JanAushadhiTabProps) {
  const [cardOpen, setCardOpen] = useState(false);

  const medById = new Map(medications.map((m) => [m.id, m]));
  const hasItems = savings.items.length > 0 && medications.length > 0;

  if (!hasItems) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-teal-700">
          <Wallet className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-900">
          No Prescription Medicines to Compare Yet
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          This session analyzed a blood report without a prescription photo. Upload a prescription slip to match exact chemical salts against 2,400+ WHO-GMP certified PMBJP Jan Aushadhi generics and see annual family savings.
        </p>
        <div className="mt-5 flex justify-center">
          <a
            href="https://www.google.com/maps/search/Jan+Aushadhi+Kendra+near+me"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            <MapPin className="h-4 w-4 text-teal-700" />
            Find Nearest Jan Aushadhi Kendra
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          </a>
        </div>
      </div>
    );
  }

  const ntiCount = savings.items.filter(
    (item) =>
      Boolean(item.narrowTherapeuticIndexNote) ||
      Boolean(medById.get(item.medicationId)?.narrowTherapeuticIndex)
  ).length;

  return (
    <div className="space-y-6">
      {/* Hero Savings Banner */}
      <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs">
        <div className="border-b border-emerald-100 bg-emerald-50/70 px-5 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              Jan Aushadhi Cost Buster — Exact Chemical Salt Equivalence
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-semibold text-teal-800">
              <BadgeCheck className="h-3.5 w-3.5 text-teal-700" />
              WHO-GMP &amp; NABL Quality Verified
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12 lg:items-center">
          {/* Monthly Branded -> Jan Aushadhi Flow */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Branded Monthly
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-500 line-through decoration-slate-400/80 tabular-nums sm:text-3xl">
                  {formatInr(savings.totalMonthlyBrandedInr)}
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500">
                <ArrowRight className="h-4 w-4" />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Jan Aushadhi Monthly
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-950 tabular-nums sm:text-3xl">
                  {formatInr(savings.totalMonthlyGenericInr)}
                </p>
              </div>

              {savings.averageSavingsPercent > 0 && (
                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 tabular-nums">
                  {savings.averageSavingsPercent}% Lower Cost
                </span>
              )}
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Same active pharmaceutical ingredient (API) and strength procured under Govt. of India&apos;s PMBJP scheme, batch-tested at NABL-accredited laboratories.
              {ntiCount > 0 ? (
                <span className="ml-1 font-semibold text-amber-800">
                  ({ntiCount} precision-dose NTI medicine{ntiCount > 1 ? "s" : ""} kept on original brand.)
                </span>
              ) : null}
            </p>
          </div>

          {/* Big Emerald Savings Callout Box */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5 lg:col-span-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Monthly Savings
              </span>
              <span className="text-xl font-extrabold text-emerald-700 tabular-nums">
                {formatInr(savings.totalMonthlySavingsInr)}/mo
              </span>
            </div>
            <div className="my-2.5 border-t border-emerald-200/80" />
            <div>
              <p className="text-xs font-semibold text-emerald-900">
                Projected Annual Family Savings
              </p>
              <p className="mt-0.5 text-3xl font-extrabold tracking-tight text-emerald-700 tabular-nums sm:text-4xl">
                {formatInr(savings.projectedAnnualSavingsInr)}
                <span className="text-base font-bold text-emerald-800/80">
                  /year
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setCardOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Open Bilingual &lsquo;Ask Your Pharmacist&rsquo; Card
            </button>

            <a
              href="https://www.google.com/maps/search/Jan+Aushadhi+Kendra+near+me"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-teal-600 hover:text-teal-800"
            >
              <MapPin className="h-4 w-4 text-teal-700" />
              Find Nearest Jan Aushadhi Kendra
              <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            </a>
          </div>

          <span className="text-xs text-slate-500">
            Always confirm substitutions with your doctor or licensed pharmacist.
          </span>
        </div>
      </section>

      {/* Salt-by-Salt Comparison Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Line-by-Line Salt &amp; Price Comparison
            </h3>
            <p className="text-xs text-slate-500">
              Matched against official PMBJP Jan Aushadhi product codes &amp; Indian retail MRPs
            </p>
          </div>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 tabular-nums">
            {savings.items.length} Medicine{savings.items.length === 1 ? "" : "s"} Compared
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 sm:px-6">Prescribed Brand</th>
                <th className="px-4 py-3">Exact Chemical Salt + PMBJP Code</th>
                <th className="px-4 py-3 text-right">Branded MRP</th>
                <th className="px-4 py-3 text-right">Jan Aushadhi MRP</th>
                <th className="px-5 py-3 text-right sm:px-6">% Saved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {savings.items.map((item) => {
                const matchedMed = medById.get(item.medicationId);
                const isNti =
                  Boolean(item.narrowTherapeuticIndexNote) ||
                  Boolean(matchedMed?.narrowTherapeuticIndex);

                return (
                  <tr
                    key={item.medicationId}
                    className={
                      isNti
                        ? "bg-amber-50/45 transition-colors hover:bg-amber-50/75"
                        : "bg-white transition-colors hover:bg-slate-50/70"
                    }
                  >
                    {/* Prescribed Brand */}
                    <td className="px-5 py-4 align-top sm:px-6">
                      <div className="font-bold text-slate-950">
                        {item.prescribedBrand}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        Pack: {item.packSize}
                        {matchedMed?.manufacturer ? (
                          <span className="block truncate max-w-[200px] text-[11px] text-slate-400">
                            {matchedMed.manufacturer}
                          </span>
                        ) : null}
                      </div>
                    </td>

                    {/* Exact Chemical Salt + PMBJP Code + NTI Guard */}
                    <td className="px-4 py-4 align-top">
                      <div className="font-semibold text-slate-900">
                        {item.exactSaltLabel}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {item.janAushadhiDrugCode ? (
                          <span className="inline-flex items-center rounded border border-teal-200 bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-800 tabular-nums">
                            PMBJP Code #{item.janAushadhiDrugCode}
                          </span>
                        ) : null}

                        {item.janAushadhiName && !isNti ? (
                          <span className="text-xs text-slate-500">
                            {item.janAushadhiName}
                          </span>
                        ) : null}
                      </div>

                      {isNti && (
                        <div className="mt-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2">
                          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900">
                            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                            NTI Precision-Dose Guard — Consult Doctor Before Switching Brands
                          </div>
                          {item.narrowTherapeuticIndexNote ? (
                            <p className="mt-1 text-xs leading-snug text-amber-900/85">
                              {item.narrowTherapeuticIndexNote}
                            </p>
                          ) : null}
                        </div>
                      )}
                    </td>

                    {/* Branded MRP */}
                    <td className="px-4 py-4 text-right align-top tabular-nums">
                      <div className="font-semibold text-slate-700">
                        {formatInr(item.brandedMrpInr)}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        {formatInr(item.estimatedMonthlyBrandInr)}/mo
                      </div>
                    </td>

                    {/* Jan Aushadhi MRP */}
                    <td className="px-4 py-4 text-right align-top tabular-nums">
                      {isNti ? (
                        <>
                          <div className="font-semibold text-amber-800">
                            {formatInr(item.brandedMrpInr)}
                          </div>
                          <div className="mt-0.5 text-[11px] font-medium text-amber-700">
                            Brand kept
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="font-bold text-emerald-700">
                            {formatInr(item.janAushadhiMrpInr)}
                          </div>
                          <div className="mt-0.5 text-xs font-medium text-emerald-700/80">
                            {formatInr(item.estimatedMonthlyGenericInr)}/mo
                          </div>
                        </>
                      )}
                    </td>

                    {/* % Saved */}
                    <td className="px-5 py-4 text-right align-top tabular-nums sm:px-6">
                      {isNti ? (
                        <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                          NTI Lock
                        </span>
                      ) : (
                        <div className="inline-flex flex-col items-end">
                          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
                            -{item.savingsPercent}%
                          </span>
                          <span className="mt-1 text-[11px] font-medium text-slate-500">
                            Save {formatInr(item.savingsPerStripInr)}/strip
                          </span>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <PharmacistCardModal
        open={cardOpen}
        onOpenChange={setCardOpen}
        savings={savings}
        language={language}
      />
    </div>
  );
}
