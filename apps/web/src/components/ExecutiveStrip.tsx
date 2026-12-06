import type { LanguageCode, TabbyAnalysisResult } from "@tabby/shared";
import type { WorkspaceTab } from "../lib/sections";
import { BIOMARKER_LABEL, Button, Card, SEVERITY_RANK, formatInr } from "./ui";
import { VoicePlayer } from "./VoicePlayer";
import { AlertTriangle } from "lucide-react";

export interface ExecutiveStripProps {
  result: TabbyAnalysisResult;
  language: LanguageCode;
  onLanguageChange: (l: LanguageCode) => void;
  onJump: (tab: WorkspaceTab) => void;
}

export function ExecutiveStrip({ result, language, onLanguageChange, onJump }: ExecutiveStripProps) {
  const serious = result.safetyAlerts.filter((a) => a.severity === "MAJOR");
  const topAlert = [...result.safetyAlerts].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity])[0];
  const abnormalLabs = result.biomarkers.filter((b) => b.status !== "OPTIMAL");
  const unreadable = result.medications.filter((m) => m.needsPharmacistVerification).length;
  const summary = result.summaries[language] ?? result.summaries.en ?? Object.values(result.summaries)[0];
  const hasSavings = result.savings.totalMonthlySavingsInr > 0;

  const headlineCount = result.safetyAlerts.length > 0 ? serious.length || result.safetyAlerts.length : abnormalLabs.length;
  const headlineLabel =
    result.safetyAlerts.length > 0
      ? serious.length > 0
        ? serious.length === 1
          ? "serious issue"
          : "serious issues"
        : result.safetyAlerts.length === 1
          ? "thing to check"
          : "things to check"
      : abnormalLabs.length === 1
        ? "result outside normal"
        : "results outside normal";

  return (
    <div className="space-y-3">
      {result.emergencyTriageBanner ? (
        <div role="alert" className="flex items-start gap-4 rounded-card bg-danger px-6 py-5 text-paper">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" />
          <div>
            <p className="text-lg font-medium">Talk to your doctor before taking these</p>
            <p className="mt-1 text-[15px] text-paper/90">{result.emergencyTriageBanner}</p>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card className="flex flex-col px-8 pt-7 pb-8">
          <p className="text-lg text-rust">Safety check</p>
          <p className="mt-5 text-[22px] leading-none text-ink">{result.caseLabel?.split(" — ")[0] ?? "Your results"}</p>
          <p className="mt-1 text-[96px] leading-[0.95] font-medium tracking-[-0.04em] text-ink tabular-nums">
            {headlineCount}
          </p>
          <p className="mt-2 text-[34px] leading-tight tracking-[-0.01em] text-ink">{headlineLabel}</p>

          <div className="mt-7 border-t border-line pt-6">
            <p className="text-sm font-medium tracking-[0.04em] text-ink uppercase">First thing to do</p>
            {topAlert ? (
              <>
                <p className="mt-3 text-[15px] leading-snug text-ink">{topAlert.doctorQuestion}</p>
                <button
                  type="button"
                  onClick={() => onJump("safety")}
                  className="mt-4 text-[15px] text-ink-muted underline underline-offset-2 hover:text-ink"
                >
                  See all {result.safetyAlerts.length} issues
                </button>
              </>
            ) : abnormalLabs[0] ? (
              <>
                <p className="mt-3 text-[15px] leading-snug text-ink">
                  {abnormalLabs[0].name} is {BIOMARKER_LABEL[abnormalLabs[0].status].toLowerCase()} ({abnormalLabs[0].value}{" "}
                  {abnormalLabs[0].unit}). {abnormalLabs[0].plainEnglishMeaning}
                </p>
                <button
                  type="button"
                  onClick={() => onJump("lab")}
                  className="mt-4 text-[15px] text-ink-muted underline underline-offset-2 hover:text-ink"
                >
                  See your blood report
                </button>
              </>
            ) : (
              <p className="mt-3 text-[15px] text-ink">Nothing urgent. Keep taking your medicines as prescribed.</p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-line pt-5 text-[15px] text-ink-soft">
            <span>{result.medications.length} medicines read</span>
            {unreadable > 0 ? <span className="text-danger">{unreadable} unclear</span> : <span>All clear to read</span>}
          </div>
        </Card>

        <div className="sunset-gradient flex items-center rounded-card p-6 sm:p-10">
          {summary ? (
            <VoicePlayer summary={summary} language={language} onLanguageChange={onLanguageChange} />
          ) : null}
        </div>

        <Card surface="beige" className="flex flex-col px-8 pt-7 pb-8">
          {hasSavings ? (
            <>
              <p className="text-lg text-leaf">Jan Aushadhi savings</p>
              <p className="mt-5 text-[22px] leading-none text-ink">You could save</p>
              <p className="mt-2 text-[72px] leading-[0.95] font-medium tracking-[-0.04em] text-ink tabular-nums">
                {formatInr(result.savings.totalMonthlySavingsInr)}
              </p>
              <p className="mt-2 text-[34px] leading-tight tracking-[-0.01em] text-ink">every month</p>
              <div className="mt-7 border-t border-ink/10 pt-6">
                <p className="text-[15px] text-ink">
                  {formatInr(result.savings.totalMonthlyBrandedInr)} branded, or{" "}
                  {formatInr(result.savings.totalMonthlyGenericInr)} for the same medicine from a government store.
                  {result.savings.projectedAnnualSavingsInr > result.savings.totalMonthlySavingsInr * 2
                    ? ` That adds up to ${formatInr(result.savings.projectedAnnualSavingsInr)} a year.`
                    : ` About ${result.savings.averageSavingsPercent}% cheaper.`}
                </p>
              </div>
              <div className="mt-auto pt-8">
                <Button className="w-full" onClick={() => onJump("savings")}>
                  See cheaper options
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-lg text-navy">Blood report</p>
              <p className="mt-5 text-[22px] leading-none text-ink">Tests read</p>
              <p className="mt-2 text-[96px] leading-[0.95] font-medium tracking-[-0.04em] text-ink tabular-nums">
                {result.biomarkers.length}
              </p>
              <p className="mt-2 text-[34px] leading-tight tracking-[-0.01em] text-ink">{abnormalLabs.length} need attention</p>
              <div className="mt-auto pt-8">
                <Button className="w-full" onClick={() => onJump("lab")}>
                  See your results
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

export default ExecutiveStrip;
