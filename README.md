# Tabby

**Your prescription, finally readable.**

Tabby reads a handwritten prescription and a lab report, tells you what each medicine is for, which of your values are out of range, and what those medicines do to each other — in English, Gujarati or Hindi.

**Live:** https://tabby.humblemuzzu.workers.dev

![Tabby home](docs/screenshot-home.png)

Built at the GIFT City Gandhinagar **Claude Code Build Day**, 6 December 2026.

## The problem

A prescription from a local clinic is handwritten. Medicine strips are printed in English and abbreviated (`Tab. Telma 40`, `Cap. Pan-D`). A lab report arrives as a 14-page PDF full of ratios, urine markers and units. A family member ends up guessing, or asking a pharmacist who has two minutes.

## What it does

- **Reads mixed uploads.** One dropzone takes prescription photos and report PDFs together and routes each to the right parser.
- **Decodes the prescription.** Every brand resolves to its salt and strength from an offline index of 253,973 Indian brand names, so lookups work with no network.
- **Checks clinically, deterministically.** The model never decides a conflict. Drug–drug interactions come from 137,511 unique DDInter pairs, plus duplicate-salt detection (two brands, same molecule), drug-versus-lab conflicts, and LASA (look-alike, sound-alike) warnings. Unit normalisation is strict: a value in `mg/dL` is never matched against a rule written in `g/L`, and urine markers never collide with serum ones.
- **Compares prices.** Each medicine is priced against its Jan Aushadhi generic, with the rupee difference across the whole prescription.
- **Reads it out loud.** Voice readout in Gujarati, Hindi or English through Sarvam, with browser speech as the fallback.
- **Localises the report.** All 33 biomarkers, the tabs, the panels and the safety headers are translated, not just the labels.

It never says "you have X disease" and never says "stop taking this pill". It explains, flags official warnings, and hands you questions to ask a doctor. Files are processed in memory, and a canvas blur tool covers the patient's name and phone number before a scan.

## Stack

| Layer | Choice |
| --- | --- |
| API | Bun + Elysia |
| Web | React 19, Vite, Tailwind v4 |
| Medicine index | SQLite FTS5, compiled offline by `scripts/ingest-db.ts` |
| Vision | Claude vision for prescriptions, optional LlamaParse OCRia-1.5 for multi-page PDF tables |
| Voice | Sarvam Bulbul TTS, browser Web Speech fallback |
| Deploy | Cloudflare Workers + D1 + static assets |

```
apps/
  api/src/
    clinical/engine.ts      deterministic DDI, duplicate salt, drug-lab, savings, LASA
    db/queries.ts           FTS5 search over 253k brands, batched top-K
    parsers/                claudeVision.ts, llamaparse.ts
    external/               openfda.ts, rxnorm.ts, sarvamTts.ts
    worker.ts               Cloudflare Workers entry
  web/src/
    components/             SplitUpload, SafetyAuditTab, RxDecoderTab,
                            BiomarkerXRayTab, JanAushadhiTab,
                            PillScheduleVoiceTab, VoicePlayer
    lib/i18n.ts             English, Gujarati, Hindi
packages/shared/            clinical rules and shared types
scripts/                    ingest-db.ts, export-d1.ts, dev.ts
docs/                       research blueprint and parallel build plan
claude-sessions/            exported Claude Code sessions from the build day
```

## Run it locally

```bash
bun install
cp .env.example .env      # add ANTHROPIC_API_KEY; LlamaParse and Sarvam are optional
bun run ingest            # compiles data/raw into data/tabby.db
bun run dev               # API on :4000, web on :5173
```

`ANTHROPIC_API_KEY` is required for scanning. Without `LLAMA_CLOUD_API_KEY` it falls back to Claude's native PDF parsing; without `SARVAM_API_KEY` it falls back to browser speech. Search, pricing and the clinical engine work offline with no keys at all.

**Data:** `data/raw/` is not committed. `bun run ingest` expects three sources there — `updated_indian_medicine_data.csv` (253,973 brands), `jan_aushadhi_products.json` (2,479 PMBJP generics) and `ddinter/*.csv` (244,489 raw rows, deduplicated into 137,511 undirected pairs). Both the CSV and the Jan Aushadhi catalogue are public.

## Deploy

```bash
bun run build
bun run d1:export                          # writes the D1 SQL bundle into data/d1/
for f in data/d1/*.sql; do bunx wrangler d1 execute tabby-db --remote --file="$f"; done
bunx wrangler secret put ANTHROPIC_API_KEY
bun run cf:deploy
```

## Checks

```bash
bun run typecheck
bun test
```

## Credits

Built by [Muzammil Sabuwala](https://x.com/devmuzzammil) with Usman, who designed the UI and UX. The research that shaped it is in [`docs/TABBY_MASTER_RESEARCH_AND_BLUEPRINT.md`](docs/TABBY_MASTER_RESEARCH_AND_BLUEPRINT.md); the four-agent build plan is in [`docs/TABBY_PARALLEL_BUILD_PLAN.md`](docs/TABBY_PARALLEL_BUILD_PLAN.md).

Not a medical device. Not a diagnosis. Never start, stop or change a medicine without asking a doctor or pharmacist.
