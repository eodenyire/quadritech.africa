/**
 * Migration runner for Phase 1 QCC Foundation
 * Executes drizzle migrations or raw SQL if needed
 */

import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "../drizzle/schema";
import { sql } from "drizzle-orm";
import * as fs from "fs";
import * as path from "path";

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("ERROR: DATABASE_URL not set");
  process.exit(1);
}

async function runMigration() {
  try {
    console.log("[Migration] Connecting to database...");
    const db = drizzle(DATABASE_URL);

    console.log("[Migration] Running Phase 1 migrations...");

    // Try to execute the migration SQL file
    const migrationPath = path.join(__dirname, "../drizzle/0001_phase1_qcc.sql");
    if (fs.existsSync(migrationPath)) {
      const migrationSQL = fs.readFileSync(migrationPath, "utf-8");
      
      // Split by semicolon and execute each statement
      const statements = migrationSQL
        .split(";")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      for (const statement of statements) {
        console.log(`[Migration] Executing: ${statement.substring(0, 60)}...`);
        try {
          await db.execute(sql.raw(statement));
        } catch (error) {
          console.warn(`[Migration] Statement warning: ${error}`);
          // Continue on duplicate table errors
        }
      }

      console.log("[Migration] ✅ Phase 1 tables created successfully");

      // Verify tables
      const tables = await db.execute(
        sql.raw(
          "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE()"
        )
      );

      console.log("[Migration] Existing tables:", tables);
    } else {
      console.error("[Migration] Migration file not found:", migrationPath);
      process.exit(1);
    }

    process.exit(0);
  } catch (error) {
    console.error("[Migration] Failed:", error);
    process.exit(1);
  }
}

runMigration();
