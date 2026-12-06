import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { Check, ChevronRight } from "lucide-react";
import type {
  ActiveSalt,
  BiomarkerStatus,
  LanguageCode,
  MealRelation,
  SafetyAlert,
  SeverityLevel,
} from "@tabby/shared";

export type Tone = "danger" | "caution" | "good" | "neutral" | "dark" | "leaf";

const TONE_CLASSES: Record<Tone, string> = {
  danger: "bg-danger-soft text-danger",
  caution: "bg-caution-soft text-caution",
  good: "bg-good-soft text-good",
  neutral: "bg-mist text-ink-soft",
  dark: "bg-ink text-paper",
  leaf: "bg-leaf text-paper",
};

export const SEVERITY_LABEL: Record<SeverityLevel, string> = {
  MAJOR: "Serious",
  MODERATE: "Ask your doctor",
  MINOR: "Minor",
  INFO: "Good to know",
};

export const SEVERITY_TONE: Record<SeverityLevel, Tone> = {
  MAJOR: "danger",
  MODERATE: "caution",
  MINOR: "neutral",
  INFO: "neutral",
};

export const SEVERITY_RANK: Record<SeverityLevel, number> = {
  MAJOR: 0,
  MODERATE: 1,
  MINOR: 2,
  INFO: 3,
};

export const CATEGORY_LABEL: Record<SafetyAlert["category"], string> = {
  DRUG_DRUG: "Medicines clash",
  DUPLICATE_SALT: "Same medicine twice",
  DRUG_LAB: "Medicine vs blood report",
  TIMING_CLASH: "Timing",
  ALLERGY: "Allergy",
  LASA: "Look-alike name",
};

export const EVIDENCE_LABEL: Record<SafetyAlert["evidenceSource"], string> = {
  DDInter: "DDInter interaction database",
  OpenFDA: "US FDA drug label",
  IndianClinicalRule: "Indian clinical guideline",
  NABH_LASA: "NABH look-alike list",
  DeterministicMath: "Dose calculation",
};

export const BIOMARKER_LABEL: Record<BiomarkerStatus, string> = {
  CRITICAL_LOW: "Very low",
  LOW: "Low",
  OPTIMAL: "Normal",
  BORDERLINE_HIGH: "Slightly high",
  HIGH: "High",
  CRITICAL_HIGH: "Very high",
};

export const BIOMARKER_TONE: Record<BiomarkerStatus, Tone> = {
  CRITICAL_LOW: "danger",
  LOW: "caution",
  OPTIMAL: "good",
  BORDERLINE_HIGH: "caution",
  HIGH: "caution",
  CRITICAL_HIGH: "danger",
};

export const MEAL_LABEL: Record<MealRelation, string> = {
  EMPTY_STOMACH: "Empty stomach",
  BEFORE_FOOD: "Before food",
  AFTER_FOOD: "After food",
  WITH_FOOD: "With food",
  ANYTIME: "Any time",
};

export const LANGUAGES: { code: LanguageCode; label: string; native: string }[] = [
  { code: "en", label: "English", native: "English" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "gu", label: "Gujarati", native: "ગુજરાતી" },
];

export function formatInr(value: number): string {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export function formatSalt(salt: ActiveSalt): string {
  if (salt.strengthMg === null || salt.strengthMg === undefined) return salt.molecule;
  if (salt.unit === "mg" && salt.strengthMg > 0 && salt.strengthMg < 1) {
    return `${salt.molecule} ${Number((salt.strengthMg * 1000).toFixed(2))} mcg`;
  }
  return `${salt.molecule} ${salt.strengthMg} ${salt.unit}`;
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Chip({ children, onPaper = false }: { children: ReactNode; onPaper?: boolean }) {
  return (
    <span className={cx("inline-flex items-center rounded-full px-3 py-1 text-sm text-ink", onPaper ? "bg-paper" : "bg-mist")}>
      {children}
    </span>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx("text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase", className)}>{children}</p>
  );
}

/** A heading whose first part is set in an accent colour, as in "Weight loss / personalized to you". */
export function TwoTone({
  accent,
  rest,
  accentClassName = "text-mustard",
  className,
  as: Tag = "h2",
}: {
  accent: ReactNode;
  rest?: ReactNode;
  accentClassName?: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "p";
}) {
  return (
    <Tag className={className}>
      <span className={accentClassName}>{accent}</span>
      {rest ? <> {rest}</> : null}
    </Tag>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost";

const BUTTON_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-ink text-paper hover:bg-black disabled:bg-ink/25 disabled:text-paper",
  secondary: "bg-paper text-ink shadow-soft ring-1 ring-line hover:ring-ink/30",
  ghost: "text-ink hover:bg-mist",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors",
        size === "sm" && "h-9 px-4 text-sm",
        size === "md" && "h-11 px-5 text-[15px]",
        size === "lg" && "h-14 px-7 text-base",
        BUTTON_CLASSES[variant],
        className
      )}
    >
      {children}
    </button>
  );
}

export function Card({
  children,
  className,
  surface = "paper",
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  surface?: "paper" | "cream" | "beige";
  as?: "section" | "article" | "div";
}) {
  const surfaceClass =
    surface === "paper" ? "bg-paper shadow-soft" : surface === "cream" ? "tile-surface" : "bg-cream-deep";
  return <Tag className={cx("rounded-card", surfaceClass, className)}>{children}</Tag>;
}

