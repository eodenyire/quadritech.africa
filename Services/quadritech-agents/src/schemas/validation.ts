import { z } from 'zod';

// Agent Schemas
export const createAgentSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  agentType: z.enum(['autonomous', 'supervised', 'hybrid']),
  capabilities: z.array(z.string()).default([]),
  modelProviderId: z.string().uuid(),
  systemPrompt: z.string().optional(),
  maxRetries: z.number().int().min(0).max(10).default(3),
  timeoutSeconds: z.number().int().min(1).max(3600).default(300),
  metadata: z.record(z.any()).optional(),
});

export const updateAgentSchema = createAgentSchema.partial();

export const agentStatusSchema = z.enum(['active', 'inactive', 'error', 'maintenance']);

export const agentResponseSchema = createAgentSchema.extend({
  id: z.string().uuid(),
  status: agentStatusSchema,
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Agent Definition Schemas
export const createAgentDefinitionSchema = z.object({
  agentId: z.string().uuid(),
  schema: z.record(z.any()),
  tools: z.array(z.object({
    name: z.string(),
    description: z.string().optional(),
    parameters: z.record(z.any()).optional(),
  })).default([]),
  workflows: z.array(z.object({
    name: z.string(),
    steps: z.array(z.any()),
  })).default([]),
  metadata: z.record(z.any()).optional(),
});

export const agentDefinitionResponseSchema = createAgentDefinitionSchema.extend({
  id: z.string().uuid(),
  version: z.number().int(),
  createdAt: z.date(),
});

// Agent Task Schemas
export const createAgentTaskSchema = z.object({
  agentId: z.string().uuid(),
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  taskType: z.enum(['action', 'analysis', 'decision', 'communication']),
  priority: z.number().int().min(1).max(10).default(5),
  inputs: z.record(z.any()).default({}),
});

export const updateTaskSchema = z.object({
  status: z.enum(['pending', 'running', 'completed', 'failed', 'cancelled']).optional(),
  outputs: z.record(z.any()).optional(),
  error: z.string().optional(),
  retryCount: z.number().int().optional(),
});

export const agentTaskResponseSchema = createAgentTaskSchema.extend({
  id: z.string().uuid(),
  status: z.enum(['pending', 'running', 'completed', 'failed', 'cancelled']),
  outputs: z.record(z.any()).optional(),
  error: z.string().optional(),
  startTime: z.date().optional(),
  endTime: z.date().optional(),
  durationMs: z.number().int().optional(),
  retryCount: z.number().int(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Task Assignment Schemas
export const createTaskAssignmentSchema = z.object({
  taskId: z.string().uuid(),
  sourceAgentId: z.string().uuid(),
  targetAgentId: z.string().uuid(),
  assignmentReason: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export const updateTaskAssignmentSchema = z.object({
  status: z.enum(['assigned', 'accepted', 'rejected', 'completed']).optional(),
  acceptanceTime: z.date().optional(),
  completionTime: z.date().optional(),
});

export const taskAssignmentResponseSchema = createTaskAssignmentSchema.extend({
  id: z.string().uuid(),
  status: z.enum(['assigned', 'accepted', 'rejected', 'completed']),
  acceptanceTime: z.date().optional(),
  completionTime: z.date().optional(),
  createdAt: z.date(),
});

// Task Result Schemas
export const createTaskResultSchema = z.object({
  taskId: z.string().uuid(),
  agentId: z.string().uuid(),
  result: z.record(z.any()),
  success: z.boolean(),
  errorMessage: z.string().optional(),
  confidence: z.number().min(0).max(1).optional(),
  executionTimeMs: z.number().int().optional(),
  tokens: z.record(z.any()).optional(),
});

export const taskResultResponseSchema = createTaskResultSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
});

// Communication Schemas
export const createCommunicationSchema = z.object({
  fromAgentId: z.string().uuid(),
  toAgentId: z.string().uuid(),
  messageType: z.enum(['request', 'response', 'coordination', 'broadcast']),
  subject: z.string().optional(),
  content: z.string().min(1),
  metadata: z.record(z.any()).optional(),
});

export const updateCommunicationSchema = z.object({
  read: z.boolean().optional(),
  readAt: z.date().optional(),
});

export const communicationResponseSchema = createCommunicationSchema.extend({
  id: z.string().uuid(),
  read: z.boolean(),
  readAt: z.date().optional(),
  createdAt: z.date(),
});

// Knowledge Base Schemas
export const createKnowledgeSchema = z.object({
  agentId: z.string().uuid(),
  category: z.string().min(1).max(100),
  title: z.string().min(1).max(255),
  content: z.string().min(1),
  source: z.string().optional(),
  relevanceScore: z.number().min(0).max(1).optional(),
  tags: z.array(z.string()).default([]),
  embedding: z.string().optional(),
});

export const updateKnowledgeSchema = createKnowledgeSchema.partial();

export const knowledgeResponseSchema = createKnowledgeSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Memory Schemas
export const createMemorySchema = z.object({
  agentId: z.string().uuid(),
  memoryType: z.enum(['short_term', 'long_term', 'episodic', 'semantic']),
  key: z.string().min(1).max(255),
  value: z.record(z.any()),
  relevance: z.number().min(0).max(1).optional(),
  expiresAt: z.date().optional(),
});

export const updateMemorySchema = createMemorySchema.partial().omit({ agentId: true, memoryType: true, key: true });

export const memoryResponseSchema = createMemorySchema.extend({
  id: z.string().uuid(),
  accessCount: z.number().int(),
  lastAccessAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Model Provider Schemas
export const createModelProviderSchema = z.object({
  name: z.string().min(1).max(255),
  providerType: z.enum(['openai', 'anthropic', 'local', 'custom']),
  apiKey: z.string().optional(),
  baseUrl: z.string().url().optional(),
  model: z.string().min(1).max(255),
  maxTokens: z.number().int().min(1).default(4096),
  temperature: z.number().min(0).max(2).default(0.7),
  costPer1kTokens: z.number().min(0).default(0),
  metadata: z.record(z.any()).optional(),
});

export const updateModelProviderSchema = createModelProviderSchema.partial();

export const modelProviderResponseSchema = createModelProviderSchema.extend({
  id: z.string().uuid(),
  status: z.enum(['active', 'inactive', 'error']),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Metrics Schemas
export const createMetricsSchema = z.object({
  agentId: z.string().uuid(),
  date: z.date(),
  tasksCompleted: z.number().int().min(0).default(0),
  tasksFailed: z.number().int().min(0).default(0),
  averageExecutionTimeMs: z.number().min(0).default(0),
  successRate: z.number().min(0).max(1).default(0),
  totalTokensUsed: z.number().int().min(0).default(0),
  totalCost: z.number().min(0).default(0),
  uptime: z.number().min(0).max(1).default(0),
  communicationCount: z.number().int().min(0).default(0),
  metadata: z.record(z.any()).optional(),
});

export const metricsResponseSchema = createMetricsSchema.extend({
  id: z.string().uuid(),
});

// Audit Log Schemas
export const createAuditLogSchema = z.object({
  entityType: z.string(),
  entityId: z.string(),
  action: z.enum(['create', 'read', 'update', 'delete', 'execute']),
  actorId: z.string().optional(),
  details: z.record(z.any()).optional(),
  status: z.enum(['success', 'failure']),
  errorMessage: z.string().optional(),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
});

export const auditLogResponseSchema = createAuditLogSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
});

// Query schemas
export const paginationSchema = z.object({
  limit: z.number().int().min(1).max(100).default(10),
  offset: z.number().int().min(0).default(0),
});

export const dateRangeSchema = z.object({
  startDate: z.date().optional(),
  endDate: z.date().optional(),
});
