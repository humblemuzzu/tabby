import { useCallback, useEffect, useRef, useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { AlertCircle, ChevronRight, X } from "lucide-react";
import {
  DEMO_CASE_META,
  DEMO_CASES,
  type DbStatsResponse,
  type LanguageCode,
  type TabbyAnalysisResult,
  type PatientContext,
} from "@tabby/shared";
import { analyzeDocuments, fetchDbStats, fetchDemoCase } from "./lib/api";
import { Header } from "./components/Header";
import { HomeView, type UploadMode } from "./components/HomeView";
import { SplitUpload } from "./components/SplitUpload";
import { ExecutiveStrip } from "./components/ExecutiveStrip";
import { SafetyAuditTab } from "./components/SafetyAuditTab";
import { RxDecoderTab } from "./components/RxDecoderTab";
import { BiomarkerXRayTab } from "./components/BiomarkerXRayTab";
import { JanAushadhiTab } from "./components/JanAushadhiTab";
import { PillScheduleVoiceTab } from "./components/PillScheduleVoiceTab";
import { Button, cx } from "./components/ui";
import { workspaceTabs, type WorkspaceTab } from "./lib/sections";

type View = "home" | "upload";

const ANALYSIS_STAGES = [
  "Reading the handwriting",
  "Matching each medicine",
  "Checking for clashes",
  "Finding cheaper options",
];

const INITIAL_CONTEXT: PatientContext = {
  sex: "male",
  ageBracket: "41-60",
  pregnantOrBreastfeeding: false,
  allergies: [],
  language: "en",
};

function pickDefaultTab(data: TabbyAnalysisResult): WorkspaceTab {
  if (data.safetyAlerts.length > 0) return "safety";
  if (data.medications.length === 0 && data.biomarkers.length > 0) return "lab";
  return "schedule";
}

export function App() {
  const [stats, setStats] = useState<DbStatsResponse | null>(null);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [elderMode, setElderMode] = useState(false);
  const [context, setContext] = useState<PatientContext>(INITIAL_CONTEXT);
  const [result, setResult] = useState<TabbyAnalysisResult | null>(null);
  const [view, setView] = useState<View>("home");
  const [uploadMode, setUploadMode] = useState<UploadMode>("rx");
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

  useEffect(() => {
    let mounted = true;
    fetchDbStats()
      .then((data) => {
        if (mounted) setStats(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("elder-mode", elderMode);
    return () => document.documentElement.classList.remove("elder-mode");
  }, [elderMode]);

  useEffect(() => clearStageTimer, [clearStageTimer]);

  const handleLanguageChange = useCallback((nextLang: LanguageCode) => {
    setLanguage(nextLang);
    setContext((prev) => ({ ...prev, language: nextLang }));
  }, []);

  const handleContextChange = useCallback((nextCtx: PatientContext) => {
    setContext(nextCtx);
    setLanguage(nextCtx.language);
  }, []);

  const goHome = useCallback(() => {
    clearStageTimer();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setResult(null);
    setError(null);
    setIsAnalyzing(false);
    setActiveStage("");
    setActiveTab("safety");
    setView("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [clearStageTimer]);

  const openUpload = useCallback((mode: UploadMode) => {
    setUploadMode(mode);
    setResult(null);
    setError(null);
    setView("upload");
    window.scrollTo({ top: 0 });
  }, []);

  const showResult = useCallback((data: TabbyAnalysisResult) => {
    setResult(data);
    setActiveTab(pickDefaultTab(data));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleLoadDemo = useCallback(
    async (id: string) => {
      setError(null);
      setIsAnalyzing(true);
      setActiveStage("Opening sample patient");

      const meta = DEMO_CASE_META.find((item) => item.id === id);
      if (meta) handleLanguageChange(meta.defaultLanguage);

      try {
        showResult(await fetchDemoCase(id));
      } catch (err) {
        const localFallback = DEMO_CASES[id];
        if (localFallback) {
          showResult(localFallback);
        } else {
          setError(err instanceof Error ? err.message : "Could not open the sample patient.");
        }
      } finally {
        setIsAnalyzing(false);
        setActiveStage("");
      }
    },
    [handleLanguageChange, showResult]
  );

  const handleAnalyze = useCallback(
    async (payload: { rxImageBase64?: string; rxMimeType?: string; labFileBase64?: string; labMimeType?: string }) => {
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
        showResult(await analyzeDocuments({ ...payload, patientContext: context }));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "We couldn't check these files. Check your connection, or try a sample patient."
        );
      } finally {
        clearStageTimer();
        setIsAnalyzing(false);
        setActiveStage("");
      }
    },
    [context, clearStageTimer, showResult]
  );

  const errorBanner = error ? (
    <div role="alert" className="mb-6 flex items-start justify-between gap-3 rounded-field bg-danger-soft px-5 py-4 text-danger">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-medium">Something went wrong</p>
          <p className="mt-0.5 text-sm">{error}</p>
        </div>
      </div>
      <button type="button" onClick={() => setError(null)} aria-label="Dismiss" className="rounded-full p-1 hover:bg-danger/10">
        <X className="h-4 w-4" />
      </button>
    </div>
  ) : null;

  return (
    <div className={cx("min-h-screen", result ? "bg-canvas" : "bg-paper")}>
      <Header
        language={language}
        onLanguageChange={handleLanguageChange}
        elderMode={elderMode}
        onToggleElderMode={() => setElderMode((v) => !v)}
        result={result}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onHome={goHome}
        onStartCheck={() => openUpload("both")}
        onLoadDemo={handleLoadDemo}
        stats={stats}
      />

      <main className="mx-auto max-w-[1400px] px-5 pb-20 sm:px-8 lg:px-20">
        {result ? (
          <ResultsView
            result={result}
            language={language}
            onLanguageChange={handleLanguageChange}
            elderMode={elderMode}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onHome={goHome}
          />
        ) : view === "upload" ? (
          <>
            <div className="pt-2 pb-6">
              <Breadcrumb items={[{ label: "Home", onClick: goHome }, { label: "Check medicines" }]} />
            </div>
            {errorBanner}
            <SplitUpload
              mode={uploadMode}
              context={context}
              onContextChange={handleContextChange}
              onAnalyze={handleAnalyze}
              onLoadDemo={handleLoadDemo}
              isAnalyzing={isAnalyzing}
              activeStage={activeStage}
            />
          </>
        ) : (
          <>
            {errorBanner}
            <HomeView onStart={openUpload} onLoadDemo={handleLoadDemo} isBusy={isAnalyzing} stats={stats} />
          </>
        )}
      </main>

      <footer className={cx("no-print", result ? "bg-canvas" : "bg-paper")}>
        <div className="mx-auto max-w-[1400px] px-5 pt-6 pb-10 sm:px-8 lg:px-20">
          <div className="flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-start sm:justify-between">
            <span className="font-brand text-2xl font-extrabold tracking-[-0.02em] text-ink">tabby</span>
            <p className="max-w-2xl text-sm text-ink-muted">
              Tabby helps you understand your prescription and reports. It is not a diagnosis and does not replace
              your doctor or pharmacist. Never start, stop or change a medicine without asking them first. Your files
              are not stored.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Breadcrumb({ items }: { items: { label: string; onClick?: () => void }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="no-print flex items-center gap-1.5 text-sm text-ink">
      {items.map((item, idx) => (
        <span key={item.label} className="flex items-center gap-1.5">
          {idx > 0 ? <ChevronRight className="h-3.5 w-3.5 text-ink-muted" /> : null}
          {item.onClick ? (
            <button type="button" onClick={item.onClick} className="underline underline-offset-2 hover:text-ink-soft">
              {item.label}
            </button>
          ) : (
            <span className="text-ink-muted">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

function ResultsView({
  result,
  language,
  onLanguageChange,
  elderMode,
  activeTab,
  onTabChange,
  onHome,
}: {
  result: TabbyAnalysisResult;
  language: LanguageCode;
  onLanguageChange: (l: LanguageCode) => void;
  elderMode: boolean;
  activeTab: WorkspaceTab;
  onTabChange: (t: WorkspaceTab) => void;
  onHome: () => void;
}) {
  const tabs = workspaceTabs(result);
  const jumpTo = (tab: WorkspaceTab) => {
    onTabChange(tab);
    document.getElementById("result-sections")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 pb-6">
        <Breadcrumb items={[{ label: "Home", onClick: onHome }, { label: result.caseLabel ?? "Your results" }]} />
        <Button variant="secondary" size="sm" onClick={onHome} className="no-print">
          New check
        </Button>
      </div>

      <div className="no-print">
        <ExecutiveStrip result={result} language={language} onLanguageChange={onLanguageChange} onJump={jumpTo} />
      </div>

      <Tabs.Root
        id="result-sections"
        value={activeTab}
        onValueChange={(val) => onTabChange(val as WorkspaceTab)}
        className="mt-12 scroll-mt-24"
      >
        <Tabs.List
          aria-label="Result sections"
          className="no-print sticky top-[72px] z-30 -mx-5 flex gap-2 overflow-x-auto bg-canvas/90 px-5 py-3 backdrop-blur-md sm:mx-0 sm:px-0"
        >
          {tabs.map((tab) => (
            <Tabs.Trigger
              key={tab.value}
              value={tab.value}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-paper px-5 text-[15px] text-ink ring-1 ring-line transition-colors hover:ring-ink/40 data-[state=active]:bg-ink data-[state=active]:text-paper data-[state=active]:ring-ink"
            >
              {tab.label}
              {tab.count ? <span className="text-sm opacity-60 tabular-nums">{tab.count}</span> : null}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <div className="mt-6">
          <Tabs.Content value="safety" className="focus:outline-none">
            <SafetyAuditTab alerts={result.safetyAlerts} emergencyBanner={result.emergencyTriageBanner} />
          </Tabs.Content>
          <Tabs.Content value="rx" className="focus:outline-none">
            <RxDecoderTab medications={result.medications} />
          </Tabs.Content>
          <Tabs.Content value="lab" className="focus:outline-none">
            <BiomarkerXRayTab biomarkers={result.biomarkers} patterns={result.crossMarkerPatterns} />
          </Tabs.Content>
          <Tabs.Content value="savings" className="focus:outline-none">
            <JanAushadhiTab savings={result.savings} medications={result.medications} language={language} />
          </Tabs.Content>
          <Tabs.Content value="schedule" className="focus:outline-none">
            <PillScheduleVoiceTab result={result} language={language} elderMode={elderMode} />
          </Tabs.Content>
        </div>
      </Tabs.Root>
    </>
  );
}

export default App;
