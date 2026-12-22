import fs from 'node:fs';
import path from 'node:path';
import { Pool, type QueryResultRow } from 'pg';
import { PGlite } from '@electric-sql/pglite';

export interface DbQueryResult<T extends QueryResultRow = QueryResultRow> {
  rows: T[];
  rowCount: number;
}

export interface DbClient {
  query<T extends QueryResultRow = QueryResultRow>(
    sql: string,
    params?: unknown[]
  ): Promise<DbQueryResult<T>>;
  exec(sql: string): Promise<void>;
}

let pgPool: Pool | null = null;
let pgliteInstance: PGlite | null = null;
let mode: 'pg' | 'pglite' | null = null;

export function getDbMode(): 'pg' | 'pglite' {
  if (!mode) {
    mode = process.env.DATABASE_URL ? 'pg' : 'pglite';
  }
  return mode;
}

async function ensureInitialized(): Promise<void> {
  if (getDbMode() === 'pg') {
    if (!pgPool) {
      pgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
      });
    }
  } else {
    if (!pgliteInstance) {
      const dataDir = path.resolve(process.cwd(), 'data', 'pgdata');
      fs.mkdirSync(dataDir, { recursive: true });
      pgliteInstance = new PGlite(dataDir);
      await pgliteInstance.waitReady;
    }
  }
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = []
): Promise<DbQueryResult<T>> {
  await ensureInitialized();
  if (pgPool) {
    const res = await pgPool.query<T>(sql, params);
    return { rows: res.rows, rowCount: res.rowCount ?? res.rows.length };
  }
  const res = await pgliteInstance!.query<T>(sql, params);
  return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
}

export async function execSql(sql: string): Promise<void> {
  await ensureInitialized();
  if (pgPool) {
    await pgPool.query(sql);
    return;
  }
  await pgliteInstance!.exec(sql);
}

export async function withTransaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
  await ensureInitialized();

  if (pgPool) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      const tx: DbClient = {
        async query<R extends QueryResultRow = QueryResultRow>(sql: string, params: unknown[] = []) {
          const res = await client.query<R>(sql, params);
          return { rows: res.rows, rowCount: res.rowCount ?? res.rows.length };
        },
        async exec(sql: string) {
          await client.query(sql);
        },
      };
      const result = await fn(tx);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  return pgliteInstance!.transaction(async (pgTx) => {
    const tx: DbClient = {
      async query<R extends QueryResultRow = QueryResultRow>(sql: string, params: unknown[] = []) {
        const res = await pgTx.query<R>(sql, params);
        return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
      },
      async exec(sql: string) {
        await pgTx.exec(sql);
      },
    };
    return fn(tx);
  });
}

export async function closeDb(): Promise<void> {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (pgliteInstance) {
    await pgliteInstance.close();
    pgliteInstance = null;
  }
}