/** Cream tile with a title and a chevron, the Hims category tile. */
export function Tile({
  title,
  badge,
  onClick,
  children,
  className,
  trailing,
  disabled,
}: {
  title: ReactNode;
  badge?: ReactNode;
  onClick?: () => void;
  children?: ReactNode;
  className?: string;
  trailing?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cx(
        "tile-surface group relative flex w-full flex-col overflow-hidden rounded-tile p-6 text-left transition-shadow hover:shadow-lift disabled:opacity-60",
        className
      )}
    >
      <span className="flex w-full items-start justify-between gap-3">
        <span className="text-xl leading-tight font-medium tracking-[-0.01em] text-ink">{title}</span>
        <span className="flex shrink-0 items-center gap-2">
          {badge}
          {trailing ?? (
            <ChevronRight className="h-5 w-5 text-ink transition-transform group-hover:translate-x-0.5" strokeWidth={2.25} />
          )}
        </span>
      </span>
      {children}
    </button>
  );
}

/** Bordered option card; selected state gets a 2px ink border and a black check, as in "Subscribe / One-time purchase". */
export function SelectCard({
  selected,
  onClick,
  title,
  subtitle,
  icon,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cx(
        "relative flex min-h-[112px] w-full flex-col justify-end rounded-field bg-paper p-5 text-left transition-shadow",
        selected ? "ring-2 ring-ink" : "ring-1 ring-line hover:ring-ink/40",
        className
      )}
    >
      <span className="absolute top-4 right-4">
        {selected ? (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-paper">
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
        ) : (
          icon
        )}
      </span>
      <span className="text-base font-medium text-ink">{title}</span>
      {subtitle ? <span className="mt-0.5 text-sm text-ink-muted">{subtitle}</span> : null}
    </button>
  );
}

/** Segmented control styled as a row of small select cards. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cx(
              "h-11 rounded-full px-5 text-[15px] transition-shadow",
              active ? "bg-ink text-paper" : "bg-paper text-ink ring-1 ring-line hover:ring-ink/40"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export type PillShape = "round" | "capsule" | "square" | "oval";

/** A soft rendered tablet with a floor shadow, standing in for Hims' product photography. */
export function Pill3D({
  shape = "round",
  color = "#5bb8c9",
  secondColor,
  size = 96,
  tilt = 0,
  mark = "t",
  className,
}: {
  shape?: PillShape;
  color?: string;
  secondColor?: string;
  size?: number;
  tilt?: number;
  mark?: string;
  className?: string;
}) {
  const width = shape === "capsule" ? size * 1.9 : shape === "oval" ? size * 1.45 : size;
  const height = shape === "capsule" ? size * 0.78 : shape === "oval" ? size * 0.82 : size;
  const radius = shape === "square" ? size * 0.3 : 9999;
  const body =
    shape === "capsule"
      ? `linear-gradient(90deg, ${color} 0 50%, ${secondColor ?? "#f4f1ea"} 50% 100%)`
      : color;
  const style: CSSProperties = {
    width,
    height,
    borderRadius: radius,
    background: `radial-gradient(120% 90% at 30% 22%, rgb(255 255 255 / 0.55) 0%, rgb(255 255 255 / 0) 42%), radial-gradient(120% 120% at 70% 85%, rgb(0 0 0 / 0.22) 0%, rgb(0 0 0 / 0) 55%), ${body}`,
    boxShadow: "inset 0 -6px 14px rgb(0 0 0 / 0.12), inset 0 4px 10px rgb(255 255 255 / 0.35)",
    transform: `rotate(${tilt}deg)`,
  };
  return (
    <span className={cx("relative inline-flex flex-col items-center", className)} aria-hidden="true">
      <span className="flex items-center justify-center" style={style}>
        {shape !== "capsule" && mark ? (
          <span
            className="font-brand leading-none font-extrabold"
            style={{ fontSize: size * 0.42, color: "rgb(0 0 0 / 0.16)", textShadow: "0 1px 0 rgb(255 255 255 / 0.35)" }}
          >
            {mark}
          </span>
        ) : null}
      </span>
      <span
        className="mt-3 rounded-full"
        style={{
          width: width * 0.8,
          height: Math.max(4, size * 0.05),
          background: `radial-gradient(closest-side, ${color}99, transparent)`,
          filter: "blur(2px)",
        }}
      />
    </span>
  );
}

/** Horizontal range bar for a lab value: muted outer zones, a green normal band, and a pin. */
export function RangeBar({ percent, tone }: { percent: number; tone: Tone }) {
  const clamped = Math.min(100, Math.max(0, percent));
  const pinColor =
    tone === "danger" ? "var(--color-danger)" : tone === "caution" ? "var(--color-caution)" : "var(--color-good)";
  return (
    <div className="relative h-2.5 w-full" role="presentation">
      <div className="absolute inset-0 flex overflow-hidden rounded-full">
        <span className="h-full bg-danger-soft" style={{ width: "15%" }} />
        <span className="h-full bg-caution-soft" style={{ width: "15%" }} />
        <span className="h-full bg-good-soft" style={{ width: "40%" }} />
        <span className="h-full bg-caution-soft" style={{ width: "15%" }} />
        <span className="h-full bg-danger-soft" style={{ width: "15%" }} />
      </div>
      <span
        className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-paper shadow-soft"
        style={{ left: `${clamped}%`, background: pinColor }}
      />
    </div>
  );
}

/** Section heading used inside result views. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow ? <Eyebrow className="mb-2">{eyebrow}</Eyebrow> : null}
        <h2 className="text-[28px] leading-tight font-medium tracking-[-0.02em] text-ink">{title}</h2>
        {description ? <p className="mt-2 text-base text-ink-soft">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
