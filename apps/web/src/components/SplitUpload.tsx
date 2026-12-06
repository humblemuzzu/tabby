import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { AlertCircle, FileText, ImagePlus, Loader2, X } from "lucide-react";
import type { PatientContext } from "@tabby/shared";
import { fileToBase64, preprocessPrescriptionImage } from "../lib/canvasPreprocess";
import { Button, Chip, Pill3D, SelectCard, Segmented, cx } from "./ui";
import type { UploadMode } from "./HomeView";

export interface SplitUploadProps {
  mode: UploadMode;
  context: PatientContext;
  onContextChange: (ctx: PatientContext) => void;
  onAnalyze: (files: {
    rxImageBase64?: string;
    rxMimeType?: string;
    labFileBase64?: string;
    labMimeType?: string;
  }) => Promise<void>;
  isAnalyzing: boolean;
  activeStage: string;
}

const ALLERGY_OPTIONS = ["Penicillin", "Sulfa", "NSAIDs"] as const;

const TITLES: Record<UploadMode, string> = {
  rx: "Read your prescription",
  lab: "Explain your blood report",
  both: "Check your prescription and blood report",
};

function isPdf(file: File) {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

export function SplitUpload({
  mode,
  context,
  onContextChange,
  onAnalyze,
  isAnalyzing,
  activeStage,
}: SplitUploadProps) {
  const [rxFile, setRxFile] = useState<File | null>(null);
  const [enhanceContrast, setEnhanceContrast] = useState(true);
  const [blurHeaderPii, setBlurHeaderPii] = useState(true);
  const [rxPreviewUrl, setRxPreviewUrl] = useState<string | null>(null);
  const [rxEncoded, setRxEncoded] = useState<{ base64: string; mimeType: string } | null>(null);
  const [isProcessingRx, setIsProcessingRx] = useState(false);

  const [labFile, setLabFile] = useState<File | null>(null);
  const [labEncoded, setLabEncoded] = useState<{ base64: string; mimeType: string } | null>(null);
  const [labPreviewUrl, setLabPreviewUrl] = useState<string | null>(null);

  const [panelShows, setPanelShows] = useState<"rx" | "lab">(mode === "lab" ? "lab" : "rx");
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const rxInputRef = useRef<HTMLInputElement>(null);
  const labInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!rxFile) {
      setRxPreviewUrl(null);
      setRxEncoded(null);
      return;
    }
    let cancelled = false;
    setIsProcessingRx(true);
    setUploadError(null);

    if (isPdf(rxFile)) {
      setRxPreviewUrl(null);
      fileToBase64(rxFile)
        .then((res) => {
          if (cancelled) return;
          setRxEncoded({ base64: res.base64, mimeType: res.mimeType || "application/pdf" });
        })
        .catch((err) => {
          if (!cancelled) setUploadError(err instanceof Error ? err.message : "We couldn't read that PDF.");
        })
        .finally(() => {
          if (!cancelled) setIsProcessingRx(false);
        });
    } else {
      preprocessPrescriptionImage(rxFile, { enhanceContrast, blurHeaderPii })
        .then((res) => {
          if (cancelled) return;
          setRxPreviewUrl(res.previewUrl);
          setRxEncoded({ base64: res.base64, mimeType: res.mimeType });
        })
        .catch((err) => {
          if (!cancelled) setUploadError(err instanceof Error ? err.message : "We couldn't open that photo.");
        })
        .finally(() => {
          if (!cancelled) setIsProcessingRx(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [rxFile, enhanceContrast, blurHeaderPii]);

  useEffect(() => {
    if (!labFile || isPdf(labFile)) {
      setLabPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(labFile);
    setLabPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [labFile]);

  function selectRx(file: File | null) {
    if (!file) return;
    if (isPdf(file)) {
      if (mode === "both" && !labFile) {
        void selectLab(file);
        return;
      }
      setUploadError(null);
      setRxFile(file);
      setPanelShows("rx");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setUploadError("Upload a photo (JPG, PNG, WebP) or PDF.");
      return;
    }
    setUploadError(null);
    setRxFile(file);
    setPanelShows("rx");
  }

  async function selectLab(file: File | null) {
    if (!file) return;
    if (!isPdf(file) && !file.type.startsWith("image/")) {
      setUploadError("The blood report needs to be a PDF or a photo.");
      return;
    }
    setUploadError(null);
    setLabFile(file);
    setPanelShows("lab");
    try {
      setLabEncoded(await fileToBase64(file));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "We couldn't read that report.");
      setLabFile(null);
      setLabEncoded(null);
    }
  }

  function clearRx() {
    setRxFile(null);
    if (rxInputRef.current) rxInputRef.current.value = "";
    if (labFile) setPanelShows("lab");
  }

  function clearLab() {
    setLabFile(null);
    setLabEncoded(null);
    if (labInputRef.current) labInputRef.current.value = "";
    setPanelShows("rx");
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    if (!dropped) return;
    if (isPdf(dropped) || (panelShows === "lab" && !rxFile) || (rxFile && !labFile)) {
      void selectLab(dropped);
    } else {
      selectRx(dropped);
    }
  }

  function toggleAllergy(allergy: string) {
    const allergies = context.allergies.includes(allergy)
      ? context.allergies.filter((a) => a !== allergy)
      : [...context.allergies, allergy];
    onContextChange({ ...context, allergies });
  }

  async function handleRun() {
    if (!rxEncoded && !labEncoded) return;
    setUploadError(null);
    try {
      await onAnalyze({
        rxImageBase64: rxEncoded?.base64,
        rxMimeType: rxEncoded?.mimeType,
        labFileBase64: labEncoded?.base64,
        labMimeType: labEncoded?.mimeType,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  const canAnalyze = Boolean(rxEncoded || labEncoded) && !isAnalyzing && !isProcessingRx;
  const showingLab = panelShows === "lab";
  const hasPanelContent = showingLab ? Boolean(labFile) : Boolean(rxFile);

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="lg:col-span-7">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={cx(
            "relative flex min-h-[420px] flex-col overflow-hidden rounded-tile bg-cream-deep transition-shadow lg:sticky lg:top-24 lg:min-h-[640px]",
            dragActive && "ring-2 ring-ink"
          )}
        >
          {!hasPanelContent ? (
            <button
              type="button"
              onClick={() => (showingLab ? labInputRef.current?.click() : rxInputRef.current?.click())}
              className="flex flex-1 flex-col items-center justify-center gap-8 p-10 text-center"
            >
              <Pill3D
                shape={showingLab ? "capsule" : "square"}
                color={showingLab ? "#d9a441" : "#5bb8c9"}
                secondColor="#f4efe4"
                tilt={showingLab ? -40 : 0}
                size={showingLab ? 92 : 120}
              />
              <span>
                <span className="block text-2xl font-medium tracking-[-0.01em] text-ink">
                  {showingLab ? "Drop your blood report here" : "Drop a photo of the prescription"}
                </span>
                <span className="mt-2 block text-base text-ink-soft">
                  {showingLab ? "PDF or photo from any lab" : "A clear phone photo works best"} · or tap to choose
                </span>
              </span>
            </button>
          ) : showingLab && labFile ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8">
              {labPreviewUrl ? (
                <img src={labPreviewUrl} alt="Blood report preview" className="max-h-[520px] w-full rounded-field object-contain" />
              ) : (
                <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-card bg-paper p-10 text-center shadow-soft">
                  <FileText className="h-12 w-12 text-mustard" strokeWidth={1.5} />
                  <p className="text-lg font-medium break-all text-ink">{labFile.name}</p>
                  <p className="text-sm text-ink-muted">PDF · {(labFile.size / 1024).toFixed(0)} KB</p>
                </div>
              )}
              <PanelRemove onClick={clearLab} label="Remove blood report" />
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8">
              {rxPreviewUrl ? (
                <img src={rxPreviewUrl} alt="Prescription, cleaned up for reading" className="max-h-[560px] w-full rounded-field object-contain" />
              ) : rxFile && isPdf(rxFile) ? (
                <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-card bg-paper p-10 text-center shadow-soft">
                  <FileText className="h-12 w-12 text-[#5a8aa6]" strokeWidth={1.5} />
                  <p className="text-lg font-medium break-all text-ink">{rxFile.name}</p>
                  <p className="text-sm text-ink-muted">Prescription PDF · {(rxFile.size / 1024).toFixed(0)} KB</p>
                </div>
              ) : null}
              {isProcessingRx ? (
                <div className="absolute inset-0 flex items-center justify-center bg-cream-deep/70">
                  <Loader2 className="h-6 w-6 animate-spin text-ink" />
                </div>
              ) : null}
              <PanelRemove onClick={clearRx} label="Remove prescription" />
            </div>
          )}

          {isAnalyzing ? (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-cream-deep/85 backdrop-blur-sm" role="status">
              <Pill3D shape="capsule" color="#c8925a" secondColor="#f4efe4" tilt={-30} size={64} className="animate-pulse" />
              <p className="text-xl font-medium text-ink">{activeStage || "Checking"}…</p>
            </div>
          ) : null}

          {(rxFile || labFile) && (
            <div className="absolute inset-x-0 bottom-6 flex justify-center gap-3">
              <Thumb active={!showingLab} filled={Boolean(rxFile)} onClick={() => setPanelShows("rx")} label="Prescription">
                {rxPreviewUrl ? <img src={rxPreviewUrl} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-5 w-5" />}
              </Thumb>
              <Thumb active={showingLab} filled={Boolean(labFile)} onClick={() => setPanelShows("lab")} label="Blood report">
                {labPreviewUrl ? <img src={labPreviewUrl} alt="" className="h-full w-full object-cover" /> : <FileText className="h-5 w-5" />}
              </Thumb>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-5 lg:pt-10">
        <Chip>About 15 seconds</Chip>
        <h1 className="mt-5 text-[clamp(32px,3.4vw,44px)] leading-[1.08] font-medium tracking-[-0.02em] text-ink">
          {TITLES[mode]}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">
          We read every medicine, check them against each other and your blood report, and show where to buy the same
          medicine for less. Nothing you upload is stored.
        </p>

        <FieldLabel>What do you have?</FieldLabel>
        <div className="grid grid-cols-2 gap-3">
          <SelectCard
            selected={Boolean(rxFile)}
            onClick={() => (rxFile ? setPanelShows("rx") : rxInputRef.current?.click())}
            title="Prescription"
            subtitle={rxFile ? <FileName name={rxFile.name} /> : "Photo of the doctor's note"}
            icon={<ImagePlus className="h-5 w-5 text-ink-muted" />}
          />
          <SelectCard
            selected={Boolean(labFile)}
            onClick={() => (labFile ? setPanelShows("lab") : labInputRef.current?.click())}
            title="Blood report"
            subtitle={labFile ? <FileName name={labFile.name} /> : "PDF or photo"}
            icon={<FileText className="h-5 w-5 text-ink-muted" />}
          />
        </div>
        {rxFile && labFile ? null : (
          <p className="mt-3 text-sm text-ink-muted">
            Add both to check your medicines against your blood results.
          </p>
        )}

        <FieldLabel>Who is it for?</FieldLabel>
        <div className="space-y-3">
          <Segmented
            label="Sex"
            value={context.sex}
            onChange={(sex) =>
              onContextChange({ ...context, sex, pregnantOrBreastfeeding: sex === "male" ? false : context.pregnantOrBreastfeeding })
            }
            options={[
              { value: "male", label: "Male" },
              { value: "female", label: "Female" },
            ]}
          />
          <Segmented
            label="Age"
            value={context.ageBracket}
            onChange={(ageBracket) => onContextChange({ ...context, ageBracket })}
            options={[
              { value: "18-40", label: "18–40" },
              { value: "41-60", label: "41–60" },
              { value: "60+", label: "60+" },
            ]}
          />
          {context.sex === "female" ? (
            <Toggle
              checked={context.pregnantOrBreastfeeding}
              onChange={(v) => onContextChange({ ...context, pregnantOrBreastfeeding: v })}
              label="Pregnant or breastfeeding"
            />
          ) : null}
        </div>

        <FieldLabel hint="Optional">Any allergies?</FieldLabel>
        <div className="flex flex-wrap gap-2">
          {ALLERGY_OPTIONS.map((allergy) => {
            const selected = context.allergies.includes(allergy);
            return (
              <button
                key={allergy}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleAllergy(allergy)}
                className={cx(
                  "h-11 rounded-full px-5 text-[15px] transition-shadow",
                  selected ? "bg-ink text-paper" : "bg-paper text-ink ring-1 ring-line hover:ring-ink/40"
                )}
              >
                {allergy}
              </button>
            );
          })}
        </div>

        <div className="mt-8 space-y-1 border-t border-line pt-5">
          <Toggle checked={blurHeaderPii} onChange={setBlurHeaderPii} label="Hide name and phone number on the photo" />
          <Toggle checked={enhanceContrast} onChange={setEnhanceContrast} label="Darken faint handwriting" />
        </div>

        <Button size="lg" className="mt-6 w-full" disabled={!canAnalyze} onClick={() => void handleRun()}>
          {isAnalyzing ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              {activeStage || "Checking"}…
            </>
          ) : (
            "Check now"
          )}
        </Button>

        {uploadError ? (
          <p className="mt-3 flex items-center gap-2 rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {uploadError}
          </p>
        ) : null}
      </div>

      <input
        ref={rxInputRef}
        type="file"
        accept=".pdf,application/pdf,.jpg,.jpeg,.png,.webp,image/*"
        className="hidden"
        onChange={(e) => selectRx(e.target.files?.[0] ?? null)}
      />
      <input
        ref={labInputRef}
        type="file"
        accept=".pdf,application/pdf,.jpg,.jpeg,.png,.webp,image/*"
        className="hidden"
        onChange={(e) => void selectLab(e.target.files?.[0] ?? null)}
      />
    </div>
  );
}

function FieldLabel({ children, hint }: { children: string; hint?: string }) {
  return (
    <p className="mt-9 mb-3 flex items-baseline gap-2 text-lg text-ink">
      {children}
      {hint ? <span className="text-sm text-ink-muted">{hint}</span> : null}
    </p>
  );
}

function FileName({ name }: { name: string }) {
  return <span className="block max-w-full truncate">{name}</span>;
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 py-2 text-left text-[15px] text-ink"
    >
      {label}
      <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors", checked ? "bg-ink" : "bg-line")}>
        <span
          className={cx(
            "absolute top-1 h-5 w-5 rounded-full bg-paper shadow-soft transition-transform",
            checked ? "translate-x-6" : "translate-x-1"
          )}
        />
      </span>
    </button>
  );
}

function Thumb({
  active,
  filled,
  onClick,
  label,
  children,
}: {
  active: boolean;
  filled: boolean;
  onClick: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={cx(
        "flex h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-full bg-paper text-ink-muted shadow-soft",
        active ? "ring-[3px] ring-paper outline-2 outline-ink" : "opacity-90",
        !filled && "border-2 border-dashed border-line"
      )}
    >
      {children}
    </button>
  );
}

function PanelRemove({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full bg-paper text-ink shadow-soft hover:bg-mist"
    >
      <X className="h-5 w-5" />
    </button>
  );
}

export default SplitUpload;
