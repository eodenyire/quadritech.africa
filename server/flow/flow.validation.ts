import { z } from "zod";

// Workflow Validation
export const CreateWorkflowInput = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  definitionJson: z.object({
    name: z.string(),
    description: z.string().optional(),
    steps: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        type: z.string(),
        config: z.record(z.any()),
        timeout: z.number().optional(),
        retry: z.number().optional(),
        next: z.string().optional(),
        error: z.string().optional(),
      })
    ),
    variables: z.record(z.any()).optional(),
    tags: z.array(z.string()).optional(),
  }),
  isTemplate: z.boolean().optional(),
});

export const UpdateWorkflowInput = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  definitionJson: z.any().optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

// Workflow Trigger Validation
export const CreateTriggerInput = z.object({
  triggerType: z.enum(["webhook", "schedule", "manual", "event"]),
  triggerConfig: z.object({
    cron: z.string().optional(),
    webhook: z
      .object({
        path: z.string(),
        method: z.string(),
      })
      .optional(),
    event: z
      .object({
        source: z.string(),
        type: z.string(),
      })
      .optional(),
    manual: z.boolean().optional(),
  }),
});

export const UpdateTriggerInput = z.object({
  triggerConfig: z.any().optional(),
  isActive: z.boolean().optional(),
});

// Automation Rule Validation
export const CreateAutomationInput = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  conditionJson: z.object({
    operator: z.enum(["and", "or"]),
    conditions: z.array(
      z.object({
        field: z.string(),
        operator: z.enum(["equals", "contains", "gt", "lt", "gte", "lte"]),
        value: z.any(),
      })
    ),
  }),
  actionConfig: z.object({
    type: z.enum(["execute_workflow", "send_notification", "create_incident"]),
    workflowId: z.string().optional(),
    config: z.record(z.any()).optional(),
  }),
});

export const UpdateAutomationInput = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  conditionJson: z.any().optional(),
  actionConfig: z.any().optional(),
  isEnabled: z.boolean().optional(),
});

// Workflow Execution Validation
export const ExecuteWorkflowInput = z.object({
  inputData: z.record(z.any()).optional(),
});

// Step Template Validation
export const CreateStepTemplateInput = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  stepType: z.string(),
  configTemplate: z.record(z.any()),
  documentation: z.string().optional(),
  category: z.string().optional(),
});

// Analytics Query Validation
export const GetAnalyticsInput = z.object({
  workflowId: z.string(),
  timeRange: z.enum(["24h", "7d", "30d", "90d"]).optional(),
});

export type CreateWorkflowInput = z.infer<typeof CreateWorkflowInput>;
export type UpdateWorkflowInput = z.infer<typeof UpdateWorkflowInput>;
export type CreateTriggerInput = z.infer<typeof CreateTriggerInput>;
export type UpdateTriggerInput = z.infer<typeof UpdateTriggerInput>;
export type CreateAutomationInput = z.infer<typeof CreateAutomationInput>;
export type UpdateAutomationInput = z.infer<typeof UpdateAutomationInput>;
export type ExecuteWorkflowInput = z.infer<typeof ExecuteWorkflowInput>;
export type CreateStepTemplateInput = z.infer<typeof CreateStepTemplateInput>;
export type GetAnalyticsInput = z.infer<typeof GetAnalyticsInput>;
