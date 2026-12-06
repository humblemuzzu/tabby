import * as Accordion from "@radix-ui/react-accordion";
import { ChevronDown, ExternalLink, ShieldCheck } from "lucide-react";
import type { SafetyAlert } from "@tabby/shared";
import { Badge, CATEGORY_LABEL, Card, Chip, EVIDENCE_LABEL, SEVERITY_LABEL, SEVERITY_RANK, SEVERITY_TONE, SectionHeading } from "./ui";

export interface SafetyAuditTabProps {
  alerts: SafetyAlert[];
  emergencyBanner: string | null;
}

export function SafetyAuditTab({ alerts }: SafetyAuditTabProps) {
  const sorted = [...alerts].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  const serious = alerts.filter((a) => a.severity === "MAJOR").length;

  if (sorted.length === 0) {
    return (
      <Card className="flex flex-col items-center px-8 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-good-soft text-good">
          <ShieldCheck className="h-7 w-7" />
        </span>
        <h2 className="mt-5 text-[28px] font-medium tracking-[-0.02em] text-ink">No clashes found</h2>
        <p className="mt-2 max-w-md text-base text-ink-soft">
          We didn&apos;t find medicines that clash with each other or with your blood report. Keep taking them as
          prescribed.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Things to talk to your doctor about"
        description={
          serious > 0
            ? `${serious} of these ${serious === 1 ? "is" : "are"} serious. Don't stop any medicine on your own, but call your doctor soon.`
            : "None of these are urgent, but bring them up at your next visit."
        }
      />

      <Accordion.Root type="multiple" className="space-y-3">
        {sorted.map((alert) => (
          <Card as="article" key={alert.id} className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={SEVERITY_TONE[alert.severity]}>{SEVERITY_LABEL[alert.severity]}</Badge>
              <span className="text-sm text-ink-muted">{CATEGORY_LABEL[alert.category]}</span>
            </div>

            <h3 className="mt-4 text-[22px] leading-snug font-medium tracking-[-0.01em] text-ink">{alert.title}</h3>

            {alert.involvedItems.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {alert.involvedItems.map((item) => (
                  <Chip key={item}>{item}</Chip>
                ))}
              </div>
            ) : null}

            <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink-soft">{alert.patientExplanation}</p>

            <div className="mt-6 rounded-field bg-cream p-5">
              <p className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">Ask your doctor</p>
              <p className="mt-2 text-[17px] leading-snug text-ink">&ldquo;{alert.doctorQuestion}&rdquo;</p>
            </div>

            <Accordion.Item value={alert.id} className="mt-5">
              <Accordion.Header>
                <Accordion.Trigger className="group flex items-center gap-1.5 text-[15px] text-ink underline underline-offset-2">
                  Why we flagged this
                  <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="accordion-content">
                <div className="mt-4 space-y-3 border-l-2 border-line pl-4 text-[15px] leading-relaxed text-ink-soft">
                  <p>{alert.mechanism}</p>
                  {alert.fdaExcerpt ? <p className="text-ink">&ldquo;{alert.fdaExcerpt}&rdquo;</p> : null}
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
                    <span>Source: {EVIDENCE_LABEL[alert.evidenceSource]}</span>
                    {alert.fdaVerified ? <span>· Matches the official drug label</span> : null}
                    {alert.sourceUrl ? (
                      <a
                        href={alert.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-ink underline underline-offset-2"
                      >
                        Open source <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : null}
                  </p>
                </div>
              </Accordion.Content>
            </Accordion.Item>
          </Card>
        ))}
      </Accordion.Root>
    </div>
  );
}

export default SafetyAuditTab;
