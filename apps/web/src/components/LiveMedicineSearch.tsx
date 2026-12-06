import { useEffect, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import type { MedicineSearchHit } from "@tabby/shared";
import { getCachedSearch, searchMedicines } from "../lib/api";
import { Badge, cx, formatInr } from "./ui";

export interface LiveMedicineSearchProps {
  onQuickInspect?: (hit: MedicineSearchHit) => void;
}

const QUICK_CHIPS = ["Telma 40", "Pan-D", "Augmentin 625", "Glycomet 500", "Atorva 10", "Dolo 650"];

function savingsPercent(brandMrp: number, genericMrp: number): number {
  if (brandMrp <= 0 || genericMrp >= brandMrp) return 0;
  return Math.round(((brandMrp - genericMrp) / brandMrp) * 100);
}

export function LiveMedicineSearch({ onQuickInspect }: LiveMedicineSearchProps) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<MedicineSearchHit[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Idle prefetch quick-chip medicines so clicking any chip renders in 0ms!
  useEffect(() => {
    const t = window.setTimeout(() => {
      for (const chip of QUICK_CHIPS) {
        searchMedicines(chip, 8).catch(() => {});
      }
    }, 350);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setHits([]);
      setErrorMsg(null);
      setIsLoading(false);
      return;
    }

    // 0ms instant hit from client cache!
    const instant = getCachedSearch(trimmed, 8);
    if (instant) {
      setHits(instant);
      setErrorMsg(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const results = await searchMedicines(trimmed, 8, controller.signal);
        if (!controller.signal.aborted) setHits(results);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setHits([]);
          setErrorMsg("Search isn't available right now. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 60);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  return (
    <div>
      <h2 className="text-[clamp(28px,3vw,40px)] leading-tight font-medium tracking-[-0.02em] text-ink">
        What&apos;s really inside your medicine?
      </h2>
      <p className="mt-2 text-lg text-ink-soft">Type a brand name to see its ingredients and the government price.</p>

      <div className="tile-surface relative mt-6 flex h-[72px] items-center rounded-tile px-6">
        <Search className="h-5 w-5 shrink-0 text-ink" strokeWidth={2.25} />
        <input
          id="lookup-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try Telma 40 or Dolo 650"
          aria-label="Search Indian medicines"
          className="h-full w-full bg-transparent px-4 text-xl text-ink placeholder:text-ink-muted focus:outline-none"
        />
        {isLoading ? (
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-ink-muted" />
        ) : query ? (
          <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="rounded-full p-1.5 hover:bg-mist">
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setQuery(chip)}
            className={cx(
              "h-9 rounded-full px-4 text-sm transition-shadow",
              query === chip ? "bg-ink text-paper" : "bg-paper text-ink ring-1 ring-line hover:ring-ink/40"
            )}
          >
            {chip}
          </button>
        ))}
      </div>

      {errorMsg ? <p className="mt-5 rounded-field bg-caution-soft px-5 py-4 text-[15px] text-caution">{errorMsg}</p> : null}

      {hits.length > 0 ? (
        <ul className="mt-6 grid grid-cols-1 gap-2 md:grid-cols-2">
          {hits.map((hit) => {
            const ja = hit.janAushadhiMatch;
            const pct = ja ? savingsPercent(hit.priceInr, ja.mrpInr) : 0;
            const expanded = expandedId === hit.id;
            return (
              <li key={hit.id}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => {
                    setExpandedId(expanded ? null : hit.id);
                    onQuickInspect?.(hit);
                  }}
                  className="w-full rounded-card bg-paper p-6 text-left shadow-soft ring-1 ring-line transition-shadow hover:shadow-lift"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-lg font-medium text-ink">{hit.name}</p>
                      <p className="mt-1 text-[15px] text-ink-soft">{hit.saltComposition}</p>
                      <p className="mt-1 text-sm text-ink-muted">
                        {hit.manufacturer}
                        {hit.packSize ? ` · ${hit.packSize}` : ""}
                      </p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className={cx("text-lg", ja ? "text-ink-muted line-through" : "font-medium text-ink")}>
                        {formatInr(hit.priceInr)}
                      </p>
                      {ja ? <p className="text-2xl font-medium text-leaf">{formatInr(ja.mrpInr)}</p> : null}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {ja ? (
                      <>
                        <Badge tone="good">Jan Aushadhi</Badge>
                        {pct > 0 ? <Badge tone="leaf">{pct}% less</Badge> : null}
                      </>
                    ) : (
                      <Badge>No exact generic listed</Badge>
                    )}
                  </div>
                  {expanded ? (
                    <div className="mt-4 space-y-2 border-t border-line pt-4 text-[15px] text-ink-soft">
                      {ja ? (
                        <p>
                          Ask for <span className="text-ink">{ja.genericName}</span> ({ja.unitSize}, code {ja.drugCode}).
                        </p>
                      ) : null}
                      {hit.sideEffects ? <p>Common side effects: {hit.sideEffects}</p> : null}
                    </div>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {query.trim().length >= 2 && !isLoading && !errorMsg && hits.length === 0 ? (
        <p className="mt-5 text-[15px] text-ink-muted">
          No medicine called &ldquo;{query.trim()}&rdquo;. Try the first few letters, or the ingredient name.
        </p>
      ) : null}
    </div>
  );
}

export default LiveMedicineSearch;
