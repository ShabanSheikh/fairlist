import { Pool, type PoolClient, type QueryResultRow } from "pg";

const globalForPg = globalThis as unknown as { fairlistPool?: Pool };

function createPool(): Pool {
  const connectionString =
    process.env.DATABASE_URL ??
    "postgresql://fairlist:fairlist_dev@127.0.0.1:5433/fairlist";
  return new Pool({ connectionString, max: 10 });
}

export function getPool(): Pool {
  if (!globalForPg.fairlistPool) {
    globalForPg.fairlistPool = createPool();
  }
  return globalForPg.fairlistPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<T[]> {
  const result = await getPool().query<T>(text, params);
  return result.rows;
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const value = await fn(client);
    await client.query("COMMIT");
    return value;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function checkDbReady(): Promise<boolean> {
  try {
    await queryOne("SELECT 1 AS ok");
    return true;
  } catch {
    return false;
  }
}