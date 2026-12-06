import { Database } from "bun:sqlite";
import { existsSync } from "node:fs";
import path from "node:path";

const FALLBACK_DB_PATH = "/Users/apple/Documents/muzz/matra/data/matra.db";

let dbInstance: Database | null = null;
let resolvedDbPath: string | null = null;

/**
 * Resolves the Matra SQLite clinical database path using the worktree-safe convention:
 * 1. process.env.MATRA_DB_PATH
 * 2. path.resolve(import.meta.dir, "../../../../data/matra.db")
 * 3. /Users/apple/Documents/muzz/matra/data/matra.db
 */
export function resolveDbPath(): string {
  const candidates: string[] = [];

  if (process.env.MATRA_DB_PATH && process.env.MATRA_DB_PATH.trim().length > 0) {
    candidates.push(path.resolve(process.env.MATRA_DB_PATH.trim()));
  }

  candidates.push(path.resolve(import.meta.dir, "../../../../data/matra.db"));
  candidates.push(FALLBACK_DB_PATH);

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    `Matra SQLite database (matra.db) not found. Checked: ${candidates.join(", ")}`
  );
}

/**
 * Returns the singleton read-only SQLite Database connection configured for safe concurrent reads.
 */
export function getDb(): Database {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = resolveDbPath();
  resolvedDbPath = dbPath;

  const db = new Database(dbPath, { readonly: true });
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA query_only = ON;");

  dbInstance = db;
  return dbInstance;
}

export function getResolvedDbPath(): string | null {
  return resolvedDbPath;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
    resolvedDbPath = null;
  }
}
