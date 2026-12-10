import { Pool, PoolClient, QueryResult } from 'pg';
import dotenv from 'dotenv';
import pino from 'pino';

dotenv.config();

const logger = pino();

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/quadritech_agents',
      max: parseInt(process.env.DB_POOL_SIZE || '20'),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    pool.on('error', (err) => {
      logger.error('Unexpected error on idle client', err);
    });
  }

  return pool;
}

export async function query<T extends QueryResult>(
  text: string,
  values?: any[]
): Promise<T> {
  const client = await getPool().connect();

  try {
    logger.debug({ query: text, values }, 'Executing query');
    const result = await client.query(text, values);
    return result as T;
  } catch (error) {
    logger.error({ query: text, values, error }, 'Query failed');
    throw error;
  } finally {
    client.release();
  }
}

export async function transaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error({ error }, 'Transaction failed');
    throw error;
  } finally {
    client.release();
  }
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

// Health check
export async function healthCheck(): Promise<boolean> {
  try {
    const result = await query('SELECT NOW()');
    return result.rows.length > 0;
  } catch (error) {
    logger.error('Health check failed', error);
    return false;
  }
}
