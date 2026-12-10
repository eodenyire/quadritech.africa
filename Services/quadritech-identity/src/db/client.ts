import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "./schema";

let _db: ReturnType<typeof drizzle> | null = null;

/**
 * Get or create the database connection
 */
export function getDb() {
  if (!_db) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not set");
    }
    _db = drizzle(url, { schema });
  }
  return _db;
}

/**
 * Close the database connection
 */
export async function closeDb() {
  if (_db) {
    // Drizzle doesn't expose a close method, but we can clear the reference
    _db = null;
  }
}
