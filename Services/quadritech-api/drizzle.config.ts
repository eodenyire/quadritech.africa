import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  driver: "mysql2",
  dbCredentials: {
    connectionString: process.env.DATABASE_URL || "mysql://root:password@localhost:3306/quadritech_api",
  },
  strict: true,
  verbose: true,
});
