import * as Accordion from "@radix-ui/react-accordion";
import { ChevronDown, ExternalLink, ShieldCheck } from "lucide-react";
import type { LanguageCode, SafetyAlert } from "@tabby/shared";
import { Badge, CATEGORY_LABEL, Card, Chip, EVIDENCE_LABEL, SEVERITY_RANK, SEVERITY_TONE, SectionHeading } from "./ui";
import { SEVERITY_LABELS } from "../lib/i18n";

export interface SafetyAuditTabProps {
  alerts: SafetyAlert[];
  emergencyBanner: string | null;
  language?: LanguageCode;
}

const SAFETY_COPY: Record<
  LanguageCode,
  { emptyTitle: string; emptyDesc: string; title: string; seriousDesc: (n: number) => string; mildDesc: string }
> = {
  en: {
    emptyTitle: "No clashes found",
    emptyDesc: "We didn't find medicines that clash with each other or with your blood report. Keep taking them as prescribed.",
    title: "Things to talk to your doctor about",
    seriousDesc: (n) => `${n} of these ${n === 1 ? "is" : "are"} serious. Don't stop any medicine on your own, but call your doctor soon.`,
    mildDesc: "None of these are urgent, but bring them up at your next visit.",
  },
  hi: {
    emptyTitle: "कोई दवा टकराव नहीं मिला",
    emptyDesc: "आपकी दवाइयों के बीच या ब्लड रिपोर्ट से कोई गंभीर टकराव नहीं मिला। डॉक्टर की सलाह अनुसार दवा जारी रखें।",
    title: "अपने डॉक्टर से इन बातों पर चर्चा करें",
    seriousDesc: (n) => `इनमें से ${n} गंभीर हैं। अपने आप कोई दवाई बंद न करें, लेकिन जल्द ही अपने डॉक्टर से बात करें।`,
    mildDesc: "इनमें से कोई भी तुरंत खतरनाक नहीं है, लेकिन अगली मुलाकात में डॉक्टर से ज़रूर पूछें।",
  },
  gu: {
    emptyTitle: "કોઈ દવાઓ વચ્ચે ટકરાવ મળ્યો નથી",
    emptyDesc: "તમારી દવાઓ વચ્ચે કે બ્લડ રિપોર્ટ સાથે કોઈ ગંભીર ટકરાવ મળ્યો નથી. ડોક્ટરની સલાહ મુજબ દવા ચાલુ રાખો.",
    title: "તમારા ડોક્ટર સાથે આ બાબતોની ચર્ચા કરો",
    seriousDesc: (n) => `આમાંથી ${n} ગંભીર છે. જાતે કોઈ દવા બંધ ન કરશો, પણ વહેલી તકે તમારા ડોક્ટરને વાત કરો.`,
    mildDesc: "આમાંથી કંઈ તાત્કાલિક જોખમી નથી, પણ આગલી મુલાકાતમાં ડોક્ટરને ચોક્કસ પૂછો.",
  },
};

export function SafetyAuditTab({ alerts, language = "en" }: SafetyAuditTabProps) {
  const sorted = [...alerts].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  const serious = alerts.filter((a) => a.severity === "MAJOR").length;
  const copy = SAFETY_COPY[language] ?? SAFETY_COPY.en;
  const sevLabels = SEVERITY_LABELS[language] ?? SEVERITY_LABELS.en;

  if (sorted.length === 0) {
    return (
      <Card className="flex flex-col items-center px-8 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-good-soft text-good">
          <ShieldCheck className="h-7 w-7" />
        </span>
        <h2 className="mt-5 text-[28px] font-medium tracking-[-0.02em] text-ink">{copy.emptyTitle}</h2>
        <p className="mt-2 max-w-md text-base text-ink-soft">{copy.emptyDesc}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title={copy.title}
        description={serious > 0 ? copy.seriousDesc(serious) : copy.mildDesc}
      />

      <Accordion.Root type="multiple" className="space-y-3">
        {sorted.map((alert) => (
          <Card as="article" key={alert.id} className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={SEVERITY_TONE[alert.severity]}>{sevLabels[alert.severity]}</Badge>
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
