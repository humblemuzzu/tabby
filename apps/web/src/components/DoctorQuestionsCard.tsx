import { useState } from "react";
import { Check } from "lucide-react";
import type { LanguageCode } from "@tabby/shared";
import { Button, Card, cx } from "./ui";

interface DoctorQuestionsCardProps {
  questions: string[];
  language: LanguageCode;
}

const HEADINGS: Record<LanguageCode, { title: string; subtitle: string }> = {
  en: { title: "Questions for your next visit", subtitle: "Tick them off as you ask." },
  hi: { title: "अगली विज़िट में डॉक्टर से पूछें", subtitle: "पूछते समय टिक करते जाएँ।" },
  gu: { title: "આગામી મુલાકાતમાં ડૉક્ટરને પૂછો", subtitle: "પૂછો તેમ ટિક કરતા જાઓ." },
};

export function DoctorQuestionsCard({ questions, language }: DoctorQuestionsCardProps) {
  const [copied, setCopied] = useState(false);
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  if (!questions || questions.length === 0) return null;
  const meta = HEADINGS[language] ?? HEADINGS.en;

  const handleCopy = async () => {
    const text = ["Questions for my doctor (from Tabby):", ...questions.map((q, i) => `${i + 1}. ${q}`)].join("\n");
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
    <Card className="p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-medium text-ink">{meta.title}</h3>
          <p className="mt-1 text-[15px] text-ink-muted">{meta.subtitle}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void handleCopy()}>
          {copied ? (
            <>
              <Check className="h-4 w-4" /> Copied
            </>
          ) : (
            "Copy questions"
          )}
        </Button>
      </div>

      <ol className="mt-4 divide-y divide-line">
        {questions.map((question, idx) => {
          const done = Boolean(checked[idx]);
          return (
            <li key={idx}>
              <button
                type="button"
                aria-pressed={done}
                onClick={() => setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                className="flex w-full items-start gap-4 py-4 text-left"
              >
                <span
                  className={cx(
                    "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm tabular-nums",
                    done ? "bg-ink text-paper" : "ring-1 ring-line text-ink"
                  )}
                >
                  {done ? <Check className="h-4 w-4" strokeWidth={3} /> : idx + 1}
                </span>
                <span className={cx("text-[16px] leading-relaxed", done ? "text-ink-muted line-through" : "text-ink")}>
                  {question}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
