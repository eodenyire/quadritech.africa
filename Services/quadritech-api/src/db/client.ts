import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { config } from "@/config";
import * as schema from "./schema";

let db: ReturnType<typeof drizzle> | null = null;
let pool: mysql.Pool | null = null;

async function initializeDb() {
  if (db) return db;

  try {
    pool = mysql.createPool({
      uri: config.database.url,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    db = drizzle(pool, { schema, mode: "default" });
    console.log("✓ Database connected successfully");
    return db;
  } catch (error) {
    console.error("✗ Failed to connect to database:", error);
    throw error;
  }
}

export async function getDb() {
  if (!db) {
    await initializeDb();
  }
  return db;
}

export async function closeDb() {
  if (pool) {
    await pool.end();
    db = null;
    pool = null;
  }
}

export { schema };
