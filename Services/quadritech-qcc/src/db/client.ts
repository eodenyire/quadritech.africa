import { drizzle } from "drizzle-orm/mysql2/driver";
import mysql from "mysql2/promise";
import * as schema from "./schema";

let db: ReturnType<typeof drizzle> | null = null;

export async function getDB() {
  if (!db) {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || "localhost",
      port: parseInt(process.env.DB_PORT || "3306"),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "quadritech_qcc",
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    db = drizzle(connection, { schema, mode: "default" });
  }

  return db;
}

export async function closeDB() {
  if (db) {
    // Drizzle doesn't expose connection closing directly
    // Connection will be closed when process exits
    db = null;
  }
}

export { schema };
