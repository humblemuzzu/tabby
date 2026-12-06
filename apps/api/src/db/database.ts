import { Database } from "bun:sqlite";
import { existsSync } from "node:fs";
import path from "node:path";

const FALLBACK_DB_PATH = "/Users/apple/Documents/muzz/tabby/data/tabby.db";

let dbInstance: Database | null = null;
let resolvedDbPath: string | null = null;

/**
 * Resolves the Tabby SQLite clinical database path using the worktree-safe convention:
 * 1. process.env.TABBY_DB_PATH
 * 2. path.resolve(import.meta.dir, "../../../../data/tabby.db")
 * 3. /Users/apple/Documents/muzz/tabby/data/tabby.db
 */
export function resolveDbPath(): string {
  const candidates: string[] = [];

  if (process.env.TABBY_DB_PATH && process.env.TABBY_DB_PATH.trim().length > 0) {
    candidates.push(path.resolve(process.env.TABBY_DB_PATH.trim()));
  }

  candidates.push(path.resolve(import.meta.dir, "../../../../data/tabby.db"));
  candidates.push(FALLBACK_DB_PATH);

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    `Tabby SQLite database (tabby.db) not found. Checked: ${candidates.join(", ")}`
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
