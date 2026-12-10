import { z } from 'zod';

// ============================================================================
// ENUMS AND TYPES
// ============================================================================

export enum AgentType {
  AUTONOMOUS = 'autonomous',
  REACTIVE = 'reactive',
  DELIBERATIVE = 'deliberative',
  HYBRID = 'hybrid',
}

export enum AgentStatus {
  IDLE = 'idle',
  ACTIVE = 'active',
  BUSY = 'busy',
  ERROR = 'error',
  PAUSED = 'paused',
}

export enum HealthStatus {
  HEALTHY = 'healthy',
  DEGRADED = 'degraded',
  UNHEALTHY = 'unhealthy',
}

export enum TaskStatus {
  PENDING = 'pending',
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum AssignmentStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum ResultStatus {
  SUCCESS = 'success',
  FAILED = 'failed',
  PARTIAL = 'partial',
  TIMEOUT = 'timeout',
}

export enum MessageType {
  QUERY = 'query',
  RESPONSE = 'response',
  BROADCAST = 'broadcast',
  COORDINATION = 'coordination',
}

export enum CommunicationProtocol {
  RPC = 'rpc',
  PUBSUB = 'pubsub',
  QUEUE = 'queue',
  DIRECT = 'direct',
}

export enum MemoryType {
  SHORT_TERM = 'short_term',
  LONG_TERM = 'long_term',
  EPISODIC = 'episodic',
  SEMANTIC = 'semantic',
}

export enum CoordinationType {
  SEQUENTIAL = 'sequential',
  PARALLEL = 'parallel',
  HIERARCHICAL = 'hierarchical',
  NEGOTIATION = 'negotiation',
}

export enum ActionType {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
}

// ============================================================================
// ZOD SCHEMAS
// ============================================================================

// Model Provider Schema
export const ModelProviderInputSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.enum(['openai', 'anthropic', 'huggingface', 'ollama', 'custom']),
  base_url: z.string().url().optional(),
  api_key_encrypted: z.string().optional(),
  rate_limit: z.number().int().default(100),
  rate_limit_window: z.number().int().default(60),
  metadata: z.record(z.any()).optional(),
});

export const ModelProviderSchema = ModelProviderInputSchema.extend({
  id: z.string().uuid(),
  is_active: z.boolean().default(true),
  created_at: z.date(),
  updated_at: z.date(),
});

// Agent Input Schema
export const AgentInputSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  type: z.nativeEnum(AgentType),
  model_provider_id: z.string().uuid(),
  model_name: z.string().min(1),
  temperature: z.number().min(0).max(2).default(0.7),
  max_tokens: z.number().int().min(1).default(2048),
  system_prompt: z.string().optional(),
  capabilities: z.array(z.string()).optional(),
  config: z.record(z.any()).optional(),
  metadata: z.record(z.any()).optional(),
});

export const AgentSchema = AgentInputSchema.extend({
  id: z.string().uuid(),
  status: z.nativeEnum(AgentStatus).default('idle'),
  health_status: z.nativeEnum(HealthStatus).default('healthy'),
  last_heartbeat: z.date().optional(),
  created_at: z.date(),
  updated_at: z.date(),
  created_by: z.string().uuid().optional(),
});

// Agent Definition Schema
export const AgentDefinitionInputSchema = z.object({
  agent_id: z.string().uuid(),
  definition: z.record(z.any()),
  instructions: z.string().optional(),
  tools: z.array(z.any()).optional(),
  permissions: z.record(z.any()).optional(),
});

export const AgentDefinitionSchema = AgentDefinitionInputSchema.extend({
  id: z.string().uuid(),
  version: z.number().int(),
  created_at: z.date(),
  created_by: z.string().uuid().optional(),
});

// Task Schema
export const TaskInputSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  priority: z.number().int().min(0).max(100).default(0),
  type: z.string().optional(),
  input: z.record(z.any()).optional(),
  expected_output: z.record(z.any()).optional(),
  deadline: z.date().optional(),
  max_retries: z.number().int().default(3),
});

export const TaskSchema = TaskInputSchema.extend({
  id: z.string().uuid(),
  status: z.nativeEnum(TaskStatus).default('pending'),
  retry_count: z.number().int(),
  created_at: z.date(),
  updated_at: z.date(),
  created_by: z.string().uuid().optional(),
});

// Task Assignment Schema
export const TaskAssignmentInputSchema = z.object({
  task_id: z.string().uuid(),
  agent_id: z.string().uuid(),
  estimated_duration: z.number().int().optional(),
  notes: z.string().optional(),
});

export const TaskAssignmentSchema = TaskAssignmentInputSchema.extend({
  id: z.string().uuid(),
  assigned_at: z.date(),
  started_at: z.date().optional(),
  completed_at: z.date().optional(),
  actual_duration: z.number().int().optional(),
  status: z.nativeEnum(AssignmentStatus),
});

// Task Result Schema
export const TaskResultInputSchema = z.object({
  task_id: z.string().uuid(),
  agent_id: z.string().uuid(),
  status: z.nativeEnum(ResultStatus),
  result: z.record(z.any()).optional(),
  error_message: z.string().optional(),
  execution_time_ms: z.number().int(),
  tokens_used: z.number().int().optional(),
  confidence_score: z.number().min(0).max(1).optional(),
  metadata: z.record(z.any()).optional(),
});

export const TaskResultSchema = TaskResultInputSchema.extend({
  id: z.string().uuid(),
  assignment_id: z.string().uuid().optional(),
  created_at: z.date(),
});

// Agent Communication Schema
export const AgentCommunicationInputSchema = z.object({
  sender_id: z.string().uuid(),
  recipient_id: z.string().uuid().optional(),
  message_type: z.nativeEnum(MessageType),
  subject: z.string().optional(),
  content: z.string(),
  protocol: z.nativeEnum(CommunicationProtocol),
  priority: z.number().int().default(0),
  metadata: z.record(z.any()).optional(),
});

