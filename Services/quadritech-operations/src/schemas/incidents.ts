import { z } from "zod";

export const CreateIncidentSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  severity: z.enum(["critical", "high", "medium", "low"]),
  assignedTo: z.string().uuid().optional(),
});

export const UpdateIncidentSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  severity: z.enum(["critical", "high", "medium", "low"]).optional(),
  status: z.enum(["open", "investigating", "resolved", "closed"]).optional(),
  assignedTo: z.string().uuid().optional().nullable(),
  rootCause: z.string().optional(),
});

export const ResolveIncidentSchema = z.object({
  resolution: z.string().min(1),
  rootCause: z.string().optional(),
});

export const ListIncidentsFilterSchema = z.object({
  status: z.enum(["open", "investigating", "resolved", "closed"]).optional(),
  severity: z.enum(["critical", "high", "medium", "low"]).optional(),
  assignedTo: z.string().uuid().optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
});

export const AddTimelineEntrySchema = z.object({
  eventType: z.enum(["status_change", "comment", "assignment", "resolution"]),
  description: z.string().min(1),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateIncident = z.infer<typeof CreateIncidentSchema>;
export type UpdateIncident = z.infer<typeof UpdateIncidentSchema>;
export type ResolveIncident = z.infer<typeof ResolveIncidentSchema>;
export type ListIncidentsFilter = z.infer<typeof ListIncidentsFilterSchema>;
export type AddTimelineEntry = z.infer<typeof AddTimelineEntrySchema>;
