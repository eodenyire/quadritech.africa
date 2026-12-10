import {
  mysqlTable,
  varchar,
  text,
  json,
  timestamp,
  boolean,
  int,
  decimal,
  index,
  foreignKey,
} from 'drizzle-orm/mysql-core';

// ==================== WORKFLOWS ====================
export const workflows = mysqlTable(
  'workflows',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 36 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    definition: json('definition').notNull(), // DAG of steps
    status: varchar('status', { length: 50 }).default('draft'), // draft, published, archived
    version: int('version').default(1),
    triggerType: varchar('trigger_type', { length: 50 }), // manual, scheduled, event-based
    createdBy: varchar('created_by', { length: 36 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').onUpdateNow(),
    archived: boolean('archived').default(false),
  },
  (table) => ({
    workspaceIdx: index('workspace_idx').on(table.workspaceId),
    createdByIdx: index('created_by_idx').on(table.createdBy),
    statusIdx: index('status_idx').on(table.status),
    archivedIdx: index('archived_idx').on(table.archived),
  })
);

// ==================== WORKFLOW STEPS ====================
export const workflowSteps = mysqlTable(
  'workflow_steps',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 36 }).notNull(),
    workflowId: varchar('workflow_id', { length: 36 }).notNull(),
    stepName: varchar('step_name', { length: 255 }).notNull(),
    description: text('description'),
    stepType: varchar('step_type', { length: 50 }), // action, condition, loop, trigger
    actionType: varchar('action_type', { length: 100 }), // http, database, service-call, etc
    configuration: json('configuration').notNull(), // Step-specific config
    inputs: json('inputs'), // Input variable mapping
    outputs: json('outputs'), // Output variable mapping
    errorHandling: json('error_handling'), // Retry, timeout, fallback config
    order: int('order').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').onUpdateNow(),
  },
  (table) => ({
    workflowIdx: index('workflow_idx').on(table.workflowId),
    workspaceIdx: index('workspace_idx').on(table.workspaceId),
  })
);

// ==================== WORKFLOW EXECUTIONS ====================
export const workflowExecutions = mysqlTable(
  'workflow_executions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 36 }).notNull(),
    workflowId: varchar('workflow_id', { length: 36 }).notNull(),
    status: varchar('status', { length: 50 }), // pending, running, completed, failed, cancelled
    startedAt: timestamp('started_at'),
    completedAt: timestamp('completed_at'),
    duration: int('duration'), // in milliseconds
    totalSteps: int('total_steps'),
    completedSteps: int('completed_steps'),
    failedSteps: int('failed_steps'),
    input: json('input'), // Initial input data
    output: json('output'), // Final output data
    error: text('error'), // Error message if failed
    retryCount: int('retry_count').default(0),
    createdBy: varchar('created_by', { length: 36 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    workflowIdx: index('workflow_idx').on(table.workflowId),
    workspaceIdx: index('workspace_idx').on(table.workspaceId),
    statusIdx: index('status_idx').on(table.status),
    createdAtIdx: index('created_at_idx').on(table.createdAt),
  })
);

// ==================== WORKFLOW EXECUTION LOGS ====================
export const workflowExecutionLogs = mysqlTable(
  'workflow_execution_logs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 36 }).notNull(),
    executionId: varchar('execution_id', { length: 36 }).notNull(),
    stepId: varchar('step_id', { length: 36 }).notNull(),
    status: varchar('status', { length: 50 }), // pending, running, completed, failed
    input: json('input'),
    output: json('output'),
    error: text('error'),
    startedAt: timestamp('started_at'),
    completedAt: timestamp('completed_at'),
    duration: int('duration'), // milliseconds
    timestamp: timestamp('timestamp').defaultNow(),
  },
  (table) => ({
    executionIdx: index('execution_idx').on(table.executionId),
    workspaceIdx: index('workspace_idx').on(table.workspaceId),
    stepIdx: index('step_idx').on(table.stepId),
  })
);

// ==================== WORKFLOW SCHEDULES ====================
export const workflowSchedules = mysqlTable(
  'workflow_schedules',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 36 }).notNull(),
    workflowId: varchar('workflow_id', { length: 36 }).notNull(),
    cronExpression: varchar('cron_expression', { length: 100 }).notNull(),
    timeZone: varchar('time_zone', { length: 100 }).default('UTC'),
    enabled: boolean('enabled').default(true),
    lastRunAt: timestamp('last_run_at'),
    nextRunAt: timestamp('next_run_at'),
    createdBy: varchar('created_by', { length: 36 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').onUpdateNow(),
  },
  (table) => ({
    workflowIdx: index('workflow_idx').on(table.workflowId),
    workspaceIdx: index('workspace_idx').on(table.workspaceId),
    enabledIdx: index('enabled_idx').on(table.enabled),
  })
);

