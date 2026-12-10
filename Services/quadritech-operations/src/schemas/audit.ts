import { z } from "zod";

export const ListAuditLogSchema = z.object({
  action: z
    .enum(["create", "update", "delete", "execute", "acknowledge"])
    .optional(),
  resourceType: z
    .enum(["workflow", "incident", "automation", "check", "alert"])
    .optional(),
  resourceId: z.string().uuid().optional(),
  actorId: z.string().uuid().optional(),
  startTime: z.number().int().optional(),
  endTime: z.number().int().optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
});

export type ListAuditLog = z.infer<typeof ListAuditLogSchema>;
