import {
  int,
  varchar,
  text,
  json,
  boolean,
  datetime,
  decimal,
  mysqlTable,
  primaryKey,
  index,
  bigint,
  enum as mysqlEnum,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

// Workflows - Core workflow definitions
export const workflows = mysqlTable(
  "workflows",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    workspaceId: varchar("workspace_id", { length: 36 }).notNull(),
    definitionJson: json("definition_json").$type<WorkflowDefinition>().notNull(),
    status: mysqlEnum("status", ["draft", "published", "archived"]).default("draft").notNull(),
    isTemplate: boolean("is_template").default(false).notNull(),
    createdBy: varchar("created_by", { length: 36 }).notNull(),
    updatedAt: datetime("updated_at").notNull().$defaultFn(() => new Date()),
    publishedAt: datetime("published_at"),
    createdAt: datetime("created_at").notNull().$defaultFn(() => new Date()),
  },
  (table) => ({
    workspaceIdIdx: index("idx_workflows_workspace_id").on(table.workspaceId),
    statusIdx: index("idx_workflows_status").on(table.status),
    isTemplateIdx: index("idx_workflows_is_template").on(table.isTemplate),
  })
);

// Workflow Steps - Individual steps within a workflow
export const workflowSteps = mysqlTable(
  "workflow_steps",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    workflowId: varchar("workflow_id", { length: 36 }).notNull(),
    stepNumber: int("step_number").notNull(),
    stepType: varchar("step_type", { length: 100 }).notNull(), // "api_call", "conditional", "approval", "loop", etc.
    name: varchar("name", { length: 255 }).notNull(),
    configJson: json("config_json").$type<StepConfig>().notNull(),
    timeoutSeconds: int("timeout_seconds").default(300),
    retryCount: int("retry_count").default(0),
    nextStepId: varchar("next_step_id", { length: 36 }),
    errorStepId: varchar("error_step_id", { length: 36 }),
    createdAt: datetime("created_at").notNull().$defaultFn(() => new Date()),
  },
  (table) => ({
    workflowIdIdx: index("idx_workflow_steps_workflow_id").on(table.workflowId),
  })
);

// Workflow Triggers - Events that trigger workflow execution
export const workflowTriggers = mysqlTable(
  "workflow_triggers",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    workflowId: varchar("workflow_id", { length: 36 }).notNull(),
    triggerType: varchar("trigger_type", { length: 100 }).notNull(), // "webhook", "schedule", "manual", "event"
    triggerConfig: json("trigger_config").$type<TriggerConfig>().notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: datetime("created_at").notNull().$defaultFn(() => new Date()),
    updatedAt: datetime("updated_at").notNull().$defaultFn(() => new Date()),
  },
  (table) => ({
    workflowIdIdx: index("idx_workflow_triggers_workflow_id").on(table.workflowId),
  })
);

// Workflow Executions - Instance of a workflow run
export const workflowExecutions = mysqlTable(
  "workflow_executions",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    workflowId: varchar("workflow_id", { length: 36 }).notNull(),
    status: mysqlEnum("status", ["pending", "running", "completed", "failed", "cancelled"]).default("pending").notNull(),
    startedAt: datetime("started_at").notNull().$defaultFn(() => new Date()),
    completedAt: datetime("completed_at"),
    resultData: json("result_data").$type<Record<string, unknown>>(),
    errorLog: json("error_log").$type<ErrorLog[]>(),
    inputData: json("input_data").$type<Record<string, unknown>>(),
    triggeredBy: varchar("triggered_by", { length: 36 }),
    durationMs: bigint("duration_ms", { mode: "number" }),
  },
  (table) => ({
    workflowIdIdx: index("idx_workflow_executions_workflow_id").on(table.workflowId),
    statusIdx: index("idx_workflow_executions_status").on(table.status),
    startedAtIdx: index("idx_workflow_executions_started_at").on(table.startedAt),
  })
);

// Workflow Step Runs - Execution details for each step
export const workflowStepRuns = mysqlTable(
  "workflow_step_runs",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    executionId: varchar("execution_id", { length: 36 }).notNull(),
    stepId: varchar("step_id", { length: 36 }).notNull(),
    status: mysqlEnum("status", ["pending", "running", "completed", "failed", "skipped"]).default("pending").notNull(),
    startedAt: datetime("started_at"),
    completedAt: datetime("completed_at"),
    durationMs: bigint("duration_ms", { mode: "number" }),
    outputData: json("output_data").$type<Record<string, unknown>>(),
    errorMessage: text("error_message"),
    retryAttempt: int("retry_attempt").default(0),
  },
  (table) => ({
    executionIdIdx: index("idx_workflow_step_runs_execution_id").on(table.executionId),
    stepIdIdx: index("idx_workflow_step_runs_step_id").on(table.stepId),
  })
);

