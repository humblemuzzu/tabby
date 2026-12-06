import { useState } from "react";
import { ExternalLink } from "lucide-react";
import type { DecodedMedication, GenericSavingsSummary, LanguageCode } from "@tabby/shared";
import { Badge, Button, Card, SectionHeading, formatInr } from "./ui";
import { PharmacistCardModal } from "./PharmacistCardModal";

interface JanAushadhiTabProps {
  savings: GenericSavingsSummary;
  medications: DecodedMedication[];
  language: LanguageCode;
}

const KENDRA_MAP_URL = "https://www.google.com/maps/search/Jan+Aushadhi+Kendra+near+me";

export function JanAushadhiTab({ savings, medications, language }: JanAushadhiTabProps) {
  const [cardOpen, setCardOpen] = useState(false);
  const medById = new Map(medications.map((m) => [m.id, m]));

  if (savings.items.length === 0 || medications.length === 0) {
    return (
      <Card className="px-8 py-16 text-center">
        <h2 className="text-[28px] font-medium tracking-[-0.02em] text-ink">Nothing to compare yet</h2>
        <p className="mx-auto mt-2 max-w-md text-base text-ink-soft">
          Add a prescription and we&apos;ll find the same medicines at government Jan Aushadhi stores.
        </p>
        <a
          href={KENDRA_MAP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-1.5 text-[15px] text-ink underline underline-offset-2"
        >
          Find a Jan Aushadhi store <ExternalLink className="h-4 w-4" />
        </a>
      </Card>
    );
  }

  const isKeepBrand = (medicationId: string, note?: string | null) =>
    Boolean(note) || Boolean(medById.get(medicationId)?.narrowTherapeuticIndex);
  const brandedShare = savings.totalMonthlyBrandedInr > 0 ? 100 : 0;
  const genericShare =
    savings.totalMonthlyBrandedInr > 0 ? Math.max(4, (savings.totalMonthlyGenericInr / savings.totalMonthlyBrandedInr) * 100) : 0;

  return (
    <div className="space-y-6">
      <Card className="grid grid-cols-1 gap-10 p-8 sm:p-10 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="text-lg text-leaf">Same medicine, lower price</p>
          <h2 className="mt-4 text-[clamp(40px,5vw,64px)] leading-[1] font-medium tracking-[-0.035em] text-ink">
            <span className="text-leaf tabular-nums">{formatInr(savings.totalMonthlySavingsInr)}</span> saved every month
          </h2>
          <p className="mt-4 max-w-md text-lg text-ink-soft">
            {savings.projectedAnnualSavingsInr > savings.totalMonthlySavingsInr * 2
              ? `That's ${formatInr(savings.projectedAnnualSavingsInr)} a year. `
              : `About ${savings.averageSavingsPercent}% cheaper. `}
            Jan Aushadhi stores sell the same ingredient at the same strength, made to WHO-GMP standards.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => setCardOpen(true)}>
              Show the pharmacist card
            </Button>
            <a
              href={KENDRA_MAP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-14 items-center gap-2 rounded-full bg-paper px-7 text-base text-ink ring-1 ring-line hover:ring-ink/40"
            >
              Find a store near me
            </a>
          </div>
        </div>

        <div className="rounded-field bg-cream p-7">
          <p className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">Your monthly bill</p>
          <div className="mt-6 space-y-6">
            <div>
              <div className="flex items-baseline justify-between text-[15px]">
                <span className="text-ink-soft">Branded</span>
                <span className="text-xl font-medium text-ink tabular-nums">{formatInr(savings.totalMonthlyBrandedInr)}</span>
              </div>
              <div className="mt-2 h-3 rounded-full bg-ink/80" style={{ width: `${brandedShare}%` }} />
            </div>
            <div>
              <div className="flex items-baseline justify-between text-[15px]">
                <span className="text-ink-soft">Jan Aushadhi</span>
                <span className="text-xl font-medium text-leaf tabular-nums">{formatInr(savings.totalMonthlyGenericInr)}</span>
              </div>
              <div className="mt-2 h-3 rounded-full bg-leaf" style={{ width: `${genericShare}%` }} />
            </div>
          </div>
          <p className="mt-6 text-sm text-ink-muted">Always confirm a switch with your doctor or pharmacist.</p>
        </div>
      </Card>

      <SectionHeading title="Medicine by medicine" />

      <div className="space-y-3">
        {savings.items.map((item) => {
          const keepBrand = isKeepBrand(item.medicationId, item.narrowTherapeuticIndexNote);
          return (
            <Card as="article" key={item.medicationId} className="p-6 sm:p-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h3 className="text-xl font-medium text-ink">{item.prescribedBrand}</h3>
                  <p className="mt-1 text-[15px] text-ink-soft">{item.exactSaltLabel}</p>
                  {!keepBrand && item.janAushadhiName ? (
                    <p className="mt-1 text-sm text-ink-muted">
                      Ask for: {item.janAushadhiName}
                      {item.janAushadhiDrugCode ? ` · code ${item.janAushadhiDrugCode}` : ""}
                    </p>
                  ) : null}
                </div>

                {keepBrand ? (
                  <Badge tone="caution" className="self-start sm:self-center">
                    Keep this brand
                  </Badge>
                ) : (
                  <div className="flex shrink-0 items-center gap-5 tabular-nums">
                    <div className="text-right">
                      <p className="text-sm text-ink-muted line-through">{formatInr(item.brandedMrpInr)}</p>
                      <p className="text-2xl font-medium text-leaf">{formatInr(item.janAushadhiMrpInr)}</p>
                      <p className="text-xs text-ink-muted">per {item.packSize}</p>
                    </div>
                    <Badge tone="good">{item.savingsPercent}% less</Badge>
                  </div>
                )}
              </div>
              {keepBrand && item.narrowTherapeuticIndexNote ? (
                <p className="mt-4 rounded-field bg-caution-soft p-4 text-[15px] text-caution">{item.narrowTherapeuticIndexNote}</p>
              ) : null}
            </Card>
          );
        })}
      </div>

      <PharmacistCardModal open={cardOpen} onOpenChange={setCardOpen} savings={savings} language={language} />
    </div>
  );
}
