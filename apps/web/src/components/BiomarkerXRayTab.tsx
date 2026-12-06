import type { BiomarkerPanel, CrossMarkerPattern, DecodedBiomarker, LanguageCode, MultilingualSummary } from "@tabby/shared";
import { BIOMARKER_TONE, Badge, Card, Chip, RangeBar, SEVERITY_TONE, SectionHeading } from "./ui";
import {
  LAB_UI_COPY,
  PANEL_LABELS,
  SEVERITY_LABELS,
  STATUS_LABELS,
  getLocalizedBiomarkerMeaning,
} from "../lib/i18n";

export interface BiomarkerXRayTabProps {
  biomarkers: DecodedBiomarker[];
  patterns: CrossMarkerPattern[];
  language?: LanguageCode;
  summary?: MultilingualSummary;
}

const PANEL_ORDER: BiomarkerPanel[] = ["Diabetes", "Kidney", "Liver", "Lipid", "Thyroid", "Vitamins", "CBC", "Other"];

function formatRange(b: DecodedBiomarker, language: LanguageCode): string {
  const copy = LAB_UI_COPY[language] ?? LAB_UI_COPY.en;
  if (b.refMin !== null && b.refMax !== null) return `${copy.normalPrefix}: ${b.refMin}–${b.refMax} ${b.unit}`;
  if (b.refMax !== null) {
    return language === "en"
      ? `${copy.normalPrefix}: ${copy.below} ${b.refMax} ${b.unit}`
      : `${copy.normalPrefix}: ${b.refMax} ${b.unit} ${copy.below}`;
  }
  if (b.refMin !== null) {
    return language === "en"
      ? `${copy.normalPrefix}: ${copy.above} ${b.refMin} ${b.unit}`
      : `${copy.normalPrefix}: ${b.refMin} ${b.unit} ${copy.above}`;
  }
  return "";
}

export function BiomarkerXRayTab({
  biomarkers,
  patterns,
  language = "en",
  summary,
}: BiomarkerXRayTabProps) {
  const copy = LAB_UI_COPY[language] ?? LAB_UI_COPY.en;
  const panelLabels = PANEL_LABELS[language] ?? PANEL_LABELS.en;
  const statusLabels = STATUS_LABELS[language] ?? STATUS_LABELS.en;
  const sevLabels = SEVERITY_LABELS[language] ?? SEVERITY_LABELS.en;

  if (biomarkers.length === 0) {
    return (
      <Card className="px-8 py-16 text-center">
        <h2 className="text-[28px] font-medium tracking-[-0.02em] text-ink">{copy.emptyTitle}</h2>
        <p className="mx-auto mt-2 max-w-md text-base text-ink-soft">{copy.emptyDesc}</p>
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
      <SectionHeading title={copy.title} description={copy.subtitle(abnormal, biomarkers.length)} />

      {summary && (language !== "en" || summary.bulletHighlights.length > 0) ? (
        <Card surface="beige" className="p-6 sm:p-8">
          <h3 className="text-xl font-medium text-ink">{copy.summaryTitle}</h3>
          <p className="mt-3 text-[17px] leading-relaxed text-ink">{summary.spokenScript60Sec}</p>
          {summary.bulletHighlights.length > 0 ? (
            <ul className="mt-4 space-y-2 border-t border-line pt-4">
              {summary.bulletHighlights.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink-soft">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      ) : null}

      {patterns.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {patterns.map((pattern) => (
            <Card as="article" key={pattern.id} surface="beige" className="p-6 sm:p-8">
              <Badge tone={SEVERITY_TONE[pattern.severity]}>{sevLabels[pattern.severity]}</Badge>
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
            <h3 className="text-xl font-medium text-ink">{panelLabels[panel]}</h3>
            <ul className="mt-2 divide-y divide-line">
              {items.map((b) => {
                const tone = BIOMARKER_TONE[b.status];
                const meaning = getLocalizedBiomarkerMeaning(b.id, b.plainEnglishMeaning, language);
                return (
                  <li key={b.id} className="py-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[17px] text-ink">{b.name}</p>
                        <p className="mt-0.5 text-sm text-ink-muted">{formatRange(b, language)}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <p className="text-2xl leading-none font-medium text-ink tabular-nums">
                          {b.value}
                          <span className="ml-1 text-sm font-normal text-ink-muted">{b.unit}</span>
                        </p>
                        <Badge tone={tone}>{statusLabels[b.status]}</Badge>
                      </div>
                    </div>
                    <div className="mt-4">
                      <RangeBar percent={b.percentPosition} tone={tone} />
                    </div>
                    <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{meaning}</p>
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