// Automation Rules - Conditions and actions for automatic execution
export const automationRules = mysqlTable(
  "automation_rules",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    workspaceId: varchar("workspace_id", { length: 36 }).notNull(),
    conditionJson: json("condition_json").$type<AutomationCondition>().notNull(),
    actionConfig: json("action_config").$type<AutomationAction>().notNull(),
    isEnabled: boolean("is_enabled").default(true).notNull(),
    createdBy: varchar("created_by", { length: 36 }).notNull(),
    updatedAt: datetime("updated_at").notNull().$defaultFn(() => new Date()),
    createdAt: datetime("created_at").notNull().$defaultFn(() => new Date()),
  },
  (table) => ({
    workspaceIdIdx: index("idx_automation_rules_workspace_id").on(table.workspaceId),
    isEnabledIdx: index("idx_automation_rules_is_enabled").on(table.isEnabled),
  })
);

// Automation Runs - Record of automation rule executions
export const automationRuns = mysqlTable(
  "automation_runs",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    ruleId: varchar("rule_id", { length: 36 }).notNull(),
    triggeredAt: datetime("triggered_at").notNull().$defaultFn(() => new Date()),
    success: boolean("success").notNull(),
    resultData: json("result_data").$type<Record<string, unknown>>(),
    errorMessage: text("error_message"),
  },
  (table) => ({
    ruleIdIdx: index("idx_automation_runs_rule_id").on(table.ruleId),
    triggeredAtIdx: index("idx_automation_runs_triggered_at").on(table.triggeredAt),
  })
);

// BPMN Process Definitions
export const processDefinitions = mysqlTable(
  "process_definitions",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    bpmnXml: text("bpmn_xml").notNull(),
    createdBy: varchar("created_by", { length: 36 }).notNull(),
    version: int("version").default(1).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    updatedAt: datetime("updated_at").notNull().$defaultFn(() => new Date()),
    createdAt: datetime("created_at").notNull().$defaultFn(() => new Date()),
  },
  (table) => ({
    isActiveIdx: index("idx_process_definitions_is_active").on(table.isActive),
  })
);

// Process Instances - Running BPMN processes
export const processInstances = mysqlTable(
  "process_instances",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    processId: varchar("process_id", { length: 36 }).notNull(),
    startedBy: varchar("started_by", { length: 36 }).notNull(),
    status: mysqlEnum("status", ["running", "completed", "terminated", "suspended"]).default("running").notNull(),
    startedAt: datetime("started_at").notNull().$defaultFn(() => new Date()),
    completedAt: datetime("completed_at"),
    variablesJson: json("variables_json").$type<Record<string, unknown>>().notNull(),
  },
  (table) => ({
    processIdIdx: index("idx_process_instances_process_id").on(table.processId),
    statusIdx: index("idx_process_instances_status").on(table.status),
  })
);

// Step Templates - Reusable step configurations
export const stepTemplates = mysqlTable(
  "step_templates",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    stepType: varchar("step_type", { length: 100 }).notNull(),
    configTemplate: json("config_template").$type<Record<string, unknown>>().notNull(),
    documentation: text("documentation"),
    category: varchar("category", { length: 100 }).default("general"),
    createdAt: datetime("created_at").notNull().$defaultFn(() => new Date()),
  },
  (table) => ({
    stepTypeIdx: index("idx_step_templates_step_type").on(table.stepType),
    categoryIdx: index("idx_step_templates_category").on(table.category),
  })
);

// Flow Audit Log - Comprehensive audit trail
export const flowAuditLog = mysqlTable(
  "flow_audit_log",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    actorId: varchar("actor_id", { length: 36 }).notNull(),
    action: varchar("action", { length: 100 }).notNull(), // "created", "updated", "executed", "deleted"
    resourceType: varchar("resource_type", { length: 100 }).notNull(), // "workflow", "automation", "execution"
    resourceId: varchar("resource_id", { length: 36 }).notNull(),
    changes: json("changes").$type<Record<string, unknown>>(),
    timestamp: datetime("timestamp").notNull().$defaultFn(() => new Date()),
  },
  (table) => ({
    actorIdIdx: index("idx_flow_audit_log_actor_id").on(table.actorId),
    resourceTypeIdx: index("idx_flow_audit_log_resource_type").on(table.resourceType),
    resourceIdIdx: index("idx_flow_audit_log_resource_id").on(table.resourceId),
    timestampIdx: index("idx_flow_audit_log_timestamp").on(table.timestamp),
  })
);

