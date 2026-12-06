import * as Dialog from "@radix-ui/react-dialog";
import { Check, ChevronRight, FileCheck2, Languages, Lock, Menu, Pill, ShieldCheck, Type, X } from "lucide-react";
import { DEMO_CASE_META, type DbStatsResponse, type LanguageCode, type TabbyAnalysisResult } from "@tabby/shared";
import { workspaceTabs, type WorkspaceTab } from "../lib/sections";
import { Eyebrow, LANGUAGES, Pill3D, cx } from "./ui";
import { DEMO_ART } from "./HomeView";

export interface HeaderProps {
  language: LanguageCode;
  onLanguageChange: (l: LanguageCode) => void;
  elderMode: boolean;
  onToggleElderMode: () => void;
  result: TabbyAnalysisResult | null;
  activeTab: WorkspaceTab;
  onSelectTab: (t: WorkspaceTab) => void;
  onHome: () => void;
  onStartCheck: () => void;
  onLoadDemo: (id: string) => void;
  stats: DbStatsResponse | null;
}

function trustItems(stats: DbStatsResponse | null) {
  const brands = stats?.indianMedicinesCount ?? 253973;
  return [
    { icon: Lock, text: "Your files are never stored" },
    { icon: Pill, text: `Checked against ${brands.toLocaleString("en-IN")} Indian medicines` },
    { icon: ShieldCheck, text: "Warnings sourced from official drug labels" },
    { icon: Languages, text: "Read aloud in English, हिन्दी and ગુજરાતી" },
    { icon: FileCheck2, text: "Government Jan Aushadhi prices" },
  ];
}

