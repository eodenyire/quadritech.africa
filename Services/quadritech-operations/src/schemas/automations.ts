import { z } from "zod";

export const RuleConfigSchema = z.object({
  condition: z.object({
    type: z.enum(["metric_threshold", "incident_state", "workflow_result"]),
    operator: z.enum(["equals", "not_equals", "greater_than", "less_than"]),
    value: z.unknown(),
    metric: z.string().optional(),
  }),
  triggers: z.array(
    z.object({
      type: z.string(),
      config: z.record(z.unknown()),
    })
  ),
});

export const ActionConfigSchema = z.object({
  type: z.enum(["email", "webhook", "workflow", "incident_creation", "alert"]),
  recipients: z.array(z.string().email()).optional(),
  webhookUrl: z.string().url().optional(),
  workflowId: z.string().uuid().optional(),
  alertConfig: z
    .object({
      severity: z.enum(["critical", "high", "medium", "low"]),
      title: z.string(),
      message: z.string(),
    })
    .optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const CreateAutomationSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  ruleConfig: RuleConfigSchema,
  actionConfig: ActionConfigSchema,
});

export const UpdateAutomationSchema = CreateAutomationSchema.partial();

export const ToggleAutomationSchema = z.object({
  enabled: z.boolean(),
});

export type RuleConfig = z.infer<typeof RuleConfigSchema>;
export type ActionConfig = z.infer<typeof ActionConfigSchema>;
export type CreateAutomation = z.infer<typeof CreateAutomationSchema>;
export type UpdateAutomation = z.infer<typeof UpdateAutomationSchema>;
export type ToggleAutomation = z.infer<typeof ToggleAutomationSchema>;
