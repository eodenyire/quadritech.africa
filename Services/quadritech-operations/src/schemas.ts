import { z } from "zod";

export const Severity = z.enum(["critical", "high", "medium", "low", "info"]);
export type Severity = z.infer<typeof Severity>;

export const IncidentStatus = z.enum(["open", "investigating", "identified", "resolved", "closed"]);
export type IncidentStatus = z.infer<typeof IncidentStatus>;

export const WorkflowStatus = z.enum(["active", "paused", "archived"]);
export type WorkflowStatus = z.infer<typeof WorkflowStatus>;

export const CheckStatus = z.enum(["healthy", "degraded", "unhealthy", "unknown"]);
export type CheckStatus = z.infer<typeof CheckStatus>;

// Incident Schemas
export const CreateIncidentSchema = z.object({
  workspaceId: z.number().int().positive(),
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  severity: Severity,
});

export type CreateIncident = z.infer<typeof CreateIncidentSchema>;

export const UpdateIncidentSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().optional(),
  description: z.string().optional(),
  severity: Severity.optional(),
  status: IncidentStatus.optional(),
  assignedTo: z.number().int().optional(),
});

export type UpdateIncident = z.infer<typeof UpdateIncidentSchema>;

// Workflow Schemas
export const CreateWorkflowSchema = z.object({
  workspaceId: z.number().int().positive(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  triggerConfig: z.record(z.unknown()),
  actionConfig: z.record(z.unknown()),
});

export type CreateWorkflow = z.infer<typeof CreateWorkflowSchema>;

// Automation Schemas
export const CreateAutomationSchema = z.object({
  workspaceId: z.number().int().positive(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  ruleConfig: z.record(z.unknown()),
  actionConfig: z.record(z.unknown()),
});

export type CreateAutomation = z.infer<typeof CreateAutomationSchema>;

// Check Schemas
export const CreateCheckSchema = z.object({
  workspaceId: z.number().int().positive(),
  checkType: z.string().min(1).max(100),
  name: z.string().min(1).max(255),
  intervalSeconds: z.number().int().positive().default(300),
});

export type CreateCheck = z.infer<typeof CreateCheckSchema>;

// Metric Schemas
export const CreateMetricSchema = z.object({
  workspaceId: z.number().int().positive(),
  metricName: z.string().min(1).max(255),
  value: z.number(),
  unit: z.string().min(1).max(50),
  sourceService: z.string().optional(),
});

export type CreateMetric = z.infer<typeof CreateMetricSchema>;

// Alert Schemas
export const CreateAlertSchema = z.object({
  workspaceId: z.number().int().positive(),
  severity: Severity,
  message: z.string().min(1),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateAlert = z.infer<typeof CreateAlertSchema>;

export const AcknowledgeAlertSchema = z.object({
  id: z.number().int().positive(),
});

export type AcknowledgeAlert = z.infer<typeof AcknowledgeAlertSchema>;
