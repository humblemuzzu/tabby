import { useState } from "react";
import { Check, ClipboardList, Copy, Stethoscope } from "lucide-react";
import type { LanguageCode } from "@tabby/shared";

interface DoctorQuestionsCardProps {
  questions: string[];
  language: LanguageCode;
}

const HEADINGS: Record<LanguageCode, { title: string; subtitle: string }> = {
  en: {
    title: "Questions to Ask Your Doctor Next Visit",
    subtitle:
      "Auto-tailored, respectful checklist grounded in your prescription & blood report",
  },
  hi: {
    title: "डॉक्टर से अगली विज़िट में पूछने योग्य सवाल",
    subtitle:
      "आपकी पर्ची और रिपोर्ट के आधार पर तैयार — अपॉइंटमेंट से पहले नोट्स में सेव करें",
  },
  gu: {
    title: "ડોક્ટરને આગામી મુલાકાતમાં પૂછવાના પ્રશ્નો",
    subtitle:
      "તમારી પ્રિસ્ક્રિપ્શન અને રિપોર્ટના આધારે તૈયાર — મુલાકાત પહેલાં સાચવી રાખો",
  },
};

export function DoctorQuestionsCard({
  questions,
  language,
}: DoctorQuestionsCardProps) {
  const [copied, setCopied] = useState(false);
  const [checkedIndices, setCheckedIndices] = useState<Record<number, boolean>>(
    {}
  );

  if (!questions || questions.length === 0) {
    return null;
  }

  const meta = HEADINGS[language] ?? HEADINGS.en;

  const toggleChecked = (idx: number) => {
    setCheckedIndices((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopyQuestions = async () => {
    const formatted = [
      "Questions for My Doctor (Prepared with Tabby):",
      ...questions.map((q, idx) => `${idx + 1}. ${q}`),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = formatted;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-700">
            <Stethoscope className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-950">{meta.title}</h3>
            <p className="text-xs text-slate-600">{meta.subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyQuestions}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-teal-600 hover:text-teal-800 sm:text-sm"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" />
              <span className="text-emerald-700">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-slate-500" />
              <span>Copy Questions</span>
            </>
          )}
        </button>
      </div>

      <ol className="divide-y divide-slate-200 px-5 sm:px-6">
        {questions.map((question, idx) => {
          const isChecked = Boolean(checkedIndices[idx]);
          return (
            <li key={idx} className="py-3.5">
              <button
                type="button"
                onClick={() => toggleChecked(idx)}
                className="group flex w-full items-start gap-3.5 text-left"
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold tabular-nums transition-colors ${
                    isChecked
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-300 bg-slate-50 text-slate-700 group-hover:border-teal-600 group-hover:text-teal-800"
                  }`}
                >
                  {isChecked ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                </span>
                <span
                  className={`text-sm leading-relaxed transition-colors sm:text-[15px] ${
                    isChecked
                      ? "text-slate-400 line-through"
                      : "font-medium text-slate-800 group-hover:text-slate-950"
                  }`}
                >
                  {question}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-2.5 text-xs text-slate-500 sm:px-6">
        <ClipboardList className="h-3.5 w-3.5 text-slate-400" />
        <span>Tap any question to check it off during your appointment.</span>
      </div>
    </section>
  );
}
