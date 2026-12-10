import {
  int,
  varchar,
  text,
  timestamp,
  boolean,
  decimal,
  json,
  mysqlTable,
  primaryKey,
  index,
  datetime,
  enum as mysqlEnum,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

// Data Sources Table
export const dataSources = mysqlTable(
  "data_sources",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    type: mysqlEnum("type", [
      "database",
      "api",
      "s3",
      "kafka",
      "csv",
      "json",
    ]).notNull(),
    description: text("description"),
    connectionConfig: json("connection_config").notNull(),
    credentialsEncrypted: text("credentials_encrypted").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    lastTestedAt: timestamp("last_tested_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    typeIdx: index("idx_type").on(table.type),
    activeIdx: index("idx_active").on(table.isActive),
  })
);

// Data Pipelines Table
export const dataPipelines = mysqlTable(
  "data_pipelines",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    sourceId: varchar("source_id", { length: 36 }).notNull(),
    targetTableId: varchar("target_table_id", { length: 36 }),
    status: mysqlEnum("status", [
      "draft",
      "scheduled",
      "running",
      "paused",
      "failed",
    ])
      .default("draft")
      .notNull(),
    transformationRules: json("transformation_rules"),
    schedule: varchar("schedule", { length: 100 }), // Cron expression
    isActive: boolean("is_active").default(true).notNull(),
    createdBy: varchar("created_by", { length: 36 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    sourceIdx: index("idx_source_id").on(table.sourceId),
    statusIdx: index("idx_status").on(table.status),
  })
);

// Pipeline Runs Table
export const pipelineRuns = mysqlTable(
  "pipeline_runs",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    pipelineId: varchar("pipeline_id", { length: 36 }).notNull(),
    status: mysqlEnum("status", [
      "pending",
      "running",
      "completed",
      "failed",
      "skipped",
    ])
      .default("pending")
      .notNull(),
    recordsProcessed: int("records_processed").default(0),
    recordsFailed: int("records_failed").default(0),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at"),
    completedAt: timestamp("completed_at"),
    duration: int("duration"), // milliseconds
    executionLog: json("execution_log"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    pipelineIdx: index("idx_pipeline_id").on(table.pipelineId),
    statusIdx: index("idx_run_status").on(table.status),
  })
);

// Data Warehouse Tables
export const dataWarehouseTables = mysqlTable(
  "data_warehouse_tables",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull().unique(),
    description: text("description"),
    schema: varchar("schema", { length: 100 }).default("warehouse").notNull(),
    tableDefinition: json("table_definition").notNull(), // Column definitions
    totalRecords: int("total_records").default(0),
    totalSize: decimal("total_size", { precision: 20, scale: 2 }).default(
      0.0
    ),
    lastRefreshedAt: timestamp("last_refreshed_at"),
    isPublic: boolean("is_public").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    schemaIdx: index("idx_schema").on(table.schema),
    publicIdx: index("idx_public").on(table.isPublic),
  })
);

// Analytics Dashboards Table
export const analyticsDashboards = mysqlTable(
  "analytics_dashboards",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    layout: json("layout").notNull(), // Dashboard layout config
    refreshInterval: int("refresh_interval").default(300), // seconds
    isPublic: boolean("is_public").default(false).notNull(),
    ownerId: varchar("owner_id", { length: 36 }).notNull(),
    sharedWith: json("shared_with"), // Array of user IDs
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    ownerIdx: index("idx_owner_id").on(table.ownerId),
    publicIdx: index("idx_dashboard_public").on(table.isPublic),
  })
);

// Dashboard Widgets Table
export const dashboardWidgets = mysqlTable(
  "dashboard_widgets",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    dashboardId: varchar("dashboard_id", { length: 36 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    type: mysqlEnum("type", [
      "chart",
      "table",
      "metric",
      "gauge",
      "heatmap",
      "timeline",
    ])
      .notNull(),
    query: text("query").notNull(), // SQL query
    queryConfig: json("query_config"), // Query parameters
    widgetConfig: json("widget_config").notNull(), // Visualization config
    position: json("position").notNull(), // x, y coordinates
    size: json("size").notNull(), // width, height
    cacheExpiry: int("cache_expiry").default(300), // seconds
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    dashboardIdx: index("idx_dashboard_id").on(table.dashboardId),
  })
);

// Reports Table
export const reports = mysqlTable(
  "reports",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    dashboardId: varchar("dashboard_id", { length: 36 }),
    templateId: varchar("template_id", { length: 36 }),
    format: mysqlEnum("format", ["pdf", "excel", "powerpoint", "html"]).notNull(),
    status: mysqlEnum("status", ["draft", "generated", "scheduled", "archived"])
      .default("draft")
      .notNull(),
    generatedUrl: varchar("generated_url", { length: 500 }),
    generatedAt: timestamp("generated_at"),
    createdBy: varchar("created_by", { length: 36 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    dashboardIdx: index("idx_report_dashboard_id").on(table.dashboardId),
    statusIdx: index("idx_report_status").on(table.status),
  })
);

