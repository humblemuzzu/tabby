import { Lock } from "lucide-react";
import type { DecodedMedication, LanguageCode } from "@tabby/shared";
import { Badge, Card, Chip, MEAL_LABEL, SectionHeading, formatSalt, type Tone } from "./ui";

export interface RxDecoderTabProps {
  medications: DecodedMedication[];
  language?: LanguageCode;
}

const RX_COPY: Record<LanguageCode, { emptyTitle: string; emptyDesc: string; title: string; desc: string }> = {
  en: {
    emptyTitle: "No prescription in this check",
    emptyDesc: "Add a photo of the prescription to see every medicine explained.",
    title: "Your medicines, explained",
    desc: "What each one is, what's inside it and how to take it.",
  },
  hi: {
    emptyTitle: "इस जांच में कोई पर्ची नहीं है",
    emptyDesc: "हर दवाई को आसान भाषा में समझने के लिए पर्ची की फोटो जोड़ें।",
    title: "आपकी दवाइयाँ, आसान शब्दों में",
    desc: "हर दवाई किस काम आती है, उसमें कौन सा सॉल्ट है और इसे कैसे लेना है।",
  },
  gu: {
    emptyTitle: "આ તપાસમાં કોઈ પ્રિસ્ક્રિપ્શન નથી",
    emptyDesc: "દરેક દવાને સરળ ગુજરાતીમાં સમજવા માટે પ્રિસ્ક્રિપ્શનનો ફોટો ઉમેરો.",
    title: "તમારી દવાઓ, સરળ શબ્દોમાં",
    desc: "દરેક દવા શેના માટે છે, તેમાં કયો સોલ્ટ છે અને ક્યારે લેવી.",
  },
};

function readability(confidence: number): { label: string; tone: Tone } {
  if (confidence >= 0.85) return { label: "Read clearly", tone: "good" };
  if (confidence >= 0.65) return { label: "Check the spelling", tone: "caution" };
  return { label: "Couldn't read", tone: "danger" };
}

function whenToTake(med: DecodedMedication): string {
  const s = med.scheduleSlots;
  const parts: string[] = [];
  if (s.earlyMorningEmpty) parts.push("early morning");
  if (s.morningAfterFood) parts.push("morning");
  if (s.afternoon) parts.push("afternoon");
  if (s.night) parts.push("night");
  if (parts.length === 0) return s.sos ? "Only when needed" : "Not scheduled yet";
  const text = parts.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1) + (s.sos ? ", and when needed" : "");
}

export function RxDecoderTab({ medications, language = "en" }: RxDecoderTabProps) {
  const copy = RX_COPY[language] ?? RX_COPY.en;
  if (medications.length === 0) {
    return (
      <Card className="px-8 py-16 text-center">
        <h2 className="text-[28px] font-medium tracking-[-0.02em] text-ink">{copy.emptyTitle}</h2>
        <p className="mx-auto mt-2 max-w-md text-base text-ink-soft">{copy.emptyDesc}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeading title={copy.title} description={copy.desc} />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {medications.map((med) => {
          const read = readability(med.confidence);
          return (
            <Card as="article" key={med.id} className="flex flex-col p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-[24px] leading-tight font-medium tracking-[-0.01em] text-ink">{med.brandName}</h3>
                  <p className="mt-1 text-[15px] text-ink-muted">{med.therapeuticClass}</p>
                </div>
                <Badge tone={read.tone}>{read.label}</Badge>
              </div>

              {med.needsPharmacistVerification ? (
                <div className="mt-5 flex gap-3 rounded-field bg-danger-soft p-4 text-danger">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0" />
                  <div className="text-[15px] leading-snug">
                    <p className="font-medium">Don&apos;t take this until a pharmacist confirms it.</p>
                    {med.ambiguityNote ? <p className="mt-1">{med.ambiguityNote}</p> : null}
                  </div>
                </div>
              ) : null}

              <p className="mt-6 text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">What&apos;s inside</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {med.salts.map((salt) => (
                  <Chip key={salt.molecule}>{formatSalt(salt)}</Chip>
                ))}
              </div>

              <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-5 text-[15px]">
                <div>
                  <dt className="text-ink-muted">When</dt>
                  <dd className="mt-1 text-ink">{whenToTake(med)}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Food</dt>
                  <dd className="mt-1 text-ink">{MEAL_LABEL[med.mealRelation]}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">For</dt>
                  <dd className="mt-1 text-ink tabular-nums">{med.durationDays ? `${med.durationDays} days` : "Ongoing"}</dd>
                </div>
              </dl>

              {med.timingRule ? <p className="mt-5 text-[15px] leading-relaxed text-ink-soft">{med.timingRule}</p> : null}

              {med.lasaWarning ? (
                <div className="mt-5 rounded-field bg-caution-soft p-4 text-[15px] leading-snug text-caution">
                  {med.tallManLabel ? <p className="font-medium tracking-wide">{med.tallManLabel}</p> : null}
                  <p className={med.tallManLabel ? "mt-1" : undefined}>{med.lasaWarning}</p>
                </div>
              ) : null}

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-6 text-sm text-ink-muted">
                <span className="italic">Doctor wrote: &ldquo;{med.rawText}&rdquo;</span>
                {med.narrowTherapeuticIndex ? <Badge tone="caution">Keep the same brand</Badge> : null}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default RxDecoderTab;
