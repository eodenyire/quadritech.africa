import { z } from "zod";

export const ListAlertsSchema = z.object({
  severity: z.enum(["critical", "high", "medium", "low", "info"]).optional(),
  status: z.enum(["active", "acknowledged", "resolved"]).optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
});

export const AcknowledgeAlertSchema = z.object({
  note: z.string().optional(),
});

export const ResolveAlertSchema = z.object({
  note: z.string().optional(),
});

export const CreateAlertSchema = z.object({
  severity: z.enum(["critical", "high", "medium", "low", "info"]),
  message: z.string().min(1),
  source: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type ListAlerts = z.infer<typeof ListAlertsSchema>;
export type AcknowledgeAlert = z.infer<typeof AcknowledgeAlertSchema>;
export type ResolveAlert = z.infer<typeof ResolveAlertSchema>;
export type CreateAlert = z.infer<typeof CreateAlertSchema>;
