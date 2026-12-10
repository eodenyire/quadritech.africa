import type { Config } from "drizzle-kit";

export default {
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "mysql2",
  dbCredentials: {
    url: process.env.DATABASE_URL || "mysql://root@localhost:3306/quadritech_data",
  },
  tablesFilter: ["data_*", "analytics_*", "pipeline_*", "report_*", "audit_*", "query_*", "user_*", "transformation_*"],
} satisfies Config;
