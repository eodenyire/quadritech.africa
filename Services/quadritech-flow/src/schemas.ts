import { z } from 'zod';

// ==================== WORKFLOW SCHEMAS ====================

export const CreateWorkflowSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  definition: z.record(z.any()),
  triggerType: z.enum(['manual', 'scheduled', 'event-based']).optional(),
});

export const UpdateWorkflowSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  definition: z.record(z.any()).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
});

export const ListWorkflowsSchema = z.object({
  workspaceId: z.string().uuid(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
});

// ==================== WORKFLOW STEP SCHEMAS ====================

export const CreateWorkflowStepSchema = z.object({
  workspaceId: z.string().uuid(),
  workflowId: z.string().uuid(),
  stepName: z.string().min(1).max(255),
  stepType: z.enum(['action', 'condition', 'loop', 'trigger']),
  actionType: z.string(),
  configuration: z.record(z.any()),
  inputs: z.record(z.any()).optional(),
  outputs: z.record(z.any()).optional(),
  errorHandling: z.object({
    retryCount: z.number().optional(),
    retryInterval: z.number().optional(),
    timeout: z.number().optional(),
    fallback: z.any().optional(),
  }).optional(),
  order: z.number().int(),
});

export const UpdateWorkflowStepSchema = z.object({
  id: z.string().uuid(),
  stepName: z.string().optional(),
  configuration: z.record(z.any()).optional(),
  inputs: z.record(z.any()).optional(),
  outputs: z.record(z.any()).optional(),
  errorHandling: z.any().optional(),
  order: z.number().int().optional(),
});

// ==================== WORKFLOW EXECUTION SCHEMAS ====================

export const ExecuteWorkflowSchema = z.object({
  workspaceId: z.string().uuid(),
  workflowId: z.string().uuid(),
  input: z.record(z.any()).optional(),
  userId: z.string().uuid(),
});

export const GetExecutionSchema = z.object({
  workspaceId: z.string().uuid(),
  executionId: z.string().uuid(),
});

export const ListExecutionsSchema = z.object({
  workspaceId: z.string().uuid(),
  workflowId: z.string().uuid().optional(),
  status: z.enum(['pending', 'running', 'completed', 'failed', 'cancelled']).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
});

// ==================== SCHEDULE SCHEMAS ====================

export const CreateScheduleSchema = z.object({
  workspaceId: z.string().uuid(),
  workflowId: z.string().uuid(),
  cronExpression: z.string(),
  timeZone: z.string().optional(),
});

export const UpdateScheduleSchema = z.object({
  id: z.string().uuid(),
  cronExpression: z.string().optional(),
  timeZone: z.string().optional(),
  enabled: z.boolean().optional(),
});

// ==================== TRIGGER SCHEMAS ====================

export const CreateTriggerSchema = z.object({
  workspaceId: z.string().uuid(),
  workflowId: z.string().uuid(),
  triggerType: z.enum(['webhook', 'event', 'schedule']),
  triggerName: z.string().min(1).max(255),
  configuration: z.record(z.any()),
});

export const UpdateTriggerSchema = z.object({
  id: z.string().uuid(),
  triggerName: z.string().optional(),
  configuration: z.record(z.any()).optional(),
  enabled: z.boolean().optional(),
});

// ==================== APPROVAL SCHEMAS ====================

export const CreateApprovalSchema = z.object({
  workspaceId: z.string().uuid(),
  executionId: z.string().uuid(),
  stepId: z.string().uuid(),
  requiredApprovals: z.number().int().min(1),
  requiredRole: z.string().optional(),
  expiresAt: z.date().optional(),
});

export const ApproveSchema = z.object({
  workspaceId: z.string().uuid(),
  approvalId: z.string().uuid(),
  approverId: z.string().uuid(),
  decision: z.enum(['approved', 'rejected']),
  comment: z.string().optional(),
});

// ==================== TEMPLATE SCHEMAS ====================

export const CreateTemplateSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  category: z.string(),
  definition: z.record(z.any()),
  tags: z.array(z.string()).optional(),
});

export const ListTemplatesSchema = z.object({
  workspaceId: z.string().uuid(),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

// ==================== VARIABLE SCHEMAS ====================

export const CreateVariableSchema = z.object({
  workspaceId: z.string().uuid(),
  workflowId: z.string().uuid(),
  variableName: z.string().min(1).max(255),
  variableType: z.enum(['string', 'number', 'boolean', 'object', 'array']),
  defaultValue: z.any().optional(),
  required: z.boolean().optional(),
  description: z.string().optional(),
});

// Export types
export type CreateWorkflow = z.infer<typeof CreateWorkflowSchema>;
export type UpdateWorkflow = z.infer<typeof UpdateWorkflowSchema>;
export type CreateWorkflowStep = z.infer<typeof CreateWorkflowStepSchema>;
export type ExecuteWorkflow = z.infer<typeof ExecuteWorkflowSchema>;
export type CreateApproval = z.infer<typeof CreateApprovalSchema>;
export type ApproveDecision = z.infer<typeof ApproveSchema>;
export type CreateTemplate = z.infer<typeof CreateTemplateSchema>;
export type CreateVariable = z.infer<typeof CreateVariableSchema>;