// Flow Analytics - Performance metrics
export const flowAnalytics = mysqlTable(
  "flow_analytics",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    workflowId: varchar("workflow_id", { length: 36 }).notNull(),
    date: datetime("date").notNull(),
    totalRuns: int("total_runs").default(0),
    successfulRuns: int("successful_runs").default(0),
    failedRuns: int("failed_runs").default(0),
    successRate: decimal("success_rate", { precision: 5, scale: 2 }),
    avgDurationMs: decimal("avg_duration_ms", { precision: 12, scale: 2 }),
    minDurationMs: bigint("min_duration_ms", { mode: "number" }),
    maxDurationMs: bigint("max_duration_ms", { mode: "number" }),
  },
  (table) => ({
    workflowIdIdx: index("idx_flow_analytics_workflow_id").on(table.workflowId),
    dateIdx: index("idx_flow_analytics_date").on(table.date),
  })
);

// Type definitions
export type Workflow = typeof workflows.$inferSelect;
export type InsertWorkflow = typeof workflows.$inferInsert;

export type WorkflowStep = typeof workflowSteps.$inferSelect;
export type InsertWorkflowStep = typeof workflowSteps.$inferInsert;

export type WorkflowTrigger = typeof workflowTriggers.$inferSelect;
export type InsertWorkflowTrigger = typeof workflowTriggers.$inferInsert;

export type WorkflowExecution = typeof workflowExecutions.$inferSelect;
export type InsertWorkflowExecution = typeof workflowExecutions.$inferInsert;

export type WorkflowStepRun = typeof workflowStepRuns.$inferSelect;
export type InsertWorkflowStepRun = typeof workflowStepRuns.$inferInsert;

export type AutomationRule = typeof automationRules.$inferSelect;
export type InsertAutomationRule = typeof automationRules.$inferInsert;

export type AutomationRun = typeof automationRuns.$inferSelect;
export type InsertAutomationRun = typeof automationRuns.$inferInsert;

export type ProcessDefinition = typeof processDefinitions.$inferSelect;
export type InsertProcessDefinition = typeof processDefinitions.$inferInsert;

export type ProcessInstance = typeof processInstances.$inferSelect;
export type InsertProcessInstance = typeof processInstances.$inferInsert;

export type StepTemplate = typeof stepTemplates.$inferSelect;
export type InsertStepTemplate = typeof stepTemplates.$inferInsert;

export type FlowAuditLogEntry = typeof flowAuditLog.$inferSelect;
export type InsertFlowAuditLogEntry = typeof flowAuditLog.$inferInsert;

export type FlowAnalytics = typeof flowAnalytics.$inferSelect;
export type InsertFlowAnalytics = typeof flowAnalytics.$inferInsert;

// Domain models for JSON configurations
export interface WorkflowDefinition {
  name: string;
  description?: string;
  steps: StepDefinition[];
  variables?: Record<string, unknown>;
  tags?: string[];
}

export interface StepDefinition {
  id: string;
  name: string;
  type: string;
  config: StepConfig;
  timeout?: number;
  retry?: number;
  next?: string;
  error?: string;
}

export interface StepConfig {
  [key: string]: unknown;
  method?: string;
  url?: string;
  headers?: Record<string, string>;
  body?: unknown;
  condition?: string;
  branchTrue?: string;
  branchFalse?: string;
}

export interface TriggerConfig {
  [key: string]: unknown;
  cron?: string;
  webhook?: { path: string; method: string };
  event?: { source: string; type: string };
  manual?: boolean;
}

export interface AutomationCondition {
  operator: "and" | "or";
  conditions: Array<{
    field: string;
    operator: "equals" | "contains" | "gt" | "lt" | "gte" | "lte";
    value: unknown;
  }>;
}

export interface AutomationAction {
  type: "execute_workflow" | "send_notification" | "create_incident";
  workflowId?: string;
  config?: Record<string, unknown>;
}

export interface ErrorLog {
  timestamp: Date;
  stepId?: string;
  message: string;
  code?: string;
  details?: Record<string, unknown>;
}