export function Header({
  language,
  onLanguageChange,
  elderMode,
  onToggleElderMode,
  result,
  activeTab,
  onSelectTab,
  onHome,
  onStartCheck,
  onLoadDemo,
  stats,
}: HeaderProps) {
  const items = trustItems(stats);
  const activeLang = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];

  return (
    <>
      <div className="no-print overflow-hidden bg-canvas" aria-label="Why Tabby">
        <div className="flex w-max animate-marquee items-center gap-16 py-2.5 pl-8 text-[13px] text-ink">
          {[...items, ...items].map((item, idx) => (
            <span key={idx} className="flex items-center gap-2 whitespace-nowrap" aria-hidden={idx >= items.length}>
              <item.icon className="h-4 w-4" strokeWidth={2} />
              {item.text}
            </span>
          ))}
        </div>
      </div>

      <Dialog.Root>
        <header
          className={cx(
            "no-print sticky top-0 z-40 rounded-t-[20px] backdrop-blur-md",
            result ? "bg-canvas/90" : "bg-paper/90"
          )}
        >
          <div className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between px-5 sm:px-8 lg:px-10">
            <button
              type="button"
              onClick={onHome}
              className="font-brand text-[30px] leading-none font-extrabold tracking-[-0.03em] text-ink"
              aria-label="Tabby home"
            >
              tabby
            </button>

            <div className="flex items-center gap-2">
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  className="hidden h-10 items-center rounded-full bg-paper px-4 text-[15px] text-ink shadow-soft ring-1 ring-line hover:ring-ink/30 sm:inline-flex"
                >
                  {activeLang.native}
                </button>
              </Dialog.Trigger>
              <Dialog.Trigger asChild>
                <button type="button" aria-label="Open menu" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-mist">
                  <Menu className="h-6 w-6" strokeWidth={2} />
                </button>
              </Dialog.Trigger>
            </div>
          </div>
        </header>

        <Dialog.Portal>
          <Dialog.Overlay className="drawer-overlay fixed inset-0 z-50 bg-ink/45" />
          <Dialog.Content className="drawer-panel fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col gap-2 overflow-y-auto bg-canvas p-2 focus:outline-none">
            <div className="rounded-[20px] bg-paper px-6 pt-6 pb-4">
              <div className="flex items-center justify-between">
                <Dialog.Title className="text-[28px] font-medium tracking-[-0.01em] text-ink">Menu</Dialog.Title>
                <Dialog.Close aria-label="Close menu" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-mist">
                  <X className="h-6 w-6" strokeWidth={2} />
                </Dialog.Close>
              </div>
              <Dialog.Description className="sr-only">Navigate Tabby, change language and reading size.</Dialog.Description>

              {result ? (
                <>
                  <Eyebrow className="mt-8 mb-2">Your results</Eyebrow>
                  <ul>
                    {workspaceTabs(result).map((tab) => (
                      <li key={tab.value}>
                        <Dialog.Close asChild>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectTab(tab.value);
                              document.getElementById("result-sections")?.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="flex w-full items-center justify-between py-3.5 text-left text-[22px] text-ink"
                          >
                            <span className={cx(activeTab === tab.value && "underline underline-offset-4")}>{tab.label}</span>
                            <ChevronRight className="h-5 w-5" strokeWidth={2.25} />
                          </button>
                        </Dialog.Close>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              <Eyebrow className="mt-8 mb-2">Explore</Eyebrow>
              <ul>
                <li>
                  <Dialog.Close asChild>
                    <button type="button" onClick={onStartCheck} className="flex w-full items-center justify-between py-3.5 text-left text-[22px] text-ink">
                      Check my medicines
                      <ChevronRight className="h-5 w-5" strokeWidth={2.25} />
                    </button>
                  </Dialog.Close>
                </li>
                <li>
                  <Dialog.Close asChild>
                    <button type="button" onClick={onHome} className="flex w-full items-center justify-between py-3.5 text-left text-[22px] text-ink">
                      Home
                      <ChevronRight className="h-5 w-5" strokeWidth={2.25} />
                    </button>
                  </Dialog.Close>
                </li>
              </ul>

              <Eyebrow className="mt-8 mb-2">Language</Eyebrow>
              <ul role="radiogroup" aria-label="Language">
                {LANGUAGES.map((lang) => (
                  <li key={lang.code}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={language === lang.code}
                      onClick={() => onLanguageChange(lang.code)}
                      className="flex w-full items-center justify-between py-3 text-left text-[20px] text-ink"
                    >
                      <span>
                        {lang.native}
                        {lang.code !== "en" ? <span className="ml-2 text-base text-ink-muted">{lang.label}</span> : null}
                      </span>
                      {language === lang.code ? (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-paper">
                          <Check className="h-4 w-4" strokeWidth={3} />
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>

              <Eyebrow className="mt-8 mb-2">Reading</Eyebrow>
              <button
                type="button"
                role="switch"
                aria-checked={elderMode}
                onClick={onToggleElderMode}
                className="flex w-full items-center justify-between py-3 text-left text-[20px] text-ink"
              >
                <span className="flex items-center gap-3">
                  <Type className="h-5 w-5" />
                  Large text for parents
                </span>
                <span className={cx("relative h-7 w-12 rounded-full transition-colors", elderMode ? "bg-ink" : "bg-line")}>
                  <span
                    className={cx(
                      "absolute top-1 h-5 w-5 rounded-full bg-paper shadow-soft transition-transform",
                      elderMode ? "translate-x-6" : "translate-x-1"
                    )}
                  />
                </span>
              </button>
            </div>

            <div className="rounded-[20px] bg-paper px-4 pt-6 pb-4">
              <Eyebrow className="mb-4 px-2">Try a sample patient</Eyebrow>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {DEMO_CASE_META.map((demo) => {
                  const art = DEMO_ART[demo.id];
                  return (
                    <Dialog.Close asChild key={demo.id}>
                      <button
                        type="button"
                        onClick={() => onLoadDemo(demo.id)}
                        className="flex h-[200px] w-[160px] shrink-0 flex-col justify-between rounded-field bg-mist p-3 text-left"
                      >
                        <span className="flex gap-1.5">
                          <span className="rounded-full bg-paper px-2 py-0.5 text-xs">Sample</span>
                        </span>
                        <span className="flex justify-center">
                          {art ? <Pill3D {...art.pill} size={52} /> : null}
                        </span>
                        <span className="text-[15px] leading-tight text-ink">{art?.name ?? demo.title}</span>
                      </button>
                    </Dialog.Close>
                  );
                })}
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

export default Header;
