import type { BiomarkerPanel, CrossMarkerPattern, DecodedBiomarker } from "@tabby/shared";
import { BIOMARKER_LABEL, BIOMARKER_TONE, Badge, Card, Chip, RangeBar, SEVERITY_LABEL, SEVERITY_TONE, SectionHeading } from "./ui";

export interface BiomarkerXRayTabProps {
  biomarkers: DecodedBiomarker[];
  patterns: CrossMarkerPattern[];
}

const PANEL_LABEL: Record<BiomarkerPanel, string> = {
  Diabetes: "Sugar",
  Kidney: "Kidneys",
  Liver: "Liver",
  Lipid: "Cholesterol",
  Thyroid: "Thyroid",
  Vitamins: "Vitamins",
  CBC: "Blood count",
  Other: "Other tests",
};

const PANEL_ORDER: BiomarkerPanel[] = ["Diabetes", "Kidney", "Liver", "Lipid", "Thyroid", "Vitamins", "CBC", "Other"];

function formatRange(b: DecodedBiomarker): string {
  if (b.refMin !== null && b.refMax !== null) return `Normal: ${b.refMin}–${b.refMax} ${b.unit}`;
  if (b.refMax !== null) return `Normal: below ${b.refMax} ${b.unit}`;
  if (b.refMin !== null) return `Normal: above ${b.refMin} ${b.unit}`;
  return "";
}

export function BiomarkerXRayTab({ biomarkers, patterns }: BiomarkerXRayTabProps) {
  if (biomarkers.length === 0) {
    return (
      <Card className="px-8 py-16 text-center">
        <h2 className="text-[28px] font-medium tracking-[-0.02em] text-ink">No blood report in this check</h2>
        <p className="mx-auto mt-2 max-w-md text-base text-ink-soft">
          Add a blood report to see each result explained, and to check your medicines against it.
        </p>
      </Card>
    );
  }

  const abnormal = biomarkers.filter((b) => b.status !== "OPTIMAL").length;
  const panels = PANEL_ORDER.map((panel) => ({
    panel,
    items: biomarkers.filter((b) => b.panel === panel),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-8">
      <SectionHeading
        title="Your blood report, in plain words"
        description={`${abnormal} of ${biomarkers.length} results are outside the normal range. Your lab's own ranges are used where printed.`}
      />

      {patterns.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {patterns.map((pattern) => (
            <Card as="article" key={pattern.id} surface="beige" className="p-6 sm:p-8">
              <Badge tone={SEVERITY_TONE[pattern.severity]}>{SEVERITY_LABEL[pattern.severity]}</Badge>
              <h3 className="mt-4 text-[22px] leading-snug font-medium tracking-[-0.01em] text-ink">{pattern.title}</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {pattern.involvedMarkers.map((marker) => (
                  <Chip key={marker} onPaper>
                    {marker}
                  </Chip>
                ))}
              </div>
              <p className="mt-4 text-base leading-relaxed text-ink-soft">{pattern.explanation}</p>
            </Card>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {panels.map(({ panel, items }) => (
          <Card key={panel} className="p-6 sm:p-8">
            <h3 className="text-xl font-medium text-ink">{PANEL_LABEL[panel]}</h3>
            <ul className="mt-2 divide-y divide-line">
              {items.map((b) => {
                const tone = BIOMARKER_TONE[b.status];
                return (
                  <li key={b.id} className="py-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[17px] text-ink">{b.name}</p>
                        <p className="mt-0.5 text-sm text-ink-muted">{formatRange(b)}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <p className="text-2xl leading-none font-medium text-ink tabular-nums">
                          {b.value}
                          <span className="ml-1 text-sm font-normal text-ink-muted">{b.unit}</span>
                        </p>
                        <Badge tone={tone}>{BIOMARKER_LABEL[b.status]}</Badge>
                      </div>
                    </div>
                    <div className="mt-4">
                      <RangeBar percent={b.percentPosition} tone={tone} />
                    </div>
                    <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{b.plainEnglishMeaning}</p>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default BiomarkerXRayTab;
