import { useCallback, useEffect, useRef, useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import {
  Activity,
  AlertCircle,
  CalendarClock,
  FileText,
  IndianRupee,
  Lock,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  DEMO_CASE_META,
  DEMO_CASES,
  type DbStatsResponse,
  type LanguageCode,
  type MatraAnalysisResult,
  type PatientContext,
} from "@matra/shared";
import {
  analyzeDocuments,
  fetchDbStats,
  fetchDemoCase,
} from "./lib/api";
import { Header } from "./components/Header";
import { SplitUpload } from "./components/SplitUpload";
import { LiveMedicineSearch } from "./components/LiveMedicineSearch";
import { ExecutiveStrip } from "./components/ExecutiveStrip";
import { SafetyAuditTab } from "./components/SafetyAuditTab";
import { RxDecoderTab } from "./components/RxDecoderTab";
import { BiomarkerXRayTab } from "./components/BiomarkerXRayTab";
import { JanAushadhiTab } from "./components/JanAushadhiTab";
import { PillScheduleVoiceTab } from "./components/PillScheduleVoiceTab";

type WorkspaceTab = "safety" | "rx" | "lab" | "savings" | "schedule";

const ANALYSIS_STAGES = [
  "Enhancing handwriting contrast...",
  "Decoding Rx & parsing PDF (OCRia-1.5)...",
  "Querying 253,973 Indian drugs & 137k DDInter pairs...",
  "Verifying OpenFDA labels & generating Hindi/Gujarati brief...",
];

const INITIAL_CONTEXT: PatientContext = {
  sex: "male",
  ageBracket: "41-60",
  pregnantOrBreastfeeding: false,
  allergies: [],
  language: "en",
};

function pickDefaultTab(data: MatraAnalysisResult): WorkspaceTab {
  if (data.safetyAlerts.length > 0) {
    return "safety";
  }
  if (data.medications.length === 0 && data.biomarkers.length > 0) {
    return "lab";
  }
  return "schedule";
}

export function App() {
  const [stats, setStats] = useState<DbStatsResponse | null>(null);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [elderMode, setElderMode] = useState(false);
  const [context, setContext] = useState<PatientContext>(INITIAL_CONTEXT);
  const [result, setResult] = useState<MatraAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeStage, setActiveStage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("safety");

  const stageTimerRef = useRef<number | null>(null);

  const clearStageTimer = useCallback(() => {
    if (stageTimerRef.current !== null) {
      window.clearInterval(stageTimerRef.current);
      stageTimerRef.current = null;
    }
  }, []);

  // Load live Indian clinical DB stats on mount
  useEffect(() => {
    let mounted = true;
    fetchDbStats()
      .then((data) => {
        if (mounted) setStats(data);
      })
      .catch(() => {
        // Non-fatal: UI still loads cleanly while backend boots
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Reflect Elder Mode cleanly at root document level
  useEffect(() => {
    document.documentElement.classList.toggle("elder-mode", elderMode);
    return () => {
      document.documentElement.classList.remove("elder-mode");
    };
  }, [elderMode]);

  // Cleanup stage animation interval on unmount
  useEffect(() => {
    return () => {
      clearStageTimer();
    };
  }, [clearStageTimer]);

  const handleLanguageChange = useCallback((nextLang: LanguageCode) => {
    setLanguage(nextLang);
    setContext((prev) => ({ ...prev, language: nextLang }));
  }, []);

  const handleContextChange = useCallback((nextCtx: PatientContext) => {
    setContext(nextCtx);
    if (nextCtx.language !== language) {
      setLanguage(nextCtx.language);
    }
  }, [language]);

  const handleToggleElderMode = useCallback(() => {
    setElderMode((prev) => !prev);
  }, []);

  const handleWipeSession = useCallback(() => {
    clearStageTimer();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setResult(null);
    setError(null);
    setIsAnalyzing(false);
    setActiveStage("");
    setActiveTab("safety");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [clearStageTimer]);

  const handleLoadDemo = useCallback(
    async (id: string) => {
      setError(null);
      setIsAnalyzing(true);
      setActiveStage("Loading clinical showcase case...");

      const meta = DEMO_CASE_META.find((item) => item.id === id);
      if (meta) {
        setLanguage(meta.defaultLanguage);
        setContext((prev) => ({ ...prev, language: meta.defaultLanguage }));
      }

      try {
        const data = await fetchDemoCase(id);
        setResult(data);
        setActiveTab(pickDefaultTab(data));
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        const localFallback = DEMO_CASES[id];
        if (localFallback) {
          setResult(localFallback);
          setActiveTab(pickDefaultTab(localFallback));
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load demo clinical case."
          );
        }
      } finally {
        setIsAnalyzing(false);
        setActiveStage("");
      }
    },
    []
  );

  const handleAnalyze = useCallback(
    async (payload: {
      rxImageBase64?: string;
      rxMimeType?: string;
      labFileBase64?: string;
      labMimeType?: string;
      patientContext?: PatientContext;
    }) => {
      setError(null);
      setIsAnalyzing(true);

      let stageIndex = 0;
      setActiveStage(ANALYSIS_STAGES[0]);
      clearStageTimer();
      stageTimerRef.current = window.setInterval(() => {
        stageIndex = Math.min(stageIndex + 1, ANALYSIS_STAGES.length - 1);
        setActiveStage(ANALYSIS_STAGES[stageIndex]);
      }, 2200);

      try {
        const data = await analyzeDocuments({
          rxImageBase64: payload.rxImageBase64,
          rxMimeType: payload.rxMimeType,
          labFileBase64: payload.labFileBase64,
          labMimeType: payload.labMimeType,
          patientContext: payload.patientContext ?? context,
        });
        setResult(data);
        setActiveTab(pickDefaultTab(data));
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to analyze uploaded documents. Please check your connection or try a demo case."
        );
      } finally {
        clearStageTimer();
        setIsAnalyzing(false);
        setActiveStage("");
      }
    },
    [context, clearStageTimer]
  );

  const majorAlertCount =
    result?.safetyAlerts.filter((a) => a.severity === "MAJOR").length ?? 0;

  return (
    <div
      className={`min-h-screen bg-[#F7F9FA] text-slate-900 antialiased ${
        elderMode ? "text-[17px] leading-relaxed" : "text-[15px] leading-normal"
      }`}
    >
      {/* Top Clinical Navigation Bar */}
      <Header
        language={language}
        onLanguageChange={handleLanguageChange}
        elderMode={elderMode}
        onToggleElderMode={handleToggleElderMode}
        hasResult={Boolean(result)}
        onWipeSession={handleWipeSession}
        stats={stats}
      />

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Global Error Banner */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900 print:hidden"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="font-bold text-red-950">Analysis Interrupted</p>
                <p className="mt-0.5 text-red-800">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="rounded-lg p-1 text-red-700 transition-colors hover:bg-red-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {!result ? (
          /* Landing State: Dual Upload Workspace + Live Indian Drug Search */
          <div className="space-y-8">
            <SplitUpload
              context={context}
              onContextChange={handleContextChange}
              onAnalyze={handleAnalyze}
              onLoadDemo={handleLoadDemo}
              isAnalyzing={isAnalyzing}
              activeStage={activeStage}
              stats={stats}
            />

            <LiveMedicineSearch />
          </div>
        ) : (
          /* Active Analysis State: Executive Summary Strip + 5 Clinical Radix Tabs */
          <div className="space-y-6">
            <div className="print:hidden">
              <ExecutiveStrip result={result} />
            </div>

            <Tabs.Root
              value={activeTab}
              onValueChange={(val) => setActiveTab(val as WorkspaceTab)}
              className="space-y-5"
            >
              <Tabs.List
                aria-label="Clinical analysis sections"
                className="flex w-full gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs print:hidden"
              >
                <Tabs.Trigger
                  value="safety"
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-950 data-[state=active]:bg-teal-700 data-[state=active]:text-white data-[state=active]:shadow-xs"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>Safety Audit</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                      majorAlertCount > 0
                        ? "bg-red-100 text-red-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {result.safetyAlerts.length}
                  </span>
                </Tabs.Trigger>

                <Tabs.Trigger
                  value="rx"
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-950 data-[state=active]:bg-teal-700 data-[state=active]:text-white data-[state=active]:shadow-xs"
                >
                  <FileText className="h-4 w-4" />
                  <span>Rx Decoder</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 tabular-nums">
                    {result.medications.length}
                  </span>
                </Tabs.Trigger>

                <Tabs.Trigger
                  value="lab"
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-950 data-[state=active]:bg-teal-700 data-[state=active]:text-white data-[state=active]:shadow-xs"
                >
                  <Activity className="h-4 w-4" />
                  <span>Biomarker X-Ray</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 tabular-nums">
                    {result.biomarkers.length}
                  </span>
                </Tabs.Trigger>

                <Tabs.Trigger
                  value="savings"
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-950 data-[state=active]:bg-teal-700 data-[state=active]:text-white data-[state=active]:shadow-xs"
                >
                  <IndianRupee className="h-4 w-4" />
                  <span>Jan Aushadhi</span>
                  {result.savings.averageSavingsPercent > 0 ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 tabular-nums">
                      -{result.savings.averageSavingsPercent}%
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
                      0
                    </span>
                  )}
                </Tabs.Trigger>

                <Tabs.Trigger
                  value="schedule"
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-950 data-[state=active]:bg-teal-700 data-[state=active]:text-white data-[state=active]:shadow-xs"
                >
                  <CalendarClock className="h-4 w-4" />
                  <span>Pill Schedule &amp; Voice</span>
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                    EN·HI·GU
                  </span>
                </Tabs.Trigger>
              </Tabs.List>

              <Tabs.Content value="safety" className="focus:outline-none">
                <SafetyAuditTab
                  alerts={result.safetyAlerts}
                  emergencyBanner={result.emergencyTriageBanner}
                />
              </Tabs.Content>

              <Tabs.Content value="rx" className="focus:outline-none">
                <RxDecoderTab medications={result.medications} />
              </Tabs.Content>

              <Tabs.Content value="lab" className="focus:outline-none">
                <BiomarkerXRayTab
                  biomarkers={result.biomarkers}
                  patterns={result.crossMarkerPatterns}
                />
              </Tabs.Content>

              <Tabs.Content value="savings" className="focus:outline-none">
                <JanAushadhiTab
                  savings={result.savings}
                  medications={result.medications}
                  language={language}
                />
              </Tabs.Content>

              <Tabs.Content value="schedule" className="focus:outline-none">
                <PillScheduleVoiceTab
                  result={result}
                  language={language}
                  onLanguageChange={handleLanguageChange}
                  elderMode={elderMode}
                />
              </Tabs.Content>
            </Tabs.Root>
          </div>
        )}
      </main>

      {/* Non-Diagnostic CDSCO / DPDP Clinical Disclaimer Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white print:hidden">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-3xl space-y-1.5 text-xs leading-relaxed text-slate-500">
              <p className="font-semibold text-slate-700">
                Clinical Safety &amp; Non-Diagnostic Notice (CDSCO / Indian Medical Practice Alignment)
              </p>
              <p>
                Matra is an educational prescription comprehension, medication safety check, and generic cost transparency aid. It is not a CDSCO-registered diagnostic medical device and does not replace your licensed physician or registered pharmacist. Never stop, start, or alter any prescribed medicine dose without confirming with your doctor.
              </p>
            </div>

            <div className="shrink-0 rounded-xl border border-slate-200 bg-[#F7F9FA] px-3.5 py-2.5 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <Lock className="h-3.5 w-3.5 text-teal-700" />
                DPDP-Aligned Zero-Retention Session
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Documents stay in transient session memory only — wipe anytime in 1 click.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
            <span>
              Evidence Sources: PMBJP Jan Aushadhi • Indian Drug Database • DDInter • OpenFDA • RxNorm • ICMR / NABL
            </span>
            <span>Matra — Patient-First Clinical Clarity for Bharat</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
