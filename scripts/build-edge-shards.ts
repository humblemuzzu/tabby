/**
 * TABBY — Zero-Quota Edge Shard Compiler
 * Compiles ALL 393,963 records from data/tabby.db into ultra-compact letter-sharded
 * JSON files inside apps/web/public/idx/ served via Cloudflare Workers Static Assets
 * (100% UNLIMITED FREE READS — ZERO Cloudflare D1 row-read quota usage!).
 */

import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const DB_PATH = path.join(ROOT, "data/tabby.db");
const OUT_DIR = path.join(ROOT, "apps/web/public/idx");

function bucketKey(str: string): string {
  const ch = (str || "").trim().toLowerCase().charAt(0);
  return ch >= "a" && ch <= "z" ? ch : "_";
}

async function main() {
  const t0 = performance.now();
  if (!existsSync(DB_PATH)) throw new Error(`Missing ${DB_PATH}`);

  if (existsSync(OUT_DIR)) rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(path.join(OUT_DIR, "meds"), { recursive: true });
  mkdirSync(path.join(OUT_DIR, "ddi"), { recursive: true });

  const db = new Database(DB_PATH, { readonly: true });

  // 1. Jan Aushadhi (all 2,479 rows — compact tuple: [id, code, genericName, normSalt, primaryMol, unitSize, mrp, group, comparePrice])
  const jaRows = db
    .query<
      {
        id: number;
        drug_code: number;
        generic_name: string;
        normalized_salt: string | null;
        primary_molecule: string | null;
        unit_size: string | null;
        mrp_inr: number | null;
        group_name: string | null;
        compare_price: string | null;
      },
      []
    >(
      `SELECT id, drug_code, generic_name, normalized_salt, primary_molecule, unit_size, mrp_inr, group_name, compare_price FROM jan_aushadhi`
    )
    .all();

  const jaCompact = jaRows.map((r) => [
    r.id,
    r.drug_code,
    r.generic_name,
    r.normalized_salt ?? "",
    r.primary_molecule ?? "",
    r.unit_size ?? "10's",
    r.mrp_inr ?? 0,
    r.group_name ?? "",
    r.compare_price ?? "",
  ]);
  writeFileSync(path.join(OUT_DIR, "jan_aushadhi.json"), JSON.stringify(jaCompact));

  // 2. Indian Branded Medicines (ALL 253,973 rows sharded by first letter of brand name!)
  // Compact tuple: [id, name, priceInr, isDiscontinued, manufacturer, packSize, saltComposition]
  const medBuckets = new Map<string, unknown[][]>();
  const medRows = db
    .query<
      {
        id: number;
        name: string;
        price_inr: number | null;
        is_discontinued: number;
        manufacturer: string | null;
        pack_size: string | null;
        salt_composition: string | null;
      },
      []
    >(
      `SELECT id, name, price_inr, is_discontinued, manufacturer, pack_size, salt_composition
       FROM indian_medicines
       ORDER BY is_discontinued ASC, (CASE WHEN price_inr > 0 THEN 0 ELSE 1 END) ASC, LENGTH(name) ASC`
    )
    .all();

  for (const r of medRows) {
    const k = bucketKey(r.name);
    let arr = medBuckets.get(k);
    if (!arr) {
      arr = [];
      medBuckets.set(k, arr);
    }
    arr.push([
      r.id,
      r.name,
      r.price_inr ?? 0,
      r.is_discontinued ? 1 : 0,
      r.manufacturer ?? "",
      r.pack_size ?? "",
      r.salt_composition ?? "",
    ]);
  }
  for (const [k, arr] of medBuckets) {
    writeFileSync(path.join(OUT_DIR, "meds", `${k}.json`), JSON.stringify(arr));
  }

  // 3. DDInter Clinical Interactions (ALL 137,511 pairs sharded by first letter of sorted drug_a!)
  // Map inside each shard: { "drugA|drugB": "M|R" } (M=MAJOR, O=MODERATE, N=MINOR)
  const ddiBuckets = new Map<string, Record<string, string>>();
  const ddiRows = db
    .query<{ drug_a: string; drug_b: string; severity: string; atc_code: string | null }, []>(
      `SELECT drug_a, drug_b, severity, atc_code FROM ddi_pairs`
    )
    .all();

  const sevCode = (s: string) => (s === "MAJOR" ? "M" : s === "MODERATE" ? "O" : "N");
  for (const r of ddiRows) {
    const [a, b] = r.drug_a < r.drug_b ? [r.drug_a, r.drug_b] : [r.drug_b, r.drug_a];
    const k = bucketKey(a);
    let map = ddiBuckets.get(k);
    if (!map) {
      map = {};
      ddiBuckets.set(k, map);
    }
    map[`${a}|${b}`] = `${sevCode(r.severity.toUpperCase())}|${r.atc_code ?? ""}`;
  }
  for (const [k, map] of ddiBuckets) {
    writeFileSync(path.join(OUT_DIR, "ddi", `${k}.json`), JSON.stringify(map));
  }

  // 4. Exact Stats JSON
  writeFileSync(
    path.join(OUT_DIR, "stats.json"),
    JSON.stringify({
      indianMedicinesCount: medRows.length,
      janAushadhiCount: jaRows.length,
      ddiPairsCount: ddiRows.length,
      dbReady: true,
    })
  );

  db.close();
  console.log(
    `⚡ Built zero-quota edge shards in ${((performance.now() - t0) / 1000).toFixed(2)}s:\n` +
      `   • Indian Medicines: ${medRows.length.toLocaleString()} rows across ${medBuckets.size} letter shards\n` +
      `   • Jan Aushadhi:     ${jaRows.length.toLocaleString()} rows (1 compact file)\n` +
      `   • DDInter Pairs:    ${ddiRows.length.toLocaleString()} pairs across ${ddiBuckets.size} letter shards`
  );
}

main().catch((err) => {
  console.error("❌ Edge shard build failed:", err);
  process.exit(1);
});
