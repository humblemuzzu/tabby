import { useState } from "react";
import { Check, CloudSun, Lock, Moon, Sun, Sunrise, type LucideIcon } from "lucide-react";
import type { DecodedMedication, LanguageCode, TabbyAnalysisResult } from "@tabby/shared";
import { Button, Card, MEAL_LABEL, SectionHeading, cx, formatSalt } from "./ui";
import { DoctorQuestionsCard } from "./DoctorQuestionsCard";

interface PillScheduleVoiceTabProps {
  result: TabbyAnalysisResult;
  language: LanguageCode;
  elderMode: boolean;
}

type SlotKey = "earlyMorningEmpty" | "morningAfterFood" | "afternoon" | "night";

const SLOTS: { key: SlotKey; icon: LucideIcon; time: string; title: string; hint: string }[] = [
  { key: "earlyMorningEmpty", icon: Sunrise, time: "6:30 AM", title: "Early morning", hint: "Empty stomach, before tea" },
  { key: "morningAfterFood", icon: Sun, time: "9:00 AM", title: "Morning", hint: "After breakfast" },
  { key: "afternoon", icon: CloudSun, time: "2:00 PM", title: "Afternoon", hint: "After lunch" },
  { key: "night", icon: Moon, time: "9:30 PM", title: "Night", hint: "After dinner" },
];

function doseLabel(qty: number, dosageForm: string): string {
  const form = dosageForm.toLowerCase();
  if (form.includes("cap")) return `${qty} capsule${qty === 1 ? "" : "s"}`;
  if (form.includes("syrup") || form.includes("ml")) return `${qty} dose${qty === 1 ? "" : "s"}`;
  return `${qty} tablet${qty === 1 ? "" : "s"}`;
}

function saltLine(med: DecodedMedication): string {
  return med.salts.length ? med.salts.map(formatSalt).join(" + ") : med.therapeuticClass;
}

