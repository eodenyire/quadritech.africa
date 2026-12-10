import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { env } from "../env.js";
import * as schema from "./schema.js";

let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;

export async function initializeDatabase() {
  if (_db) return _db;

  try {
    const connection = await mysql.createConnection(env.DATABASE_URL);
    _db = drizzle(connection, { schema });
    console.log("✓ Database initialized");
    return _db;
  } catch (error) {
    console.error("✗ Failed to initialize database:", error);
    throw error;
  }
}

export function getDb() {
  if (!_db) {
    throw new Error("Database not initialized. Call initializeDatabase() first.");
  }
  return _db;
}

export type Database = ReturnType<typeof drizzle<typeof schema>>;
