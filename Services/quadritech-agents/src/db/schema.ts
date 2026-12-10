import { 
  sqliteTable, 
  text, 
  integer, 
  real, 
  primaryKey,
  index,
  uniqueIndex
} from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// Agents Table
export const agents = sqliteTable('agents', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  description: text('description'),
  status: text('status').notNull().default('inactive'), // active, inactive, error, maintenance
  agentType: text('agent_type').notNull(), // autonomous, supervised, hybrid
  capabilities: text('capabilities', { mode: 'json' }).notNull().default('[]'), // JSON array
  modelProviderId: text('model_provider_id').notNull(),
  systemPrompt: text('system_prompt'),
  maxRetries: integer('max_retries').default(3),
  timeoutSeconds: integer('timeout_seconds').default(300),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  metadata: text('metadata', { mode: 'json' }).default('{}'),
}, (table) => ({
  statusIdx: index('agents_status_idx').on(table.status),
  typeIdx: index('agents_type_idx').on(table.agentType),
  nameIdx: uniqueIndex('agents_name_idx').on(table.name),
}));

// Agent Definitions Table
export const agentDefinitions = sqliteTable('agent_definitions', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  agentId: text('agent_id').notNull(),
  version: integer('version').notNull().default(1),
  schema: text('schema', { mode: 'json' }).notNull(), // JSON schema for inputs/outputs
  tools: text('tools', { mode: 'json' }).notNull().default('[]'), // Available tools
  workflows: text('workflows', { mode: 'json' }).notNull().default('[]'), // Workflow configurations
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  metadata: text('metadata', { mode: 'json' }).default('{}'),
}, (table) => ({
  agentIdIdx: index('agent_definitions_agent_id_idx').on(table.agentId),
  versionIdx: index('agent_definitions_version_idx').on(table.version),
}));

// Agent Tasks Table
export const agentTasks = sqliteTable('agent_tasks', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  agentId: text('agent_id').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  taskType: text('task_type').notNull(), // action, analysis, decision, communication
  status: text('status').notNull().default('pending'), // pending, running, completed, failed, cancelled
  priority: integer('priority').default(5), // 1-10, higher is more important
  inputs: text('inputs', { mode: 'json' }).notNull().default('{}'),
  outputs: text('outputs', { mode: 'json' }).default('{}'),
  error: text('error'),
  startTime: integer('start_time', { mode: 'timestamp_ms' }),
  endTime: integer('end_time', { mode: 'timestamp_ms' }),
  durationMs: integer('duration_ms'),
  retryCount: integer('retry_count').default(0),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  agentIdIdx: index('agent_tasks_agent_id_idx').on(table.agentId),
  statusIdx: index('agent_tasks_status_idx').on(table.status),
  priorityIdx: index('agent_tasks_priority_idx').on(table.priority),
}));

// Task Assignments Table
export const taskAssignments = sqliteTable('task_assignments', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  taskId: text('task_id').notNull(),
  sourceAgentId: text('source_agent_id').notNull(),
  targetAgentId: text('target_agent_id').notNull(),
  status: text('status').notNull().default('assigned'), // assigned, accepted, rejected, completed
  assignmentReason: text('assignment_reason'),
  acceptanceTime: integer('acceptance_time', { mode: 'timestamp_ms' }),
  completionTime: integer('completion_time', { mode: 'timestamp_ms' }),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  metadata: text('metadata', { mode: 'json' }).default('{}'),
}, (table) => ({
  taskIdIdx: index('task_assignments_task_id_idx').on(table.taskId),
  sourceAgentIdx: index('task_assignments_source_agent_idx').on(table.sourceAgentId),
  targetAgentIdx: index('task_assignments_target_agent_idx').on(table.targetAgentId),
}));

// Task Results Table
export const taskResults = sqliteTable('task_results', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  taskId: text('task_id').notNull(),
  agentId: text('agent_id').notNull(),
  result: text('result', { mode: 'json' }).notNull(),
  success: integer('success', { mode: 'boolean' }).notNull(),
  errorMessage: text('error_message'),
  confidence: real('confidence'), // 0.0 - 1.0
  executionTimeMs: integer('execution_time_ms'),
  tokens: text('tokens', { mode: 'json' }).default('{}'), // token usage
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  taskIdIdx: index('task_results_task_id_idx').on(table.taskId),
  agentIdIdx: index('task_results_agent_id_idx').on(table.agentId),
}));