export function PillScheduleVoiceTab({ result, language, elderMode }: PillScheduleVoiceTabProps) {
  const [copied, setCopied] = useState(false);
  const summary = result.summaries[language] ?? result.summaries.en ?? Object.values(result.summaries)[0];

  const lockedMeds = result.medications.filter((m) => m.needsPharmacistVerification);
  const activeMeds = result.medications.filter((m) => !m.needsPharmacistVerification);
  const sosMeds = activeMeds.filter((m) => m.scheduleSlots.sos);

  const handleCopyWhatsApp = async () => {
    const text = summary?.whatsappShareText ?? "";
    if (!text) return;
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
    window.setTimeout(() => setCopied(false), 2600);
  };

  return (
    <div className="space-y-8">
      <SectionHeading
        title="Your day, pill by pill"
        description="Timed around meals, and spaced so medicines don't block each other."
        action={
          <div className="no-print flex flex-wrap gap-2">
            {summary?.whatsappShareText ? (
              <Button variant="secondary" onClick={() => void handleCopyWhatsApp()}>
                {copied ? (
                  <>
                    <Check className="h-4 w-4" /> Copied for WhatsApp
                  </>
                ) : (
                  "Copy for WhatsApp"
                )}
              </Button>
            ) : null}
            {result.medications.length > 0 ? <Button onClick={() => window.print()}>Print for the fridge</Button> : null}
          </div>
        }
      />

      {result.medications.length === 0 ? (
        <Card className="px-8 py-14 text-center">
          <h3 className="text-2xl font-medium text-ink">No prescription in this check</h3>
          <p className="mx-auto mt-2 max-w-md text-base text-ink-soft">
            Your summary and questions for the doctor are still below.
          </p>
        </Card>
      ) : (
        <section className="space-y-3">
          <p className="hidden text-2xl font-medium print:block">{result.caseLabel ?? "Daily medicines"}</p>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {SLOTS.map((slot) => {
              const meds = activeMeds.filter((m) => m.scheduleSlots[slot.key] > 0);
              return (
                <div key={slot.key} className="tile-surface flex flex-col rounded-tile p-5">
                  <div className="flex items-start justify-between px-1 pt-1">
                    <div>
                      <p className="text-sm text-ink-muted tabular-nums">{slot.time}</p>
                      <h3 className="mt-1 text-[22px] leading-tight font-medium tracking-[-0.01em] text-ink">{slot.title}</h3>
                      <p className="mt-0.5 text-sm text-ink-soft">{slot.hint}</p>
                    </div>
                    <slot.icon className="h-6 w-6 text-mustard" strokeWidth={1.75} />
                  </div>

                  <div className="mt-5 flex flex-1 flex-col gap-2">
                    {meds.length === 0 ? (
                      <p className="flex flex-1 items-center justify-center rounded-field border border-dashed border-ink/15 px-4 py-8 text-center text-sm text-ink-muted">
                        Nothing at this time
                      </p>
                    ) : (
                      meds.map((med) => (
                        <div key={med.id} className="rounded-field bg-paper p-4 shadow-soft">
                          <div className="flex items-start justify-between gap-3">
                            <p className={cx("font-medium text-ink", elderMode ? "text-xl" : "text-[17px]")}>{med.brandName}</p>
                            <span className="shrink-0 rounded-full bg-ink px-2.5 py-0.5 text-xs text-paper tabular-nums">
                              {doseLabel(med.scheduleSlots[slot.key], med.dosageForm)}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-ink-muted">{saltLine(med)}</p>
                          <p className="mt-2 text-sm text-ink-soft">
                            {MEAL_LABEL[med.mealRelation]}
                            {med.durationDays ? ` · ${med.durationDays} days` : ""}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {sosMeds.length > 0 ? (
            <Card className="p-6">
              <h3 className="text-lg font-medium text-ink">Only when needed</h3>
              <ul className="mt-3 space-y-3">
                {sosMeds.map((med) => (
                  <li key={med.id} className="text-[15px]">
                    <span className="font-medium text-ink">{med.brandName}</span>
                    <span className="text-ink-muted"> · {saltLine(med)}</span>
                    <p className="mt-0.5 text-ink-soft">{med.timingRule}</p>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {lockedMeds.length > 0 ? (
            <div className="rounded-card bg-danger-soft p-6 text-danger sm:p-8">
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                <h3 className="text-lg font-medium">Left out until a pharmacist confirms</h3>
              </div>
              <p className="mt-2 max-w-2xl text-[15px]">
                We couldn&apos;t read these clearly enough to be safe. Don&apos;t take them until your pharmacist or
                doctor confirms the exact name and strength.
              </p>
              <ul className="mt-4 space-y-2">
                {lockedMeds.map((med) => (
                  <li key={med.id} className="rounded-field bg-paper p-4 text-ink">
                    <p className="font-medium">{med.brandName}</p>
                    <p className="mt-0.5 text-sm text-ink-muted italic">Doctor wrote: &ldquo;{med.rawText}&rdquo;</p>
                    {med.ambiguityNote ? <p className="mt-1 text-sm text-danger">{med.ambiguityNote}</p> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="hidden text-xs text-ink-muted print:block">
            Made with Tabby. Never stop or change a medicine without asking your doctor.
          </p>
        </section>
      )}

      {summary ? (
        <div className="no-print grid grid-cols-1 gap-3 lg:grid-cols-12">
          {summary.bulletHighlights.length > 0 ? (
            <Card className="p-6 sm:p-8 lg:col-span-5">
              <h3 className="text-xl font-medium text-ink">In short</h3>
              <ul className="mt-4 space-y-4">
                {summary.bulletHighlights.map((line, idx) => (
                  <li key={idx} className="flex gap-3 text-[15px] leading-relaxed text-ink-soft">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-mustard" />
                    {line}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          <div className={summary.bulletHighlights.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}>
            <DoctorQuestionsCard questions={summary.doctorQuestions} language={language} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
