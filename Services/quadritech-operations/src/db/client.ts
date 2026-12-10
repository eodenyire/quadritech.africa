import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { logger } from "@/utils/logger";

let db: ReturnType<typeof drizzle> | null = null;

export function initDatabase() {
  if (db) return db;

  const connectionString =
    process.env.DATABASE_URL ||
    "postgresql://user:password@localhost:5432/quadritech_ops";

  const pool = new Pool({
    connectionString,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });

  pool.on("error", (err) => {
    logger.error({ err }, "Unexpected error on idle client");
  });

  db = drizzle(pool, { schema });
  logger.info("Database connection initialized");

  return db;
}

export function getDatabase() {
  if (!db) {
    throw new Error("Database not initialized. Call initDatabase() first.");
  }
  return db;
}

export { schema };
