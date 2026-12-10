import {
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  bigint,
  boolean,
  decimal,
  index,
} from "drizzle-orm/mysql-core";

/**
 * Operations Workflows — Automated operation workflows
 */
export const operationsWorkflows = mysqlTable(
  "ops_workflows",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    status: mysqlEnum("status", ["active", "paused", "archived"]).default("active").notNull(),
    triggerConfig: json("triggerConfig").$type<Record<string, unknown>>().notNull(),
    actionConfig: json("actionConfig").$type<Record<string, unknown>>().notNull(),
    createdBy: int("createdBy").notNull(),
    archived: boolean("archived").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("ops_workflows_workspace_idx").on(table.workspaceId),
    statusIdx: index("ops_workflows_status_idx").on(table.status),
  })
);

export type OperationsWorkflow = typeof operationsWorkflows.$inferSelect;
export type InsertOperationsWorkflow = typeof operationsWorkflows.$inferInsert;

/**
 * Workflow Runs — Execution history of workflows
 */
export const workflowRuns = mysqlTable(
  "ops_workflow_runs",
  {
    id: int("id").autoincrement().primaryKey(),
    workflowId: int("workflowId").notNull().references(() => operationsWorkflows.id),
    status: mysqlEnum("status", ["pending", "running", "success", "failed", "cancelled"]).default("pending").notNull(),
    startedAt: timestamp("startedAt").defaultNow().notNull(),
    completedAt: timestamp("completedAt"),
    resultData: json("resultData").$type<Record<string, unknown>>(),
    errorLog: text("errorLog"),
    duration: int("duration"), // milliseconds
  },
  (table) => ({
    workflowIdx: index("ops_workflow_runs_workflow_idx").on(table.workflowId),
    statusIdx: index("ops_workflow_runs_status_idx").on(table.status),
  })
);

export type WorkflowRun = typeof workflowRuns.$inferSelect;
export type InsertWorkflowRun = typeof workflowRuns.$inferInsert;

/**
 * Incidents — Issue tracking and incident management
 */
export const incidents = mysqlTable(
  "ops_incidents",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    description: text("description"),
    severity: mysqlEnum("severity", ["critical", "high", "medium", "low"]).notNull(),
    status: mysqlEnum("status", ["open", "investigating", "identified", "resolved", "closed"]).default("open").notNull(),
    assignedTo: int("assignedTo"),
    createdBy: int("createdBy").notNull(),
    rootCause: text("rootCause"),
    resolution: text("resolution"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    resolvedAt: timestamp("resolvedAt"),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("ops_incidents_workspace_idx").on(table.workspaceId),
    severityIdx: index("ops_incidents_severity_idx").on(table.severity),
    statusIdx: index("ops_incidents_status_idx").on(table.status),
  })
);

export type Incident = typeof incidents.$inferSelect;
export type InsertIncident = typeof incidents.$inferInsert;

/**
 * Incident Timeline — Event history for incidents
 */
export const incidentTimeline = mysqlTable(
  "ops_incident_timeline",
  {
    id: bigint("id", { mode: "bigint" }).autoincrement().primaryKey(),
    incidentId: int("incidentId").notNull().references(() => incidents.id),
    eventType: varchar("eventType", { length: 100 }).notNull(), // e.g., "created", "status_changed", "severity_updated"
    description: text("description"),
    actorId: int("actorId"),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => ({
    incidentIdx: index("ops_incident_timeline_incident_idx").on(table.incidentId),
  })
);

export type IncidentTimeline = typeof incidentTimeline.$inferSelect;
export type InsertIncidentTimeline = typeof incidentTimeline.$inferInsert;

/**
 * Automations — Automation rules
 */
export const automations = mysqlTable(
  "ops_automations",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    ruleConfig: json("ruleConfig").$type<Record<string, unknown>>().notNull(),
    actionConfig: json("actionConfig").$type<Record<string, unknown>>().notNull(),
    enabled: boolean("enabled").default(true).notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("ops_automations_workspace_idx").on(table.workspaceId),
    enabledIdx: index("ops_automations_enabled_idx").on(table.enabled),
  })
);

export type Automation = typeof automations.$inferSelect;
export type InsertAutomation = typeof automations.$inferInsert;

/**
 * Automation Executions — Execution history
 */
export const automationExecutions = mysqlTable(
  "ops_automation_executions",
  {
    id: int("id").autoincrement().primaryKey(),
    automationId: int("automationId").notNull().references(() => automations.id),
    triggeredAt: timestamp("triggeredAt").defaultNow().notNull(),
    success: boolean("success").notNull(),
    resultData: json("resultData").$type<Record<string, unknown>>(),
    errorMessage: text("errorMessage"),
  },
  (table) => ({
    automationIdx: index("ops_automation_executions_automation_idx").on(table.automationId),
  })
);

