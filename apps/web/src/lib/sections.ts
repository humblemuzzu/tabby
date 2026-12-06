import type { LanguageCode, TabbyAnalysisResult } from "@tabby/shared";
import { TAB_LABELS } from "./i18n";

export type WorkspaceTab = "safety" | "rx" | "lab" | "savings" | "schedule";

export function workspaceTabs(
  result: TabbyAnalysisResult,
  language: LanguageCode = "en"
): { value: WorkspaceTab; label: string; count?: number }[] {
  const t = TAB_LABELS[language] ?? TAB_LABELS.en;
  return [
    { value: "safety", label: t.safety, count: result.safetyAlerts.length },
    { value: "rx", label: t.rx, count: result.medications.length },
    { value: "lab", label: t.lab, count: result.biomarkers.length },
    { value: "savings", label: t.savings },
    { value: "schedule", label: t.schedule },
  ];
}
