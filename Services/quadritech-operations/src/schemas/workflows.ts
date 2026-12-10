import { z } from "zod";

export const TriggerConfigSchema = z.object({
  type: z.enum(["manual", "schedule", "event"]),
  schedule: z
    .object({
      frequency: z.enum(["hourly", "daily", "weekly", "monthly"]),
      time: z.string().optional(),
      dayOfWeek: z.number().min(0).max(6).optional(),
      dayOfMonth: z.number().min(1).max(31).optional(),
    })
    .optional(),
  event: z
    .object({
      source: z.string(),
      eventType: z.string(),
    })
    .optional(),
});

export const WorkflowStepSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(["action", "condition", "parallel", "wait"]),
  config: z.record(z.unknown()),
  nextStepId: z.string().optional(),
});

export const WorkflowDefinitionSchema = z.object({
  startStepId: z.string(),
  steps: z.array(WorkflowStepSchema),
  variables: z.record(z.string(), z.unknown()).optional(),
});

export const CreateWorkflowSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  triggerConfig: TriggerConfigSchema,
  workflowDefinition: WorkflowDefinitionSchema.optional(),
});

export const UpdateWorkflowSchema = CreateWorkflowSchema.partial();

export const ExecuteWorkflowSchema = z.object({
  variables: z.record(z.string(), z.unknown()).optional(),
});

export type TriggerConfig = z.infer<typeof TriggerConfigSchema>;
export type WorkflowStep = z.infer<typeof WorkflowStepSchema>;
export type WorkflowDefinition = z.infer<typeof WorkflowDefinitionSchema>;
export type CreateWorkflow = z.infer<typeof CreateWorkflowSchema>;
export type UpdateWorkflow = z.infer<typeof UpdateWorkflowSchema>;
export type ExecuteWorkflow = z.infer<typeof ExecuteWorkflowSchema>;
