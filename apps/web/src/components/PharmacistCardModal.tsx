import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, X } from "lucide-react";
import type { GenericSavingsSummary, LanguageCode } from "@tabby/shared";
import { Button, Eyebrow, cx, formatInr } from "./ui";

interface PharmacistCardModalProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  savings: GenericSavingsSummary;
  language: LanguageCode;
}

const REQUESTS: { code: LanguageCode; label: string; text: string; romanized?: string }[] = [
  {
    code: "en",
    label: "English",
    text: "Please give me WHO-GMP certified Jan Aushadhi / generic medicines with the exact salt and strength listed below.",
  },
  {
    code: "hi",
    label: "हिन्दी",
    text: "कृपया मुझे इसी exact chemical salt और strength की WHO-GMP प्रमाणित Jan Aushadhi / जेनेरिक दवाई दीजिए।",
    romanized: "Kripya mujhe isi exact chemical salt aur strength ki WHO-GMP certified Jan Aushadhi / generic dawai dijiye.",
  },
  {
    code: "gu",
    label: "ગુજરાતી",
    text: "કૃપા કરીને મને આ જ કેમિકલ સોલ્ટ અને સ્ટ્રેન્થની WHO-GMP પ્રમાણિત Jan Aushadhi / જેનેરિક દવા આપો.",
  },
];

export function PharmacistCardModal({ open, onOpenChange, savings, language }: PharmacistCardModalProps) {
  const [copied, setCopied] = useState(false);

  const eligibleItems = savings.items.filter((item) => !item.narrowTherapeuticIndexNote);
  const keepItems = savings.items.filter((item) => Boolean(item.narrowTherapeuticIndexNote));
  const ordered = [...REQUESTS].sort((a, b) => Number(b.code === language) - Number(a.code === language));

  const buildCopyText = () => {
    const lines = [
      "JAN AUSHADHI REQUEST (from Tabby)",
      REQUESTS[1].romanized ?? "",
      "",
      "Generic salts:",
      ...eligibleItems.map(
        (item, idx) =>
          `${idx + 1}. ${item.exactSaltLabel}${item.janAushadhiDrugCode ? ` [code ${item.janAushadhiDrugCode}]` : ""} (prescribed as ${item.prescribedBrand}, about ${formatInr(item.janAushadhiMrpInr)} per ${item.packSize})`
      ),
    ];
    if (keepItems.length > 0) {
      lines.push("", "Keep the same brand (do not substitute):");
      keepItems.forEach((item) => lines.push(`- ${item.prescribedBrand} (${item.exactSaltLabel})`));
    }
    return lines.join("\n");
  };

  const handleCopy = async () => {
    const text = buildCopyText();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="drawer-overlay fixed inset-0 z-50 bg-ink/45 print:hidden" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[94vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-card bg-paper shadow-lift focus:outline-none print:static print:max-h-none print:w-full print:max-w-none print:translate-x-0 print:translate-y-0 print:shadow-none">
          <div className="p-7 sm:p-9">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Eyebrow>Show this at the counter</Eyebrow>
                <Dialog.Title className="mt-3 text-[30px] leading-tight font-medium tracking-[-0.02em] text-ink">
                  Pharmacist card
                </Dialog.Title>
                <Dialog.Description className="mt-2 text-[15px] text-ink-soft">
                  Works at any Jan Aushadhi Kendra or chemist. The salt is the active ingredient inside each medicine.
                </Dialog.Description>
              </div>
              <Dialog.Close aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-mist print:hidden">
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>

            <div className="mt-7 space-y-2">
              {ordered.map((req) => (
                <div
                  key={req.code}
                  className={cx("rounded-field p-4", req.code === language ? "bg-cream ring-2 ring-ink" : "bg-cream")}
                >
                  <p className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">{req.label}</p>
                  <p className="mt-1.5 text-[16px] leading-snug text-ink">&ldquo;{req.text}&rdquo;</p>
                  {req.romanized ? <p className="mt-1 text-sm text-ink-muted">{req.romanized}</p> : null}
                </div>
              ))}
            </div>

            <p className="mt-8 text-lg text-ink">Ask for these salts</p>
            {eligibleItems.length === 0 ? (
              <p className="mt-3 text-[15px] text-ink-soft">No generic swaps for this prescription.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line rounded-field ring-1 ring-line">
                {eligibleItems.map((item) => (
                  <li key={item.medicationId} className="flex items-center justify-between gap-4 p-4">
                    <div className="flex items-start gap-3">
                      <span aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 rounded-md border-2 border-ink" />
                      <div>
                        <p className="text-[17px] font-medium text-ink">{item.exactSaltLabel}</p>
                        <p className="mt-0.5 text-sm text-ink-muted">
                          Instead of {item.prescribedBrand}
                          {item.janAushadhiDrugCode ? ` · code ${item.janAushadhiDrugCode}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="text-lg font-medium text-leaf">{formatInr(item.janAushadhiMrpInr)}</p>
                      <p className="text-xs text-ink-muted">per {item.packSize}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {keepItems.length > 0 ? (
              <div className="mt-6 rounded-field bg-caution-soft p-5 text-caution">
                <p className="text-[17px] font-medium">Don&apos;t swap these</p>
                <p className="mt-1 text-sm">Precision-dose medicines. Give the same brand unless the doctor says otherwise.</p>
                <ul className="mt-3 space-y-1.5 text-[15px]">
                  {keepItems.map((item) => (
                    <li key={item.medicationId}>
                      {item.prescribedBrand} · {item.exactSaltLabel}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <p className="mt-6 text-sm text-ink-muted">
              Prices are indicative. The pharmacist should confirm the final medicine and dose.
            </p>
          </div>

          <div className="sticky bottom-0 flex flex-wrap justify-end gap-3 border-t border-line bg-paper px-7 py-4 sm:px-9 print:hidden">
            <Button variant="secondary" onClick={() => void handleCopy()}>
              {copied ? (
                <>
                  <Check className="h-4 w-4" /> Copied
                </>
              ) : (
                "Copy list"
              )}
            </Button>
            <Button onClick={() => window.print()}>Print card</Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
