import { getDatabase, schema } from "@/db/client";
import { logger } from "./logger";

interface AuditLogParams {
  workspaceId: string;
  actorId: string;
  action: "create" | "update" | "delete" | "execute" | "acknowledge";
  resourceType: "workflow" | "incident" | "automation" | "check" | "alert";
  resourceId?: string;
  changes?: Record<string, { old: unknown; new: unknown }>;
  description?: string;
  ipAddress?: string;
  userAgent?: string;
}

export async function logAudit(params: AuditLogParams): Promise<void> {
  try {
    const db = getDatabase();
    await db.insert(schema.operationsAuditLog).values({
      workspaceId: params.workspaceId,
      actorId: params.actorId,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      changes: params.changes,
      description: params.description,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
  } catch (error) {
    logger.error(
      { error, params },
      "Failed to log audit event"
    );
    // Don't throw - audit logging failures shouldn't break operations
  }
}

export async function logAuditBatch(params: AuditLogParams[]): Promise<void> {
  try {
    const db = getDatabase();
    if (params.length === 0) return;

    await db.insert(schema.operationsAuditLog).values(
      params.map((p) => ({
        workspaceId: p.workspaceId,
        actorId: p.actorId,
        action: p.action,
        resourceType: p.resourceType,
        resourceId: p.resourceId,
        changes: p.changes,
        description: p.description,
        ipAddress: p.ipAddress,
        userAgent: p.userAgent,
      }))
    );
  } catch (error) {
    logger.error({ error }, "Failed to log audit batch");
  }
}