// ==================== WORKFLOW TRIGGERS ====================
export const workflowTriggers = mysqlTable(
  'workflow_triggers',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 36 }).notNull(),
    workflowId: varchar('workflow_id', { length: 36 }).notNull(),
    triggerType: varchar('trigger_type', { length: 50 }), // webhook, event, schedule
    triggerName: varchar('trigger_name', { length: 255 }).notNull(),
    configuration: json('configuration').notNull(),
    webhookUrl: varchar('webhook_url', { length: 500 }),
    webhookSecret: varchar('webhook_secret', { length: 255 }),
    enabled: boolean('enabled').default(true),
    createdBy: varchar('created_by', { length: 36 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').onUpdateNow(),
  },
  (table) => ({
    workflowIdx: index('workflow_idx').on(table.workflowId),
    workspaceIdx: index('workspace_idx').on(table.workspaceId),
    enabledIdx: index('enabled_idx').on(table.enabled),
  })
);

// ==================== WORKFLOW VARIABLES ====================
export const workflowVariables = mysqlTable(
  'workflow_variables',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 36 }).notNull(),
    workflowId: varchar('workflow_id', { length: 36 }).notNull(),
    variableName: varchar('variable_name', { length: 255 }).notNull(),
    variableType: varchar('variable_type', { length: 50 }), // string, number, boolean, object, array
    defaultValue: json('default_value'),
    required: boolean('required').default(false),
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    workflowIdx: index('workflow_idx').on(table.workflowId),
    workspaceIdx: index('workspace_idx').on(table.workspaceId),
  })
);

// ==================== WORKFLOW TEMPLATES ====================
export const workflowTemplates = mysqlTable(
  'workflow_templates',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 36 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    category: varchar('category', { length: 100 }), // approval, notification, data-sync, etc
    definition: json('definition').notNull(),
    tags: json('tags'), // Array of tags for discovery
    status: varchar('status', { length: 50 }).default('active'),
    createdBy: varchar('created_by', { length: 36 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').onUpdateNow(),
  },
  (table) => ({
    workspaceIdx: index('workspace_idx').on(table.workspaceId),
    categoryIdx: index('category_idx').on(table.category),
  })
);

// ==================== WORKFLOW APPROVALS ====================
export const workflowApprovals = mysqlTable(
  'workflow_approvals',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 36 }).notNull(),
    executionId: varchar('execution_id', { length: 36 }).notNull(),
    stepId: varchar('step_id', { length: 36 }).notNull(),
    requiredApprovals: int('required_approvals').notNull(),
    currentApprovals: int('current_approvals').default(0),
    rejections: int('rejections').default(0),
    requiredRole: varchar('required_role', { length: 100 }),
    status: varchar('status', { length: 50 }), // pending, approved, rejected
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    executionIdx: index('execution_idx').on(table.executionId),
    workspaceIdx: index('workspace_idx').on(table.workspaceId),
    statusIdx: index('status_idx').on(table.status),
  })
);

// ==================== APPROVAL RESPONSES ====================
export const approvalResponses = mysqlTable(
  'approval_responses',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 36 }).notNull(),
    approvalId: varchar('approval_id', { length: 36 }).notNull(),
    approverId: varchar('approver_id', { length: 36 }).notNull(),
    decision: varchar('decision', { length: 50 }), // approved, rejected
    comment: text('comment'),
    respondedAt: timestamp('responded_at').defaultNow(),
  },
  (table) => ({
    approvalIdx: index('approval_idx').on(table.approvalId),
    workspaceIdx: index('workspace_idx').on(table.workspaceId),
    approverIdx: index('approver_idx').on(table.approverId),
  })
);

// ==================== FLOW AUDIT LOG ====================
export const flowAuditLog = mysqlTable(
  'flow_audit_log',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 36 }).notNull(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    action: varchar('action', { length: 100 }).notNull(),
    resource: varchar('resource', { length: 100 }).notNull(),
    resourceId: varchar('resource_id', { length: 36 }).notNull(),
    changes: json('changes'),
    timestamp: timestamp('timestamp').defaultNow(),
  },
  (table) => ({
    workspaceIdx: index('workspace_idx').on(table.workspaceId),
    userIdx: index('user_idx').on(table.userId),
    actionIdx: index('action_idx').on(table.action),
    resourceIdx: index('resource_idx').on(table.resource),
    timestampIdx: index('timestamp_idx').on(table.timestamp),
  })
);