export const AgentCommunicationSchema = AgentCommunicationInputSchema.extend({
  id: z.string().uuid(),
  status: z.enum(['pending', 'sent', 'received', 'acknowledged', 'failed']),
  sent_at: z.date(),
  received_at: z.date().optional(),
  acknowledged_at: z.date().optional(),
});

// Knowledge Base Schema
export const KnowledgeBaseInputSchema = z.object({
  title: z.string().min(1).max(255),
  content: z.string().min(1),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  source: z.string().optional(),
});

export const KnowledgeBaseSchema = KnowledgeBaseInputSchema.extend({
  id: z.string().uuid(),
  embeddings: z.array(z.number()).optional(),
  relevance_score: z.number().optional(),
  created_at: z.date(),
  updated_at: z.date(),
  created_by: z.string().uuid().optional(),
});

// Agent Memory Schema
export const AgentMemoryInputSchema = z.object({
  agent_id: z.string().uuid(),
  memory_type: z.nativeEnum(MemoryType),
  key: z.string(),
  value: z.record(z.any()),
  expiry: z.date().optional(),
});

export const AgentMemorySchema = AgentMemoryInputSchema.extend({
  id: z.string().uuid(),
  relevance_score: z.number().optional(),
  created_at: z.date(),
  updated_at: z.date(),
});

// Agent Metrics Schema
export const AgentMetricsInputSchema = z.object({
  agent_id: z.string().uuid(),
  metric_name: z.string().min(1).max(100),
  metric_value: z.number(),
  unit: z.string().optional(),
  dimension: z.record(z.any()).optional(),
});

export const AgentMetricsSchema = AgentMetricsInputSchema.extend({
  id: z.string().uuid(),
  timestamp: z.date(),
});

// Agent Coordination Schema
export const AgentCoordinationInputSchema = z.object({
  coordination_type: z.nativeEnum(CoordinationType),
  primary_agent_id: z.string().uuid(),
  participant_agents: z.array(z.string().uuid()),
  objective: z.string().optional(),
  strategy: z.record(z.any()).optional(),
});

export const AgentCoordinationSchema = AgentCoordinationInputSchema.extend({
  id: z.string().uuid(),
  coordination_id: z.string().uuid(),
  status: z.enum(['pending', 'in_progress', 'completed', 'failed']),
  result: z.record(z.any()).optional(),
  started_at: z.date().optional(),
  completed_at: z.date().optional(),
  created_at: z.date(),
});

// Audit Log Schema
export const AuditLogInputSchema = z.object({
  event_type: z.string().min(1).max(100),
  entity_type: z.string().optional(),
  entity_id: z.string().uuid().optional(),
  actor_id: z.string().uuid().optional(),
  action: z.nativeEnum(ActionType),
  changes: z.record(z.any()).optional(),
  status: z.enum(['success', 'failure']),
  error_message: z.string().optional(),
  ip_address: z.string().optional(),
  user_agent: z.string().optional(),
});

export const AuditLogSchema = AuditLogInputSchema.extend({
  id: z.string().uuid(),
  created_at: z.date(),
});

// Model Configuration Schema
export const ModelConfigurationInputSchema = z.object({
  model_provider_id: z.string().uuid().optional(),
  agent_id: z.string().uuid().optional(),
  model_name: z.string().min(1).max(255),
  parameters: z.record(z.any()),
  is_default: z.boolean().default(false),
});

export const ModelConfigurationSchema = ModelConfigurationInputSchema.extend({
  id: z.string().uuid(),
  created_at: z.date(),
  updated_at: z.date(),
});

// Agent Session Schema
export const AgentSessionInputSchema = z.object({
  agent_id: z.string().uuid(),
  context: z.record(z.any()).optional(),
});

export const AgentSessionSchema = AgentSessionInputSchema.extend({
  id: z.string().uuid(),
  session_key: z.string(),
  status: z.enum(['active', 'paused', 'closed']),
  started_at: z.date(),
  ended_at: z.date().optional(),
  duration_seconds: z.number().int().optional(),
});

// Pagination Schema
export const PaginationSchema = z.object({
  limit: z.number().int().min(1).max(100).default(10),
  offset: z.number().int().min(0).default(0),
});

// Filter Schema
export const FilterSchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  type: z.string().optional(),
  date_from: z.date().optional(),
  date_to: z.date().optional(),
});

// API Response Schema
export const ApiResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  error: z.string().optional(),
  timestamp: z.date(),
});

// Batch Operation Schema
export const BatchOperationSchema = z.object({
  ids: z.array(z.string().uuid()),
  action: z.string(),
  parameters: z.record(z.any()).optional(),
});

export type ModelProvider = z.infer<typeof ModelProviderSchema>;
export type Agent = z.infer<typeof AgentSchema>;
export type AgentDefinition = z.infer<typeof AgentDefinitionSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type TaskAssignment = z.infer<typeof TaskAssignmentSchema>;
export type TaskResult = z.infer<typeof TaskResultSchema>;
export type AgentCommunication = z.infer<typeof AgentCommunicationSchema>;
export type KnowledgeBase = z.infer<typeof KnowledgeBaseSchema>;
export type AgentMemory = z.infer<typeof AgentMemorySchema>;
export type AgentMetrics = z.infer<typeof AgentMetricsSchema>;
export type AgentCoordination = z.infer<typeof AgentCoordinationSchema>;
export type AuditLog = z.infer<typeof AuditLogSchema>;
export type ModelConfiguration = z.infer<typeof ModelConfigurationSchema>;
export type AgentSession = z.infer<typeof AgentSessionSchema>;
