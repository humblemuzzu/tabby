// ============================================================================
// TABBY — Native Bun SQLite Driver (Local Dev & Bun Tests ONLY)
// NEVER imported by worker.ts so Wrangler tree-shakes bun:sqlite completely!
// ============================================================================

import type { SQLQueryBindings } from "bun:sqlite";
import { getDb } from "./database";
import type { SqlDriver, SqlStatementInput } from "./driver";

let cachedBunDriver: SqlDriver | null = null;

export function createBunSqliteDriver(): SqlDriver {
  if (cachedBunDriver) return cachedBunDriver;

  cachedBunDriver = {
    dialect: "bun-sqlite",
    async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      const db = getDb();
      return db.query<T, SQLQueryBindings[]>(sql).all(...(params as SQLQueryBindings[]));
    },
    async get<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
      const db = getDb();
      const row = db.query<T, SQLQueryBindings[]>(sql).get(...(params as SQLQueryBindings[]));
      return row ?? null;
    },
    async batch<T = Record<string, unknown>>(statements: SqlStatementInput[]): Promise<T[][]> {
      const db = getDb();
      return statements.map((s) =>
        db.query<T, SQLQueryBindings[]>(s.sql).all(...((s.params ?? []) as SQLQueryBindings[]))
      );
    },
  };

  return cachedBunDriver;
}
