// ============================================================================
// TABBY — Local Bun Server Entrypoint (Native bun:sqlite FTS5 — <1ms queries)
// ============================================================================

import { createTabbyApp } from "./app";
import { createBunSqliteDriver } from "./db/bunDriver";
import { getDbStats } from "./db/queries";

const PORT = Number(process.env.PORT || 4000);
const driver = createBunSqliteDriver();

export const app = createTabbyApp({
  driver,
  env: {
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    CLAUDE_MODEL: process.env.CLAUDE_MODEL,
    LLAMA_CLOUD_API_KEY: process.env.LLAMA_CLOUD_API_KEY,
    SARVAM_API_KEY: process.env.SARVAM_API_KEY,
    PORT: process.env.PORT,
  },
});

export type App = typeof app;

if (import.meta.main) {
  app.listen(PORT);

  getDbStats(driver)
    .then((stats) => {
      const dbSummary = stats.dbReady
        ? `SQLite READY (${stats.indianMedicinesCount.toLocaleString()} Indian brands | ${stats.janAushadhiCount.toLocaleString()} Jan Aushadhi | ${stats.ddiPairsCount.toLocaleString()} DDInter pairs)`
        : "SQLite NOT READY";

      console.log("┌─────────────────────────────────────────────────────────────────────┐");
      console.log(`│  TABBY API (ElysiaJS + Bun) listening on http://localhost:${String(PORT).padEnd(10)}│`);
      console.log(`│  ${dbSummary.padEnd(67)}│`);
      console.log(
        `│  Keys -> Anthropic: ${process.env.ANTHROPIC_API_KEY?.trim() ? "ON " : "OFF"} | LlamaParse: ${
          process.env.LLAMA_CLOUD_API_KEY?.trim() ? "ON " : "OFF"
        } | Sarvam TTS: ${process.env.SARVAM_API_KEY?.trim() ? "ON " : "OFF"}          │`
      );
      console.log("└─────────────────────────────────────────────────────────────────────┘");
    })
    .catch((err) => {
      console.error("[Tabby API] Startup DB check failed:", err);
    });
}
