/**
 * MATRA — High-Speed Clinical SQLite FTS5 Ingestion Pipeline
 * Compiles:
 *  1) 253,973 Indian Branded Medicines (updated_indian_medicine_data.csv)
 *  2)   2,479 Official PMBJP Jan Aushadhi Generics (jan_aushadhi_products.json)
 *  3) 244,489 Official DDInter Drug-Drug Interaction Pairs (ddinter/*.csv)
 * Into a single WAL-mode indexed SQLite database: data/matra.db
 */

import { Database } from "bun:sqlite";
import { existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const RAW_DIR = path.join(ROOT, "data/raw");
const DB_PATH = path.join(ROOT, "data/matra.db");

function normalizeSaltKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/\b(tablets?|capsules?|ip|bp|usp|sr|pr|er|xr|cr|dr|gastro-resistant|prolonged-release|film-coated|dispersible|oral|suspension|syrup|injection|drops|ointment|cream|gel|and|with)\b/g, " ")
    .replace(/amoxycillin/g, "amoxicillin")
    .replace(/frusemide/g, "furosemide")
    .replace(/acetaminophen/g, "paracetamol")
    .replace(/hydrochloride|hcl|sodium|potassium|besylate|bisulfate|maleate|succinate|tartrate|fumarate|mesylate|calcium carbonate/g, " ")
    .replace(/[^a-z0-9+.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractPrimaryMolecule(text: string): string {
  const cleaned = text
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/amoxycillin/g, "amoxicillin")
    .replace(/acetaminophen/g, "paracetamol")
    .replace(/[^a-z\s+]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.split("+")[0]?.trim().split(" ")[0] ?? "";
}

// Streaming RFC-4180 CSV parser (handles quoted multiline fields & escaped "" quotes!)
function* parseCsvRows(content: string): Generator<string[]> {
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const len = content.length;

  for (let i = 0; i < len; i++) {
    const ch = content[i];
    if (inQuotes) {
      if (ch === '"') {
        if (content[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && content[i + 1] === "\n") i++;
        row.push(field);
        if (row.length > 1 || row[0] !== "") yield row;
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    yield row;
  }
}

async function main() {
  const t0 = performance.now();
  console.log("🧬 Matra Clinical Data Ingestion Starting...");

  for (const suffix of ["", "-wal", "-shm"]) {
    if (existsSync(DB_PATH + suffix)) rmSync(DB_PATH + suffix);
  }

  const db = new Database(DB_PATH, { create: true });
  db.run("PRAGMA journal_mode = WAL;");
  db.run("PRAGMA synchronous = OFF;");
  db.run("PRAGMA temp_store = MEMORY;");
  db.run("PRAGMA cache_size = -128000;");

  // Create Schema
  db.run(`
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
  `);

  // 1. Ingest 253,973 Indian Branded Medicines
  const csvPath = path.join(RAW_DIR, "updated_indian_medicine_data.csv");
  console.log("📥 Reading Indian Medicines CSV...");
  const csvText = await Bun.file(csvPath).text();

  const insertMed = db.prepare(`
    INSERT INTO indian_medicines (
      id, name, price_inr, is_discontinued, manufacturer, med_type,
      pack_size, salt_composition, normalized_salt, primary_molecule,
      medicine_desc, side_effects, drug_interactions_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let medCount = 0;
  db.transaction(() => {
    let isHeader = true;
    for (const cols of parseCsvRows(csvText)) {
      if (isHeader) {
        isHeader = false;
        continue;
      }
      if (cols.length < 10) continue;
      const id = Number.parseInt(cols[0] || "0", 10) || medCount + 1;
      const name = (cols[1] || "").trim();
      if (!name) continue;
      const price = Number.parseFloat(cols[2] || "0") || 0;
      const disc = (cols[3] || "").toUpperCase() === "TRUE" ? 1 : 0;
      const mfg = (cols[4] || "").trim();
      const mtype = (cols[5] || "").trim();
      const pack = (cols[6] || "").trim();
      const salt = (cols[9] || `${cols[7] || ""} ${cols[8] || ""}`).trim();
      const desc = (cols[10] || "").slice(0, 500);
      const sideEffects = (cols[11] || "").slice(0, 300);
      const ddiJson = (cols[12] || "").trim();

      insertMed.run(
        id,
        name,
        price,
        disc,
        mfg,
        mtype,
        pack,
        salt,
        normalizeSaltKey(salt),
        extractPrimaryMolecule(salt),
        desc,
        sideEffects,
        ddiJson
      );
      medCount++;
    }
  })();
  console.log(`✅ Inserted ${medCount.toLocaleString()} Indian branded medicines`);

  // 2. Ingest 2,479 Jan Aushadhi PMBJP Products
  const jaPath = path.join(RAW_DIR, "jan_aushadhi_products.json");
  const jaList = (await Bun.file(jaPath).json()) as Array<{
    DrugCode?: number;
    GenericName?: string;
    UnitSize?: string;
    MRP?: number | string;
    GroupName?: string;
    comparePrice?: string;
  }>;

  const insertJa = db.prepare(`
    INSERT INTO jan_aushadhi (
      drug_code, generic_name, normalized_salt, primary_molecule,
      unit_size, mrp_inr, group_name, compare_price
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let jaCount = 0;
  db.transaction(() => {
    for (const item of jaList) {
      const gname = (item.GenericName || "").trim();
      if (!gname) continue;
      const mrp = Number.parseFloat(String(item.MRP ?? "0")) || 0;
      insertJa.run(
        item.DrugCode ?? null,
        gname,
        normalizeSaltKey(gname),
        extractPrimaryMolecule(gname),
        (item.UnitSize || "").trim(),
        mrp,
        (item.GroupName || "").trim(),
        (item.comparePrice || "").trim()
      );
      jaCount++;
    }
  })();
  console.log(`✅ Inserted ${jaCount.toLocaleString()} Jan Aushadhi PMBJP generics`);

  // 3. Ingest Official DDInter Drug-Drug Interactions (Deduplicated Symmetrically)
  const ddinterDir = path.join(RAW_DIR, "ddinter");
  const seenPairs = new Set<string>();
  const insertDdi = db.prepare(`
    INSERT INTO ddi_pairs (drug_a, drug_b, severity, atc_code) VALUES (?, ?, ?, ?)
  `);

  let ddiCount = 0;
  if (existsSync(ddinterDir)) {
    const files = readdirSync(ddinterDir).filter((f) => f.endsWith(".csv"));
    for (const file of files) {
      const atc = file.replace("ddinter_", "").replace(".csv", "");
      const text = await Bun.file(path.join(ddinterDir, file)).text();
      db.transaction(() => {
        let isHeader = true;
        for (const cols of parseCsvRows(text)) {
          if (isHeader) {
            isHeader = false;
            continue;
          }
          if (cols.length < 5) continue;
          const a = (cols[1] || "").trim().toLowerCase();
          const b = (cols[3] || "").trim().toLowerCase();
          const sev = (cols[4] || "").trim();
          if (!a || !b || !sev || sev === "Unknown") continue;
          const [first, second] = a < b ? [a, b] : [b, a];
          const key = `${first}|${second}`;
          if (seenPairs.has(key)) continue;
          seenPairs.add(key);
          insertDdi.run(first, second, sev.toUpperCase(), atc);
          ddiCount++;
        }
      })();
    }
  }
  console.log(`✅ Inserted ${ddiCount.toLocaleString()} unique clinical DDInter interaction pairs`);

  // 4. Build FTS5 Full-Text Search & B-Tree Indexes
  console.log("⚡ Building SQLite FTS5 & B-Tree indexes...");
  db.run(`
    CREATE INDEX idx_med_primary_mol ON indian_medicines(primary_molecule);
    CREATE INDEX idx_med_disc_price ON indian_medicines(is_discontinued, price_inr);
    CREATE INDEX idx_ja_primary_mol ON jan_aushadhi(primary_molecule);
    CREATE INDEX idx_ddi_pair ON ddi_pairs(drug_a, drug_b);
    CREATE INDEX idx_ddi_b_a ON ddi_pairs(drug_b, drug_a);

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
  `);

  db.run("PRAGMA synchronous = NORMAL;");
  db.run("ANALYZE;");

  // Quick live benchmark!
  const qStart = performance.now();
  const sampleMed = db
    .query(
      `SELECT m.name, m.price_inr, m.salt_composition FROM indian_medicines_fts f JOIN indian_medicines m ON f.rowid = m.id WHERE indian_medicines_fts MATCH 'telma AND 40' LIMIT 1`
    )
    .get();
  const sampleJa = db
    .query(
      `SELECT j.generic_name, j.mrp_inr, j.unit_size FROM jan_aushadhi_fts f JOIN jan_aushadhi j ON f.rowid = j.id WHERE jan_aushadhi_fts MATCH 'telmisartan AND 40' LIMIT 1`
    )
    .get();
  const sampleDdi = db
    .query(
      `SELECT drug_a, drug_b, severity FROM ddi_pairs WHERE (drug_a = 'clopidogrel' AND drug_b = 'ibuprofen') OR (drug_a = 'ibuprofen' AND drug_b = 'clopidogrel') LIMIT 1`
    )
    .get();
  const qMs = (performance.now() - qStart).toFixed(2);

  console.log(`\n🚀 Benchmark (3 queries across ${(medCount + jaCount + ddiCount).toLocaleString()} records): ${qMs} ms`);
  console.log("   • Brand match:", sampleMed);
  console.log("   • Jan Aushadhi match:", sampleJa);
  console.log("   • DDInter match:", sampleDdi);
  console.log(`\n✨ Done in ${((performance.now() - t0) / 1000).toFixed(2)}s → ${DB_PATH}`);

  db.close();
}

main().catch((err) => {
  console.error("❌ Ingestion failed:", err);
  process.exit(1);
});
