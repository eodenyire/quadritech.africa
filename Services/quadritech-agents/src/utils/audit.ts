import { db } from '@/db';
import { auditLog } from '@/db/schema';

interface AuditLogEntry {
  entityType: string;
  entityId: string;
  action: 'create' | 'read' | 'update' | 'delete' | 'execute';
  actorId?: string;
  details?: Record<string, any>;
  status: 'success' | 'failure';
  errorMessage?: string;
  ipAddress?: string;
  userAgent?: string;
}

export async function logAudit(entry: AuditLogEntry) {
  try {
    await db.insert(auditLog).values({
      id: crypto.randomUUID(),
      entityType: entry.entityType,
      entityId: entry.entityId,
      action: entry.action,
      actorId: entry.actorId,
      details: JSON.stringify(entry.details || {}),
      status: entry.status,
      errorMessage: entry.errorMessage,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      createdAt: new Date(),
    });
  } catch (error) {
    console.error('Failed to log audit entry:', error);
    // Don't throw, audit logging shouldn't break the main operation
  }
}

export async function getAuditLogs(
  entityType?: string,
  entityId?: string,
  limit: number = 100,
  offset: number = 0
) {
  let query = db.query.auditLog.findMany();
  let logs = await query;

  if (entityType) {
    logs = logs.filter(l => l.entityType === entityType);
  }

  if (entityId) {
    logs = logs.filter(l => l.entityId === entityId);
  }

  return logs
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(offset, offset + limit);
}
