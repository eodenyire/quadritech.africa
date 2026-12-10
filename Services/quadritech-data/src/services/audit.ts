import { getDb } from "../db/client.js";
import { auditLog } from "../db/schema.js";
import { nanoid } from "nanoid";
import { env } from "../env.js";

export interface AuditLogEntry {
  action: string;
  entityType: string;
  entityId: string;
  userId: string;
  changes?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export async function logAudit(entry: AuditLogEntry) {
  if (env.ENABLE_AUDIT_LOG !== true) {
    return;
  }

  try {
    const db = getDb();
    await db.insert(auditLog).values({
      id: nanoid(),
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      userId: entry.userId,
      changes: entry.changes ? entry.changes : null,
      metadata: entry.metadata ? entry.metadata : null,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
    });
  } catch (error) {
    console.error("Failed to log audit entry:", error);
    // Don't throw - audit logging should not break operations
  }
}

export async function getAuditLog(
  filters: {
    entityType?: string;
    entityId?: string;
    userId?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
  },
  pagination: { limit?: number; offset?: number } = {}
) {
  const db = getDb();
  const limit = Math.min(pagination.limit ?? 100, 1000);
  const offset = pagination.offset ?? 0;

  let query = db.select().from(auditLog);

  if (filters.entityType) {
    query = query.where((logs) =>
      logs.entityType.equals(filters.entityType!)
    );
  }

  if (filters.entityId) {
    query = query.where((logs) => logs.entityId.equals(filters.entityId!));
  }

  if (filters.userId) {
    query = query.where((logs) => logs.userId.equals(filters.userId!));
  }

  if (filters.action) {
    query = query.where((logs) => logs.action.equals(filters.action!));
  }

  return query.limit(limit).offset(offset);
}

export async function getAuditLogStats(entityType: string, startDate: Date) {
  const db = getDb();

  const stats = await db
    .select({
      action: auditLog.action,
      count: auditLog.id,
    })
    .from(auditLog)
    .where((logs) => logs.entityType.equals(entityType))
    .groupBy((logs) => logs.action);

  return stats;
}