// Agent Communications Table
export const agentCommunications = sqliteTable('agent_communications', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  fromAgentId: text('from_agent_id').notNull(),
  toAgentId: text('to_agent_id').notNull(),
  messageType: text('message_type').notNull(), // request, response, coordination, broadcast
  subject: text('subject'),
  content: text('content').notNull(),
  metadata: text('metadata', { mode: 'json' }).default('{}'),
  read: integer('read', { mode: 'boolean' }).default(false),
  readAt: integer('read_at', { mode: 'timestamp_ms' }),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  fromAgentIdx: index('agent_communications_from_agent_idx').on(table.fromAgentId),
  toAgentIdx: index('agent_communications_to_agent_idx').on(table.toAgentId),
  messageTypeIdx: index('agent_communications_message_type_idx').on(table.messageType),
}));

// Knowledge Base Table
export const knowledgeBase = sqliteTable('knowledge_base', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  agentId: text('agent_id').notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  source: text('source'),
  relevanceScore: real('relevance_score'), // 0.0 - 1.0
  tags: text('tags', { mode: 'json' }).default('[]'),
  embedding: text('embedding'), // vector representation
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  agentIdIdx: index('knowledge_base_agent_id_idx').on(table.agentId),
  categoryIdx: index('knowledge_base_category_idx').on(table.category),
}));

// Agent Memory Table
export const agentMemory = sqliteTable('agent_memory', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  agentId: text('agent_id').notNull(),
  memoryType: text('memory_type').notNull(), // short_term, long_term, episodic, semantic
  key: text('key').notNull(),
  value: text('value', { mode: 'json' }).notNull(),
  relevance: real('relevance'), // 0.0 - 1.0
  accessCount: integer('access_count').default(0),
  lastAccessAt: integer('last_access_at', { mode: 'timestamp_ms' }),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  agentIdIdx: index('agent_memory_agent_id_idx').on(table.agentId),
  memoryTypeIdx: index('agent_memory_type_idx').on(table.memoryType),
  keyIdx: index('agent_memory_key_idx').on(table.key),
}));

// Model Providers Table
export const modelProviders = sqliteTable('model_providers', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  providerType: text('provider_type').notNull(), // openai, anthropic, local, custom
  apiKey: text('api_key'), // encrypted
  baseUrl: text('base_url'),
  model: text('model').notNull(), // model name/identifier
  status: text('status').notNull().default('active'),
  maxTokens: integer('max_tokens').default(4096),
  temperature: real('temperature').default(0.7),
  costPer1kTokens: real('cost_per_1k_tokens').default(0),
  metadata: text('metadata', { mode: 'json' }).default('{}'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  nameIdx: uniqueIndex('model_providers_name_idx').on(table.name),
  typeIdx: index('model_providers_type_idx').on(table.providerType),
}));

// Agent Metrics Table
export const agentMetrics = sqliteTable('agent_metrics', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  agentId: text('agent_id').notNull(),
  date: integer('date', { mode: 'timestamp_ms' }).notNull(),
  tasksCompleted: integer('tasks_completed').default(0),
  tasksFailed: integer('tasks_failed').default(0),
  averageExecutionTimeMs: real('average_execution_time_ms').default(0),
  successRate: real('success_rate').default(0), // 0.0 - 1.0
  totalTokensUsed: integer('total_tokens_used').default(0),
  totalCost: real('total_cost').default(0),
  uptime: real('uptime').default(0), // 0.0 - 1.0
  communicationCount: integer('communication_count').default(0),
  metadata: text('metadata', { mode: 'json' }).default('{}'),
}, (table) => ({
  agentIdIdx: index('agent_metrics_agent_id_idx').on(table.agentId),
  dateIdx: index('agent_metrics_date_idx').on(table.date),
}));

// Audit Log Table
export const auditLog = sqliteTable('audit_log', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  entityType: text('entity_type').notNull(), // agent, task, communication, model, etc
  entityId: text('entity_id').notNull(),
  action: text('action').notNull(), // create, read, update, delete, execute
  actorId: text('actor_id'), // agent/user who performed action
  details: text('details', { mode: 'json' }).default('{}'),
  status: text('status').notNull(), // success, failure
  errorMessage: text('error_message'),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  entityTypeIdx: index('audit_log_entity_type_idx').on(table.entityType),
  entityIdIdx: index('audit_log_entity_id_idx').on(table.entityId),
  actorIdIdx: index('audit_log_actor_id_idx').on(table.actorId),
  createdAtIdx: index('audit_log_created_at_idx').on(table.createdAt),
}));