// Report Schedules Table
export const reportSchedules = mysqlTable(
  "report_schedules",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    reportId: varchar("report_id", { length: 36 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    schedule: varchar("schedule", { length: 100 }).notNull(), // Cron expression
    recipients: json("recipients").notNull(), // Array of emails
    isActive: boolean("is_active").default(true).notNull(),
    lastExecutedAt: timestamp("last_executed_at"),
    nextExecutedAt: timestamp("next_executed_at"),
    executionCount: int("execution_count").default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    reportIdx: index("idx_schedule_report_id").on(table.reportId),
    activeIdx: index("idx_schedule_active").on(table.isActive),
  })
);

// Data Quality Metrics Table
export const dataQualityMetrics = mysqlTable(
  "data_quality_metrics",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    tableId: varchar("table_id", { length: 36 }).notNull(),
    metricType: mysqlEnum("metric_type", [
      "null_count",
      "duplicate_count",
      "pattern_violation",
      "range_violation",
      "referential_integrity",
    ]).notNull(),
    value: decimal("value", { precision: 20, scale: 2 }).notNull(),
    threshold: decimal("threshold", { precision: 20, scale: 2 }),
    status: mysqlEnum("status", ["pass", "warning", "fail"]).notNull(),
    details: json("details"),
    checkedAt: timestamp("checked_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    tableIdx: index("idx_quality_table_id").on(table.tableId),
    statusIdx: index("idx_quality_status").on(table.status),
  })
);

// Transformation Rules Table
export const transformationRules = mysqlTable(
  "transformation_rules",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    ruleType: mysqlEnum("rule_type", [
      "mapping",
      "filter",
      "aggregation",
      "join",
      "split",
      "merge",
    ]).notNull(),
    sourceField: varchar("source_field", { length: 255 }),
    targetField: varchar("target_field", { length: 255 }),
    transformation: json("transformation").notNull(), // Rule definition
    isActive: boolean("is_active").default(true).notNull(),
    priority: int("priority").default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    activeIdx: index("idx_transform_active").on(table.isActive),
    priorityIdx: index("idx_transform_priority").on(table.priority),
  })
);

// Audit Log Table
export const auditLog = mysqlTable(
  "audit_log",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    action: varchar("action", { length: 100 }).notNull(),
    entityType: varchar("entity_type", { length: 100 }).notNull(),
    entityId: varchar("entity_id", { length: 36 }).notNull(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    changes: json("changes"), // Before/after values
    metadata: json("metadata"), // Additional context
    ipAddress: varchar("ip_address", { length: 45 }),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    entityIdx: index("idx_entity_type_id").on(table.entityType, table.entityId),
    userIdx: index("idx_user_id").on(table.userId),
    actionIdx: index("idx_action").on(table.action),
    createdIdx: index("idx_created_at").on(table.createdAt),
  })
);

// Query Cache Table
export const queryCache = mysqlTable(
  "query_cache",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    queryHash: varchar("query_hash", { length: 64 }).unique().notNull(),
    query: text("query").notNull(),
    result: json("result").notNull(),
    rowCount: int("row_count").default(0),
    executionTime: int("execution_time"), // milliseconds
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    expiresIdx: index("idx_expires_at").on(table.expiresAt),
    hashIdx: index("idx_query_hash").on(table.queryHash),
  })
);

// Data Lineage Table
export const dataLineage = mysqlTable(
  "data_lineage",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    sourceId: varchar("source_id", { length: 36 }).notNull(),
    targetId: varchar("target_id", { length: 36 }).notNull(),
    pipelineId: varchar("pipeline_id", { length: 36 }).notNull(),
    lineageType: mysqlEnum("lineage_type", [
      "extraction",
      "transformation",
      "loading",
    ]).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    sourceIdx: index("idx_lineage_source").on(table.sourceId),
    targetIdx: index("idx_lineage_target").on(table.targetId),
    pipelineIdx: index("idx_lineage_pipeline").on(table.pipelineId),
  })
);

// User Preferences Table
export const userPreferences = mysqlTable(
  "user_preferences",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 }).notNull().unique(),
    favoriteDashboards: json("favorite_dashboards"), // Array of dashboard IDs
    theme: mysqlEnum("theme", ["light", "dark"]).default("light"),
    timezone: varchar("timezone", { length: 50 }).default("UTC"),
    preferences: json("preferences"), // Other custom preferences
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    userIdx: index("idx_user_preferences").on(table.userId),
  })
);

export type DataSource = typeof dataSources.$inferSelect;
export type DataSourceInsert = typeof dataSources.$inferInsert;
export type DataPipeline = typeof dataPipelines.$inferSelect;
export type DataPipelineInsert = typeof dataPipelines.$inferInsert;
export type PipelineRun = typeof pipelineRuns.$inferSelect;
export type PipelineRunInsert = typeof pipelineRuns.$inferInsert;
export type AnalyticsDashboard = typeof analyticsDashboards.$inferSelect;
export type AnalyticsDashboardInsert = typeof analyticsDashboards.$inferInsert;
export type Report = typeof reports.$inferSelect;
export type ReportInsert = typeof reports.$inferInsert;
export type AuditLogEntry = typeof auditLog.$inferSelect;
export type AuditLogInsert = typeof auditLog.$inferInsert;
