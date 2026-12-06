# Matra (मात्रा / માત્રા) — Production Technical Architecture & 4-Agent Parallel Build Plan

> **Brand:** **Matra** — *Every pill verified. Every salt priced. Every report understood.*  
> **Stack:** Bun 1.4.5 + ElysiaJS + Native `bun:sqlite` FTS5 (500k+ clinical rows) + Vite + React 19 + Tailwind CSS v4 + Radix UI + LlamaParse (OCRia-1.5) + Claude Vision + NIH RxNorm + OpenFDA + Sarvam AI Bulbul TTS.  
> **Zero Next.js. Zero AI Slop. Zero Database Storage of Patient Health Files (DPDP Act 2023 Compliant).**

---

## 1. Compiled Clinical Database Schema (`data/matra.db` — WAL Mode + FTS5)

| Table | Source | Rows | Purpose & Indexes |
| :--- | :--- | :---: | :--- |
| `indian_medicines` + `indian_medicines_fts` | `updated_indian_medicine_data.csv` | **253,973** | Real Indian brand names, retail MRPs, manufacturers, pack sizes, exact salt compositions, usage descriptions, side effects, embedded interactions JSON. FTS5 BM25 search (`<1ms`). |
| `jan_aushadhi` + `jan_aushadhi_fts` | `jan_aushadhi_products.json` | **2,479** | Official PMBJP Jan Aushadhi generic catalog (`DrugCode`, `GenericName`, `UnitSize`, `MRP`, `GroupName`). FTS5 salt-to-generic matching (`<0.5ms`). |
| `ddi_pairs` | `ddinter/ddinter_*.csv` (9 ATC files) | **~160k–240k** | Deduplicated clinical Drug-Drug Interaction pairs (`drug_a`, `drug_b`, `severity: MAJOR/MODERATE/MINOR`). Composite B-tree index `(drug_a, drug_b)` (`<0.2ms`). |

---

## 2. REST API Surface (`apps/api`, ElysiaJS on `:4000`)

| Endpoint | Method | Request | Response |
| :--- | :---: | :--- | :--- |
| `/api/health` | `GET` | — | `{ status: "ok", uptimeMs, service: "matra-api" }` |
| `/api/stats` | `GET` | — | `DbStatsResponse` (live counts from `matra.db` + configured API flags) |
| `/api/search` | `GET` | `?q=Telma+40&limit=8` | `MedicineSearchHit[]` (live FTS5 across 253k Indian brands + auto-joined Jan Aushadhi generic!) |
| `/api/demo/:id` | `GET` | `id` (`rameshbhai-cardiac-diabetes`, `sunita-paracetamol-overdose`, `aarav-corporate-checkup`) | `MatraAnalysisResult` |
| `/api/analyze` | `POST` | `multipart/form-data` or JSON (`rxImageBase64?`, `rxMimeType?`, `labFileBase64?`, `labMimeType?`, `patientContext`) | `MatraAnalysisResult` (full pipeline: Vision/LlamaParse → SQLite FTS5 → DDInter → RxNorm/OpenFDA → Jan Aushadhi → EN/HI/GU scripts) |
| `/api/tts` | `POST` | `{ text: string, language: "en" | "hi" | "gu" }` | `TtsResponse` (Sarvam Bulbul WAV base64 OR graceful browser-speech fallback) |

---

## 3. Strict 4-Way Parallel Subagent Ownership Matrix (Zero File Overlap!)

| Agent | Worktree Role | Strictly Owned Files (DO NOT edit outside!) |
| :--- | :--- | :--- |
| **Agent 1** | **DB & Clinical Engine Architect** | `apps/api/src/db/database.ts`, `apps/api/src/db/queries.ts`, `apps/api/src/clinical/engine.ts`, `apps/api/src/clinical/engine.test.ts` |
| **Agent 2** | **AI Parsers, External APIs & Elysia Server Engineer** | `apps/api/src/parsers/llamaparse.ts`, `apps/api/src/parsers/claudeVision.ts`, `apps/api/src/external/rxnorm.ts`, `apps/api/src/external/openfda.ts`, `apps/api/src/external/sarvamTts.ts`, `apps/api/src/index.ts` |
| **Agent 3** | **Frontend Core, Upload, Safety & Lab X-Ray Engineer** | `apps/web/index.html`, `apps/web/src/main.tsx`, `apps/web/src/styles/index.css`, `apps/web/src/lib/api.ts`, `apps/web/src/lib/canvasPreprocess.ts`, `apps/web/src/components/Header.tsx`, `apps/web/src/components/SplitUpload.tsx`, `apps/web/src/components/LiveMedicineSearch.tsx`, `apps/web/src/components/ExecutiveStrip.tsx`, `apps/web/src/components/SafetyAuditTab.tsx`, `apps/web/src/components/RxDecoderTab.tsx`, `apps/web/src/components/BiomarkerXRayTab.tsx` |
| **Agent 4** | **Frontend Cost Buster, Pill Schedule, Voice & App Assembler** | `apps/web/src/components/JanAushadhiTab.tsx`, `apps/web/src/components/PharmacistCardModal.tsx`, `apps/web/src/components/VoicePlayer.tsx`, `apps/web/src/components/PillScheduleVoiceTab.tsx`, `apps/web/src/components/DoctorQuestionsCard.tsx`, `apps/web/src/App.tsx` |

---

## 4. Database Path Convention for Isolated Worktrees
Because `data/matra.db` is gitignored, `apps/api/src/db/database.ts` MUST resolve the DB path in this order:
1. `process.env.MATRA_DB_PATH`
2. `path.resolve(import.meta.dir, "../../../../data/matra.db")`
3. Fallback: `/Users/apple/Documents/muzz/matra/data/matra.db`

This ensures unit tests and dev runs work seamlessly both inside isolated agent worktrees AND in the main repository!
