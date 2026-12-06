import type { TabbyAnalysisResult } from "@tabby/shared";

export type WorkspaceTab = "safety" | "rx" | "lab" | "savings" | "schedule";

export function workspaceTabs(result: TabbyAnalysisResult): { value: WorkspaceTab; label: string; count?: number }[] {
  return [
    { value: "safety", label: "Issues", count: result.safetyAlerts.length },
    { value: "rx", label: "Medicines", count: result.medications.length },
    { value: "lab", label: "Blood report", count: result.biomarkers.length },
    { value: "savings", label: "Save money" },
    { value: "schedule", label: "Daily schedule" },
  ];
}
