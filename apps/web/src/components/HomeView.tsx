import { ChevronRight, Search } from "lucide-react";
import { DEMO_CASE_META, type DbStatsResponse } from "@tabby/shared";
import { Badge, Pill3D, Tile, type PillShape } from "./ui";
import { LiveMedicineSearch } from "./LiveMedicineSearch";

export type UploadMode = "rx" | "lab" | "both";

interface PillArt {
  shape: PillShape;
  color: string;
  secondColor?: string;
  tilt?: number;
  mark?: string;
}

export const DEMO_ART: Record<string, { name: string; lead: string; accent: string; accentColor: string; pill: PillArt }> = {
  "rameshbhai-cardiac-diabetes": {
    name: "Rameshbhai, 62 · heart & diabetes",
    lead: "Heart &",
    accent: "diabetes",
    accentColor: "text-leaf",
    pill: { shape: "capsule", color: "#2f8f5b", secondColor: "#f3f1ea", tilt: -35 },
  },
  "sunita-paracetamol-overdose": {
    name: "Sunita, 48 · fever & joint pain",
    lead: "Fever &",
    accent: "double dose",
    accentColor: "text-mustard",
    pill: { shape: "oval", color: "#e6d3bb", tilt: 12 },
  },
  "aarav-corporate-checkup": {
    name: "Aarav, 31 · full-body checkup",
    lead: "Office",
    accent: "checkup",
    accentColor: "text-navy",
    pill: { shape: "round", color: "#8fa7bd" },
  },
};

const START_TILES: {
  mode: UploadMode | "lookup";
  lead: string;
  accent: string;
  leadColor: string;
  accentColor: string;
  pill: PillArt;
  popular?: boolean;
}[] = [
  {
    mode: "rx",
    lead: "Read a",
    accent: "prescription",
    leadColor: "text-[#24495e]",
    accentColor: "text-[#5a8aa6]",
    pill: { shape: "square", color: "#5bb8c9" },
  },
  {
    mode: "lab",
    lead: "Explain a",
    accent: "blood report",
    leadColor: "text-[#5a3a12]",
    accentColor: "text-mustard",
    pill: { shape: "capsule", color: "#d9a441", secondColor: "#f4efe4", tilt: -50 },
  },
  {
    mode: "both",
    lead: "Check",
    accent: "both together",
    leadColor: "text-[#5c2318]",
    accentColor: "text-[#b0533c]",
    pill: { shape: "square", color: "#f1ece6", tilt: 18, mark: "t" },
    popular: true,
  },
  {
    mode: "lookup",
    lead: "Look up a",
    accent: "medicine",
    leadColor: "text-[#2f3b45]",
    accentColor: "text-[#6f8796]",
    pill: { shape: "round", color: "#3f4b5c" },
  },
];

export function HomeView({
  onStart,
  onLoadDemo,
  isBusy,
  stats,
}: {
  onStart: (mode: UploadMode) => void;
  onLoadDemo: (id: string) => void;
  isBusy: boolean;
  stats: DbStatsResponse | null;
}) {
  const brands = stats?.indianMedicinesCount ?? 253973;
  const generics = stats?.janAushadhiCount ?? 2479;

  const goLookup = () => {
    document.getElementById("lookup")?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => document.getElementById("lookup-input")?.focus({ preventScroll: true }), 450);
  };

  return (
    <>
      <section className="pt-8 pb-12 sm:pt-12 lg:pt-14">
        <h1 className="text-[clamp(48px,7.4vw,96px)] leading-[1.02] font-medium tracking-[-0.04em] text-ink">
          <span className="block text-mustard">Prescriptions,</span>
          <span className="block">made clear for you</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-ink-soft sm:text-xl">
          Snap the doctor&apos;s note. We read it, check it for clashes and find it for less.
        </p>
      </section>

      <section aria-label="Get started" className="space-y-2">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {START_TILES.map((tile) => (
            <Tile
              key={tile.mode}
              onClick={() => (tile.mode === "lookup" ? goLookup() : onStart(tile.mode))}
              className="min-h-[220px] lg:min-h-[262px]"
              title={
                <>
                  <span className={tile.leadColor}>{tile.lead}</span>{" "}
                  <span className={tile.accentColor}>{tile.accent}</span>
                </>
              }
              badge={tile.popular ? <Badge tone="leaf">Popular</Badge> : undefined}
              trailing={tile.mode === "lookup" ? <Search className="h-5 w-5 text-ink" strokeWidth={2.25} /> : undefined}
            >
              <span className="flex flex-1 items-end justify-center pt-6">
                <Pill3D {...tile.pill} size={tile.pill.shape === "capsule" ? 58 : 84} />
              </span>
            </Tile>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          {DEMO_CASE_META.map((demo) => {
            const art = DEMO_ART[demo.id];
            return (
              <Tile
                key={demo.id}
                disabled={isBusy}
                onClick={() => onLoadDemo(demo.id)}
                className="min-h-[132px] justify-center"
                title={
                  <span className="flex items-center gap-6">
                    <span className="flex flex-col">
                      <span>
                        {art?.lead ?? demo.title} <span className={art?.accentColor}>{art?.accent}</span>
                      </span>
                      <span className="mt-1 text-sm font-normal tracking-normal text-ink-muted">
                        Sample patient · {art?.name.split(" · ")[0] ?? demo.title}
                      </span>
                    </span>
                  </span>
                }
                trailing={
                  <span className="flex items-center gap-4">
                    {art ? <Pill3D {...art.pill} size={34} /> : null}
                    <ChevronRight className="h-5 w-5 text-ink transition-transform group-hover:translate-x-0.5" strokeWidth={2.25} />
                  </span>
                }
              />
            );
          })}
        </div>
      </section>

      <section id="lookup" className="scroll-mt-28 pt-16">
        <LiveMedicineSearch />
      </section>

      <section className="sunset-gradient mt-16 -mx-5 rounded-t-[32px] px-6 py-20 text-center sm:-mx-8 lg:-mx-20 lg:rounded-[32px]">
        <h2 className="mx-auto max-w-3xl text-[clamp(32px,4.4vw,56px)] leading-[1.08] font-medium tracking-[-0.03em] text-[#14232e]">
          Same medicine. Up to 90% less at Jan Aushadhi.
        </h2>
        <div className="mx-auto mt-12 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { value: brands.toLocaleString("en-IN"), label: "Indian medicines we can read" },
            { value: generics.toLocaleString("en-IN"), label: "Jan Aushadhi generics priced" },
            { value: "0", label: "Files stored after you leave" },
          ].map((stat) => (
            <div key={stat.label} className="glass rounded-card px-6 py-7 text-left">
              <p className="text-4xl font-medium tracking-[-0.02em] text-ink tabular-nums">{stat.value}</p>
              <p className="mt-2 text-[15px] text-ink-soft">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
