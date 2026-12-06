/**
 * TABBY — Cloudflare D1 Chunked SQL Exporter
 * Exports data/tabby.db into clean, D1-safe SQL files inside data/d1/
 * (schema + Jan Aushadhi + Indian Medicines + DDInter + FTS5 indexes)
 * ready for `wrangler d1 execute tabby-db --remote --file=...`
 */

import { Database } from "bun:sqlite";
import { mkdirSync, rmSync, existsSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const DB_PATH = path.join(ROOT, "data/tabby.db");
const OUT_DIR = path.join(ROOT, "data/d1");

// Default exports FULL 2,479 Jan Aushadhi + top 35,000 active Indian brands + all MAJOR/MODERATE DDInter
// Pass `--full` to export all 393,963 rows!
const FULL_MODE = process.argv.includes("--full");
const MED_LIMIT = FULL_MODE ? 300_000 : 35_000;
const CHUNK_ROWS = 2_500;

function sqlStr(val: unknown): string {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "0";
  return `'${String(val).replace(/'/g, "''")}'`;
}

async function main() {
  if (!existsSync(DB_PATH)) {
    throw new Error(`Missing ${DB_PATH}. Run \`bun run ingest\` first.`);
  }

  if (existsSync(OUT_DIR)) rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(OUT_DIR, { recursive: true });

  const db = new Database(DB_PATH, { readonly: true });

  // 00_schema.sql
  writeFileSync(
    path.join(OUT_DIR, "00_schema.sql"),
    `DROP TABLE IF EXISTS indian_medicines_fts;
DROP TABLE IF EXISTS jan_aushadhi_fts;
DROP TABLE IF EXISTS indian_medicines;
DROP TABLE IF EXISTS jan_aushadhi;
DROP TABLE IF EXISTS ddi_pairs;

CREATE TABLE indian_medicines (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  price_inr REAL,
  is_discontinued INTEGER DEFAULT 0,
  manufacturer TEXT,
  med_type TEXT,
  pack_size TEXT,
  salt_composition TEXT,
  normalized_salt TEXT,
  primary_molecule TEXT,
  medicine_desc TEXT,
  side_effects TEXT,
  drug_interactions_json TEXT
);

CREATE TABLE jan_aushadhi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  drug_code INTEGER,
  generic_name TEXT NOT NULL,
  normalized_salt TEXT,
  primary_molecule TEXT,
  unit_size TEXT,
  mrp_inr REAL,
  group_name TEXT,
  compare_price TEXT
);

CREATE TABLE ddi_pairs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  drug_a TEXT NOT NULL,
  drug_b TEXT NOT NULL,
  severity TEXT NOT NULL,
  atc_code TEXT
);
`
  );

  // 01_jan_aushadhi.sql (all 2,479 rows)
  const jaRows = db.query<Record<string, unknown>, []>("SELECT * FROM jan_aushadhi").all();
  const jaLines = jaRows.map(
    (r) =>
      `INSERT INTO jan_aushadhi (id,drug_code,generic_name,normalized_salt,primary_molecule,unit_size,mrp_inr,group_name,compare_price) VALUES (${sqlStr(r.id)},${sqlStr(r.drug_code)},${sqlStr(r.generic_name)},${sqlStr(r.normalized_salt)},${sqlStr(r.primary_molecule)},${sqlStr(r.unit_size)},${sqlStr(r.mrp_inr)},${sqlStr(r.group_name)},${sqlStr(r.compare_price)});`
  );
  writeFileSync(path.join(OUT_DIR, "01_jan_aushadhi.sql"), jaLines.join("\n") + "\n");

  // 02_indian_medicines_XXX.sql
  const medRows = db
    .query<Record<string, unknown>, [number]>(
      `SELECT id,name,price_inr,is_discontinued,manufacturer,med_type,pack_size,salt_composition,normalized_salt,primary_molecule,side_effects,drug_interactions_json
       FROM indian_medicines
       ORDER BY is_discontinued ASC, (CASE WHEN price_inr > 0 THEN 0 ELSE 1 END) ASC, id ASC
       LIMIT ?`
    )
    .all(MED_LIMIT);

  let medChunks = 0;
  for (let i = 0; i < medRows.length; i += CHUNK_ROWS) {
    medChunks++;
    const slice = medRows.slice(i, i + CHUNK_ROWS);
    const sql = slice
      .map(
        (r) =>
          `INSERT INTO indian_medicines (id,name,price_inr,is_discontinued,manufacturer,med_type,pack_size,salt_composition,normalized_salt,primary_molecule,medicine_desc,side_effects,drug_interactions_json) VALUES (${sqlStr(r.id)},${sqlStr(r.name)},${sqlStr(r.price_inr)},${sqlStr(r.is_discontinued)},${sqlStr(r.manufacturer)},${sqlStr(r.med_type)},${sqlStr(r.pack_size)},${sqlStr(r.salt_composition)},${sqlStr(r.normalized_salt)},${sqlStr(r.primary_molecule)},'',${sqlStr(r.side_effects)},${sqlStr(r.drug_interactions_json)});`
      )
      .join("\n");
    writeFileSync(path.join(OUT_DIR, `02_meds_${String(medChunks).padStart(3, "0")}.sql`), sql + "\n");
  }

  // 03_ddi_XXX.sql (all MAJOR & MODERATE pairs, or all pairs with --full)
  const ddiRows = db
    .query<Record<string, unknown>, []>(
      FULL_MODE
        ? "SELECT drug_a,drug_b,severity,atc_code FROM ddi_pairs"
        : "SELECT drug_a,drug_b,severity,atc_code FROM ddi_pairs WHERE severity IN ('MAJOR','MODERATE')"
    )
    .all();

  let ddiChunks = 0;
  for (let i = 0; i < ddiRows.length; i += CHUNK_ROWS * 2) {
    ddiChunks++;
    const slice = ddiRows.slice(i, i + CHUNK_ROWS * 2);
    const sql = slice
      .map(
        (r) =>
          `INSERT INTO ddi_pairs (drug_a,drug_b,severity,atc_code) VALUES (${sqlStr(r.drug_a)},${sqlStr(r.drug_b)},${sqlStr(r.severity)},${sqlStr(r.atc_code)});`
      )
      .join("\n");
    writeFileSync(path.join(OUT_DIR, `03_ddi_${String(ddiChunks).padStart(3, "0")}.sql`), sql + "\n");
  }

  // 99_indexes_fts.sql
  writeFileSync(
    path.join(OUT_DIR, "99_indexes_fts.sql"),
    `CREATE INDEX IF NOT EXISTS idx_med_primary_mol ON indian_medicines(primary_molecule);
CREATE INDEX IF NOT EXISTS idx_med_disc_price ON indian_medicines(is_discontinued, price_inr);
CREATE INDEX IF NOT EXISTS idx_ja_primary_mol ON jan_aushadhi(primary_molecule);
CREATE INDEX IF NOT EXISTS idx_ddi_pair ON ddi_pairs(drug_a, drug_b);
CREATE INDEX IF NOT EXISTS idx_ddi_b_a ON ddi_pairs(drug_b, drug_a);

CREATE VIRTUAL TABLE indian_medicines_fts USING fts5(
  name,
  salt_composition,
  content='indian_medicines',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);
INSERT INTO indian_medicines_fts(indian_medicines_fts) VALUES('rebuild');

CREATE VIRTUAL TABLE jan_aushadhi_fts USING fts5(
  generic_name,
  normalized_salt,
  content='jan_aushadhi',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);
INSERT INTO jan_aushadhi_fts(jan_aushadhi_fts) VALUES('rebuild');
`
  );

  db.close();
  console.log(
    `✅ Exported D1 SQL bundle (${FULL_MODE ? "FULL" : "FAST EDGE"} mode) to data/d1/:\n` +
      `   • Jan Aushadhi: ${jaRows.length.toLocaleString()} rows (1 file)\n` +
      `   • Indian Medicines: ${medRows.length.toLocaleString()} rows (${medChunks} chunks)\n` +
      `   • DDInter Pairs: ${ddiRows.length.toLocaleString()} rows (${ddiChunks} chunks)\n` +
      `   • Schema + FTS5 rebuild scripts ready!`
  );
}

main().catch((err) => {
  console.error("❌ D1 export failed:", err);
  process.exit(1);
});
