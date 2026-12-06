/**
 * Regenerates apps/api/src/db/generated-index.ts from data/tabby.db.
 *
 * The Worker ships a small slice of the medicine catalogue and the true row
 * counts so search and stats keep answering when D1 is over its read quota,
 * and so /api/stats never has to run COUNT(*) against 253k rows.
 *
 *   bun run scripts/gen-offline-index.ts
 */
import { Database } from "bun:sqlite";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const DB_PATH = path.join(ROOT, "data/tabby.db");
const OUT = path.join(ROOT, "apps/api/src/db/generated-index.ts");

const STEMS = [
  "telma", "pan-d", "pan 40", "pantoprazole", "augmentin", "clavam", "amoxicillin",
  "amoxycillin", "glycomet", "metformin", "atorva", "atorvastatin", "dolo", "combiflam",
  "sinarest", "paracetamol", "shelcal", "thyronorm", "levothyrox", "zerodol", "aceclofenac",
  "telmisartan", "losartan", "lisinopril", "ibuprofen", "omeprazole", "clopidogrel",
  "calcium", "glimepiride", "teneligliptin", "zincovit", "becosules", "rantac", "allegra",
  "azithral", "azithromycin", "montair", "deriphyllin", "ecosprin", "ctd", "rosuvas",
  "telma-h", "amlopres", "amlodipine",
];

const db = new Database(DB_PATH, { readonly: true });

const where = STEMS.map(() => "LOWER(name) LIKE ?").join(" OR ");
const rows = db
  .query(
    `SELECT id, name, price_inr, manufacturer, pack_size, salt_composition, side_effects
     FROM indian_medicines
     WHERE ${where}
     ORDER BY LENGTH(name), name
     LIMIT 700`
  )
  .all(...STEMS.map((s) => `${s}%`)) as Array<Record<string, string | number>>;

const counts = {
  indianMedicines: (db.query("SELECT COUNT(*) c FROM indian_medicines").get() as { c: number }).c,
  janAushadhi: (db.query("SELECT COUNT(*) c FROM jan_aushadhi").get() as { c: number }).c,
  ddiPairs: (db.query("SELECT COUNT(*) c FROM ddi_pairs").get() as { c: number }).c,
};

const compact = rows.map((r) => ({
  i: r.id,
  n: r.name,
  p: r.price_inr ?? 0,
  m: r.manufacturer ?? "",
  k: r.pack_size ?? "",
  s: r.salt_composition ?? "",
  e: r.side_effects ?? "",
}));

const src = `// Generated from data/tabby.db by scripts/gen-offline-index.ts. Do not edit by hand.

export const DB_COUNTS = ${JSON.stringify(counts)} as const;

export interface OfflineMedicine {
  i: number;
  n: string;
  p: number;
  m: string;
  k: string;
  s: string;
  e: string;
}

export const OFFLINE_MEDICINES: OfflineMedicine[] = ${JSON.stringify(compact)};
`;

await Bun.write(OUT, src);
console.log(`wrote ${OUT}: ${rows.length} medicines, ${src.length} bytes`, counts);
