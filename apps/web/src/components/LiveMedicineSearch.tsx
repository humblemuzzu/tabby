import { useEffect, useState } from "react";
import {
  BadgeIndianRupee,
  Building2,
  FlaskConical,
  Loader2,
  Search,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import type { MedicineSearchHit } from "@matra/shared";
import { searchMedicines } from "../lib/api";

export interface LiveMedicineSearchProps {
  onQuickInspect?: (hit: MedicineSearchHit) => void;
}

const QUICK_CHIPS = [
  "Telma 40",
  "Pan-D",
  "Augmentin 625",
  "Glycomet 500",
  "Atorva 10",
  "Dolo 650",
];

function computeSavingsPercent(brandMrp: number, genericMrp: number): number {
  if (brandMrp <= 0 || genericMrp >= brandMrp) return 0;
  return Math.round(((brandMrp - genericMrp) / brandMrp) * 100);
}

export function LiveMedicineSearch({ onQuickInspect }: LiveMedicineSearchProps) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<MedicineSearchHit[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setHits([]);
      setLatencyMs(null);
      setErrorMsg(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setErrorMsg(null);
      const t0 = performance.now();
      try {
        const results = await searchMedicines(trimmed, 8);
        if (cancelled) return;
        setHits(results);
        setLatencyMs(Math.max(1, Math.round(performance.now() - t0)));
      } catch (err) {
        if (cancelled) return;
        setHits([]);
        setLatencyMs(null);
        setErrorMsg(
          err instanceof Error
            ? "Live search API offline — start backend server to query all 253,973 Indian drugs."
            : "Search unavailable"
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 160);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  function handleSelectHit(hit: MedicineSearchHit) {
    setExpandedId((prev) => (prev === hit.id ? null : hit.id));
    onQuickInspect?.(hit);
  }

  return (
    <section className="clinical-card rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-[#0F172A]">
              Instant Salt &amp; Jan Aushadhi Price Lookup
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#059669] tabular-nums">
              <Zap className="h-3 w-3" />
              253,973 Indian Brands
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Search any Indian brand name to inspect its exact chemical salt and official PMBJP Jan Aushadhi generic MRP in milliseconds.
          </p>
        </div>

        {latencyMs !== null && !isLoading && (
          <span className="inline-flex w-fit items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F7F9FA] px-2.5 py-1 font-mono text-xs font-semibold text-[#0D6E6E] tabular-nums">
            {hits.length} matches • {latencyMs}ms
          </span>
        )}
      </div>

      {/* Search Input */}
      <div className="relative mt-4">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Try "Telma 40", "Pan-D", "Augmentin 625", or "Glycomet 500"...'
          aria-label="Search 253,973 Indian medicines"
          className="w-full rounded-lg border border-[#E2E8F0] bg-[#F7F9FA] py-2.5 pr-10 pl-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D6E6E] focus:bg-white focus:ring-2 focus:ring-[#0D6E6E]/15 focus:outline-none"
        />
        {isLoading ? (
          <Loader2 className="absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 animate-spin text-[#0D6E6E]" />
        ) : (
          query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Quick Suggestion Chips */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-400">
          Quick lookup:
        </span>
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setQuery(chip)}
            className="cursor-pointer rounded-full border border-[#E2E8F0] bg-[#F7F9FA] px-2.5 py-0.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#0D6E6E]/40 hover:bg-[#F0FDFA] hover:text-[#0D6E6E]"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Offline / Error State */}
      {errorMsg && (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-[#D97706]">
          {errorMsg}
        </div>
      )}

      {/* Results List */}
      {hits.length > 0 && (
        <div className="mt-4 divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
          {hits.map((hit) => {
            const ja = hit.janAushadhiMatch;
            const savePct = ja
              ? computeSavingsPercent(hit.priceInr, ja.mrpInr)
              : 0;
            const isExpanded = expandedId === hit.id;

            return (
              <div
                key={hit.id}
                onClick={() => handleSelectHit(hit)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleSelectHit(hit);
                  }
                }}
                className="cursor-pointer p-3.5 transition-colors hover:bg-[#F7F9FA]"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {/* Left: Brand + Manufacturer + Exact Salt */}
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#0F172A]">
                        {hit.name}
                      </span>
                      {hit.packSize && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                          {hit.packSize}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      {hit.manufacturer && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5 text-slate-400" />
                          {hit.manufacturer}
                        </span>
                      )}
                    </div>

                    <div className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-[#0D6E6E]/20 bg-[#F0FDFA] px-2 py-0.5 text-xs font-medium text-[#0D6E6E]">
                      <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate font-mono text-[11px]">
                        {hit.saltComposition}
                      </span>
                    </div>
                  </div>

                  {/* Right: Retail MRP vs Jan Aushadhi Generic MRP */}
                  <div className="flex shrink-0 items-center gap-3 sm:text-right">
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F7F9FA] px-3 py-1.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Retail MRP
                      </div>
                      <div className="font-mono text-sm font-bold text-slate-700 tabular-nums">
                        ₹{hit.priceInr.toFixed(0)}
                      </div>
                    </div>

                    {ja ? (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5">
                        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#059669]">
                          <BadgeIndianRupee className="h-3 w-3" />
                          Jan Aushadhi
                        </div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-sm font-extrabold text-[#059669] tabular-nums">
                            ₹{ja.mrpInr.toFixed(0)}
                          </span>
                          {savePct > 0 && (
                            <span className="rounded bg-[#059669] px-1.5 py-0.2 font-mono text-[10px] font-bold text-white tabular-nums">
                              -{savePct}%
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-1.5 text-left">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Jan Aushadhi
                        </div>
                        <div className="text-xs font-medium text-slate-500">
                          Exact SKU N/A
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Expanded Inline Detail Drawer */}
                {isExpanded && (
                  <div className="mt-3 space-y-2 border-t border-[#E2E8F0] pt-2.5 text-xs text-slate-600">
                    {ja && (
                      <div className="flex flex-wrap items-center gap-2 text-emerald-800">
                        <Sparkles className="h-3.5 w-3.5 text-[#059669]" />
                        <span className="font-semibold">PMBJP Official Generic:</span>
                        <span>{ja.genericName}</span>
                        <span className="font-mono text-[11px] text-[#059669]">
                          (Code #{ja.drugCode} • {ja.unitSize})
                        </span>
                      </div>
                    )}
                    {hit.sideEffects && (
                      <p>
                        <strong className="font-semibold text-[#0F172A]">
                          Common Side Effects:
                        </strong>{" "}
                        {hit.sideEffects}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {query.trim().length >= 2 && !isLoading && !errorMsg && hits.length === 0 && (
        <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#F7F9FA] px-4 py-3 text-center text-xs text-slate-500">
          No Indian branded drugs matched &ldquo;{query.trim()}&rdquo;. Try searching by brand prefix or active salt (e.g., Telmisartan, Metformin).
        </div>
      )}
    </section>
  );
}

export default LiveMedicineSearch;