export type AutomationExecution = typeof automationExecutions.$inferSelect;
export type InsertAutomationExecution = typeof automationExecutions.$inferInsert;

/**
 * Infrastructure Checks — Health checks for systems
 */
export const infrastructureChecks = mysqlTable(
  "ops_infrastructure_checks",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    checkType: varchar("checkType", { length: 100 }).notNull(), // e.g., "api_health", "db_connection", "disk_space"
    name: varchar("name", { length: 255 }).notNull(),
    intervalSeconds: int("intervalSeconds").default(300).notNull(), // Check every 5 mins by default
    lastRun: timestamp("lastRun"),
    status: mysqlEnum("status", ["healthy", "degraded", "unhealthy", "unknown"]).default("unknown").notNull(),
    nextRun: timestamp("nextRun"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("ops_infrastructure_checks_workspace_idx").on(table.workspaceId),
    statusIdx: index("ops_infrastructure_checks_status_idx").on(table.status),
  })
);

export type InfrastructureCheck = typeof infrastructureChecks.$inferSelect;
export type InsertInfrastructureCheck = typeof infrastructureChecks.$inferInsert;

/**
 * Check Results — Historical check results
 */
export const checkResults = mysqlTable(
  "ops_check_results",
  {
    id: int("id").autoincrement().primaryKey(),
    checkId: int("checkId").notNull().references(() => infrastructureChecks.id),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
    status: mysqlEnum("status", ["healthy", "degraded", "unhealthy"]).notNull(),
    responseTime: int("responseTime"), // milliseconds
    details: json("details").$type<Record<string, unknown>>(),
  },
  (table) => ({
    checkIdx: index("ops_check_results_check_idx").on(table.checkId),
    statusIdx: index("ops_check_results_status_idx").on(table.status),
  })
);

export type CheckResult = typeof checkResults.$inferSelect;
export type InsertCheckResult = typeof checkResults.$inferInsert;

/**
 * Operational Metrics — System metrics
 */
export const operationalMetrics = mysqlTable(
  "ops_operational_metrics",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    metricName: varchar("metricName", { length: 255 }).notNull(),
    value: decimal("value", { precision: 20, scale: 4 }).notNull(),
    unit: varchar("unit", { length: 50 }).notNull(),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
    sourceService: varchar("sourceService", { length: 100 }),
  },
  (table) => ({
    workspaceMetricIdx: index("ops_operational_metrics_workspace_metric_idx").on(
      table.workspaceId,
      table.metricName
    ),
    timestampIdx: index("ops_operational_metrics_timestamp_idx").on(table.timestamp),
  })
);

export type OperationalMetric = typeof operationalMetrics.$inferSelect;
export type InsertOperationalMetric = typeof operationalMetrics.$inferInsert;

/**
 * Alerts — System alerts
 */
export const alerts = mysqlTable(
  "ops_alerts",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    severity: mysqlEnum("severity", ["critical", "high", "medium", "low", "info"]).notNull(),
    message: text("message").notNull(),
    status: mysqlEnum("status", ["active", "acknowledged", "resolved"]).default("active").notNull(),
    resolvedAt: timestamp("resolvedAt"),
    metadata: json("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("ops_alerts_workspace_idx").on(table.workspaceId),
    severityIdx: index("ops_alerts_severity_idx").on(table.severity),
    statusIdx: index("ops_alerts_status_idx").on(table.status),
  })
);

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;

/**
 * Operations Audit Log — Complete audit trail
 */
export const operationsAuditLog = mysqlTable(
  "ops_audit_log",
  {
    id: bigint("id", { mode: "bigint" }).autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    actorId: int("actorId").notNull(),
    action: varchar("action", { length: 100 }).notNull(),
    resourceType: varchar("resourceType", { length: 100 }).notNull(),
    resourceId: varchar("resourceId", { length: 255 }),
    changes: json("changes").$type<Record<string, { before: unknown; after: unknown }>>(),
    metadata: json("metadata").$type<Record<string, unknown>>(),
    ipAddress: varchar("ipAddress", { length: 45 }),
    userAgent: text("userAgent"),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("ops_audit_log_workspace_idx").on(table.workspaceId),
    actorIdx: index("ops_audit_log_actor_idx").on(table.actorId),
    actionIdx: index("ops_audit_log_action_idx").on(table.action),
    timestampIdx: index("ops_audit_log_timestamp_idx").on(table.timestamp),
  })
);

export type OperationsAuditLog = typeof operationsAuditLog.$inferSelect;
export type InsertOperationsAuditLog = typeof operationsAuditLog.$inferInsert;
